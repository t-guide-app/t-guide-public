import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const website = join(root, "_website");
const origin = "https://t-guide.app";
const check = process.argv.includes("--check");
const assetRoot = "/assets/site/";
const editions = [
  { code: "en", tag: "en", name: "English", flag: "gb", path: "/", audio: "en", audioLabels: { en: "English" } },
  { code: "de", tag: "de-DE", name: "Deutsch", flag: "de", path: "/de/", audio: "de", audioLabels: { en: "Englisch", de: "Deutsch" } },
  { code: "pl", tag: "pl-PL", name: "Polski", flag: "pl", path: "/pl/", audio: "en", audioLabels: { en: "Angielski" } },
  { code: "ko", tag: "ko-KR", name: "한국어", flag: "kr", path: "/ko/", audio: "en", audioLabels: { en: "영어" } }
];
const clips = {
  en: [
    ["arafo-preview.mp3", 14.35],
    ["banana-plantation-walls.mp3", 21.94],
    ["guanche-crossing.mp3", 19.53],
    ["alcala-fishing-village.mp3", 11.37],
    ["n_chafirdb_3.mp3", 6.336],
    ["n_guazanord_3.mp3", 7.416],
    ["g_desert_4_0.mp3", 15.048]
  ],
  de: [
    ["de/arafo-volcano-preview.mp3", 15.28],
    ["de/banana-plantation-walls.mp3", 22.48],
    ["de/guanche-crossing.mp3", 21.61],
    ["de/alcala-fishing-village.mp3", 12.42],
    ["de/n_chafirdb_3.mp3", 5.808],
    ["de/n_guazanord_3.mp3", 9.096],
    ["de/g_desert_4_0.mp3", 16.896]
  ]
};
const template = readFileSync(join(website, "home.html"), "utf8");
const masterFile = readFileSync(join(website, "en.json"), "utf8");
const master = JSON.parse(masterFile);
const masterRevision = createHash("sha256").update(JSON.stringify(master)).digest("hex");
const assetRevision = asset => createHash("sha256").update(readFileSync(join(root, asset))).digest("hex").slice(0, 12);
const stylesheetRevision = assetRevision(assetRoot + "site.css");
const playerRevision = assetRevision(assetRoot + "player.js");

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function renderVideo(edition, copy, promo) {
  if (edition.code !== "en" && edition.code !== "de") return "";
  const driveDemo = `${assetRoot}drive-demo-${edition.code}.mp4`;
  const media = `${assetRoot}${promo ? "promo" : "drive-demo"}-${edition.code}`;
  const mp4 = `${media}.mp4`;
  const poster = `${media}.jpg`;
  for (const asset of new Set([mp4, poster, driveDemo])) {
    if (!existsSync(join(root, asset))) throw new Error("Missing video asset " + asset);
  }
  if (promo && (!promo.transcriptLabel?.trim() || !Array.isArray(promo.transcript) ||
      !promo.transcript.length || promo.transcript.some(paragraph => !paragraph?.trim()))) {
    throw new Error("Missing promo narration transcript for " + edition.name);
  }
  const mediaUrl = asset => `${asset}?v=${assetRevision(asset)}`;
  const videoUrl = mediaUrl(mp4);
  const posterUrl = mediaUrl(poster);
  return [
    `    <section class="video-demo${promo ? " video-demo--landscape" : ""}" id="watch" aria-labelledby="watch-heading">`,
    '      <div class="shell video-demo-layout">',
    '        <div class="video-demo-copy">',
    `          <h2 id="watch-heading">${escapeHtml(copy.videoTitle)}</h2>`,
    `          <p>${escapeHtml(promo?.intro ?? copy.videoIntro)}</p>`,
    `          <a href="${videoUrl}">${escapeHtml(copy.videoOpen)}</a>`,
    ...(promo ? [`          <p><a href="${mediaUrl(driveDemo)}">${escapeHtml(promo.driveDemoLink)}</a></p>`] : []),
    '        </div>',
    `        <video controls playsinline preload="none" poster="${posterUrl}" aria-labelledby="watch-heading">`,
    `          <source src="${videoUrl}" type="video/mp4">`,
    '        </video>',
    '      </div>',
    ...(promo ? [
      '      <div class="shell">',
      '        <details class="transcript" id="promo-transcript">',
      `          <summary>${escapeHtml(promo.transcriptLabel)}</summary>`,
      ...promo.transcript.map(paragraph => `          <p>${escapeHtml(paragraph)}</p>`),
      '        </details>',
      '      </div>'
    ] : []),
    '    </section>'
  ].join("\n");
}

function renderOpeningAudio(edition) {
  if (edition.code !== "en") return "";
  const asset = `${assetRoot}opening_host.mp3`;
  if (!existsSync(join(root, asset))) throw new Error("Missing opening audio " + asset);
  const url = `${asset}?v=${assetRevision(asset)}`;
  return [
    '              <audio id="opening-host-audio" preload="none" aria-describedby="opening-host-text" hidden>',
    `                <source src="${url}" type="audio/mpeg">`,
    '              </audio>',
    '              <button type="button" class="hero-radio-stop" hidden>Stop narration</button>'
  ].join("\n");
}

function loadCopy(edition) {
  const copy = edition.code === "en"
    ? master
    : JSON.parse(readFileSync(join(website, edition.code + ".json"), "utf8"));
  for (const [key, value] of Object.entries(master)) {
    if (typeof value === "string" && !copy[key]?.trim()) {
      throw new Error(edition.name + " is missing " + key);
    }
  }
  const clipCount = clips[edition.audio].length;
  for (const key of ["sampleTitles", "sampleTranscripts"]) {
    if (!Array.isArray(copy[key]) || copy[key].length !== clipCount || copy[key].some(item => !item?.trim())) {
      throw new Error(edition.name + " needs " + clipCount + " entries for " + key);
    }
  }
  if (!Array.isArray(copy.steps) || copy.steps.length !== 3 ||
      copy.steps.some(step => !Array.isArray(step) || step.length !== 2 || step.some(item => !item?.trim()))) {
    throw new Error(edition.name + " needs three complete driving steps");
  }
  for (const key of ["play", "pause", "position"]) {
    if (!copy[key].includes("{title}")) throw new Error(edition.name + " needs {title} in " + key);
  }
  return copy;
}

function renderSample(edition, copy, index) {
  const [file, duration, audioLanguage = edition.audio] = clips[edition.audio][index];
  if (!existsSync(join(root, assetRoot, file))) throw new Error("Missing audio file " + file);
  const url = escapeHtml(assetRoot + file);
  const title = escapeHtml(copy.sampleTitles[index]);
  const featured = index === 0;
  const spacing = " ".repeat(featured ? 10 : 12);
  const element = featured ? "span" : "h3";
  const audioLanguageId = "sample-language-" + index;
  const transcriptLabel = audioLanguage === edition.code ? copy.transcript : copy.translatedTranscript;
  const preload = featured ? "metadata" : "none";
  const audioCard = [
    '<div class="audio-card">',
    '  <div class="audio-details">',
    `    <${element} id="sample-title-${index}">${title}</${element}>`,
    `    <span class="audio-language" id="${audioLanguageId}">${escapeHtml(edition.audioLabels[audioLanguage])}</span>`,
    '  </div>',
    `  <audio controls preload="${preload}" aria-label="${title}" aria-describedby="${audioLanguageId}" data-duration="${duration}">`,
    `    <source src="${url}" type="audio/mpeg">`,
    `    <a href="${url}">${escapeHtml(copy.openAudio)}</a>`,
    '  </audio>',
    '</div>',
    '<details class="transcript">',
    `  <summary>${escapeHtml(transcriptLabel)}</summary>`,
    `  <p>${escapeHtml(copy.sampleTranscripts[index])}</p>`,
    '</details>'
  ].map(line => spacing + line).join("\n");

  if (featured) return audioCard;
  return `          <article class="sample" aria-labelledby="sample-title-${index}">\n${audioCard}\n          </article>`;
}

function renderFlag(edition) {
  const url = assetRoot + "flags/" + edition.flag + ".png";
  if (!existsSync(join(root, url))) throw new Error("Missing flag " + url);
  return `<img class="language-flag" src="${url}" width="20" height="20" alt="">`;
}

function renderEdition(edition, copy) {
  const promoPath = join(website, `promo.${edition.code}.json`);
  const promo = existsSync(promoPath) ? JSON.parse(readFileSync(promoPath, "utf8")) : null;
  const alternate = ({ tag, path }) => `  <link rel="alternate" hreflang="${tag}" href="${origin + path}">`;
  const languageLinks = editions.map(language => {
    const active = language.code === edition.code ? ' aria-current="page"' : "";
    return `          <a href="${language.path}" hreflang="${language.tag}" lang="${language.tag}"${active}>${renderFlag(language)}<span>${escapeHtml(language.name)}</span></a>`;
  }).join("\n");
  const steps = copy.steps.map(([title, body]) => [
    "          <li>",
    `            <h3>${escapeHtml(title)}</h3>`,
    `            <p>${escapeHtml(body)}</p>`,
    "          </li>"
  ].join("\n")).join("\n");
  const guideCards = [];
  const navigationCards = [];
  clips[edition.audio].slice(1).forEach(([file], index) => {
    const cards = basename(file).startsWith("n_") ? navigationCards : guideCards;
    cards.push(renderSample(edition, copy, index + 1));
  });
  const videoSection = renderVideo(edition, copy, promo);
  const parts = {
    alternates: [...editions.map(alternate), alternate({ tag: "x-default", path: "/" })].join("\n"),
    currentFlag: renderFlag(edition),
    languageLinks,
    openingAudio: renderOpeningAudio(edition),
    videoSection,
    videoNav: videoSection ? `        <a href="#watch">${escapeHtml(copy.watchVideo)}</a>` : "",
    steps,
    featuredCard: renderSample(edition, copy, 0),
    sampleGrid: guideCards.join("\n"),
    navigationGrid: navigationCards.join("\n")
  };
  const names = {
    ...copy,
    ...edition,
    stylesheetRevision,
    playerRevision,
    mapPath: assetRoot + (edition.code === "en" ? "arafo-map.webp" : "arafo-map-" + edition.code + ".webp"),
    canonical: origin + edition.path,
    featuredTitle: edition.code === "en" ? "The " + copy.sampleTitles[0] : copy.sampleTitles[0],
    languageLabel: copy.languages + " · " + edition.name
  };
  if (!existsSync(join(root, names.mapPath))) throw new Error("Missing map " + names.mapPath);
  return template.replace(/\{\{([a-zA-Z]+)\}\}/g, (_, key) => {
    if (Object.hasOwn(parts, key)) return parts[key];
    if (!Object.hasOwn(names, key)) throw new Error("Unknown website field " + key);
    return escapeHtml(names[key]);
  });
}

const copies = editions.map(edition => ({ edition, copy: loadCopy(edition) }));
const stale = copies
  .filter(({ edition, copy }) => edition.code !== "en" && copy.reviewedEnglishRevision !== masterRevision)
  .map(({ edition }) => edition.name);
if (stale.length) {
  throw new Error("Copy review required for " + stale.join(", ") + " against English revision " + masterRevision);
}

const pages = copies.map(({ edition, copy }) => ({
  file: join(root, edition.path, "index.html"),
  html: renderEdition(edition, copy)
}));
for (const { file, html } of pages) {
  if (check) {
    if (!existsSync(file) || readFileSync(file, "utf8") !== html) {
      throw new Error(file + " needs regeneration");
    }
  } else {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
  }
}
console.log("Verified " + editions.map(edition => edition.tag).join(", ") + " against English " + masterRevision.slice(0, 12));
