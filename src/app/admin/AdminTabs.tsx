"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin/articles", label: "文章管理" },
  { href: "/admin/comments", label: "评论管理" },
];

export function AdminTabs() {
  const pathname = usePathname();

  return (
    <nav className="mt-4 flex gap-6 border-b border-neutral-200 text-sm">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={`-mb-px border-b-2 pb-2 transition-colors ${
            pathname.startsWith(t.href)
              ? "border-neutral-900 text-neutral-900"
              : "border-transparent text-neutral-400 hover:text-neutral-600"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
