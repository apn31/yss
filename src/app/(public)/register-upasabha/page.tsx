"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { CheckCircle2, Loader2 } from "lucide-react";
import {
  upasabhaRegisterSchema,
  type UpasabhaRegisterInput,
} from "@/lib/validations";
import { DISTRICTS } from "@/types";

export default function RegisterUpasabhaPage() {
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UpasabhaRegisterInput>({
    resolver: zodResolver(upasabhaRegisterSchema),
    defaultValues: {
      name: "",
      name_ml: "",
      president_name: "",
      phone: "",
      email: "",
      office_address: "",
      admin_email: "",
      admin_password: "",
      confirm_password: "",
    },
  });

  const onSubmit = async (values: UpasabhaRegisterInput) => {
    try {
      const res = await fetch("/api/upasabha/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Registration failed. Please try again.");
        return;
      }
      setSubmitted(true);
      reset();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      toast.error("Network error — please try again.");
    }
  };

  if (submitted) {
    return (
      <div className="section flex min-h-[60vh] items-center justify-center py-16">
        <div className="card max-w-lg text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
          <h1 className="mt-4 text-2xl font-bold text-gray-900">
            Registration received
          </h1>
          <p className="mt-3 text-gray-600">
            Thank you. Your upasabha registration is pending review by the state
            administration. Once approved, the admin login credentials you set
            will be activated and you can sign in at{" "}
            <strong>/auth/login</strong>.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/" className="btn-secondary">
              Back to home
            </Link>
            <button
              type="button"
              className="btn-primary"
              onClick={() => setSubmitted(false)}
            >
              Register another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section py-16 sm:py-20">
      <div className="mx-auto max-w-2xl">
        <header className="mb-8">
          <span className="badge-info">Get started</span>
          <h1 className="mt-4 text-4xl font-bold text-gray-900">
            Register your Upasabha
          </h1>
          <p className="mt-3 text-gray-600">
            Submit your local upasabha&apos;s details. After review by the state
            administration, your upasabha will go live with its own public page
            and admin panel.
          </p>
        </header>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="card space-y-5"
          noValidate
        >
          {/* ── Upasabha details ── */}
          <h2 className="text-base font-semibold text-gray-900">
            Upasabha details
          </h2>

          <div>
            <label htmlFor="name" className="label">
              Upasabha name <span className="text-red-500">*</span>
            </label>
            <input
              id="name"
              type="text"
              className="input-field"
              placeholder="e.g. Tirur Yogakshema Upasabha"
              {...register("name")}
            />
            {errors.name && (
              <p className="field-error">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="name_ml" className="label">
              Name in Malayalam (optional)
            </label>
            <input
              id="name_ml"
              type="text"
              className="input-field"
              placeholder="മലയാളത്തിൽ പേര്"
              {...register("name_ml")}
            />
            {errors.name_ml && (
              <p className="field-error">{errors.name_ml.message}</p>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="district" className="label">
                District <span className="text-red-500">*</span>
              </label>
              <select
                id="district"
                className="input-field"
                defaultValue=""
                {...register("district")}
              >
                <option value="" disabled>
                  Select a district
                </option>
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              {errors.district && (
                <p className="field-error">{errors.district.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="phone" className="label">
                Contact phone <span className="text-red-500">*</span>
              </label>
              <input
                id="phone"
                type="tel"
                inputMode="numeric"
                className="input-field"
                placeholder="10-digit mobile number"
                {...register("phone")}
              />
              {errors.phone && (
                <p className="field-error">{errors.phone.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="president_name" className="label">
                President name <span className="text-red-500">*</span>
              </label>
              <input
                id="president_name"
                type="text"
                className="input-field"
                placeholder="Full name"
                {...register("president_name")}
              />
              {errors.president_name && (
                <p className="field-error">{errors.president_name.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="label">
                Contact email (optional)
              </label>
              <input
                id="email"
                type="email"
                className="input-field"
                placeholder="name@example.com"
                {...register("email")}
              />
              {errors.email && (
                <p className="field-error">{errors.email.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="office_address" className="label">
              Office address (optional)
            </label>
            <textarea
              id="office_address"
              rows={3}
              className="input-field"
              placeholder="Registered office / correspondence address"
              {...register("office_address")}
            />
            {errors.office_address && (
              <p className="field-error">{errors.office_address.message}</p>
            )}
          </div>

          {/* ── Admin login credentials ── */}
          <div className="border-t border-gray-100 pt-5">
            <h2 className="mb-1 text-base font-semibold text-gray-900">
              Admin portal login credentials
            </h2>
            <p className="mb-4 text-sm text-gray-500">
              Choose the email and password the upasabha secretary will use to
              log into the admin panel. This is <strong>separate</strong> from
              the upasabha&apos;s public contact email above — it is not shown
              to members and is only used to access the admin panel.
              These credentials will be activated once the state administration
              approves your registration.
            </p>

            <div className="space-y-4">
              <div>
                <label htmlFor="admin_email" className="label">
                  Admin portal login email <span className="text-red-500">*</span>
                </label>
                <input
                  id="admin_email"
                  type="email"
                  autoComplete="off"
                  className="input-field"
                  placeholder="secretary@yourupasabha.com"
                  {...register("admin_email")}
                />
                <p className="mt-1 text-xs text-gray-400">
                  This email is used to log into the Yogakshema Sabha admin panel only. Not displayed publicly.
                </p>
                {errors.admin_email && (
                  <p className="field-error">{errors.admin_email.message}</p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="admin_password" className="label">
                    Admin password <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="admin_password"
                    type="password"
                    autoComplete="new-password"
                    className="input-field"
                    placeholder="At least 8 characters"
                    {...register("admin_password")}
                  />
                  {errors.admin_password && (
                    <p className="field-error">
                      {errors.admin_password.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="confirm_password" className="label">
                    Confirm password <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="confirm_password"
                    type="password"
                    autoComplete="new-password"
                    className="input-field"
                    placeholder="Re-enter password"
                    {...register("confirm_password")}
                  />
                  {errors.confirm_password && (
                    <p className="field-error">
                      {errors.confirm_password.message}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary w-full py-3"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Submitting…
              </>
            ) : (
              "Submit registration"
            )}
          </button>

          <p className="text-center text-xs text-gray-500">
            By registering you confirm the details are accurate. Approval is
            granted by the state administration.
          </p>
        </form>
      </div>
    </div>
  );
}
