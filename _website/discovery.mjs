export const origin = "https://t-guide.app";
export const demoInstallUrl = "https://play.google.com/store/apps/details?id=com.tguide.modular";

export const homeGroup = {
  defaultPath: "/",
  pages: [
    { code: "en", tag: "en", name: "English", flag: "gb", path: "/", audio: "en", audioLabels: { en: "English" } },
    { code: "de", tag: "de-DE", name: "Deutsch", flag: "de", path: "/de/", audio: "de", audioLabels: { en: "Englisch", de: "Deutsch" } },
    { code: "pl", tag: "pl-PL", name: "Polski", flag: "pl", path: "/pl/", audio: "en", audioLabels: { en: "Angielski" } },
    { code: "ko", tag: "ko-KR", name: "한국어", flag: "kr", path: "/ko/", audio: "en", audioLabels: { en: "영어" } }
  ]
};

export const disclosures = [
  { path: "/stitcher-method-v1.html", title: "Stitcher Method v1" },
  { path: "/parallel-gpx-trigger-v1.html", title: "Parallel GPX Trigger Handling v1" }
];

const publicGroups = [homeGroup, ...disclosures.map(page => ({ pages: [page] }))];

export function escapeMarkup(text) {
  return String(text).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

export function alternatesFor(group) {
  if (group.pages.length < 2) return [];
  const alternates = group.pages.map(({ tag, path }) => ({ tag, url: new URL(path, origin).href }));
  if (group.defaultPath) alternates.push({ tag: "x-default", url: new URL(group.defaultPath, origin).href });
  return alternates;
}

export function renderSitemap() {
  const entries = publicGroups.flatMap(({ pages }) => pages.map(({ path }) => [
    "  <url>",
    `    <loc>${escapeMarkup(new URL(path, origin).href)}</loc>`,
    "  </url>"
  ].join("\n")));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    "</urlset>",
    ""
  ].join("\n");
}

export function renderRobots() {
  return [
    "User-agent: *",
    "Allow: /",
    "",
    "User-agent: OAI-SearchBot",
    "User-agent: Googlebot",
    "User-agent: bingbot",
    "User-agent: PerplexityBot",
    "Allow: /",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    ""
  ].join("\n");
}

export function renderPageSchema(page, copy, mainEntity) {
  const canonical = new URL(page.path, origin).href;
  const siteId = `${origin}/#website`;
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": siteId,
        url: `${origin}/`,
        name: "T-Guide",
        inLanguage: homeGroup.pages.map(({ tag }) => tag)
      },
      {
        "@type": "WebPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: copy.title,
        description: copy.description,
        inLanguage: page.tag,
        isPartOf: { "@id": siteId },
        mainEntity: { "@id": mainEntity["@id"] }
      },
      mainEntity
    ]
  };
  const json = JSON.stringify(graph, null, 2).replace(/</g, "\\u003c");
  return `  <script type="application/ld+json">\n${json.split("\n").map(line => "    " + line).join("\n")}\n  </script>`;
}

export function demoSchema(copy) {
  return {
    "@type": "SoftwareApplication",
    "@id": `${origin}/#app`,
    url: `${origin}/`,
    name: "T-Guide",
    description: copy.description,
    creativeWorkStatus: copy.developmentStatus,
    applicationCategory: "TravelApplication",
    operatingSystem: "Android",
    inLanguage: ["en", "de"],
    installUrl: demoInstallUrl,
    spatialCoverage: { "@type": "Place", name: copy.island },
    featureList: copy.steps.map(([, body]) => body)
  };
}
