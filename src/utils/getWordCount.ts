import { type CollectionEntry, render } from "astro:content";

export function formatWordCount(count: number) {
  return `${count.toLocaleString("zh-CN")} 字`;
}

export async function getWordCount(post: CollectionEntry<"posts">) {
  // Markdown has cached metadata. MDX exposes it when Astro loads the module.
  const frontmatter =
    post.rendered?.metadata?.frontmatter ??
    (await render(post)).remarkPluginFrontmatter;
  const { wordCount } = frontmatter as { wordCount: number };
  return formatWordCount(wordCount);
}
