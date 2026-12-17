const soundUrl = (file) => new URL(`../assets/sounds/${file}`, import.meta.url).href;

export const SOUNDS = {
  "spot-bird": soundUrl("spot-bird.wav"),
  "spot-container": soundUrl("spot-container.wav"),
  "spot-robot": soundUrl("spot-robot.wav"),
  "spot-waterfall": soundUrl("spot-waterfall.wav"),
  "ui-001": soundUrl("ui-001.wav"),
  "ui-002": soundUrl("ui-002.wav"),
  "ui-003": soundUrl("ui-003.wav"),
};

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function distanceAttenuation(distance, maxDistance) {
  if (maxDistance <= 0) return 1;
  const ratio = clamp(1 - distance / maxDistance, 0, 1);
  return ratio * ratio;
}

export function endFadeFactor(currentTime, duration) {
  if (!Number.isFinite(duration) || duration <= 0) return 1;
  const fadeWindow = duration * 0.65;
  const remaining = Math.max(0, duration - currentTime);
  return remaining < fadeWindow ? clamp(remaining / fadeWindow, 0, 1) : 1;
}

function createTetherOverlay() {
  if (typeof document === "undefined" || !document.createElementNS) return null;
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.id = "sound-tether";
  svg.setAttribute("class", "sound-tether");
  svg.setAttribute("aria-hidden", "true");
  Object.assign(svg.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    zIndex: "900",
    pointerEvents: "none",
    opacity: "0",
  });

  const line = document.createElementNS(svgNS, "line");
  line.setAttribute("class", "sound-tether-line");
  const circle = document.createElementNS(svgNS, "circle");
  circle.setAttribute("class", "sound-tether-circle");
  circle.setAttribute("r", "5");

  svg.append(line, circle);
  return { svg, line, circle };
}

export function createAudio() {
  const pool = new Map();
  const tether = createTetherOverlay();
  const pointer = { x: 0, y: 0, known: false };
  let active = null;
  let rafId = null;
  let muted = false;
  try { muted = globalThis.localStorage?.getItem("steinkampf-sound-muted") === "true"; } catch {
    // Sound still works when storage is unavailable.
  }

  function updateToggle(button) {
    button.textContent = muted ? "Sound off" : "Sound on";
    button.setAttribute("aria-pressed", String(muted));
  }

  if (typeof window !== "undefined") {
    window.addEventListener("pointermove", (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.known = true;
    }, { passive: true });
  }

  function stopTether() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    active?.pulse?.classList.remove("is-playing");
    active = null;
    if (tether) tether.svg.style.opacity = "0";
  }

  function updateTether() {
    if (!active) {
      stopTether();
      return;
    }
    const { audio, element, baseVolume } = active;
    if (audio.ended || audio.paused) {
      stopTether();
      return;
    }

    const rect = element.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const mx = pointer.known ? pointer.x : cx;
    const my = pointer.known ? pointer.y : cy;

    const maxDistance = Math.max(window.innerWidth, window.innerHeight) * 0.4;
    const distance = Math.hypot(mx - cx, my - cy);
    const distGain = distanceAttenuation(distance, maxDistance);
    const fade = endFadeFactor(audio.currentTime, audio.duration);

    audio.volume = clamp(baseVolume * (0.04 + 0.96 * distGain) * fade, 0, 1);

    if (tether) {
      const radius = 5;
      tether.circle.setAttribute("cx", cx.toFixed(1));
      tether.circle.setAttribute("cy", cy.toFixed(1));
      if (distance > radius) {
        const ux = (mx - cx) / distance;
        const uy = (my - cy) / distance;
        tether.line.setAttribute("x1", (cx + ux * radius).toFixed(1));
        tether.line.setAttribute("y1", (cy + uy * radius).toFixed(1));
        tether.line.setAttribute("x2", mx.toFixed(1));
        tether.line.setAttribute("y2", my.toFixed(1));
      } else {
        tether.line.setAttribute("x1", cx.toFixed(1));
        tether.line.setAttribute("y1", cy.toFixed(1));
        tether.line.setAttribute("x2", cx.toFixed(1));
        tether.line.setAttribute("y2", cy.toFixed(1));
      }
      tether.svg.style.opacity = String(clamp(fade * distGain, 0, 1));
    }

    rafId = requestAnimationFrame(updateTether);
  }

  function play(name, volume = 0.7, { element = null, event = null } = {}) {
    const src = SOUNDS[name];
    if (muted || !src || typeof Audio === "undefined") return;
    let audio = pool.get(name);
    if (!audio) {
      audio = new Audio(src);
      audio.preload = "auto";
      pool.set(name, audio);
    }

    if (event && typeof event.clientX === "number") {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.known = true;
    }

    audio.volume = volume;
    audio.currentTime = 0;

    if (element && tether) {
      if (active && active.audio !== audio) {
        active.audio.pause();
      }
      active?.pulse?.classList.remove("is-playing");
      const pulse = element.parentElement?.querySelector(".sound-pulse") ?? null;
      pulse?.classList.add("is-playing");
      active = { audio, element, pulse, baseVolume: volume };
      if (rafId === null) rafId = requestAnimationFrame(updateTether);
    }

    audio.play().catch(() => {
      // Ignore autoplay blocks before first user gesture.
      if (active?.audio === audio) stopTether();
    });
  }

  const actions = {
    "sound:toggle": ({ element }) => {
      muted = !muted;
      if (muted) {
        stopTether();
        for (const clip of pool.values()) clip.pause();
      }
      try { globalThis.localStorage?.setItem("steinkampf-sound-muted", String(muted)); } catch {
        // The setting still applies for this visit.
      }
      updateToggle(element);
    },
  };
  for (const name of Object.keys(SOUNDS)) {
    actions[`sound:${name}`] = (instance, event) => {
      const useSpatial = Boolean(instance?.config?.hoverAction);
      const anchor = instance?.config?.anchorId
        ? document.getElementById(instance.config.anchorId)
        : instance?.element;
      play(name, 0.7, useSpatial ? { element: anchor, event } : {});
    };
  }

  return { play, actions, updateToggle, get muted() { return muted; }, element: tether?.svg ?? null };
}
