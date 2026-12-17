// Mermaid wraps every clickable box in an <a> and lets the browser do the
// navigation. Safari, though, doesn't follow an SVG anchor whose target is
// spelled `xlink:href` — and after innerHTML, that is how Mermaid spells it —
// so the click does nothing there. The pages take over instead: one click
// handler on the SVG reads the anchor's target and goes there themselves,
// every browser the same. A click with a modifier held is left alone, so the
// browser keeps doing what it does with those.
export function bindAnchors(svg) {
  if (!svg) return;
  svg.addEventListener("click", (ev) => {
    if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.altKey || ev.shiftKey)
      return;
    const link = ev.target.closest("a");
    if (!link) return;
    const href =
      link.getAttributeNS("http://www.w3.org/1999/xlink", "href") ||
      link.getAttribute("href") ||
      link.getAttribute("xlink:href");
    if (!href) return;
    ev.preventDefault(); // this handler is the one that navigates
    if (href.startsWith("#")) location.hash = href;
    else location.href = href;
  });
}
