// Scene coordinates are measured in 1% of the visible landscape's height.
// Numbers in `layout` use those units; strings keep CSS units (%, px, etc.).
// This is the single place to tune artwork, positioning, stacking and depth.
const artwork = (file) => new URL(`../assets/scene/${file}`, import.meta.url).href;
const socialArt = (file) => new URL(`../assets/social/${file}`, import.meta.url).href;

export const SCENE = {
  height: 100,
  width: 670,
  compassHeight: 80,
  horizon: 61.5,
};

const image = (id, file, layout, options = {}) => ({
  id,
  tag: "img",
  className: "scene-element scene-image",
  src: artwork(file),
  alt: "",
  layout: { position: "absolute", ...layout },
  ...options,
});

const layer = (id, depth, zIndex, children) => ({
  id,
  className: "scene-element scene-layer",
  layout: { position: "absolute", inset: 0, zIndex },
  parallax: { depth },
  children,
});

const sceneButton = (id, text, dialog, layout, options = {}) => ({
  id,
  tag: "button",
  text,
  action: options.action ?? (dialog ? `open:${dialog}` : undefined),
  destination: options.destination,
  attributes: {
    type: "button",
    ...(dialog && { "aria-controls": dialog, "aria-expanded": "false" }),
    ...options.attributes,
  },
  className: options.className ?? "signpost-link",
  layout: { position: "absolute", ...layout },
});

const soundSpot = (id, label, sound, layout, { hover = false } = {}) => ({
  id,
  tag: "button",
  action: `sound:${sound}`,
  ...(hover && { hoverAction: `sound:${sound}` }),
  attributes: { type: "button", "aria-label": label },
  className: "sound-spot",
  layout: { position: "absolute", ...layout },
});

const soundPulse = (id, layout) => ({
  id,
  className: "sound-pulse",
  attributes: { "aria-hidden": "true" },
  layout: { position: "absolute", ...layout },
  children: [0, 1, 2].map((index) => ({
    id: `${id}-ring-${index}`,
    tag: "span",
    className: `sound-pulse-ring ring-${index}`,
    layout: { position: "absolute", inset: 0 },
  })),
});

const buttonArt = (file) => new URL(`../assets/buttons/${file}`, import.meta.url).href;

// A hand-lettered button: the PNG lettering on a solid panel
// (styled by .glow-button in site.css).
const glowButton = (id, file, label, dialog, layout) => ({
  id,
  tag: "button",
  action: `open:${dialog}`,
  attributes: { type: "button", "aria-controls": dialog, "aria-expanded": "false", "aria-label": label },
  className: "glow-button",
  layout: { position: "absolute", ...layout },
  children: [{
    id: `${id}-lettering`, tag: "img", className: "glow-button-lettering",
    src: buttonArt(file), alt: "",
  }],
});

const socialLink = (id, file, label, href, className = "social-link") => ({
  id,
  tag: "a",
  className,
  attributes: {
    href,
    target: "_blank",
    rel: "noopener noreferrer",
    "aria-label": label,
  },
  children: [{
    id: `${id}-icon`,
    tag: "img",
    className: "social-icon",
    src: socialArt(file),
    alt: "",
  }],
});

const backgroundTileWidth = 3090 / 1741 * SCENE.height;
const mountainWidth = 294;
// The PNG includes large transparent margins. Its lowest ridge edge is near
// source y=1335, not at the bottom of its 2250px canvas. Anchor that edge to
// the sky/land boundary so the mountains don't float below the horizon.
const mountainTop = SCENE.horizon - mountainWidth * 1335 / 6713;
const basecampWidth = 3980 / 2250 * SCENE.height * 1.5;
const fillerWidth = 6993 / 4688 * SCENE.height;

export const sceneElements = [
  // The active SVG is one seam-free half of the original two-copy artwork.
  // Alternate its orientation so the rolling horizon joins at matching edges.
  layer("background", 0.45, -1, Array.from({ length: 5 }, (_, index) =>
    image(`background-tile-${index}`, "background.svg", {
      left: index * backgroundTileWidth, top: 0,
      width: `calc(${backgroundTileWidth} * var(--scene-unit) + 1px)`, height: "100%",
      transform: index % 2 ? "scaleX(-1)" : "none",
    }),
  )),

  layer("mountains", 0.2, 0, [0, 1, 2].map((index) =>
    image(`mountain-tile-${index}`, "mountains.png", {
      left: index * mountainWidth, top: mountainTop, width: mountainWidth,
      transform: index % 2 ? "scaleX(-1)" : "none",
    }, {
      // Discard stray marks in the transparent margins, not the ridge itself.
      style: { clipPath: "inset(52% 0 36.8% 0)" },
    }),
  )),

  image("sun", "sun.png", { left: -8, top: 0, width: 60, zIndex: 0 }, {
    parallax: { depth: 0.78 },
  }),

  {
    id: "planets", className: "scene-element",
    layout: { position: "absolute", left: 310, top: -8, width: 68, aspectRatio: "1487 / 1098", zIndex: 1 },
    parallax: { depth: 0.28 },
    children: [
      image("planet-artwork", "planets.png", { left: 0, top: 0, width: "100%", zIndex: 0 }, {
        alt: "Two luminous planets in the sky",
      }),
      soundPulse("bird-pulse", {
        left: "31%", top: "56%", width: 14, height: 14, transform: "translate(-50%, -50%)", zIndex: 1,
      }),
      image("bird", "bird.png", { left: "6%", top: "25%", width: "50%", zIndex: 2 }, {
        alt: "A bird flying across the planets",
      }),
      soundSpot("bird-sound", "Play bird sound", "spot-bird", {
        left: "16%", top: "38%", width: "30%", height: "36%", zIndex: 3,
      }, { hover: true }),
    ],
  },

  // Filler ground between the checkpoints. Each strip is the ground band of a
  // full-height panel (source canvas 6993×4688), so its horizon meets SCENE.horizon.
  ...[[1, 170], [2, 345]].map(([index, left]) =>
    image(`rocks-filler-${index}`, `rocks-filler-${index}.png`, {
      left, top: 60, width: fillerWidth, zIndex: 2,
    }, {
      parallax: { depth: 0.1 },
      style: { maskImage: "linear-gradient(to right, transparent, #000 8%, #000 92%, transparent)" },
    }),
  ),
  image("portal-ground", "portal-ground.png", { left: 195, top: 5, width: 178, zIndex: 2 }, {
    parallax: { depth: 0.1 },
  }),

  {
    id: "rock-portal", className: "scene-element",
    layout: { position: "absolute", left: 225, bottom: -4, width: 95, aspectRatio: "1971 / 1877", zIndex: 4 },
    parallax: { depth: 0.1 },
    children: [
      soundPulse("heron-pulse", {
        left: "50%", top: "19%", width: 14, height: 14, transform: "translate(-50%, -50%)", zIndex: 0,
      }),
      image("portal-artwork", "rock-portal.png", { left: 0, top: 0, width: "100%", zIndex: 1 }, {
        alt: "A heron perched on a sandstone arch, casting long shadows",
      }),
      soundSpot("heron-sound", "Play heron bird sound", "spot-bird", {
        left: "41%", top: "6%", width: "18%", height: "26%", zIndex: 2,
      }, { hover: true }),
      glowButton("portal-projects", "projects.png", "Projects", "projects-modal", {
        left: "55%", top: "53%", width: 23, transform: "translateX(-50%)", zIndex: 3,
      }),
    ],
  },

  image("bird-shadow", "bird-shadow.png", { left: 375, top: 66, width: 13, zIndex: 3 }, {
    parallax: { depth: 0.1 },
  }),

  {
    id: "robot", className: "scene-element",
    layout: { position: "absolute", left: 16, top: 53, width: 24, aspectRatio: "1 / 1", zIndex: 4 },
    parallax: { depth: 0.1 },
    children: [
      soundPulse("robot-pulse", {
        left: "50%", top: "50%", width: 15, height: 15, transform: "translate(-50%, -50%)", zIndex: 0,
      }),
      image("robot-artwork", "robot.png", { left: 0, top: 0, width: "100%", zIndex: 1 }, {
        alt: "A small robot standing beside the container",
      }),
      soundSpot("robot-sound", "Play robot sound", "spot-robot", {
        left: "15%", top: "8%", width: "70%", height: "85%", zIndex: 2,
      }, { hover: true }),
    ],
  },

  // The basecamp shipping container scaled ~1.5x larger than its original canvas.
  {
    id: "basecamp", className: "scene-element",
    layout: { position: "absolute", left: -24, top: -32, width: basecampWidth, aspectRatio: "3980 / 2250", zIndex: 3 },
    parallax: { depth: 0.1 },
    children: [
      image("basecamp-artwork", "basecamp.png", { left: 0, top: 0, width: "100%" }, {
        alt: "An open shipping container with a shade awning and a storage trunk",
        // The panel's scattered rocks begin above the ground line (~64% down) and
        // would sit on the far mountain band. Hide everything above the ground
        // except the container and awning column (x 28–61% of the canvas).
        style: {
          maskImage: "linear-gradient(to right, transparent 28%, #000 28%, #000 61%, transparent 61%), linear-gradient(to bottom, transparent 63.6%, #000 64.6%)",
        },
      }),
      soundSpot("container-sound", "Play shipping container sound", "spot-container", {
        left: "28%", top: "49%", width: "32%", height: "28%", zIndex: 1,
      }),
    ],
  },
  image("pots", "pots.png", { left: 99, top: 71, width: 31.5, zIndex: 4 }, {
    alt: "Two small jars beside a pot on a tripod stand", parallax: { depth: 0.1 },
  }),

  {
    id: "projector", className: "scene-element",
    layout: { position: "absolute", left: 3.5, top: 68.6, width: 33.6, aspectRatio: "657 / 466", zIndex: 5 },
    parallax: { depth: 0.1 },
    children: [
      image("projector-artwork", "projector.png", { left: 0, top: 0, width: "100%" }, {
        alt: "A projector cabled to a small control box",
      }),
      glowButton("projector-demo-reel", "demo-reel.png", "Demo Reel", "demo-reel-modal", {
        left: "25%", top: "36%", width: 16, transform: "translate(-50%, -50%)",
      }),
    ],
  },

  {
    id: "signpost", className: "scene-element",
    layout: { position: "absolute", left: 118, top: 28.4, width: 64, aspectRatio: "1620 / 2160", zIndex: 5 },
    parallax: { depth: 0.05 },
    children: [
      image("signpost-artwork", "signpost.png", { left: 0, top: 0, width: "100%", height: "100%" }, {
        alt: "Signpost", style: { objectFit: "contain" },
      }),
      sceneButton("signpost-basecamp", "Basecamp", null, {
        left: "33%", top: "45.5%", width: "16%", height: "4.5%", zIndex: 1,
      }, {
        action: "navigate", destination: "start",
        attributes: { "data-signpost-item": "basecamp" },
      }),
      sceneButton("signpost-projects", "Projects", null, {
        left: "50%", top: "43.5%", width: "15%", height: "4.5%", zIndex: 1,
      }, {
        action: "navigate", destination: "portal-projects",
        attributes: { "data-signpost-item": "projects" },
      }),
      sceneButton("signpost-contact", "Contact", null, {
        left: "50.5%", top: "50.5%", width: "15%", height: "4.5%", zIndex: 1,
      }, {
        action: "navigate", destination: "end",
        attributes: { "data-signpost-item": "contact" },
      }),
    ],
  },

  // The moon fills only the middle of its transparent canvas (about x 33–72%,
  // y 18–50%). Centre it over the falls (~x 626) once the scroll reaches the end.
  image("waterfall-moon", "waterfall-moon.png", { left: 616, top: 3, width: 45, zIndex: 1 }, {
    parallax: { depth: 0.6, anchor: "end" },
  }),

  {
    id: "waterfall", className: "scene-element",
    layout: { position: "absolute", left: 450, bottom: 0, width: 220, aspectRatio: "6713 / 2250", zIndex: 4 },
    parallax: { depth: 0 },
    children: [
      image("waterfall-artwork", "waterfall.png", { left: 0, top: 0, width: "100%", zIndex: 1 }, {
        alt: "A waterfall flowing into a pool in a rocky canyon",
      }),
      {
        ...soundSpot("waterfall-sound", "Play waterfall sound", "spot-waterfall", {
          left: "65%", top: "36%", width: "26%", height: "54%", zIndex: 2,
        }, { hover: true }),
        anchorId: "waterfall-contact",
      },
    ],
  },
  {
    id: "waterfall-contact-wrap",
    className: "scene-element",
    layout: { position: "absolute", left: 613, top: 77.5, width: 21, zIndex: 6 },
    parallax: { depth: 0 }, // Locked to the waterfall artwork.
    children: [
      soundPulse("waterfall-pulse", {
        left: "50%", top: "50%", width: 16, height: 16, transform: "translate(-50%, -50%)", zIndex: 0,
      }),
      {
        ...glowButton("waterfall-contact", "contact.png", "Contact", "contact-modal", {
          left: 0, top: 0, width: "100%", zIndex: 1,
        }),
        layout: { position: "relative", width: "100%", zIndex: 1 },
        hoverAction: "sound:spot-waterfall",
      },
    ],
  },
  {
    id: "astronaut", className: "scene-element",
    layout: { position: "absolute", left: 450, bottom: 0, width: 220, aspectRatio: "6713 / 2250", zIndex: 5 },
    // These files share a canvas. Align at the endpoint, with slightly faster
    // foreground movement on the approach to the canyon.
    parallax: { depth: -0.04, anchor: "end" },
    children: [
      image("astronaut-artwork", "astronaut.png", { left: 0, top: 0, width: "100%" }, {
        alt: "Chris in a spacesuit overlooking the canyon",
      }),
      glowButton("astronaut-about", "chris.png", "About Chris", "about-modal", {
        left: "49.5%", top: "56%", width: 17, transform: "translate(-50%, -50%)", zIndex: 2,
      }),
    ],
  },
];

export const landscape = {
  id: "landscape", tag: "main", className: "scroll-container",
  attributes: { "aria-label": "Explore the Steinkampf Audio landscape" },
  layout: { position: "relative", width: "100%", height: "100svh" },
  children: [{
    id: "scene", className: "scene",
    layout: { position: "relative", width: SCENE.width, minWidth: "100%", height: "100%" },
    children: sceneElements,
  }],
};

export const heading = {
  id: "heading", tag: "header", className: "heading",
  layout: { position: "fixed", top: "1vh", left: 0, width: "100%", zIndex: 10 },
  children: [
    {
      id: "heading-title", tag: "h1", className: "heading-title",
      children: [{
        id: "heading-logo", tag: "img", className: "heading-logo",
        src: artwork("logo.png"), alt: "Steinkampf Audio",
      }],
    },
    {
      id: "social-links", tag: "nav", className: "social-links",
      attributes: { "aria-label": "Social media" },
      layout: { position: "absolute", right: "clamp(12px, 2vw, 28px)", top: "50%", transform: "translateY(-50%)" },
      children: [
        socialLink("social-instagram", "instagram.png", "Instagram", "https://www.instagram.com/chris_steinkampf/"),
        socialLink("social-linkedin", "linkedin.png", "LinkedIn", "https://www.linkedin.com/in/chris-steinkampf-570698197/"),
        socialLink("social-imdb", "imdb.png", "IMDb", "https://www.imdb.com/name/nm11447545/", "social-link social-link-imdb"),
        socialLink("social-youtube", "youtube.png", "YouTube", "https://www.youtube.com/@chrissteinkampf3044", "social-link social-link-wide"),
      ],
    },
  ],
};

export const COMPASS = {
  directions: ["N", "NW", "W", "SW", "S", "SE", "E", "NE"],
  step: 360,
  minorTicks: 10,
  animationDuration: 650,
  mouseDrift: 30,
  bar: {
    id: "compass", tag: "nav", className: "compass-bar",
    attributes: { "aria-label": "Landscape compass", tabindex: "0" },
    layout: { position: "fixed", bottom: "2.5%", left: "2.5%", width: "95%", height: `${SCENE.compassHeight}px`, zIndex: 999 },
  },
  pointer: {
    id: "compass-pointer", className: "compass-pointer",
    layout: { position: "absolute", left: "50%", top: 0, width: 0, height: 0, zIndex: 2, transform: "translateX(-50%)" },
  },
  track: {
    id: "compass-track", className: "compass-track",
    layout: { position: "absolute", left: 0, top: "13px" },
  },
  readout: {
    id: "compass-degree", className: "compass-degree", text: "0°",
    layout: { position: "absolute", left: "50%", top: "-28px", transform: "translateX(-50%)" },
  },
};
