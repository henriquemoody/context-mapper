// The style file's `defaults` are the interactive page's starting state: what
// the build hands over as DIAGRAM decides what an empty hash falls back to,
// and what hashFor leaves out of the URL. Each test file runs in its own
// process, so this one binds its own model around the shared fixture.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";

const fixture = JSON.parse(
  readFileSync(new URL("./fixture.json", import.meta.url), "utf8"),
);
globalThis.contextMapperModel = {
  ...fixture,
  mermaid: { ...fixture.mermaid, level: "aggregate", depth: 3, dir: "up" },
};
const { parseHash, hashFor } =
  await import("../../src/context_mapper/template/core/state.js");

test("state: an empty hash starts at what the style file defaults to", () => {
  assert.deepEqual(parseHash(""), {
    level: "aggregate",
    focus: "",
    depth: 3,
    dir: "up",
    display: {
      catalog: "expanded",
      orders: "expanded",
      foundations: "collapsed",
    },
    hide: new Set(),
  });
});

test("state: a hash overrides the defaults, and hashFor writes only what differs", () => {
  const atDefaults = parseHash("");
  assert.equal(hashFor(atDefaults), "");
  const changed = { ...atDefaults, level: "context", depth: 1, dir: "both" };
  assert.equal(hashFor(changed), "#level=context&depth=1&dir=both");
  // parseHash reads a hash the way readHash hands it over: without the "#".
  assert.deepEqual(parseHash(hashFor(changed).slice(1)), changed);
});
