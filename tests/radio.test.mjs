import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Window } from "happy-dom";
import React, { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createRoot } from "react-dom/client";
import { Radio, TrustedRadioItem, RADIO_MANIFEST } from "../dist/src/index.js";
import { RadioStory } from "../dist/examples/RadioStory.js";

const h = React.createElement;

test("Radio story renders genuine controlled keyboard/click behavior, skips disabled, maintains one tab stop", async () => {
  const window = new Window();
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const mount = window.document.createElement("main");
  window.document.body.append(mount);
  const root = createRoot(mount);
  try {
    await act(async () => root.render(h(RadioStory)));
    const radios = Array.from(mount.querySelectorAll('button[role="radio"]'));
    const current = () => mount.querySelector("output").textContent;
    const tabStops = () => radios.filter(el => el.tabIndex === 0).length;
    assert.equal(radios.length, 3);
    assert.equal(current(), "a");
    assert.equal(radios[0].getAttribute("aria-checked"), "true");
    assert.equal(tabStops(), 1);
    radios[0].focus();
    await act(async () => radios[0].dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true })));
    assert.equal(current(), "b");
    assert.equal(window.document.activeElement, radios[1]);
    assert.equal(radios[1].getAttribute("aria-checked"), "true");
    assert.equal(tabStops(), 1);
    await act(async () => radios[1].dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true })));
    assert.equal(current(), "a");
    assert.equal(window.document.activeElement, radios[0]);
    await act(async () => radios[0].dispatchEvent(new window.KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true })));
    assert.equal(current(), "b");
    await act(async () => radios[2].click());
    assert.equal(current(), "b");
    await act(async () => radios[0].click());
    assert.equal(current(), "a");
    assert.equal(tabStops(), 1);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});

test("selection is controlled, zero callback on initial render, distinguishes string and number; invalid input rejected", () => {
  let called = 0;
  const snapshot = renderToStaticMarkup(h(Radio, { label: "Type check", options: [1, "1"], value: 1, onChange() { called++; } }));
  assert.equal(called, 0);
  assert.equal((snapshot.match(/aria-checked="true"/g) ?? []).length, 1);
  assert.equal((snapshot.match(/tabindex="0"/g) ?? []).length, 1);
  assert.throws(() => renderToStaticMarkup(h(Radio,{options:["a","a"],value:"a",onChange(){}})), /unique scalar/);
  assert.throws(() => renderToStaticMarkup(h(Radio,{options:[Infinity],value:null,onChange(){}})), /Invalid Radio option/);
  assert.throws(() => renderToStaticMarkup(h(Radio,{options:["a"],value:NaN,onChange(){}})), /finite scalar/);
});

test("pending/stale accepted host primitive preserves focus affordance without invoking callback", () => {
  const snapshot = renderToStaticMarkup(h(TrustedRadioItem, {
    selected: true, tabStop: true, disabled: true, preserveFocusWhenDisabled: true,
    className:"option", indicatorClassName:"indicator", onSelect(){}, children:"Synthetic"
  }));
  assert.match(snapshot, /aria-disabled="true"/);
  assert.match(snapshot, /tabindex="0"/);
  assert.doesNotMatch(snapshot, / disabled=""/);
});

test("manifest and CSS export correspond to the actual implementation", async () => {
  const css = await readFile(new URL("../dist/src/styles/radio.css", import.meta.url),"utf8");
  const manifest = JSON.parse(await readFile(new URL("../dist/src/catalog/radio.manifest.json", import.meta.url),"utf8"));
  assert.deepEqual(RADIO_MANIFEST, manifest);
  assert.equal(manifest.name, "Radio");
  assert.equal(manifest.events[0].effect, "local-state");
  assert.equal(manifest.adapters.filter(a=>a.status === "unmapped").length, 3);
  for (const token of manifest.tokenBindings) assert.ok(css.includes(token), token);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /\.bm-ui-radio-card:focus-visible/);
});
