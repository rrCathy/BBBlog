import type { Metadata } from "next";
import Link from "next/link";
import { TopNav } from "@/components/TopNav";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "BBBlog · 个人博客",
    template: "%s · BBBlog",
  },
  description: "软件工程-敏捷DevOps开发方法大作业 · 个人博客系统",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-white text-neutral-900">
        <TopNav />
        {children}
        <footer className="mt-auto border-t border-neutral-200 py-6 text-center text-xs text-neutral-400">
          BBBlog · 软件工程-敏捷 DevOps 开发方法大作业 ·{" "}
          <Link href="https://github.com/rrCathy/BBBlog" className="hover:text-neutral-600">
            GitHub
          </Link>
        </footer>
      </body>
    </html>
  );
}
