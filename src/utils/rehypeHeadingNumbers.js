// Decorate numbered subsections after Astro has collected heading IDs and TOC text.
export const rehypeHeadingNumbers = () => tree => {
  for (const heading of tree.children) {
    if (heading.tagName !== "h4" && heading.tagName !== "h5") continue;
    const first = heading.children[0];
    if (first?.type !== "text") continue;
    const number = first.value.match(/^\d+(?:\.\d+)+\.?(?=\s)/)?.[0];
    if (!number) continue;

    first.value = first.value.slice(number.length);
    heading.children = [
      {
        type: "element",
        tagName: "span",
        properties: { className: ["heading-number"] },
        children: [{ type: "text", value: number }],
      },
      {
        type: "element",
        tagName: "span",
        properties: { className: ["heading-text"] },
        children: heading.children,
      },
    ];
  }
};
