const project = (id, file, title, category, href) => ({
  id,
  src: new URL(`../assets/projects/${file}`, import.meta.url).href,
  title,
  category,
  href,
});

export const PROJECT_CATEGORIES = [
  { id: "games", label: "GAMES" },
  { id: "other", label: "OTHER" },
];

export const projects = [
  project(
    "distant-light-prologue",
    "distant-light-prologue.jpg",
    "Distant Light Prologue",
    "games",
    "https://store.steampowered.com/app/4785580/Distant_Light_Prologue/",
  ),
  project(
    "the-calling",
    "the-calling.jpg",
    "The Calling",
    "games",
    "https://store.steampowered.com/app/3830400/The_Calling/",
  ),
  project(
    "altdeus-beyond-chronos",
    "altdeus-beyond-chronos.jpg",
    "AltDeus: Beyond Chronos",
    "games",
    "https://store.steampowered.com/app/1502080/ALTDEUS_Beyond_Chronos/",
  ),
  project(
    "cosmos-unseen",
    "cosmos-unseen.jpg",
    "Cosmos Unseen",
    "games",
    "https://play.google.com/store/apps/details?id=com.atlanticstudios.blackholes&hl=en_CA",
  ),
  project(
    "monaco-2",
    "monaco-2.jpg",
    "Monaco 2",
    "games",
    "https://store.steampowered.com/app/1063030/Monaco_2/",
  ),
  project(
    "elong-plug",
    "elong-plug.jpg",
    "Elong Plug",
    "games",
    "https://store.steampowered.com/app/2172030/Elong_Plug/",
  ),
  project(
    "come-dine-with-me-canada",
    "come-dine-with-me-canada.jpg",
    "Come Dine With Me Canada",
    "other",
    "https://citytvplus.ca/show/Come_Dine_With_Me_Canada_2025_289166",
  ),
  project(
    "breeder",
    "breeder.jpg",
    "Breeder",
    "other",
    "https://www.imdb.com/title/tt9213874/",
  ),
  project(
    "ironman-and-his-awesome-friends",
    "ironman-and-his-awesome-friends.jpg",
    "Ironman and His Awesome Friends",
    "other",
    "https://www.disneyplus.com/en-ca/browse/entity-0e39b3fb-9136-4cae-85b3-7c4fef470e3b",
  ),
  project(
    "lego-dreamzzz",
    "lego-dreamzzz.jpg",
    "Lego DreamzZz",
    "other",
    "https://www.imdb.com/title/tt27613744/?ref_=vp_ov_t",
  ),
  project(
    "esluna-the-crown-of-babylon",
    "esluna-the-crown-of-babylon.jpg",
    "Esluna: The Crown of Babylon",
    "other",
    "https://www.imdb.com/title/tt13533782/?_ssoLoop=1",
  ),
  project(
    "shutterstock-sound-effects-library",
    "shutterstock-sound-effects-library.jpg",
    "Shutterstock: Sound Effects Library",
    "other",
    "https://www.shutterstock.com/sound-effects",
  ),
];
