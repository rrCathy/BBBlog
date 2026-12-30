"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Tab = "password" | "sms" | "wechat";

const TABS: { key: Tab; label: string }[] = [
  { key: "password", label: "账号密码" },
  { key: "sms", label: "手机验证码" },
  { key: "wechat", label: "微信登录" },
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
        {TABS.map((t) => (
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
        ))}
      </div>
      {tab === "password" && <PasswordForm />}
      {tab === "sms" && <SmsForm />}
      {tab === "wechat" && <WechatEntry />}
    </div>
  );
}

/* ---------------- 账号密码 ---------------- */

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

      {error && <ErrorText>{error}</ErrorText>}

      <PrimaryButton disabled={loading}>{loading ? "处理中…" : mode === "login" ? "登录" : "注册并登录"}</PrimaryButton>

      <p className="text-center text-sm text-neutral-500">
        {mode === "login" ? (
          <>
            没有账号？{" "}
            <SwitchLink onClick={() => { setMode("register"); setError(""); }}>立即注册</SwitchLink>
          </>
        ) : (
          <>
            已有账号？{" "}
            <SwitchLink onClick={() => { setMode("login"); setError(""); }}>去登录</SwitchLink>
          </>
        )}
      </p>
      <BackHome />
    </form>
  );
}

/* ---------------- 手机验证码 ---------------- */

function SmsForm() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (countdown <= 0 && timer.current) {
      clearInterval(timer.current);
      timer.current = null;
    }
  }, [countdown]);

  async function sendCode() {
    setError("");
    setNotice("");
    if (!/^1[3-9]\d{9}$/.test(phone.trim())) {
      setError("请输入正确的手机号");
      return;
    }
    const res = await fetch("/api/auth/sms/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: phone.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "发送失败，请重试");
      return;
    }
    setCountdown(60);
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => setCountdown((c) => c - 1), 1000);
    if (data.devCode) {
      setDevCode(data.devCode);
      setNotice("演示模式：验证码已直接返回，无需接收短信");
    } else {
      setNotice("验证码已发送，请注意查收短信");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/sms/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.trim(), code: code.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "登录失败，请重试");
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
      <Field label="手机号">
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="11 位手机号"
          inputMode="numeric"
          autoComplete="tel"
          className="w-full border-b border-neutral-300 bg-transparent pb-1.5 text-sm outline-none placeholder:text-neutral-300 focus:border-neutral-900"
        />
      </Field>
      <Field label="验证码">
        <div className="flex items-center gap-3">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="6 位验证码"
            inputMode="numeric"
            maxLength={6}
            className="min-w-0 flex-1 border-b border-neutral-300 bg-transparent pb-1.5 text-sm outline-none placeholder:text-neutral-300 focus:border-neutral-900"
          />
          <button
            type="button"
            onClick={sendCode}
            disabled={countdown > 0}
            className="shrink-0 border border-neutral-300 px-3 py-1.5 text-xs text-neutral-600 transition-colors hover:border-neutral-900 hover:text-neutral-900 disabled:cursor-not-allowed disabled:text-neutral-300"
          >
            {countdown > 0 ? `${countdown}s 后重发` : "获取验证码"}
          </button>
        </div>
      </Field>

      {notice && <p className="text-xs text-neutral-500">{notice}</p>}
      {devCode && (
        <p className="border border-dashed border-neutral-300 px-3 py-2 text-center text-sm">
          演示验证码：<strong className="tracking-widest">{devCode}</strong>
        </p>
      )}
      {error && <ErrorText>{error}</ErrorText>}

      <PrimaryButton disabled={loading}>{loading ? "登录中…" : "登录"}</PrimaryButton>
      <p className="text-center text-xs text-neutral-300">首次登录将自动创建账号</p>
      <BackHome />
    </form>
  );
}

/* ---------------- 微信 ---------------- */

function WechatEntry() {
  return (
    <div className="mt-8">
      <a
        href="/api/auth/wechat/start"
        className="flex w-full items-center justify-center gap-2 border border-neutral-300 py-2.5 text-sm text-neutral-700 transition-colors hover:border-neutral-900 hover:text-neutral-900"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
          <path d="M8.7 4.6c-3.7 0-6.7 2.5-6.7 5.6 0 1.8 1 3.3 2.5 4.4l-.7 2.2 2.5-1.3c.7.2 1.4.3 2.2.3h.5a5 5 0 0 1-.2-1.4c0-3 2.9-5.4 6.4-5.4h.4c-.6-2.6-3.4-4.4-6.9-4.4zm-2.3 3a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8zm4.6 0a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8zM17 10.2c-3.2 0-5.8 2.1-5.8 4.8s2.6 4.8 5.8 4.8c.6 0 1.2-.1 1.8-.3l2.2 1.2-.6-2c1.3-.9 2.4-2.2 2.4-3.7 0-2.7-2.6-4.8-5.8-4.8zm-2 2.6a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6zm4 0a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6z" />
        </svg>
        微信扫码登录
      </a>
      <p className="mt-4 text-center text-xs text-neutral-300">
        演示环境为模拟授权流程；配置 WECHAT_APPID/SECRET 后自动切换真实微信登录
      </p>
      <BackHome />
    </div>
  );
}

/* ---------------- 公共小件 ---------------- */

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs text-neutral-500">{label}</span>
      {children}
    </label>
  );
}

function PrimaryButton({ disabled, children }: { disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="w-full bg-neutral-900 py-2.5 text-sm text-white transition-colors hover:bg-black disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function ErrorText({ children }: { children: React.ReactNode }) {
  return <p className="text-sm" style={{ color: "var(--color-accent)" }}>{children}</p>;
}

function SwitchLink({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="underline underline-offset-4 hover:text-neutral-900">
      {children}
    </button>
  );
}

function BackHome() {
  return (
    <p className="text-center text-xs text-neutral-300">
      <Link href="/" className="hover:text-neutral-500">
        返回首页
      </Link>
    </p>
  );
}
