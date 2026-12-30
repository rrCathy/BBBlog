/** 相对时间显示：刚刚 / N 分钟前 / N 小时前 / N 天前 / 具体日期 */
export function relativeTime(datetime: string, now = Date.now()): string {
  const ts = new Date(datetime.replace(" ", "T")).getTime();
  if (Number.isNaN(ts)) return datetime.slice(0, 10);

  const diff = now - ts;
  const MIN = 60_000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;

  if (diff < MIN) return "刚刚";
  if (diff < HOUR) return `${Math.floor(diff / MIN)} 分钟前`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)} 小时前`;
  if (diff < 30 * DAY) return `${Math.floor(diff / DAY)} 天前`;
  return datetime.slice(0, 10);
}
