import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase";
import StateNavbar from "@/components/layout/StateNavbar";
import StateFooter from "@/components/layout/StateFooter";
import RegisterClient from "./RegisterClient";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function RegisterPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createServerClient();

  const { data: upa } = await supabase
    .from("upasabhas")
    .select("id, name, district, status")
    .eq("slug", slug)
    .in("status", ["approved", "active"])
    .maybeSingle();

  if (!upa) notFound();

  return (
    <>
      <StateNavbar />
      <main className="section py-12">
        <div className="mx-auto max-w-xl">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-bold text-gray-900">Register with {upa.name}</h1>
            <p className="mt-2 text-sm text-gray-500">
              {upa.district} District · Complete the form to submit your family&apos;s membership application.
            </p>
          </div>

          <div className="card">
            <RegisterClient upasabhaId={upa.id} upasabhaName={upa.name} slug={slug} />
          </div>
        </div>
      </main>
      <StateFooter />
    </>
  );
}
