// Count Han characters individually and keep words like "ViewModel" together.
const words = /\p{Script=Han}|[[\p{L}\p{N}]--\p{Script=Han}]+/gv;

export const remarkWordCount = () => (tree, file) => {
  let count = 0;

  const visit = node => {
    if (node.type === "text" || node.type === "inlineCode") {
      count += node.value.match(words)?.length ?? 0;
    }
    node.children?.forEach(visit);
  };

  visit(tree);
  file.data.astro.frontmatter.wordCount = count;
};
