import { describe, it, expect } from "vitest";
import { sanitizePostHtml, htmlToText } from "@/lib/sanitize";

describe("sanitizePostHtml", () => {
  it("移除 script 与事件属性（防 XSS）", () => {
    const dirty = '<p onclick="evil()">ok</p><script>alert(1)</script><img src="x" onerror="steal()">';
    const clean = sanitizePostHtml(dirty);
    expect(clean).not.toContain("script");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("onerror");
    expect(clean).toContain("<p>ok</p>");
  });

  it("保留白名单标签与图片", () => {
    const html = '<h2>标题</h2><p><strong>粗</strong><em>斜</em></p><img src="/api/uploads/a.png" alt="图">';
    const clean = sanitizePostHtml(html);
    expect(clean).toContain("<h2>标题</h2>");
    expect(clean).toContain("<strong>粗</strong>");
    expect(clean).toContain('src="/api/uploads/a.png"');
    expect(clean).toContain('alt="图"');
  });

  it("链接强制安全属性", () => {
    const clean = sanitizePostHtml('<a href="https://example.com">链接</a>');
    expect(clean).toContain('rel="noopener noreferrer nofollow"');
  });

  it("拒绝 javascript: 协议", () => {
    const clean = sanitizePostHtml('<a href="javascript:alert(1)">x</a>');
    expect(clean).not.toContain("javascript:");
  });
});

describe("htmlToText", () => {
  it("去标签取纯文本", () => {
    expect(htmlToText("<h2>标题</h2><p>正文 <strong>加粗</strong></p>")).toBe("标题 正文 加粗");
  });
});
