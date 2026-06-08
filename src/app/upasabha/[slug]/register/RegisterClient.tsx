"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import FamilyRegistrationForm from "@/components/forms/FamilyRegistrationForm";
import Link from "next/link";

interface Props {
  upasabhaId: string;
  upasabhaName: string;
  slug: string;
}

export default function RegisterClient({ upasabhaId, upasabhaName, slug }: Props) {
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <div className="space-y-4 py-6 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-green-500" />
        <h2 className="text-xl font-bold text-gray-900">Application Submitted!</h2>
        <p className="mx-auto max-w-sm text-sm text-gray-600">
          Your family registration has been submitted to <strong>{upasabhaName}</strong>. The admin will review and
          approve it shortly. You will receive a notification once approved.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link href={`/upasabha/${slug}`} className="btn-secondary text-sm">
            Back to Upasabha
          </Link>
          <Link href="/auth/login" className="btn-primary text-sm">
            Sign in to track status
          </Link>
        </div>
      </div>
    );
  }

  return (
    <FamilyRegistrationForm
      upasabhaId={upasabhaId}
      upasabhaName={upasabhaName}
      onSuccess={() => setDone(true)}
    />
  );
}
