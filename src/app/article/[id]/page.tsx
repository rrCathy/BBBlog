import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { canViewDraft, getArticle, listArticleComments } from "@/lib/data";
import { CommentForm } from "@/components/CommentForm";
import { CommentList } from "@/components/CommentList";
import { ArticleActions } from "@/components/ArticleActions";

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

  const canManage = !!user && (user.id === article.authorId || user.role === "admin");
  const viewer = user ? { id: user.id, role: user.role } : null;
  const comments = article.status === "published" ? listArticleComments(article.id, viewer) : [];
  const approvedCount = comments.filter((c) => c.status === "approved").length;

  return (
    <article className="mx-auto w-full max-w-2xl flex-1 px-4 py-12">
      <h1 className="text-3xl font-semibold leading-snug tracking-tight" style={{ fontFamily: "var(--font-song)" }}>
        {article.title}
      </h1>
      <p className="mt-4 flex items-center text-sm text-neutral-400">
        <span>
          {article.authorNickname}
          <span className="mx-1.5">·</span>
          {article.createdAt.slice(0, 10)}
          {article.status === "draft" && (
            <>
              <span className="mx-1.5">·</span>
              <span className="text-neutral-900">草稿</span>
            </>
          )}
        </span>
        {canManage && <ArticleActions id={article.id} />}
      </p>
      <hr className="my-8 border-neutral-100" />
      <div className="prose-post" dangerouslySetInnerHTML={{ __html: article.contentHtml }} />

      {article.status === "published" && (
        <section className="mt-12 border-t border-neutral-100 pt-8">
          <h2 className="text-base font-semibold tracking-tight" style={{ fontFamily: "var(--font-song)" }}>
            评论
            <span className="ml-2 text-xs font-normal text-neutral-400">{approvedCount} 条已通过</span>
          </h2>
          <div className="mt-4">
            <CommentList comments={comments} currentUserId={user?.id} />
          </div>
          <div className="mt-8">
            <CommentForm articleId={article.id} loggedIn={!!user} />
          </div>
        </section>
      )}
    </article>
  );
}
