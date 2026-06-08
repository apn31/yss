"use client";

import Image from 'next/image';
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  User,
  Bell,
  CalendarDays,
  Briefcase,
  Heart,
  BookUser,
  Menu,
  X,
  LogOut,
  Images,
} from "lucide-react";
import { createBrowserClient } from "@/lib/supabase";
// import logo from "@/public/logo.png";

interface Props {
  familyName: string;
}

export default function MemberSidebar({ familyName }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createBrowserClient();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { href: "/member/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/member/profile", label: "Family Profile", icon: User },
    { href: "/member/notices", label: "Notices", icon: Bell },
    { href: "/member/events", label: "Events", icon: CalendarDays },
    { href: "/member/jobs", label: "Job Board", icon: Briefcase },
    { href: "/member/marriage", label: "Marriage", icon: Heart },
    { href: "/member/poojari", label: "Poojari", icon: BookUser },
    { href: "/member/gallery", label: "Gallery", icon: Images },
  ];

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/auth/login");
  }

  const Nav = () => (
    <nav className="flex flex-1 flex-col gap-1">
      {links.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              active
                ? "bg-sabha-100 text-sabha-800"
                : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );

  const SidebarContent = () => (
    <div className="flex h-full flex-col gap-4 p-4">
      <div className="flex items-center gap-2 border-b border-gray-200 pb-4">
        <Image 
          src="/logo.png"          // <-- Changed extension to .png
          alt="Yogakshema Sabha Logo" 
          width={40}               // Adjust these pixel dimensions to fit your layout
          height={40} 
          priority                 // Keeps loading fast for your sidebar
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-gray-900">{familyName}</p>
          <p className="text-xs text-gray-500">Member Portal</p>
        </div>
      </div>

      <Nav />

      <div className="border-t border-gray-200 pt-4">
        <button
          onClick={signOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto border-r border-gray-200 bg-white">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-3 lg:hidden">
        <button
          onClick={() => setMobileOpen(true)}
          className="rounded-lg p-1.5 text-gray-600 hover:bg-gray-100"
        >
          <Menu className="h-5 w-5" />
        </button>
        <span className="text-sm font-semibold text-gray-900">{familyName}</span>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-50 h-full w-72 overflow-y-auto bg-white">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1 text-gray-500 hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}
    </>
  );
}
