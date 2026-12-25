import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Window } from "happy-dom";
import React, { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createRoot } from "react-dom/client";
import * as ui from "../dist/src/index.js";

const h = React.createElement;
const duration = () => ui.MOTION_TOKENS.metricDurationMs;

function harness(initialReduced = false) {
  const window = new Window();
  let reduced = initialReduced, nextId = 1;
  const frames = new Map(), listeners = new Set();
  window.matchMedia = () => ({
    get matches() { return reduced; },
    addEventListener(type, callback) { if (type === "change") listeners.add(callback); },
    removeEventListener(type, callback) { if (type === "change") listeners.delete(callback); },
  });
  window.requestAnimationFrame = callback => { const id = nextId++; frames.set(id, callback); return id; };
  window.cancelAnimationFrame = id => frames.delete(id);
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const mount = window.document.createElement("main");
  window.document.body.append(mount);
  const root = createRoot(mount);
  let unmounted = false;
  return {
    mount, frames, listeners,
    render: props => act(async () => root.render(h(React.StrictMode, null, h(ui.AnimatedMetric, { label: "Balance", fractionDigits: 2, ...props })))),
    renderStory: async () => {
      const { AnimatedMetricStory } = await import("../dist/examples/AnimatedMetricStory.js");
      await act(async () => root.render(h(AnimatedMetricStory)));
    },
    tick: timestamp => act(async () => {
      const frame = Array.from(frames.values()); frames.clear(); frame.forEach(fn => fn(timestamp));
    }),
    setReduced: value => act(async () => {
      reduced = value;
      for (const listener of Array.from(listeners)) listener({ matches: value });
    }),
    unmount: async () => { if(!unmounted) { await act(async () => root.unmount()); unmounted = true; } },
    close: async () => {
      if (!unmounted) await act(async () => root.unmount());
      await window.happyDOM.close();
      delete globalThis.window; delete globalThis.document; delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    },
  };
}
const visual = fixture => fixture.mount.querySelector(".bm-ui-metric-visual").textContent;
const accepted = fixture => fixture.mount.querySelector(".bm-ui-metric-accepted").textContent;
const reserved = fixture => fixture.mount.querySelector(".bm-ui-metric-sizer").textContent;

test("metric SSR renders exact accepted localized value, signs and fractions, no frame announcements", () => {
  const markup = renderToStaticMarkup(h(ui.AnimatedMetric, { label: "Balance", value: -1234.56, locale: "de-DE", fractionDigits: 2, unit: "EUR" }));
  assert.match(markup, /-1\.234,56/);
  assert.match(markup, /<dt[^>]*>Balance<\/dt>/);
  assert.match(markup, /bm-ui-metric-visual[^>]*aria-hidden="true"/);
  assert.match(markup, /bm-ui-metric-accepted/);
  assert.doesNotMatch(markup, /aria-live=|role="status"|<output/);
  assert.throws(() => renderToStaticMarkup(h(ui.AnimatedMetric, { label: "x", value: Infinity })), /finite/);
  assert.throws(() => renderToStaticMarkup(h(ui.AnimatedMetric, { label: "", value: 0 })), /label/);
  assert.throws(() => renderToStaticMarkup(h(ui.AnimatedMetric, { label: "x", value: 0, fractionDigits: 99 })), /fractionDigits/);
  assert.throws(() => renderToStaticMarkup(h(ui.AnimatedMetric, { label: "x", value: 0, reserveIntegerDigits: 0 })), /reserveIntegerDigits/);
});

test("controlled transition uses committed prop for accessibility and stable reserve while interpolating; final exact", async () => {
  const f = harness();
  try {
    await f.render({ value: -12.5, locale: "en-US", reserveIntegerDigits: 4 });
    assert.equal(visual(f), "-12.50"); assert.equal(accepted(f), "-12.50");
    assert.equal(f.frames.size, 0);
    await f.render({ value: 1245.75, locale: "en-US", reserveIntegerDigits: 4 });
    assert.equal(accepted(f), "1,245.75");
    assert.equal(visual(f), "-12.50");
    const widthReserve = reserved(f);
    assert.equal(f.frames.size, 1);
    await f.tick(0); await f.tick(duration()/2);
    assert.ok(Number(visual(f).replaceAll(",", "")) > -12.5);
    assert.ok(Number(visual(f).replaceAll(",", "")) < 1245.75);
    assert.equal(reserved(f), widthReserve);
    assert.equal(accepted(f), "1,245.75");
    await f.tick(duration());
    assert.equal(visual(f), "1,245.75");
    assert.equal(reserved(f), widthReserve);
    assert.equal(f.frames.size, 0);
    const acceptedNode = f.mount.querySelector(".bm-ui-metric-accepted");
    assert.equal(acceptedNode.closest("[aria-hidden=true]"), null);
    assert.equal(f.mount.querySelector(".bm-ui-metric-visual").getAttribute("aria-hidden"), "true");
    assert.equal(f.mount.querySelector(".bm-ui-metric-sizer").getAttribute("aria-hidden"), "true");
  } finally { await f.close(); }
});

test("rapid controlled changes resume from last displayed value, cancel stale work and unmount all frame/media work", async () => {
  const f = harness();
  try {
    await f.render({ value: 2000, reserveIntegerDigits: 2 });
    const originalReserve = reserved(f);
    await f.render({ value: -100 });
    await f.tick(0); await f.tick(duration()/2);
    const mid = visual(f);
    await f.render({ value: 240.25 });
    assert.equal(visual(f), mid);
    assert.equal(accepted(f), "240.25");
    assert.equal(f.frames.size, 1);
    await f.tick(duration()/2 + 1); await f.tick(duration()/2 + 1 + duration());
    assert.equal(visual(f), "240.25");
    assert.equal(reserved(f), originalReserve);
    assert.equal(f.frames.size, 0);
    await f.render({ value: -500.25 });
    assert.equal(f.frames.size, 1);
    await f.unmount();
    assert.equal(f.frames.size, 0);
    assert.equal(f.listeners.size, 0);
  } finally { await f.close(); }
});

test("reduced motion initial and live switch skip or stop animation and expose exact final value", async () => {
  const f = harness(true);
  try {
    await f.render({ value: 100 });
    await f.render({ value: -4.75, locale: "de-DE" });
    assert.equal(visual(f), "-4,75"); assert.equal(f.frames.size, 0);
    await f.setReduced(false);
    await f.render({ value: 175.25, locale: "de-DE" });
    await f.tick(10); await f.tick(10+duration()/3);
    assert.notEqual(visual(f), "175,25"); assert.equal(f.frames.size, 1);
    await f.setReduced(true);
    assert.equal(visual(f), "175,25"); assert.equal(f.frames.size, 0);
    await f.setReduced(false);
    await f.render({ value: 99.75, locale: "de-DE", motion: "none" });
    assert.equal(visual(f), "99,75"); assert.equal(f.frames.size, 0);
  } finally { await f.close(); }
});

test("story controls update actual accepted value; manifest is JSON-only proposed mapping with no host event", async () => {
  const f = harness(true);
  try {
    await f.renderStory();
    const before = accepted(f);
    const button = f.mount.querySelector("button");
    assert.ok(button);
    await act(async () => button.click());
    assert.notEqual(accepted(f), before);
    assert.equal(visual(f), accepted(f).replace(/ EUR$/, ""));
  } finally { await f.close(); }
  const css = await readFile(new URL("../dist/src/styles/animated-metric.css", import.meta.url), "utf8");
  const manifest = JSON.parse(await readFile(new URL("../dist/src/catalog/animated-metric.manifest.json", import.meta.url), "utf8"));
  assert.deepEqual(ui.ANIMATED_METRIC_MANIFEST, manifest);
  assert.equal(manifest.name, "AnimatedMetric");
  assert.deepEqual(manifest.events, []);
  assert.ok(manifest.adapters.every(a => a.status !== "tested"));
  for (const token of manifest.tokenBindings) assert.ok(css.includes(token), token);
  assert.match(css, /tabular-nums/);
  assert.ok(Object.isFrozen(ui.MOTION_TOKENS));
  assert.deepEqual(ui.MOTION_TOKENS, manifest.motionTokens);
});

test("reserve grows on a newly accepted larger magnitude, not a frame, and locale-specific digits remain exact", async () => {
  const f = harness();
  try {
    const locale = "ar-EG";
    const formatter = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    await f.render({ value: 9.75, locale, reserveIntegerDigits: 1 });
    const smallReserve = reserved(f);
    await f.render({ value: 9999.25, locale, reserveIntegerDigits: 1 });
    const expandedReserve = reserved(f);
    assert.notEqual(expandedReserve, smallReserve);
    assert.equal(accepted(f), formatter.format(9999.25));
    await f.tick(0); await f.tick(duration()/3);
    assert.equal(reserved(f), expandedReserve);
    await f.tick(duration());
    assert.equal(visual(f), formatter.format(9999.25));
    await f.render({ value: -0.75, locale, reserveIntegerDigits: 1 });
    assert.equal(reserved(f), expandedReserve);
    await f.tick(3000); await f.tick(3000 + duration());
    assert.equal(visual(f), formatter.format(-0.75));
    assert.equal(accepted(f), visual(f));
  } finally { await f.close(); }
});
