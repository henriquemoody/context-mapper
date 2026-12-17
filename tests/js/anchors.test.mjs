// The SVG click fallback: Safari doesn't follow an SVG anchor spelled
// `xlink:href`, so bindAnchors takes the navigation over itself.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import { installDom } from "./dom-env.mjs";

const { Window } = await import("happy-dom");
installDom();
// anchors.js reads and writes the page's location, which the shared DOM
// helper doesn't install — give the tests the window's own.
const win = new Window();
const realLocation = win.location;
globalThis.location = realLocation;

const { bindAnchors } =
  await import("../../src/context_mapper/template/anchors.js");

const anchor = (attrs) => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const a = document.createElementNS("http://www.w3.org/2000/svg", "a");
  const box = document.createElementNS("http://www.w3.org/2000/svg", "g");
  box.setAttribute("class", "node clickable");
  for (const [name, value] of Object.entries(attrs))
    a.setAttribute(name, value);
  a.appendChild(box);
  svg.appendChild(a);
  document.body.appendChild(svg);
  return { svg, box };
};

const click = (el, opts = {}) => {
  const ev = new win.MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    ...opts,
  });
  el.dispatchEvent(ev);
  return ev;
};

test("bindAnchors: a hash link navigates to its fragment", () => {
  const { svg, box } = anchor({
    "xlink:href": "#level=aggregate&focus=booking",
  });
  bindAnchors(svg);
  const ev = click(box);
  assert.ok(ev.defaultPrevented, "the fallback owns the navigation");
  assert.equal(location.hash, "#level=aggregate&focus=booking");
});

test("bindAnchors: an href link navigates the same way", () => {
  const { svg, box } = anchor({ href: "#focus=checkout" });
  bindAnchors(svg);
  const ev = click(box);
  assert.ok(ev.defaultPrevented);
  assert.equal(location.hash, "#focus=checkout");
});

test("bindAnchors: a full URL goes to the page it names", () => {
  const { svg, box } = anchor({ href: "booking.html" });
  bindAnchors(svg);
  // The DOM's location can't be stopped from inside a test, so the page's
  // global location is a plain object here: what lands on it is what counts.
  const page = { hash: "" };
  globalThis.location = page;
  try {
    const ev = click(box);
    assert.ok(ev.defaultPrevented);
    assert.equal(page.href, "booking.html");
  } finally {
    globalThis.location = realLocation;
  }
});

test("bindAnchors: a click with a modifier held is left to the browser", () => {
  const { svg, box } = anchor({ "xlink:href": "#level=aggregate" });
  bindAnchors(svg);
  const before = location.hash;
  for (const held of [{ metaKey: true }, { ctrlKey: true }])
    assert.ok(!click(box, held).defaultPrevented);
  assert.equal(location.hash, before);
});

test("bindAnchors: a click outside an anchor does nothing", () => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const stray = document.createElementNS("http://www.w3.org/2000/svg", "g");
  svg.appendChild(stray);
  document.body.appendChild(svg);
  bindAnchors(svg);
  const before = location.hash;
  const ev = click(stray);
  assert.ok(!ev.defaultPrevented);
  assert.equal(location.hash, before);
});

test("bindAnchors: an anchor with no target is not navigated", () => {
  const { svg, box } = anchor({});
  bindAnchors(svg);
  const before = location.hash;
  const ev = click(box);
  assert.ok(!ev.defaultPrevented, "nothing to navigate, nothing to take over");
  assert.equal(location.hash, before);
});
