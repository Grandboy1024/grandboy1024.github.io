import type { CollectionEntry } from "astro:content";
import { getPostCategory } from "./postSeries";
import { postFilter } from "./postFilter";

// The reading order groups posts by category and series, then by chapter.
export function getSortedPosts(
  posts: CollectionEntry<"posts">[],
  order: "reading" | "updated-desc" | "pub-desc" = "reading"
) {
  return posts.filter(postFilter).sort((a, b) => {
    if (order === "pub-desc") {
      return b.data.pubDatetime.getTime() - a.data.pubDatetime.getTime();
    }
    if (order === "reading" && (a.data.series || b.data.series)) {
      if (!a.data.series) return 1;
      if (!b.data.series) return -1;
      return (
        getPostCategory(a).localeCompare(getPostCategory(b), "en") ||
        a.data.series.localeCompare(b.data.series, "en") ||
        (a.data.order ?? 0) - (b.data.order ?? 0)
      );
    }
    return (
      (b.data.modDatetime ?? b.data.pubDatetime).getTime() -
      (a.data.modDatetime ?? a.data.pubDatetime).getTime()
    );
  });
}
