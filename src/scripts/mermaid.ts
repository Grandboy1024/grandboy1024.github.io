const MERMAID_PRE_SELECTOR = 'pre[data-language="mermaid"]';
const MERMAID_CONTAINER_SELECTOR = ".mermaid-diagram[data-mermaid-source]";

let isRendering = false;
let lastRenderedTheme: string | null = null;

function getCurrentTheme(): "dark" | "default" {
  return document.documentElement.getAttribute("data-theme") === "dark"
    ? "dark"
    : "default";
}

async function renderDiagram(
  mermaid: typeof import("mermaid").default,
  source: string,
  container: HTMLElement
): Promise<void> {
  const id = `mermaid-${crypto.randomUUID()}`;
  const { svg, bindFunctions } = await mermaid.render(id, source);
  container.innerHTML = svg;
  bindFunctions?.(container);
}

export async function renderMermaidDiagrams(
  options: { rerender?: boolean } = {}
): Promise<void> {
  if (isRendering) return;

  const preBlocks = Array.from(
    document.querySelectorAll<HTMLPreElement>(MERMAID_PRE_SELECTOR)
  );
  const existingContainers = options.rerender
    ? Array.from(
        document.querySelectorAll<HTMLElement>(MERMAID_CONTAINER_SELECTOR)
      )
    : [];

  if (preBlocks.length === 0 && existingContainers.length === 0) {
    return;
  }

  isRendering = true;
  try {
    const theme = getCurrentTheme();
    const { default: mermaid } = await import("mermaid");

    mermaid.initialize({
      startOnLoad: false,
      theme,
    });
    lastRenderedTheme = theme;

    for (const pre of preBlocks) {
      const source =
        pre.querySelector("code")?.textContent?.trim() ??
        pre.textContent?.trim() ??
        "";
      if (!source) continue;

      const container = document.createElement("div");
      container.className =
        "mermaid-diagram my-6 flex justify-center overflow-x-auto";
      container.dataset.mermaidSource = source;

      try {
        await renderDiagram(mermaid, source, container);
        pre.replaceWith(container);
      } catch {
        // Keep original <pre> block visible when rendering fails.
      }
    }

    for (const container of existingContainers) {
      const source = container.dataset.mermaidSource?.trim();
      if (!source) continue;

      try {
        await renderDiagram(mermaid, source, container);
      } catch {
        // Ignore re-render failures during theme switching.
      }
    }
  } finally {
    isRendering = false;
  }
}

function setupMermaid(): void {
  document.addEventListener("astro:page-load", () => {
    void renderMermaidDiagrams();
  });

  const observer = new MutationObserver(() => {
    const theme = getCurrentTheme();
    if (theme === lastRenderedTheme) return;
    void renderMermaidDiagrams({ rerender: true });
  });

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  void renderMermaidDiagrams();
}

setupMermaid();
