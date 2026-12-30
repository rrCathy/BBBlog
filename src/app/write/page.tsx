import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { canViewDraft, getArticle, getArticleTags } from "@/lib/data";
import { WriteClient } from "@/app/write/WriteClient";

export const dynamic = "force-dynamic";

export const metadata = { title: "写文章" };

export default async function WritePage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { edit: editParam } = await searchParams;
  let initial: { id: number; title: string; html: string; tags: string[] } | undefined;
  const editId = Number(editParam);
  if (editParam && Number.isInteger(editId)) {
    const article = getArticle(editId);
    const canEdit =
      article && (article.authorId === user.id || user.role === "admin") && canViewDraft(article, user);
    if (canEdit && article) {
      initial = {
        id: article.id,
        title: article.title,
        html: article.contentHtml,
        tags: getArticleTags(article.id),
      };
    }
  }

  return <WriteClient initial={initial} />;
}
