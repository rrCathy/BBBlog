import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AdminTabs } from "@/app/admin/AdminTabs";

export const dynamic = "force-dynamic";

export const metadata = { title: "管理后台" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/");

  return (
    <div className="flex-1">
      <div className="mx-auto w-full max-w-4xl px-4 pt-10">
        <h1 className="text-lg font-semibold tracking-tight" style={{ fontFamily: "var(--font-song)" }}>
          管理后台
        </h1>
        <AdminTabs />
      </div>
      <div className="mx-auto w-full max-w-4xl px-4 pb-12">{children}</div>
    </div>
  );
}
