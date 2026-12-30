import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { LogoutButton } from "@/components/LogoutButton";

export async function TopNav() {
  const user = await getCurrentUser();

  return (
    <header className="border-b border-neutral-200">
      <nav className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
        <Link href="/" className="text-lg font-semibold tracking-wide" style={{ fontFamily: "var(--font-song)" }}>
          BBBlog
        </Link>
        <div className="flex items-center gap-5 text-sm text-neutral-600">
          <Link href="/archive" className="hover:text-neutral-900">
            归档
          </Link>
          <Link href="/write" className="hover:text-neutral-900">
            写文章
          </Link>
          {user ? (
            <>
              <span className="text-neutral-900">{user.nickname || user.username || user.phone}</span>
              {user.role === "admin" && (
                <Link href="/admin/articles" className="hover:text-neutral-900">
                  管理
                </Link>
              )}
              <LogoutButton />
            </>
          ) : (
            <Link href="/login" className="hover:text-neutral-900">
              登录
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
