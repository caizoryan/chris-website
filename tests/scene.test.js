import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import test from "node:test";
import { SCENE, COMPASS, landscape, heading, sceneElements } from "../src/scene-config.js";
import { dialogDefinitions } from "../src/dialogs.js";
import { SOUNDS, createAudio, distanceAttenuation, endFadeFactor } from "../src/audio.js";
import { createElement, layoutValue, parallaxOffset } from "../src/element.js";
import { centeredScrollPosition } from "../src/navigation.js";

const flatten = (nodes) => nodes.flatMap(node => [node, ...flatten(node.children ?? [])]);
const definitions = flatten([landscape, heading, ...dialogDefinitions]);
const find = (id) => definitions.find(node => node.id === id);

test("element ids are unique and all active artwork exists", () => {
  const ids = definitions.map(node => node.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const definition of definitions) {
    if (!definition.src) continue;
    assert(existsSync(new URL(definition.src)), definition.src);
    assert(!definition.src.includes("/archive/"), "The live scene must not depend on archive/");
    assert.match(fileURLToPath(definition.src).split("/").at(-1), /^[a-z0-9-]+\.(png|jpe?g|svg|webp)$/);
  }
  for (const src of Object.values(SOUNDS)) {
    assert(existsSync(new URL(src)), src);
    assert.match(fileURLToPath(src).split("/").at(-1), /^[a-z0-9-]+\.wav$/);
  }
});

test("every file in assets/ is referenced by an active element", () => {
  const referenced = new Set([
    ...definitions.filter(node => node.src).map(node => fileURLToPath(node.src)),
    ...Object.values(SOUNDS).map(src => fileURLToPath(src)),
  ]);
  // Fonts and other files loaded by the stylesheet count as referenced too.
  const stylesheet = new URL("../styles/site.css", import.meta.url);
  for (const [, path] of readFileSync(stylesheet, "utf8").matchAll(/url\("?(\.\.\/assets\/[^")]+)"?\)/g)) {
    referenced.add(fileURLToPath(new URL(path, stylesheet)));
  }
  const assets = new URL("../assets/", import.meta.url);
  for (const file of readdirSync(assets, { recursive: true, withFileTypes: true })) {
    if (!file.isFile() || file.name.startsWith(".")) continue;
    const path = join(file.parentPath, file.name);
    assert(referenced.has(path), `Unused active asset: ${path}`);
  }
});

test("all top-level artwork carries its own parallax and layout", () => {
  for (const element of sceneElements) {
    assert.equal(typeof element.parallax.depth, "number", element.id);
    assert.equal(element.layout.position, "absolute", element.id);
    assert.equal(typeof element.layout.zIndex, "number", element.id);
  }
  assert(SCENE.width > SCENE.height);
  assert.equal(COMPASS.directions.length, 8);
});

test("mountains cover the entire world, including the portal, at the horizon", () => {
  const mountains = find("mountains");
  assert(!mountains.style?.maskImage, "There must not be a portal-area mountain mask");
  const tiles = mountains.children;
  assert.equal(tiles.length, 3);
  assert.equal(tiles[0].layout.left, 0);
  for (const tile of tiles) {
    const ridgeFoot = tile.layout.top + tile.layout.width * 1335 / 6713;
    assert(Math.abs(ridgeFoot - SCENE.horizon) < 0.001);
  }
  assert(tiles.at(-1).layout.left + tiles.at(-1).layout.width >= SCENE.width);
});

test("portal controls, astronaut about, sound spots and bird remain children of their moving artwork", () => {
  assert(!find("about"), "About paragraph in the sky should be removed");
  assert(find("rock-portal").children.some(node => node.id === "portal-projects"));
  assert(find("rock-portal").children.some(node => node.id === "heron-sound"));
  assert(find("flying-bird").children.some(node => node.id === "bird"));
  assert(find("flying-bird").children.some(node => node.id === "bird-sound"));
  assert(find("astronaut").children.some(node => node.id === "astronaut-about"));
  assert(find("robot").children.some(node => node.id === "robot-sound"));
  assert(find("basecamp").children.some(node => node.id === "container-sound"));
  assert(find("waterfall").children.some(node => node.id === "waterfall-sound"));
  assert.equal(find("portal-projects").action, "open:projects-modal");
  assert.equal(find("astronaut-about").action, "open:about-modal");
  assert.equal(find("waterfall-contact").action, "open:contact-modal");
  assert.equal(find("robot-sound").hoverAction, "sound:spot-robot");
  assert.equal(find("waterfall-sound").hoverAction, "sound:spot-waterfall");
  assert.equal(find("bird-sound").hoverAction, "sound:spot-bird");
  assert.equal(find("heron-sound").hoverAction, "sound:spot-bird");
  assert.equal(find("container-sound").hoverAction, undefined);
  assert.equal(find("signpost-projects").action, "navigate");
  assert.equal(find("signpost-projects").destination, "portal-projects");
  assert.equal(find("signpost-contact").action, "navigate");
  assert.equal(find("signpost-contact").destination, "end");
  assert.equal(find("signpost-projects").attributes["aria-expanded"], undefined);
  assert.equal(find("signpost-basecamp").destination, "start");
  assert.equal(find("projector-demo-reel").action, "open:demo-reel-modal");
  assert(find("projector").children.some(node => node.id === "projector-demo-reel"));
  assert(find("social-links").children.length === 4);
  for (const id of ["portal-projects", "bird", "signpost-projects", "astronaut-about", "robot-sound", "container-sound"]) {
    assert.equal(find(id).parallax, undefined, "Children inherit their parent's movement");
  }
});

test("landmark centering accounts for parallax and clamps to scene bounds", () => {
  assert.equal(centeredScrollPosition({ scrollLeft: 1000, centerOffset: 900, depth: 0.1, maxScroll: 5000 }), 2000);
  assert.equal(centeredScrollPosition({ scrollLeft: 3000, centerOffset: -900, depth: 0.1, maxScroll: 5000 }), 2000);
  assert.equal(centeredScrollPosition({ scrollLeft: 0, centerOffset: -900, depth: 0.1, maxScroll: 5000 }), 0);
  assert.equal(centeredScrollPosition({ scrollLeft: 4500, centerOffset: 900, depth: 0.1, maxScroll: 5000 }), 5000);
  assert.equal(centeredScrollPosition({ scrollLeft: 1000, centerOffset: 900, depth: 1, maxScroll: 5000 }), 1000);
});

test("scene units, percentages and unitless layout properties are preserved", () => {
  assert.equal(layoutValue("left", 36), "calc(36 * var(--scene-unit))");
  assert.equal(layoutValue("left", "55%"), "55%");
  assert.equal(layoutValue("top", "-1px"), "-1px");
  assert.equal(layoutValue("zIndex", 4), "4");
});

test("object renderer retains definitions, DOM nodes, child instances and actions", () => {
  const previousDocument = globalThis.document;
  globalThis.document = {
    createElement(tag) {
      return {
        tagName: tag, style: {}, attributes: new Map(), listeners: new Map(),
        setAttribute(name, value) { this.attributes.set(name, value); },
        addEventListener(name, listener) { this.listeners.set(name, listener); },
        append(...children) { this.children = children; },
      };
    },
  };
  try {
    const registry = new Map();
    let clicked;
    const config = {
      id: "test-parent", layout: { left: 36, zIndex: 4 },
      children: [{
        id: "test-button", tag: "button", text: "Projects", action: "open",
        layout: { left: "55%" }, attributes: { type: "button" },
      }],
    };
    const instance = createElement(config, { registry, actions: { open: node => { clicked = node; } } });
    assert.equal(instance.config, config);
    assert.equal(registry.get(config.id), instance);
    assert.equal(instance.element.style.left, "calc(36 * var(--scene-unit))");
    assert.equal(instance.element.style.zIndex, "4");
    assert.equal(instance.element.children[0], instance.children[0].element);
    assert.equal(instance.children[0].config, config.children[0]);
    instance.children[0].element.listeners.get("click")();
    assert.equal(clicked, instance.children[0]);
    assert.throws(() => createElement(config, { registry }), /Duplicate element id/);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test("generic parallax handles ordinary and endpoint-anchored elements", () => {
  assert.equal(parallaxOffset({ depth: 0.2 }, 1000, 5000), 200);
  assert.equal(parallaxOffset({ depth: 0 }, 1000, 5000), 0);
  assert.equal(parallaxOffset({ depth: -0.04, anchor: "end" }, 1000, 5000), 160);
  assert.equal(Math.abs(parallaxOffset({ depth: -0.04, anchor: "end" }, 5000, 5000)), 0);
});

test("spatial audio attenuation and end-of-audio fade stay bounded", () => {
  assert.equal(distanceAttenuation(0, 500), 1);
  assert(distanceAttenuation(250, 500) > 0 && distanceAttenuation(250, 500) < 1);
  assert.equal(distanceAttenuation(600, 500), 0);
  assert.equal(endFadeFactor(0.2, 3.0), 1);
  assert(endFadeFactor(2.5, 3.0) > 0 && endFadeFactor(2.5, 3.0) < 1);
  assert.equal(endFadeFactor(3.0, 3.0), 0);
});

test("no scene coordinates or obsolete selectors remain in CSS", () => {
  const css = readFileSync(new URL("../styles/site.css", import.meta.url), "utf8");
  assert(!/(?:^|[;{])\s*(?:left|right|top|bottom|inset|z-index|position)\s*:/.test(css));
  for (const oldSelector of [".rocksTop", ".rocksBottom", ".mountain-layer", ".grey-box", ".menu__label"]) {
    assert(!css.includes(oldSelector), oldSelector);
  }
});


test("planets travel separately from the flying bird and ground rocks draw over its shadow", () => {
  const planets = find("planets");
  const bird = find("flying-bird");
  assert(planets.layout.left > find("signpost").layout.left);
  assert(planets.layout.left < find("rock-portal").layout.left);
  assert.equal(planets.parallax.depth, find("rock-portal").parallax.depth);
  assert.equal(bird.layout.left, 310);
  assert.equal(bird.parallax.depth, 0.28);
  const shadow = find("bird-shadow");
  const ground = find("rocks-total");
  assert(shadow.layout.zIndex < ground.layout.zIndex);
  assert.equal(ground.layout.width, SCENE.width);
  assert.equal(ground.layout.top, SCENE.horizon);
  assert.equal(ground.parallax.depth, find("waterfall").parallax.depth);
});

test("the Smiley header mark is also the favicon", () => {
  const page = new URL("../index.html", import.meta.url);
  const [, iconPath] = readFileSync(page, "utf8").match(/<link rel="icon"[^>]*href="([^"]+)"/);
  assert.equal(new URL(iconPath, page).href, find("heading-smiley").src);
});

test("sound toggle stops current samples and blocks new ones until switched on", () => {
  const previousAudio = globalThis.Audio;
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const storage = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
  });
  const events = [];
  globalThis.Audio = class {
    play() { events.push("play"); return Promise.resolve(); }
    pause() { events.push("pause"); }
  };
  try {
    const sound = createAudio();
    const attributes = new Map();
    const button = { setAttribute: (key, value) => attributes.set(key, value) };
    const toggle = () => sound.actions[find("sound-toggle").action]({ element: button });
    sound.play("ui-001");
    toggle();
    assert.equal(button.textContent, "Sound off");
    assert.equal(attributes.get("aria-pressed"), "true");
    assert.equal(createAudio().muted, true, "The preference survives reloading");
    sound.play("ui-002");
    assert.deepEqual(events, ["play", "pause"]);
    toggle();
    sound.play("ui-002");
    assert.deepEqual(events, ["play", "pause", "play"]);
    assert.equal(button.textContent, "Sound on");
  } finally {
    if (previousAudio === undefined) delete globalThis.Audio;
    else globalThis.Audio = previousAudio;
    if (previousStorage) Object.defineProperty(globalThis, "localStorage", previousStorage);
    else delete globalThis.localStorage;
  }
});
