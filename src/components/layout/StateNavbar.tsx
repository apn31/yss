"use client";

import Image from 'next/image';
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, LogIn, Languages } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";
//import logo from "../../../public/logo.png";
const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/news", label: "News" },
  { href: "/events", label: "Events" },
  { href: "/jobs", label: "Jobs" },
  { href: "/upasabhas", label: "Upasabhas" },
] as const;

export default function StateNavbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { lang, toggle, mlEnabled } = useLanguage();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 border-b border-sabha-100 bg-white/90 backdrop-blur">
      <nav className="section flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
          <Image 
        src="/logo.png"          // <-- Changed extension to .png
        alt="Yogakshema Sabha Logo" 
        width={40}               // Adjust these pixel dimensions to fit your layout
        height={40} 
        priority                 // Keeps loading fast for your sidebar
      />
          <span className="text-lg font-bold text-gray-900">
            Yogakshema <span className="text-sabha-700">Sabha</span>
          </span>
        </Link>

        {/* Desktop links */}
        <div className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive(link.href)
                  ? "bg-sabha-100 text-sabha-800"
                  : "text-gray-600 hover:bg-sabha-50 hover:text-sabha-700",
              )}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {mlEnabled && (
            <button
              type="button"
              onClick={toggle}
              title={lang === "en" ? "Switch to Malayalam" : "Switch to English"}
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-600 hover:border-sabha-300 hover:text-sabha-700 transition"
            >
              <Languages className="h-4 w-4" />
              {lang === "en" ? "മലയാളം" : "English"}
            </button>
          )}
          <Link href="/auth/login" className="btn-secondary">
            <LogIn className="h-4 w-4" />
            Login
          </Link>
          <Link href="/register-upasabha" className="btn-primary">
            Register Upasabha
          </Link>
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-gray-700 hover:bg-sabha-50 md:hidden"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {/* Mobile menu */}
      {open && (
        <div className="border-t border-sabha-100 bg-white md:hidden">
          <div className="section flex flex-col gap-1 py-3">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium",
                  isActive(link.href)
                    ? "bg-sabha-100 text-sabha-800"
                    : "text-gray-700 hover:bg-sabha-50",
                )}
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2">
              <Link
                href="/auth/login"
                onClick={() => setOpen(false)}
                className="btn-secondary w-full"
              >
                <LogIn className="h-4 w-4" />
                Login
              </Link>
              <Link
                href="/register-upasabha"
                onClick={() => setOpen(false)}
                className="btn-primary w-full"
              >
                Register Upasabha
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
