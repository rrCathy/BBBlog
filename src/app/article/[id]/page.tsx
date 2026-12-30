import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { canViewDraft, getArticle } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const article = getArticle(Number(id));
  return { title: article?.title ?? "文章" };
}

export default async function ArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: idParam } = await params;
  const id = Number(idParam);
  if (!Number.isInteger(id)) notFound();

  const article = getArticle(id);
  if (!article) notFound();

  const user = await getCurrentUser();
  if (!canViewDraft(article, user)) notFound();

  return (
    <article className="mx-auto w-full max-w-2xl flex-1 px-4 py-12">
      <h1 className="text-3xl font-semibold leading-snug tracking-tight" style={{ fontFamily: "var(--font-song)" }}>
        {article.title}
      </h1>
      <p className="mt-4 text-sm text-neutral-400">
        {article.authorNickname}
        <span className="mx-1.5">·</span>
        {article.createdAt.slice(0, 10)}
        {article.status === "draft" && (
          <>
            <span className="mx-1.5">·</span>
            <span className="text-neutral-900">草稿</span>
          </>
        )}
      </p>
      <hr className="my-8 border-neutral-100" />
      <div className="prose-post" dangerouslySetInnerHTML={{ __html: article.contentHtml }} />
    </article>
  );
}
