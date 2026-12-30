/** 校验并归一化字符串字段；非法时返回 null */
export function asString(value: unknown, opts: { min?: number; max: number; trim?: boolean } = { max: 10000 }): string | null {
  if (typeof value !== "string") return null;
  const s = opts.trim === false ? value : value.trim();
  if (s.length < (opts.min ?? 1) || s.length > opts.max) return null;
  return s;
}

/** 校验用户名：2-20 位中文/字母/数字/下划线 */
export function asUsername(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const s = value.trim();
  return /^[\u4e00-\u9fa5a-zA-Z0-9_]{2,20}$/.test(s) ? s : null;
}

/** 校验中国大陆手机号 */
export function asPhone(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const s = value.trim();
  return /^1[3-9]\d{9}$/.test(s) ? s : null;
}

/** 校验标签数组：1-5 个，每个 1-12 字，去重 */
export function asTags(value: unknown): string[] | null {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return null;
  const tags: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") return null;
    const s = item.trim();
    if (s.length < 1 || s.length > 12) return null;
    if (!tags.includes(s)) tags.push(s);
  }
  return tags.length > 5 ? null : tags;
}
