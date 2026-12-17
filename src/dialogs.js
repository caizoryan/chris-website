import { createElement } from "./element.js";
import { PROJECT_CATEGORIES, projects } from "./project-data.js";

const buttonArt = (file) => new URL(`../assets/buttons/${file}`, import.meta.url).href;
const aboutArt = (file) => new URL(`../assets/about/${file}`, import.meta.url).href;

const closeButton = (id, label) => ({
  id: `${id}-close`,
  tag: "button",
  className: "projects-close",
  text: "X",
  attributes: { type: "button", "aria-label": `Close ${label.toLowerCase()}` },
  action: `close:${id}`,
});

const dialogDefinition = (id, title, children, options = {}) => ({
  id,
  className: "projects-container",
  layout: { position: "fixed", inset: 0, zIndex: 1100 },
  attributes: {
    role: "dialog", "aria-modal": "true", "aria-hidden": "true",
    "aria-labelledby": `${id}-title`, inert: true,
  },
  ...options,
  children: [{
    id: `${id}-panel`,
    className: `projects-panel ${options.panelClass ?? ""}`.trim(),
    layout: { position: "relative" },
    children: [
      ...(options.customHeader
        ? []
        : [{
          id: `${id}-header`, className: "projects-header",
          children: [
            options.titleArt
              ? {
                id: `${id}-title`, tag: "h2", className: "projects-title-art",
                attributes: { "aria-label": title },
                children: [{
                  id: `${id}-title-img`, tag: "img", className: "projects-title-img",
                  src: buttonArt(options.titleArt), alt: title,
                }],
              }
              : { id: `${id}-title`, tag: "h2", text: title },
            closeButton(id, title),
          ],
        }]),
      ...children,
    ],
  }],
});

const projectCard = ({ id, src, title, category, href }) => ({
  id: `project-${id}`,
  tag: "a",
  className: "project-card",
  attributes: {
    href,
    target: "_blank",
    rel: "noopener noreferrer",
    "data-category": category,
  },
  children: [
    {
      id: `project-${id}-image`,
      tag: "img",
      className: "project-card-image",
      src,
      alt: title,
      attributes: { loading: "lazy" },
    },
    {
      id: `project-${id}-title`,
      tag: "span",
      className: "project-card-title",
      text: title,
    },
  ],
});

export const dialogDefinitions = [
  dialogDefinition("projects-modal", "Projects", [
    {
      id: "project-tabs",
      className: "project-tabs",
      attributes: { role: "tablist", "aria-label": "Project categories" },
      children: PROJECT_CATEGORIES.map(({ id, label }, index) => ({
        id: `project-tab-${id}`,
        tag: "button",
        className: `project-tab${index === 0 ? " is-active" : ""}`,
        text: label,
        action: `tab:${id}`,
        attributes: {
          type: "button",
          role: "tab",
          "aria-selected": String(index === 0),
          "data-category": id,
        },
      })),
    },
    {
      id: "project-grid",
      className: "project-grid",
      attributes: { role: "tabpanel" },
      children: projects.map(projectCard),
    },
  ], {
    panelClass: "projects-showcase-panel",
    titleArt: "projects.png",
  }),

  dialogDefinition("demo-reel-modal", "Demo Reel", [{
    id: "demo-reel-frame", tag: "iframe", className: "demo-reel-frame",
    attributes: {
      title: "Chris Steinkampf Demo Reel",
      allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
      referrerpolicy: "strict-origin-when-cross-origin", allowfullscreen: true,
    },
  }], {
    panelClass: "demo-reel-panel",
    embed: { id: "demo-reel-frame", src: "https://www.youtube.com/embed/s0UI4r9OnFA" },
  }),

  dialogDefinition("about-modal", "Chris", [
    {
      id: "about-modal-bar",
      className: "modal-topbar",
      children: [closeButton("about-modal", "About Chris")],
    },
    {
      id: "about-modal-content",
      className: "about-content",
      children: [
        {
          id: "about-headshot",
          tag: "img",
          className: "about-headshot",
          src: aboutArt("chris-headshot.png"),
          alt: "Chris Steinkampf headshot",
        },
        {
          id: "about-bio",
          className: "about-bio",
          children: [
            { id: "about-modal-title", tag: "h2", className: "about-name", text: "Chris" },
            { id: "about-role", tag: "p", className: "about-role", text: "FOUNDER, AUDIO DIRECTOR" },
            { id: "about-highlight", tag: "p", className: "about-highlight", text: "Forever curious" },
          ],
        },
      ],
    },
  ], {
    panelClass: "about-panel",
    customHeader: true,
  }),

  dialogDefinition("contact-modal", "Contact", [
    {
      id: "contact-modal-bar",
      className: "modal-topbar",
      children: [closeButton("contact-modal", "Contact")],
    },
    {
      id: "contact-modal-content",
      className: "contact-content",
      children: [
        {
          id: "contact-modal-title",
          tag: "h2",
          className: "contact-title",
          attributes: { "aria-label": "Contact" },
          children: [{
            id: "contact-title-img",
            tag: "img",
            className: "contact-title-img",
            src: buttonArt("contact.png"),
            alt: "Contact",
          }],
        },
        {
          id: "contact-email",
          tag: "a",
          className: "contact-email",
          text: "steinkampfc@gmail.com",
          attributes: { href: "mailto:steinkampfc@gmail.com" },
        },
      ],
    },
  ], {
    panelClass: "contact-panel",
    customHeader: true,
  }),
];

export function createDialogs({ onOpen, onClose, onTabChange, isMuted } = {}) {
  const registry = new Map();
  const actions = {};
  let activeDialog = null;
  let activeCategory = PROJECT_CATEGORIES[0].id;
  let previousFocus = null;
  let triggers = [];
  let background = [];

  function syncProjectCategory() {
    for (const { id } of PROJECT_CATEGORIES) {
      const tab = registry.get(`project-tab-${id}`)?.element;
      if (!tab) continue;
      const active = id === activeCategory;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    }
    for (const project of projects) {
      const card = registry.get(`project-${project.id}`)?.element;
      if (!card) continue;
      card.hidden = project.category !== activeCategory;
    }
  }

  function synchronize() {
    for (const definition of dialogDefinitions) {
      const element = registry.get(definition.id).element;
      const open = definition.id === activeDialog;
      element.inert = !open;
      element.classList.toggle("is-open", open);
      element.setAttribute("aria-hidden", String(!open));
    }
    for (const { config, element } of triggers) {
      element.setAttribute("aria-expanded", String(config.attributes["aria-controls"] === activeDialog));
    }
    for (const element of background) element.inert = activeDialog !== null;
  }

  function close() {
    if (!activeDialog) return;
    const definition = dialogDefinitions.find(({ id }) => id === activeDialog);
    // Unload the reel on close to stop audio; it isn't requested before opening.
    if (definition.embed) registry.get(definition.embed.id).element.removeAttribute("src");
    activeDialog = null;
    synchronize();
    onClose?.(definition.id);
    previousFocus?.focus({ preventScroll: true });
  }

  function open(id) {
    if (activeDialog === id) return;
    if (activeDialog) close();
    previousFocus = document.activeElement;
    activeDialog = id;
    const definition = dialogDefinitions.find(dialog => dialog.id === id);
    if (definition.embed) {
      const url = new URL(definition.embed.src);
      if (isMuted?.()) url.searchParams.set("mute", "1");
      registry.get(definition.embed.id).element.src = url.href;
    }
    synchronize();
    onOpen?.(id);
    registry.get(`${id}-close`).element.focus({ preventScroll: true });
  }

  for (const { id } of dialogDefinitions) {
    actions[`open:${id}`] = () => open(id);
    actions[`close:${id}`] = close;
  }
  for (const { id } of PROJECT_CATEGORIES) {
    actions[`tab:${id}`] = () => {
      if (activeCategory === id) return;
      activeCategory = id;
      syncProjectCategory();
      onTabChange?.(id);
    };
  }
  const instances = dialogDefinitions.map(config => createElement(config, { registry, actions }));
  syncProjectCategory();

  for (const { element } of instances) {
    element.addEventListener("click", event => { if (event.target === element) close(); });
  }

  document.addEventListener("keydown", (event) => {
    if (!activeDialog) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
    if (event.key !== "Tab") return;
    const dialog = registry.get(activeDialog).element;
    const focusable = [...dialog.querySelectorAll("button, a[href], iframe, input, select, textarea, [tabindex]")]
      .filter(element => element.tabIndex >= 0 && element.getClientRects().length);
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  return {
    actions,
    elements: instances.map(({ element }) => element),
    get isOpen() { return activeDialog !== null; },
    connect(sceneRegistry, backgroundElements) {
      triggers = [...sceneRegistry.values()].filter(({ config }) => config.attributes?.["aria-controls"]);
      background = backgroundElements;
      synchronize();
    },
  };
}
