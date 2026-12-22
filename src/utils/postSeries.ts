import type { CollectionEntry } from "astro:content";

type Post = CollectionEntry<"posts">;

// Format positive integers with place values, e.g. 10 → 十, 21 → 二十一.
export function chineseNumber(value: number): string {
  const digits = "零一二三四五六七八九";
  if (value < 10) return digits.charAt(value);
  const units = [
    [100000000, "亿"],
    [10000, "万"],
    [1000, "千"],
    [100, "百"],
    [10, "十"],
  ] as const;
  for (const [unit, label] of units) {
    if (value < unit) continue;
    const head = Math.floor(value / unit);
    const rest = value % unit;
    const prefix = unit === 10 && head === 1 ? "" : chineseNumber(head);
    if (!rest) return prefix + label;
    const zero = rest < unit / 10 ? "零" : "";
    const one = rest >= 10 && rest < 20 ? "一" : "";
    return prefix + label + zero + one + chineseNumber(rest);
  }
  return String(value);
}

export function getPostCategory(post: Post) {
  return post.id.includes("/") ? post.id.split("/")[0]! : "other";
}

export function getSeriesId(post: Post) {
  return `${getPostCategory(post)}-${post.data.series}`;
}
