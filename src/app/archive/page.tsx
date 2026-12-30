import Link from "next/link";
import { listArchive } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata = { title: "归档" };

export default async function ArchivePage() {
  const groups = listArchive();
  const total = groups.reduce((sum, g) => sum + g.articles.length, 0);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <div className="flex items-baseline justify-between">
        <h1 className="text-lg font-semibold tracking-tight" style={{ fontFamily: "var(--font-song)" }}>
          归档
        </h1>
        <span className="text-xs text-neutral-400">共 {total} 篇</span>
      </div>

      {groups.length === 0 ? (
        <p className="py-24 text-center text-sm text-neutral-400">还没有文章</p>
      ) : (
        <div className="mt-8 space-y-10">
          {groups.map((g) => (
            <section key={g.month}>
              <h2 className="text-sm font-medium text-neutral-500" style={{ fontFamily: "var(--font-song)" }}>
                {g.month.replace("-", " 年 ")} 月
                <span className="ml-2 text-xs text-neutral-300">{g.articles.length} 篇</span>
              </h2>
              <ul className="mt-3">
                {g.articles.map((a) => (
                  <li key={a.id} className="flex items-baseline gap-4 border-b border-neutral-100 py-2.5 last:border-b-0">
                    <span className="text-xs text-neutral-300">{a.id}</span>
                    <Link href={`/article/${a.id}`} className="text-sm hover:text-accent">
                      {a.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
