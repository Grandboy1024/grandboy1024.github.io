// Markdown links and embedded HTML bypass Astro's route helpers.
export const rehypeBasePath =
  ({ base }) =>
  tree => {
    if (base === "/") return;

    const prefix = url =>
      url.startsWith("/") &&
      !url.startsWith("//") &&
      url !== base &&
      !url.startsWith(base + "/")
        ? base + url
        : url;

    function visit(node) {
      if (node.type === "element") {
        for (const key of ["href", "src"]) {
          const url = node.properties[key];
          if (typeof url === "string") node.properties[key] = prefix(url);
        }
      } else if (node.type === "raw") {
        // Astro parses inline HTML after user rehype plugins.
        node.value = node.value.replace(
          /(\s(?:href|src)\s*=\s*)(["'])(\/[^"']*)\2/gi,
          (_, attr, quote, url) => attr + quote + prefix(url) + quote
        );
      } else if (
        node.type === "mdxJsxFlowElement" ||
        node.type === "mdxJsxTextElement"
      ) {
        for (const attr of node.attributes) {
          if (
            ["href", "src"].includes(attr.name) &&
            typeof attr.value === "string"
          ) {
            attr.value = prefix(attr.value);
          }
        }
      }
      node.children?.forEach(visit);
    }

    visit(tree);
  };
