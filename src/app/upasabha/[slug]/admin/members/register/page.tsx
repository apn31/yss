"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Copy, CheckCheck, Phone, Mail, Key } from "lucide-react";
import FamilyRegistrationForm from "@/components/forms/FamilyRegistrationForm";
import { createBrowserClient } from "@/lib/supabase";

interface LoginCredentials {
  email: string;
  password: string;
  phone: string;
}

export default function AdminRegisterMemberPage() {
  const { slug } = useParams<{ slug: string }>();
  const supabase = createBrowserClient();

  const [upasabhaId, setUpasabhaId] = useState<string | null>(null);
  const [upasabhaName, setUpasabhaName] = useState<string>("");
  const [done, setDone] = useState(false);
  const [familyId, setFamilyId] = useState<string>("");
  const [credentials, setCredentials] = useState<LoginCredentials | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("admin_users")
        .select("upasabha:upasabhas(id, name)")
        .eq("user_id", user.id)
        .single();
      const upa = (data?.upasabha as unknown) as { id: string; name: string } | null;
      if (upa) { setUpasabhaId(upa.id); setUpasabhaName(upa.name); }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSuccess(id: string, creds?: LoginCredentials) {
    setFamilyId(id);
    setCredentials(creds ?? null);
    setDone(true);
  }

  function copyCredentials() {
    if (!credentials) return;
    const text = `Yogakshema Sabha Login\nEmail: ${credentials.email}\nPassword: ${credentials.password}\nMobile (OTP): +91${credentials.phone}`;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }

  if (done) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="text-center mb-6">
            <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-green-500" />
            <h2 className="text-xl font-bold text-gray-900">Family Registered &amp; Approved</h2>
            <p className="mt-1 text-sm text-gray-500">Login account created automatically.</p>
          </div>

          {credentials && (
            <div className="card space-y-4 mb-6">
              <h3 className="font-semibold text-gray-900">Family Login Credentials</h3>
              <p className="text-xs text-gray-500">Share these with the head of family. They can log in immediately.</p>

              <div className="space-y-2 rounded-xl bg-gray-50 p-4 font-mono text-sm">
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-sabha-500" />
                  <span className="text-gray-500 text-xs w-16">OTP:</span>
                  <span className="font-semibold">+91 {credentials.phone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-sabha-500" />
                  <span className="text-gray-500 text-xs w-16">Email:</span>
                  <span className="font-semibold break-all">{credentials.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Key className="h-3.5 w-3.5 shrink-0 text-sabha-500" />
                  <span className="text-gray-500 text-xs w-16">Password:</span>
                  <span className="font-semibold">{credentials.password}</span>
                </div>
              </div>

              <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
                Password format: <strong>HeadName@PhoneNumber</strong> — family can change it after first login.
              </p>

              <button onClick={copyCredentials} className="btn-secondary w-full gap-2">
                {copied ? <><CheckCheck className="h-4 w-4 text-green-500" /> Copied!</> : <><Copy className="h-4 w-4" /> Copy credentials</>}
              </button>
            </div>
          )}

          <div className="flex gap-3">
            <Link href={`/upasabha/${slug}/admin/members/${familyId}`} className="btn-secondary flex-1 text-center">
              View Family
            </Link>
            <button onClick={() => { setDone(false); setFamilyId(""); setCredentials(null); }} className="btn-primary flex-1">
              Register Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!upasabhaId) {
    return <div className="flex h-64 items-center justify-center text-sm text-gray-400">Loading…</div>;
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <Link href={`/upasabha/${slug}/admin/members`} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
          <ArrowLeft className="h-4 w-4" /> Members
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-700">Register Family</span>
      </div>
      <div className="mx-auto max-w-xl">
        <div className="mb-4 rounded-lg border border-sabha-200 bg-sabha-50 px-4 py-3 text-sm text-sabha-800">
          <strong>Admin registration:</strong> Family is auto-approved and a login account is created immediately.
          Head member&apos;s phone number is required for login.
        </div>
        <h1 className="mb-6 text-2xl font-bold text-gray-900">Register New Family</h1>
        <div className="card">
          <FamilyRegistrationForm
            upasabhaId={upasabhaId}
            upasabhaName={upasabhaName}
            onSuccess={handleSuccess}
            adminMode={true}
          />
        </div>
      </div>
    </div>
  );
}
