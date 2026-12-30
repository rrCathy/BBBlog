import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { WriteClient } from "@/app/write/WriteClient";

export const dynamic = "force-dynamic";

export const metadata = { title: "写文章" };

export default async function WritePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <WriteClient />;
}
