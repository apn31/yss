import Link from "next/link";

const EXPLORE = [
  { href: "/about", label: "About the Sabha" },
  { href: "/news", label: "News" },
  { href: "/events", label: "Events" },
  { href: "/jobs", label: "Jobs" },
];

const COMMUNITY = [
  { href: "/upasabhas", label: "Upasabha Directory" },
  { href: "/register-upasabha", label: "Register an Upasabha" },
  { href: "/auth/login", label: "Member Login" },
];

export default function StateFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-sabha-100 bg-white">
      <div className="section grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-1">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sabha-600 text-sm font-bold text-white">
              YS
            </span>
            <span className="text-lg font-bold text-gray-900">
              Yogakshema <span className="text-sabha-700">Sabha</span>
            </span>
          </div>
          <p className="mt-4 max-w-xs text-sm text-gray-600">
            The statewide association of Namboodiri families, uniting local
            upasabhas across all 14 districts of Kerala.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-gray-900">Explore</h4>
          <ul className="mt-4 space-y-2">
            {EXPLORE.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-gray-600 hover:text-sabha-700"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-gray-900">Community</h4>
          <ul className="mt-4 space-y-2">
            {COMMUNITY.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-gray-600 hover:text-sabha-700"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-gray-900">Contact</h4>
          <ul className="mt-4 space-y-2 text-sm text-gray-600">
            <li>Yogakshema Sabha, Kerala</li>
            <li>yogakshemasabha.co.in</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-sabha-100">
        <div className="section flex flex-col items-center justify-between gap-2 py-6 text-xs text-gray-500 sm:flex-row">
          <p>© {year} Yogakshema Sabha. All rights reserved.</p>
          <p>Serving Namboodiri families across Kerala.</p>
        </div>
      </div>
    </footer>
  );
}
