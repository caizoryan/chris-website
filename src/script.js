import { createAudio } from "./audio.js";
import { createScene } from "./scene.js";
import { createDialogs } from "./dialogs.js";
import { createNavigation } from "./navigation.js";

// Bootstrap only: definitions, rendering, dialogs, audio and navigation live in
// their own modules. Nothing here needs to know an individual artwork's coordinates.
const audio = createAudio();
const dialogs = createDialogs({
  isMuted: () => audio.muted,
  onOpen: () => audio.play("ui-001", 0.55),
  onClose: () => audio.play("ui-003", 0.55),
  onTabChange: () => audio.play("ui-002", 0.55),
});
const scene = createScene({
  ...audio.actions,
  ...dialogs.actions,
  navigate: ({ config }) => {
    audio.play("ui-002", 0.55);
    navigation.scrollTo(config.destination);
  },
});
const navigation = createNavigation(scene, () => dialogs.isOpen);
audio.updateToggle(scene.registry.get("sound-toggle").element);

document.body.append(
  scene.page,
  scene.title,
  navigation.element,
  ...(audio.element ? [audio.element] : []),
  ...dialogs.elements,
);
dialogs.connect(scene.registry, [scene.page, scene.title, navigation.element]);
scene.updateParallax();
navigation.refresh();
