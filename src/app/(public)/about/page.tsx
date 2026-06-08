import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Users, HeartHandshake, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "About",
  description:
    "About the Yogakshema Sabha — the statewide association of Namboodiri families in Kerala and its three-tier community platform.",
};

const TIERS = [
  {
    icon: Building2,
    title: "State portal",
    desc: "The statewide presence of the Sabha, aggregating news, events and opportunities from every upasabha.",
  },
  {
    icon: Users,
    title: "Upasabha portals",
    desc: "Each local upasabha gets its own public page and private admin panel to manage members and content.",
  },
  {
    icon: HeartHandshake,
    title: "Member panel",
    desc: "One login per family. Members access notices, events, jobs and community services in one place.",
  },
];

export default function AboutPage() {
  return (
    <div className="section py-16 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <span className="badge-info">About us</span>
        <h1 className="mt-4 text-4xl font-bold text-gray-900">
          The Yogakshema Sabha
        </h1>
        <p className="mt-5 text-lg text-gray-600">
          The Yogakshema Sabha is the association of Namboodiri families of
          Kerala, working for the welfare, education and unity of the community.
          This platform carries that mission online — connecting families and
          their local upasabhas across all 14 districts of the state.
        </p>

        <div className="mt-8 space-y-4 text-gray-700">
          <p>
            For generations the Sabha has been a voice for community welfare and
            reform. Today, local upasabhas continue that work close to home —
            organising events, supporting students, sharing opportunities and
            keeping families connected.
          </p>
          <p>
            This platform gives every upasabha the tools to run smoothly while
            bringing the whole community together under one statewide umbrella.
          </p>
        </div>
      </div>

      <div className="mx-auto mt-14 max-w-5xl">
        <h2 className="text-center text-2xl font-bold text-gray-900">
          How the platform is organised
        </h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          {TIERS.map((tier) => (
            <div key={tier.title} className="card">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sabha-100 text-sabha-700">
                <tier.icon className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-gray-900">
                {tier.title}
              </h3>
              <p className="mt-2 text-sm text-gray-600">{tier.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-14 max-w-3xl rounded-2xl bg-sabha-50/70 p-8 text-center">
        <h2 className="text-2xl font-bold text-gray-900">
          Is your upasabha online yet?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-gray-600">
          Register your local upasabha to join the statewide network and start
          managing your community digitally.
        </p>
        <Link
          href="/register-upasabha"
          className="btn-primary mt-6 px-6 py-3"
        >
          Register your Upasabha
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
