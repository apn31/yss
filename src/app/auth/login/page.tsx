"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Loader2, Lock, Phone, Mail, Zap, ChevronRight } from "lucide-react";
import { createBrowserClient } from "@/lib/supabase";
import { z } from "zod";

const IS_DEV = process.env.NODE_ENV === "development";

const emailSchema = z.string().trim().email("Enter a valid email address");
const phoneSchema = z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number");
const otpSchema = z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit OTP");

type LoginMode = "email" | "phone" | "otp_verify";
type FamilyBlockStatus = "pending" | "rejected" | "suspended" | null;

export default function LoginPage() {
  const router = useRouter();
  const supabase = createBrowserClient();

  const [mode, setMode] = useState<LoginMode>("phone");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [notRegistered, setNotRegistered] = useState(false);
  const [familyBlock, setFamilyBlock] = useState<FamilyBlockStatus>(null);
  const [upasabhaRejected, setUpasabhaRejected] = useState(false);

  function resetMessages() {
    setNotRegistered(false);
    setFamilyBlock(null);
    setUpasabhaRejected(false);
  }

  // ── Resolve destination after auth ──────────────────────────────────
  type Destination =
    | { kind: "redirect"; path: string }
    | { kind: "family_block"; status: "pending" | "rejected" | "suspended" }
    | { kind: "upasabha_rejected" }
    | { kind: "not_registered" };

  async function resolveDestination(userId: string): Promise<Destination> {
    try {
      const { data: adminRow } = await supabase
        .from("admin_users")
        .select("role, upasabha:upasabhas(slug, status)")
        .eq("user_id", userId)
        .maybeSingle();

      if (adminRow?.role === "state_admin") return { kind: "redirect", path: "/admin/dashboard" };
      if (adminRow?.role === "upa_admin") {
        const upa = adminRow.upasabha as { slug?: string; status?: string } | null;
        if (upa?.status === "rejected") return { kind: "upasabha_rejected" };
        if (upa?.slug) return { kind: "redirect", path: `/upasabha/${upa.slug}/admin/dashboard` };
      }
    } catch {}

    try {
      const { data: family } = await supabase
        .from("families")
        .select("id, status")
        .eq("user_id", userId)
        .maybeSingle();

      if (family) {
        if (family.status === "approved") return { kind: "redirect", path: "/member/dashboard" };
        return { kind: "family_block", status: family.status as "pending" | "rejected" | "suspended" };
      }
    } catch {}

    return { kind: "not_registered" };
  }

  async function afterAuth(userId: string) {
    const result = await resolveDestination(userId);
    if (result.kind === "redirect") {
      router.replace(result.path);
      router.refresh();
      return;
    }
    await supabase.auth.signOut();
    setLoading(false);
    if (result.kind === "upasabha_rejected") setUpasabhaRejected(true);
    else if (result.kind === "family_block") setFamilyBlock(result.status);
    else setNotRegistered(true);
  }

  // ── EMAIL + PASSWORD login ───────────────────────────────────────────
  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    resetMessages();
    const ep = emailSchema.safeParse(email);
    if (!ep.success) { toast.error(ep.error.issues[0]?.message ?? "Invalid email"); return; }
    if (!password) { toast.error("Password is required"); return; }
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email: ep.data, password });
    if (error || !data.user) { setLoading(false); toast.error("Invalid email or password"); return; }
    await afterAuth(data.user.id);
  }

  // ── PHONE OTP — send ─────────────────────────────────────────────────
  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    resetMessages();
    const pp = phoneSchema.safeParse(phone);
    if (!pp.success) { toast.error(pp.error.issues[0]?.message ?? "Invalid phone"); return; }

    setLoading(true);

    // In dev mode: use magic link OTP via email mapped from phone (bypass real SMS)
    if (IS_DEV) {
      const devEmail = `${pp.data}@yss-dev.local`;
      const { error } = await supabase.auth.signInWithOtp({ email: devEmail, options: { shouldCreateUser: true } });
      if (error) { toast.error(error.message); setLoading(false); return; }
      toast.success("Dev mode: OTP sent to Supabase Inbucket (check local email UI)");
      setLoading(false);
      setMode("otp_verify");
      return;
    }

    // Production: real WhatsApp/SMS OTP via phone
    const { error } = await supabase.auth.signInWithOtp({
      phone: `+91${pp.data}`,
    });
    if (error) { toast.error(error.message || "Could not send OTP. Try again."); setLoading(false); return; }
    toast.success("OTP sent to your mobile number");
    setLoading(false);
    setMode("otp_verify");
  }

  // ── PHONE OTP — verify ───────────────────────────────────────────────
  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    resetMessages();
    const op = otpSchema.safeParse(otp);
    if (!op.success) { toast.error(op.error.issues[0]?.message ?? "Invalid OTP"); return; }
    setLoading(true);

    let verifyResult;
    if (IS_DEV) {
      const devEmail = `${phone}@yss-dev.local`;
      verifyResult = await supabase.auth.verifyOtp({ email: devEmail, token: op.data, type: "email" });
    } else {
      verifyResult = await supabase.auth.verifyOtp({ phone: `+91${phone}`, token: op.data, type: "sms" });
    }

    if (verifyResult.error || !verifyResult.data.user) {
      toast.error(verifyResult.error?.message ?? "Invalid or expired OTP");
      setLoading(false);
      return;
    }
    await afterAuth(verifyResult.data.user.id);
  }

  // ── DEV bypass ───────────────────────────────────────────────────────
  async function devBypass() {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/dev-login", { method: "POST" });
      const json = await res.json();
      if (!res.ok) { toast.error(json.error ?? "Dev login failed"); return; }
      toast.success("Dev login — session created.");
      router.replace(json.destination ?? "/member/dashboard");
      router.refresh();
    } catch { toast.error("Dev login request failed."); }
    finally { setLoading(false); }
  }

  return (
    <div className="flex min-h-screen flex-col bg-sabha-50/40">
      <div className="section flex flex-1 items-center justify-center py-12">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-6 flex items-center justify-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sabha-600 text-sm font-bold text-white">YS</span>
            <span className="text-lg font-bold text-gray-900">Yogakshema <span className="text-sabha-700">Sabha</span></span>
          </Link>

          <div className="card space-y-5">
            <div className="text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sabha-100 text-sabha-700">
                <Lock className="h-6 w-6" />
              </span>
              <h1 className="mt-4 text-2xl font-bold text-gray-900">Sign in</h1>
            </div>

            {/* Mode selector */}
            {mode !== "otp_verify" && (
              <div className="flex rounded-xl border border-gray-200 bg-gray-50 p-1 gap-1">
                <button
                  type="button"
                  onClick={() => { setMode("phone"); resetMessages(); }}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors ${mode === "phone" ? "bg-white shadow-sm text-sabha-700" : "text-gray-500 hover:text-gray-700"}`}
                >
                  <Phone className="h-4 w-4" /> OTP Login
                </button>
                <button
                  type="button"
                  onClick={() => { setMode("email"); resetMessages(); }}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors ${mode === "email" ? "bg-white shadow-sm text-sabha-700" : "text-gray-500 hover:text-gray-700"}`}
                >
                  <Mail className="h-4 w-4" /> Email Login
                </button>
              </div>
            )}

            {/* Status messages */}
            {upasabhaRejected && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                <p className="font-semibold">Upasabha registration rejected</p>
                <p className="mt-0.5">This upasabha registration has been rejected. Please contact the state office.</p>
              </div>
            )}
            {notRegistered && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                You are not registered. Contact your upasabha office or <Link href="/auth/register" className="font-semibold underline">register here</Link>.
              </div>
            )}
            {familyBlock === "pending" && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                <p className="font-semibold">Registration pending approval</p>
                <p className="mt-0.5">Your upasabha admin will approve your application shortly.</p>
              </div>
            )}
            {familyBlock === "rejected" && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                <p className="font-semibold">Registration not approved</p>
                <p className="mt-0.5">Please contact your upasabha office for more information.</p>
              </div>
            )}
            {familyBlock === "suspended" && (
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
                <p className="font-semibold">Membership suspended</p>
                <p className="mt-0.5">Please contact your upasabha office.</p>
              </div>
            )}

            {/* EMAIL login form */}
            {mode === "email" && (
              <form onSubmit={handleEmailLogin} className="space-y-4" noValidate>
                <div>
                  <label htmlFor="email" className="label">Email address</label>
                  <input id="email" type="email" autoComplete="email" className="input-field"
                    placeholder="you@example.com" value={email}
                    onChange={(e) => { resetMessages(); setEmail(e.target.value.trim()); }} />
                </div>
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="password" className="label mb-0">Password</label>
                    <button type="button" className="text-xs text-sabha-700 hover:text-sabha-800"
                      onClick={() => toast("Contact your upasabha admin to reset your password.", { icon: "ℹ️" })}>
                      Forgot password?
                    </button>
                  </div>
                  <input id="password" type="password" autoComplete="current-password" className="input-field"
                    placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                  {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Signing in…</> : "Login"}
                </button>
              </form>
            )}

            {/* PHONE OTP — enter phone */}
            {mode === "phone" && (
              <form onSubmit={handleSendOtp} className="space-y-4" noValidate>
                <div>
                  <label htmlFor="phone" className="label">Mobile number</label>
                  <div className="flex">
                    <span className="flex items-center rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 px-3 text-sm text-gray-500">+91</span>
                    <input id="phone" type="tel" inputMode="numeric" maxLength={10} className="input-field rounded-l-none"
                      placeholder="10-digit mobile number" value={phone}
                      onChange={(e) => { resetMessages(); setPhone(e.target.value.replace(/\D/g, "")); }} />
                  </div>
                  {IS_DEV && <p className="mt-1 text-xs text-amber-600">Dev mode: OTP will go to Supabase Inbucket, not real SMS</p>}
                </div>
                <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                  {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Sending OTP…</> : <><ChevronRight className="h-4 w-4" /> Send OTP</>}
                </button>
              </form>
            )}

            {/* OTP verify */}
            {mode === "otp_verify" && (
              <form onSubmit={handleVerifyOtp} className="space-y-4" noValidate>
                <div className="rounded-lg bg-sabha-50 px-4 py-3 text-sm text-sabha-800">
                  OTP sent to <strong>+91 {phone}</strong>
                  {IS_DEV && " (check Supabase Inbucket)"}
                </div>
                <div>
                  <label htmlFor="otp" className="label">Enter 6-digit OTP</label>
                  <input id="otp" type="text" inputMode="numeric" maxLength={6} className="input-field tracking-widest text-center text-lg font-bold"
                    placeholder="••••••" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} />
                </div>
                <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                  {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Verifying…</> : "Verify & Sign in"}
                </button>
                <button type="button" onClick={() => { setMode("phone"); setOtp(""); }} className="w-full text-sm text-gray-500 hover:text-gray-700">
                  ← Change mobile number
                </button>
              </form>
            )}

            {mode !== "otp_verify" && (
              <p className="text-center text-sm text-gray-500">
                New member?{" "}
                <Link href="/auth/register" className="font-medium text-sabha-700 hover:text-sabha-800">Create account</Link>
              </p>
            )}

            {IS_DEV && (
              <div className="border-t border-dashed border-amber-200 pt-4">
                <p className="mb-2 text-center text-xs text-amber-600">
                  Dev — uses <code className="font-mono">DEV_BYPASS_EMAIL</code>, skips auth entirely
                </p>
                <button type="button" disabled={loading} onClick={devBypass}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-amber-300 bg-amber-50 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100 disabled:opacity-50">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                  Dev Bypass Login
                </button>
              </div>
            )}
          </div>

          <p className="mt-6 text-center text-xs text-gray-500">
            One login per family. Use the head of family&apos;s registered mobile or email.
          </p>
        </div>
      </div>
    </div>
  );
}
