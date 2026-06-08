"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { z } from "zod";
import { Loader2, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { createBrowserClient } from "@/lib/supabase";
import { emailSchema, phoneSchema, familyRegisterSchema } from "@/lib/validations";

/* ── Step 1 schema ── */
const step1Schema = z
  .object({
    full_name: z.string().trim().min(2, "Full name is required").max(120),
    email: emailSchema,
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirm_password: z.string(),
    phone: phoneSchema.optional().or(z.literal("")),
  })
  .refine((d) => d.password === d.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

/* ── Types ── */
type MemberRow = {
  name: string;
  dob: string;
  gender: "male" | "female" | "other" | "";
  qualification: string;
  profession: string;
  is_head: boolean;
  phone: string;
  email: string;
};

type UpaOption = { id: string; name: string; district: string };

function blankMember(is_head = false): MemberRow {
  return { name: "", dob: "", gender: "", qualification: "", profession: "", is_head, phone: "", email: "" };
}

const STEP_LABELS = ["Account", "Family", "Members", "Review"];

/* ── Helper sub-components ── */
function LogoLink() {
  return (
    <Link href="/" className="mb-8 flex items-center justify-center gap-2">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sabha-600 text-sm font-bold text-white">
        YS
      </span>
      <span className="text-lg font-bold text-gray-900">
        Yogakshema <span className="text-sabha-700">Sabha</span>
      </span>
    </Link>
  );
}

function StepBar({ step }: { step: number }) {
  return (
    <div className="mb-6 flex items-center justify-center gap-1">
      {STEP_LABELS.map((label, i) => {
        const n = i + 1;
        const done = step > n;
        const active = step === n;
        return (
          <div key={n} className="flex items-center gap-1">
            <div className="flex flex-col items-center gap-1">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                  done ? "bg-green-500 text-white" : active ? "bg-sabha-600 text-white" : "bg-gray-200 text-gray-500"
                }`}
              >
                {done ? "✓" : n}
              </div>
              <span className={`text-[10px] ${active ? "font-semibold text-gray-900" : "text-gray-400"}`}>
                {label}
              </span>
            </div>
            {i < STEP_LABELS.length - 1 && (
              <div className={`mb-4 h-px w-10 ${step > n ? "bg-green-400" : "bg-gray-200"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children}
    </div>
  );
}

function ReviewSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">{title}</h3>
      <div className="space-y-2 rounded-xl bg-gray-50 px-4 py-3">{children}</div>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="shrink-0 text-gray-500">{label}</span>
      <span className="text-right font-medium text-gray-900">{value}</span>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   Main page
   ══════════════════════════════════════════════════════════════ */
export default function RegisterPage() {
  const supabase = createBrowserClient();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [upasabhas, setUpasabhas] = useState<UpaOption[]>([]);

  const [acc, setAcc] = useState({
    full_name: "", email: "", password: "", confirm_password: "", phone: "",
  });

  const [fam, setFam] = useState({
    upasabha_id: "", illam_name: "", head_name: "",
    gotra: "", village: "", address: "", pincode: "",
  });

  const [members, setMembers] = useState<MemberRow[]>([blankMember(true)]);

  useEffect(() => {
    supabase
      .from("upasabhas")
      .select("id, name, district")
      .in("status", ["approved", "active"])
      .order("name")
      .then(({ data }) => setUpasabhas(data ?? []));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── Step 1 → 2: create auth user ── */
  async function handleStep1(e: React.FormEvent) {
    e.preventDefault();
    const parsed = step1Schema.safeParse(acc);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    setLoading(false);
    if (error) { toast.error(error.message || "Account creation failed"); return; }
    if (!data.user) { toast.error("Could not create account. Please try again."); return; }

    setUserId(data.user.id);
    setFam((f) => ({ ...f, head_name: parsed.data.full_name }));
    setMembers([{
      ...blankMember(true),
      name: parsed.data.full_name,
      phone: parsed.data.phone ?? "",
      email: parsed.data.email,
    }]);
    setStep(2);
  }

  /* ── Step 2 → 3: validate family ── */
  function handleStep2(e: React.FormEvent) {
    e.preventDefault();
    const parsed = familyRegisterSchema.safeParse(fam);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }
    setStep(3);
  }

  /* ── Step 3 → 4: validate members ── */
  function handleStep3(e: React.FormEvent) {
    e.preventDefault();
    if (!members[0]?.name.trim()) {
      toast.error("Head of family name is required");
      return;
    }
    if (members.some((m) => !m.name.trim())) {
      toast.error("All members must have a name");
      return;
    }
    setFam((f) => ({ ...f, head_name: members[0]!.name.trim() }));
    setStep(4);
  }

  /* ── Step 4: submit ── */
  async function handleSubmit() {
    setLoading(true);
    const res = await fetch("/api/member/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: userId || undefined,
        family: fam,
        members: members.map((m) => ({
          name: m.name,
          dob: m.dob || undefined,
          gender: m.gender || undefined,
          qualification: m.qualification || undefined,
          profession: m.profession || undefined,
          is_head: m.is_head,
          phone: m.phone || undefined,
          email: m.email || undefined,
        })),
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      toast.error((json as { error?: string }).error ?? "Registration failed. Please try again.");
      return;
    }
    setSubmitted(true);
  }

  function updateMember(i: number, field: keyof MemberRow, value: string | boolean) {
    setMembers((prev) => prev.map((m, idx) => (idx === i ? { ...m, [field]: value } : m)));
  }

  /* ── Success screen (Part 3) ── */
  if (submitted) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-sabha-50/40 p-6">
        <div className="w-full max-w-md">
          <div className="card space-y-5 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-green-500" />
            <h1 className="text-2xl font-bold text-gray-900">Registration Submitted!</h1>
            <p className="text-gray-600">
              Your application is pending approval from your upasabha admin.
              You will be notified once approved.
            </p>
            <p className="text-sm text-gray-500">
              You can log in after your application is approved.
            </p>
            <Link href="/auth/login" className="btn-primary inline-flex justify-center">
              Go to Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const selectedUpa = upasabhas.find((u) => u.id === fam.upasabha_id);

  return (
    <div className="min-h-screen bg-sabha-50/40 py-10">
      <div className="section">
        <div className="mx-auto max-w-xl">
          <LogoLink />
          <StepBar step={step} />

          {/* ══ STEP 1 — Account Details ══ */}
          {step === 1 && (
            <div className="card">
              <h2 className="mb-5 text-lg font-bold text-gray-900">Account Details</h2>
              <form onSubmit={handleStep1} className="space-y-4" noValidate>
                <Field label="Full name" id="full_name">
                  <input
                    id="full_name" type="text" className="input-field"
                    placeholder="Your full name" autoComplete="name"
                    value={acc.full_name}
                    onChange={(e) => setAcc((a) => ({ ...a, full_name: e.target.value }))}
                  />
                </Field>
                <Field label="Email address" id="email">
                  <input
                    id="email" type="email" className="input-field"
                    placeholder="you@example.com" autoComplete="email"
                    value={acc.email}
                    onChange={(e) => setAcc((a) => ({ ...a, email: e.target.value.trim() }))}
                  />
                </Field>
                <Field label="Mobile number" id="phone">
                  <input
                    id="phone" type="tel" className="input-field"
                    placeholder="10-digit mobile number" autoComplete="tel"
                    value={acc.phone}
                    onChange={(e) => setAcc((a) => ({ ...a, phone: e.target.value.replace(/\D/g, "") }))}
                  />
                </Field>
                <Field label="Password" id="password">
                  <input
                    id="password" type="password" className="input-field"
                    placeholder="At least 8 characters" autoComplete="new-password"
                    value={acc.password}
                    onChange={(e) => setAcc((a) => ({ ...a, password: e.target.value }))}
                  />
                </Field>
                <Field label="Confirm password" id="confirm_password">
                  <input
                    id="confirm_password" type="password" className="input-field"
                    placeholder="Re-enter your password" autoComplete="new-password"
                    value={acc.confirm_password}
                    onChange={(e) => setAcc((a) => ({ ...a, confirm_password: e.target.value }))}
                  />
                </Field>
                <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                  {loading ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Creating account…</>
                  ) : (
                    "Create Account & Continue"
                  )}
                </button>
              </form>
              <p className="mt-4 text-center text-sm text-gray-500">
                Already registered?{" "}
                <Link href="/auth/login" className="font-medium text-sabha-700 hover:text-sabha-800">
                  Sign in
                </Link>
              </p>
            </div>
          )}

          {/* ══ STEP 2 — Family Details ══ */}
          {step === 2 && (
            <div className="card">
              <h2 className="mb-5 text-lg font-bold text-gray-900">Family Details</h2>
              <form onSubmit={handleStep2} className="space-y-4" noValidate>
                <Field label="Upasabha" id="upasabha_id">
                  <select
                    id="upasabha_id" className="input-field"
                    value={fam.upasabha_id}
                    onChange={(e) => setFam((f) => ({ ...f, upasabha_id: e.target.value }))}
                  >
                    <option value="">Select your upasabha…</option>
                    {upasabhas.map((u) => (
                      <option key={u.id} value={u.id}>{u.name} — {u.district}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Illam name" id="illam_name">
                  <input
                    id="illam_name" type="text" className="input-field"
                    placeholder="Your illam name"
                    value={fam.illam_name}
                    onChange={(e) => setFam((f) => ({ ...f, illam_name: e.target.value }))}
                  />
                </Field>
                <Field label="Gotra" id="gotra">
                  <input
                    id="gotra" type="text" className="input-field"
                    placeholder="e.g. Kashyapa"
                    value={fam.gotra}
                    onChange={(e) => setFam((f) => ({ ...f, gotra: e.target.value }))}
                  />
                </Field>
                <Field label="Village / locality" id="village">
                  <input
                    id="village" type="text" className="input-field"
                    placeholder="Village or locality"
                    value={fam.village}
                    onChange={(e) => setFam((f) => ({ ...f, village: e.target.value }))}
                  />
                </Field>
                <Field label="Full address" id="address">
                  <textarea
                    id="address" className="input-field min-h-[72px]"
                    placeholder="House name, street, city…"
                    value={fam.address}
                    onChange={(e) => setFam((f) => ({ ...f, address: e.target.value }))}
                  />
                </Field>
                <Field label="PIN code" id="pincode">
                  <input
                    id="pincode" type="text" maxLength={6} className="input-field"
                    placeholder="6-digit PIN code"
                    value={fam.pincode}
                    onChange={(e) => setFam((f) => ({ ...f, pincode: e.target.value.replace(/\D/g, "") }))}
                  />
                </Field>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(1)} className="btn-secondary flex-1 py-3">
                    ← Back
                  </button>
                  <button type="submit" className="btn-primary flex-1 py-3">
                    Continue →
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ══ STEP 3 — Family Members ══ */}
          {step === 3 && (
            <div className="card">
              <h2 className="mb-5 text-lg font-bold text-gray-900">Family Members</h2>
              <form onSubmit={handleStep3} className="space-y-5" noValidate>
                {members.map((m, i) => (
                  <div key={i} className="rounded-xl border border-gray-200 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-sm font-semibold text-gray-700">
                        {m.is_head ? "Head of Family" : `Member ${i + 1}`}
                      </span>
                      {!m.is_head && (
                        <button
                          type="button"
                          onClick={() => setMembers((prev) => prev.filter((_, idx) => idx !== i))}
                          className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      )}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className="label">Name</label>
                        <input
                          type="text" className="input-field"
                          placeholder="Full name"
                          readOnly={m.is_head}
                          value={m.name}
                          onChange={(e) => updateMember(i, "name", e.target.value)}
                        />
                        {m.is_head && (
                          <p className="mt-1 text-xs text-gray-400">Pre-filled from account details</p>
                        )}
                      </div>
                      <div>
                        <label className="label">Date of Birth</label>
                        <input
                          type="date" className="input-field"
                          value={m.dob}
                          onChange={(e) => updateMember(i, "dob", e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="label">Gender</label>
                        <select
                          className="input-field"
                          value={m.gender}
                          onChange={(e) => updateMember(i, "gender", e.target.value as MemberRow["gender"])}
                        >
                          <option value="">Select…</option>
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="label">Qualification</label>
                        <input
                          type="text" className="input-field"
                          placeholder="e.g. B.Tech, MA"
                          value={m.qualification}
                          onChange={(e) => updateMember(i, "qualification", e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="label">Profession</label>
                        <input
                          type="text" className="input-field"
                          placeholder="e.g. Engineer"
                          value={m.profession}
                          onChange={(e) => updateMember(i, "profession", e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setMembers((prev) => [...prev, blankMember(false)])}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-sabha-300 py-3 text-sm font-medium text-sabha-700 hover:bg-sabha-50"
                >
                  <Plus className="h-4 w-4" /> Add Family Member
                </button>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(2)} className="btn-secondary flex-1 py-3">
                    ← Back
                  </button>
                  <button type="submit" className="btn-primary flex-1 py-3">
                    Review →
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ══ STEP 4 — Review & Submit ══ */}
          {step === 4 && (
            <div className="card space-y-5">
              <h2 className="text-lg font-bold text-gray-900">Review & Submit</h2>

              <ReviewSection title="Account Details">
                <ReviewRow label="Name" value={acc.full_name} />
                <ReviewRow label="Email" value={acc.email} />
                {acc.phone && <ReviewRow label="Mobile" value={acc.phone} />}
              </ReviewSection>

              <ReviewSection title="Family Details">
                <ReviewRow
                  label="Upasabha"
                  value={selectedUpa ? `${selectedUpa.name} — ${selectedUpa.district}` : fam.upasabha_id}
                />
                <ReviewRow label="Illam" value={fam.illam_name} />
                <ReviewRow label="Gotra" value={fam.gotra} />
                <ReviewRow label="Village" value={fam.village} />
                <ReviewRow label="Address" value={fam.address} />
                <ReviewRow label="PIN" value={fam.pincode} />
              </ReviewSection>

              <ReviewSection title={`Members (${members.length})`}>
                {members.map((m, i) => (
                  <div key={i} className="border-b border-gray-100 pb-2 last:border-0">
                    <p className="text-sm font-medium text-gray-900">
                      {m.name}
                      {m.is_head && (
                        <span className="ml-2 rounded bg-sabha-100 px-1.5 py-0.5 text-[10px] font-bold text-sabha-700">
                          HEAD
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-gray-500">
                      {[m.gender, m.dob, m.qualification, m.profession].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                ))}
              </ReviewSection>

              <div className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
                Your application will be reviewed by the upasabha admin and approved shortly.
              </div>

              <div className="flex gap-3">
                <button type="button" onClick={() => setStep(3)} className="btn-secondary flex-1 py-3">
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={loading}
                  className="btn-primary flex-1 py-3"
                >
                  {loading ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Submitting…</>
                  ) : (
                    "Submit Registration"
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
