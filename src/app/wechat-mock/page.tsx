import { redirect } from "next/navigation";
import { isWechatMock } from "@/lib/wechat";
import { WechatMockConfirm } from "@/app/wechat-mock/WechatMockConfirm";

export const dynamic = "force-dynamic";

export const metadata = { title: "微信登录（模拟）" };

export default function WechatMockPage() {
  if (!isWechatMock()) redirect("/login");

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <h1 className="text-lg font-semibold tracking-tight" style={{ fontFamily: "var(--font-song)" }}>
          微信扫码登录（模拟）
        </h1>
        <div className="mt-10 flex justify-center">
          <div className="flex h-40 w-40 items-center justify-center border border-dashed border-neutral-300 text-xs text-neutral-400">
            模拟二维码区域
          </div>
        </div>
        <p className="mt-6 text-sm text-neutral-500">
          演示环境不会真实调用微信，点击下方按钮模拟「已扫码并确认」
        </p>
        <div className="mt-8">
          <WechatMockConfirm />
        </div>
      </div>
    </main>
  );
}
