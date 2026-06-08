"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Loader2, Plus, Trash2, ChevronRight, ChevronLeft, CheckCircle2 } from "lucide-react";
import { familyRegisterSchema, memberSchema } from "@/lib/validations";
import { cn } from "@/lib/utils";

type FamilyData = z.infer<typeof familyRegisterSchema>;
type MemberData = z.infer<typeof memberSchema>;

interface LoginCredentials {
  email: string;
  password: string;
  phone: string;
}

interface Props {
  upasabhaId: string;
  upasabhaName: string;
  onSuccess: (familyId: string, credentials?: LoginCredentials) => void;
  adminMode?: boolean;
}

const STEPS = ["Family Details", "Head of Family", "Other Members", "Preferences & Review"] as const;

export default function FamilyRegistrationForm({ upasabhaId, upasabhaName, onSuccess, adminMode = false }: Props) {
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [familyData, setFamilyData] = useState<FamilyData | null>(null);
  const [headMember, setHeadMember] = useState<MemberData | null>(null);
  const [additionalMembers, setAdditionalMembers] = useState<MemberData[]>([]);
  const [prefs, setPrefs] = useState({ marriage_portal_opted_in: false, job_board_opted_in: false });

  const familyForm = useForm<FamilyData>({
    resolver: zodResolver(familyRegisterSchema),
    defaultValues: familyData ?? { upasabha_id: upasabhaId, marriage_portal_opted_in: false, job_board_opted_in: false },
  });

  function submitFamily(data: FamilyData) {
    setFamilyData(data);
    setStep(1);
  }

  const headForm = useForm<MemberData>({
    resolver: zodResolver(memberSchema),
    defaultValues: headMember ?? { is_head: true, whatsapp_opted_in: true },
  });

  function submitHead(data: MemberData) {
    setHeadMember({ ...data, is_head: true });
    setStep(2);
  }

  const addMemberForm = useForm<MemberData>({
    resolver: zodResolver(memberSchema),
    defaultValues: { is_head: false, whatsapp_opted_in: true },
  });

  function addMember(data: MemberData) {
    setAdditionalMembers((prev) => [...prev, { ...data, is_head: false }]);
    addMemberForm.reset({ is_head: false, whatsapp_opted_in: true });
  }

  function removeMember(idx: number) {
    setAdditionalMembers((prev) => prev.filter((_, i) => i !== idx));
  }

  async function submitAll() {
    if (!familyData || !headMember) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/member/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          family: { ...familyData, ...prefs },
          members: [headMember, ...additionalMembers],
          admin_mode: adminMode,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error?.message ?? json.error ?? "Registration failed");
        return;
      }
      onSuccess(json.family_id, json.login_credentials ?? undefined);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Step indicator */}
      <div className="flex items-center gap-1">
        {STEPS.map((label, i) => (
          <div key={label} className="flex flex-1 items-center gap-1">
            <div className="flex flex-col items-center">
              <div className={cn(
                "flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold",
                i < step ? "bg-sabha-600 text-white" : i === step ? "border-2 border-sabha-600 text-sabha-700" : "border-2 border-gray-200 text-gray-400",
              )}>
                {i < step ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
              </div>
              <span className={cn("mt-1 hidden text-[10px] sm:block", i === step ? "font-semibold text-sabha-700" : "text-gray-400")}>
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={cn("mb-3 h-0.5 flex-1", i < step ? "bg-sabha-500" : "bg-gray-200")} />
            )}
          </div>
        ))}
      </div>

      {/* Step 0: Family details */}
      {step === 0 && (
        <form onSubmit={familyForm.handleSubmit(submitFamily)} className="space-y-4">
          <input type="hidden" {...familyForm.register("upasabha_id")} value={upasabhaId} />
          <div className="rounded-lg bg-sabha-50 px-4 py-2 text-sm text-sabha-800">
            Registering with: <span className="font-semibold">{upasabhaName}</span>
          </div>
          <FormField label="Illam Name" error={familyForm.formState.errors.illam_name?.message} required>
            <input className="input-field" {...familyForm.register("illam_name")} placeholder="e.g. Mannathu Illam" />
          </FormField>
          <FormField label="Head of Family Name" error={familyForm.formState.errors.head_name?.message} required>
            <input className="input-field" {...familyForm.register("head_name")} placeholder="Full name" />
          </FormField>
          <FormField label="Gotra" error={familyForm.formState.errors.gotra?.message} required>
            <input className="input-field" {...familyForm.register("gotra")} placeholder="e.g. Vasishtha" />
          </FormField>
          <FormField label="Village / Town" error={familyForm.formState.errors.village?.message} required>
            <input className="input-field" {...familyForm.register("village")} placeholder="Village or town name" />
          </FormField>
          <FormField label="Full Address" error={familyForm.formState.errors.address?.message} required>
            <textarea className="input-field min-h-20 resize-none" {...familyForm.register("address")} placeholder="House no., street, locality" />
          </FormField>
          <FormField label="PIN Code" error={familyForm.formState.errors.pincode?.message} required>
            <input className="input-field" {...familyForm.register("pincode")} placeholder="6-digit PIN" maxLength={6} inputMode="numeric" />
          </FormField>
          <button type="submit" className="btn-primary w-full py-3">
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </form>
      )}

      {/* Step 1: Head member */}
      {step === 1 && (
        <form onSubmit={headForm.handleSubmit(submitHead)} className="space-y-4">
          <p className="text-sm text-gray-600">Enter details for the head of the family (required).</p>
          <MemberFields form={headForm} />
          <div className="flex gap-3">
            <button type="button" onClick={() => setStep(0)} className="btn-secondary flex-1 py-3">
              <ChevronLeft className="h-4 w-4" /> Back
            </button>
            <button type="submit" className="btn-primary flex-1 py-3">
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}

      {/* Step 2: Additional members */}
      {step === 2 && (
        <div className="space-y-5">
          <p className="text-sm text-gray-600">Add other family members (optional).</p>
          {additionalMembers.length > 0 && (
            <ul className="space-y-2">
              {additionalMembers.map((m, i) => (
                <li key={i} className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm">
                  <span>{m.name} {m.gender ? `(${m.gender})` : ""}</span>
                  <button onClick={() => removeMember(i)} className="text-red-500 hover:text-red-700">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <details className="rounded-lg border border-gray-200">
            <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-sm font-medium text-sabha-700">
              <Plus className="h-4 w-4" /> Add a family member
            </summary>
            <form onSubmit={addMemberForm.handleSubmit(addMember)} className="space-y-4 border-t border-gray-200 p-4">
              <MemberFields form={addMemberForm} />
              <button type="submit" className="btn-secondary w-full py-2.5 text-sm">Add member</button>
            </form>
          </details>
          <div className="flex gap-3">
            <button onClick={() => setStep(1)} className="btn-secondary flex-1 py-3">
              <ChevronLeft className="h-4 w-4" /> Back
            </button>
            <button onClick={() => setStep(3)} className="btn-primary flex-1 py-3">
              Review <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Review & submit */}
      {step === 3 && familyData && headMember && (
        <div className="space-y-5">
          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">Family</h3>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-lg border border-gray-200 p-4 text-sm">
              <ReviewRow label="Illam" value={familyData.illam_name} />
              <ReviewRow label="Head" value={familyData.head_name} />
              <ReviewRow label="Gotra" value={familyData.gotra} />
              <ReviewRow label="Village" value={familyData.village} />
              <ReviewRow label="Pincode" value={familyData.pincode} />
              <ReviewRow label="Upasabha" value={upasabhaName} />
            </dl>
          </section>
          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">
              Members ({1 + additionalMembers.length})
            </h3>
            <ul className="space-y-2">
              {[headMember, ...additionalMembers].map((m, i) => (
                <li key={i} className="rounded-lg border border-gray-200 p-3 text-sm">
                  <p className="font-medium">{m.name} {i === 0 && <span className="ml-1 text-xs text-sabha-600">(Head)</span>}</p>
                  <p className="text-gray-500">{m.gender} {m.dob ? `· DOB ${m.dob}` : ""} {m.profession ? `· ${m.profession}` : ""}</p>
                </li>
              ))}
            </ul>
          </section>
          {/* REQ 8: Opt-in preferences */}
          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">Your Preferences</h3>
            <div className="space-y-3 rounded-lg border border-gray-200 p-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-gray-300 text-sabha-600"
                  checked={prefs.marriage_portal_opted_in}
                  onChange={e => setPrefs(p => ({ ...p, marriage_portal_opted_in: e.target.checked }))} />
                <div>
                  <p className="text-sm font-medium text-gray-800">Marriage Portal</p>
                  <p className="text-xs text-gray-500 mt-0.5">Allow your family to appear in and browse the marriage listings visible to all members statewide.</p>
                </div>
              </label>
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-gray-300 text-sabha-600"
                  checked={prefs.job_board_opted_in}
                  onChange={e => setPrefs(p => ({ ...p, job_board_opted_in: e.target.checked }))} />
                <div>
                  <p className="text-sm font-medium text-gray-800">Job Board</p>
                  <p className="text-xs text-gray-500 mt-0.5">See job listings from upasabhas matched to your qualifications.</p>
                </div>
              </label>
            </div>
            <p className="mt-2 text-xs text-gray-400">You can change these preferences any time from your profile.</p>
          </section>

          {adminMode ? (
            <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
              This family will be <strong>automatically approved</strong> since you are registering as admin.
            </div>
          ) : (
            <p className="text-xs text-gray-500">Your application will be reviewed by the upasabha admin.</p>
          )}
          <div className="flex gap-3">
            <button onClick={() => setStep(2)} className="btn-secondary flex-1 py-3">
              <ChevronLeft className="h-4 w-4" /> Back
            </button>
            <button onClick={submitAll} disabled={submitting} className="btn-primary flex-1 py-3">
              {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Submitting…</> : adminMode ? "Register & Approve" : "Submit Application"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function FormField({ label, error, required, children }: { label: string; error?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label} {required && <span className="text-red-500">*</span>}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (<><dt className="text-gray-500">{label}</dt><dd className="font-medium">{value}</dd></>);
}

function MemberFields({ form }: { form: ReturnType<typeof useForm<MemberData>> }) {
  const { register, formState: { errors } } = form;
  return (
    <>
      <FormField label="Full Name" error={errors.name?.message} required>
        <input className="input-field" {...register("name")} placeholder="Full name" />
      </FormField>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Date of Birth" error={errors.dob?.message}>
          <input type="date" className="input-field" {...register("dob")} />
        </FormField>
        <FormField label="Gender" error={errors.gender?.message}>
          <select className="input-field" {...register("gender")}>
            <option value="">Select</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </FormField>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Phone" error={errors.phone?.message}>
          <input className="input-field" {...register("phone")} placeholder="10 digits" inputMode="numeric" maxLength={10} />
        </FormField>
        <FormField label="Email" error={errors.email?.message}>
          <input type="email" className="input-field" {...register("email")} placeholder="optional" />
        </FormField>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Qualification" error={errors.qualification?.message}>
          <input className="input-field" {...register("qualification")} placeholder="Highest qualification" />
        </FormField>
        <FormField label="Profession" error={errors.profession?.message}>
          <input className="input-field" {...register("profession")} placeholder="Occupation" />
        </FormField>
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" className="h-4 w-4 rounded border-gray-300 text-sabha-600" {...register("whatsapp_opted_in")} />
        <span>Receive WhatsApp notifications</span>
      </label>
    </>
  );
}
