"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";

type Tab = "password" | "sms" | "wechat";

const TABS: { key: Tab; label: string; ready: boolean }[] = [
  { key: "password", label: "账号密码", ready: true },
  { key: "sms", label: "手机验证码", ready: false },
  { key: "wechat", label: "微信登录", ready: false },
];

export default function LoginPage() {
  return (
    <main className="flex-1">
      <div className="mx-auto max-w-sm px-4 py-16">
        <h1 className="text-center text-2xl font-semibold tracking-tight" style={{ fontFamily: "var(--font-song)" }}>
          登录 BBBlog
        </h1>
        <LoginPanel />
      </div>
    </main>
  );
}

function LoginPanel() {
  const [tab, setTab] = useState<Tab>("password");

  return (
    <div className="mt-10">
      <div className="flex justify-center gap-6 border-b border-neutral-200 text-sm">
        {TABS.map((t) =>
          t.ready ? (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`-mb-px border-b-2 pb-2 transition-colors ${
                tab === t.key ? "border-neutral-900 text-neutral-900" : "border-transparent text-neutral-400 hover:text-neutral-600"
              }`}
            >
              {t.label}
            </button>
          ) : (
            <span key={t.key} title="迭代 2 上线" className="-mb-px cursor-not-allowed pb-2 text-neutral-300">
              {t.label}
            </span>
          )
        )}
      </div>
      {tab === "password" && <PasswordForm />}
      {tab === "sms" && <p className="mt-8 text-center text-sm text-neutral-400">手机验证码登录将在迭代 2 上线</p>}
      {tab === "wechat" && <p className="mt-8 text-center text-sm text-neutral-400">微信登录将在迭代 2 上线</p>}
    </div>
  );
}

function PasswordForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const url = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload = mode === "login" ? { username, password } : { username, password, nickname: nickname || undefined };
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "请求失败，请重试");
        return;
      }
      router.push("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-5">
      <Field label="用户名">
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="2-20 位中文、字母、数字或下划线"
          autoComplete="username"
          className="w-full border-b border-neutral-300 bg-transparent pb-1.5 text-sm outline-none placeholder:text-neutral-300 focus:border-neutral-900"
        />
      </Field>
      {mode === "register" && (
        <Field label="昵称（可选）">
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="展示在文章署名处"
            className="w-full border-b border-neutral-300 bg-transparent pb-1.5 text-sm outline-none placeholder:text-neutral-300 focus:border-neutral-900"
          />
        </Field>
      )}
      <Field label="密码">
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={mode === "register" ? "至少 6 位" : "请输入密码"}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          className="w-full border-b border-neutral-300 bg-transparent pb-1.5 text-sm outline-none placeholder:text-neutral-300 focus:border-neutral-900"
        />
      </Field>

      {error && <p className="text-sm" style={{ color: "var(--color-accent)" }}>{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-neutral-900 py-2.5 text-sm text-white transition-colors hover:bg-black disabled:opacity-50"
      >
        {loading ? "处理中…" : mode === "login" ? "登录" : "注册并登录"}
      </button>

      <p className="text-center text-sm text-neutral-500">
        {mode === "login" ? (
          <>
            没有账号？{" "}
            <button type="button" onClick={() => { setMode("register"); setError(""); }} className="underline underline-offset-4 hover:text-neutral-900">
              立即注册
            </button>
          </>
        ) : (
          <>
            已有账号？{" "}
            <button type="button" onClick={() => { setMode("login"); setError(""); }} className="underline underline-offset-4 hover:text-neutral-900">
              去登录
            </button>
          </>
        )}
      </p>
      <p className="text-center text-xs text-neutral-300">
        <Link href="/" className="hover:text-neutral-500">
          返回首页
        </Link>
      </p>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs text-neutral-500">{label}</span>
      {children}
    </label>
  );
}
