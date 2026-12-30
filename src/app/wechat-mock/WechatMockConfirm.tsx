"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function WechatMockConfirm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/wechat/mock", { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "模拟登录失败");
        return;
      }
      router.push("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={confirm}
        disabled={loading}
        className="w-full bg-[#07c160] py-2.5 text-sm text-white transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "登录中…" : "模拟已扫码，确认登录"}
      </button>
      {error && (
        <p className="mt-3 text-sm" style={{ color: "var(--color-accent)" }}>
          {error}
        </p>
      )}
    </div>
  );
}
