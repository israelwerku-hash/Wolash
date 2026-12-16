"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Heart, ShoppingBag } from "lucide-react";

const TABS = [
  { href: "/home", label: "Pet Home", icon: Heart },
  { href: "/study", label: "3-Min Study", icon: BookOpen },
  { href: "/shop", label: "Shop & Rewards", icon: ShoppingBag },
] as const;

export function BottomNav({ studyBadge = false }: { studyBadge?: boolean }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary navigation"
      className="sticky bottom-0 z-30 mt-auto border-t border-[#E6DACB] bg-[#FFFDF9]/95 backdrop-blur px-4 py-2.5 sm:rounded-b-[31px]"
    >
      <div className="grid grid-cols-3 gap-2">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`relative flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-xs font-semibold transition ${
                active
                  ? "bg-[#4F7A5B]/12 text-[#3B6246]"
                  : "text-[#7A7065] hover:bg-[#F5EDE2]"
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
              <span>{label}</span>
              {href === "/study" && studyBadge && !active && (
                <span className="absolute top-1.5 right-6 h-2 w-2 rounded-full bg-[#E8A838]" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
