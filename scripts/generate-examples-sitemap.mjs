import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LOCALES = ["de", "en", "fr", "it", "pl", "uk", "ru", "zh", "ja"];
const STACKS = ["vue", "react"];
/** SEO canonical stack only — React URLs stay reachable and canonicalize to Vue. */
const SEO_STACK = "vue";
const DEFAULT_ORIGIN = "https://jsonschema-editor.cloudapplication.net";

/**
 * Directory URLs are served with a trailing slash. The English Vue get-started
 * page is the public landing page and canonicalizes to the site root.
 *
 * @param {string} path
 */
export function canonicalSitePath(path) {
  const withSlash = path === "/" || path === "" ? "/" : `${path.replace(/\/+$/, "")}/`;
  if (withSlash === "/en/get-started/vue/") return "/";
  return withSlash;
}

/**
 * Build sitemap.xml + robots.txt from public example metas and app locales.
 * Sitemap lists canonical Vue URLs, including the landing page `/`.
 *
 * @param {object} options
 * @param {string} options.dataRoot Absolute path to examples data (…/src/examples/data)
 * @param {string} options.outDir Absolute path to assembled site root
 * @param {string} [options.origin] Site origin without trailing slash
 * @param {string} [options.cnamePath] Optional CNAME file to derive origin
 */
export function generateExamplesSitemap({ dataRoot, outDir, origin, cnamePath }) {
  const siteOrigin = resolveOrigin(origin, cnamePath);
  const exampleIds = publicExampleIds(dataRoot);

  /** @type {{ path: string, priority: string, changefreq: string, alternateTemplate: string }[]} */
  const pages = [
    {
      path: "/",
      priority: "1.0",
      changefreq: "weekly",
      alternateTemplate: `/get-started/${SEO_STACK}`,
    },
  ];

  for (const locale of LOCALES) {
    if (locale === "en") continue;
    pages.push({
      path: canonicalSitePath(`/${locale}/get-started/${SEO_STACK}`),
      priority: "0.9",
      changefreq: "weekly",
      alternateTemplate: `/get-started/${SEO_STACK}`,
    });
  }

  for (const exampleId of exampleIds) {
    for (const locale of LOCALES) {
      pages.push({
        path: canonicalSitePath(`/${locale}/examples/${SEO_STACK}/${exampleId}`),
        priority: "0.8",
        changefreq: "weekly",
        alternateTemplate: `/examples/${SEO_STACK}/${exampleId}`,
      });
    }
  }

  for (const locale of LOCALES) {
    pages.push({
      path: canonicalSitePath(`/${locale}/builder/${SEO_STACK}`),
      priority: "0.7",
      changefreq: "weekly",
      alternateTemplate: `/builder/${SEO_STACK}`,
    });
  }

  for (const locale of LOCALES) {
    pages.push({
      path: canonicalSitePath(`/${locale}/imprint`),
      priority: "0.3",
      changefreq: "yearly",
      alternateTemplate: "/imprint",
    });
  }

  const urlEntries = pages.map((page) => {
    const loc = `${siteOrigin}${page.path === "/" ? "/" : page.path}`;
    const alternateTemplate = page.alternateTemplate;
    const alternates = LOCALES.map((alt) => {
      const href = alternateHref(siteOrigin, alt, alternateTemplate);
      return `    <xhtml:link rel="alternate" hreflang="${alt}" href="${escapeXml(href)}"/>`;
    }).join("\n");
    const xDefault = alternateHref(siteOrigin, "en", alternateTemplate);
    return `  <url>
    <loc>${escapeXml(loc)}</loc>
${alternates}
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(xDefault)}"/>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`;
  });

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlEntries.join("\n")}
</urlset>
`;

  const robots = `User-agent: *
Allow: /

Sitemap: ${siteOrigin}/sitemap.xml
`;

  writeFileSync(join(outDir, "sitemap.xml"), sitemap, "utf8");
  writeFileSync(join(outDir, "robots.txt"), robots, "utf8");

  return {
    origin: siteOrigin,
    exampleCount: exampleIds.length,
    urlCount: urlEntries.length,
    paths: pages.map((page) => page.path),
  };
}

/** Paths written as static HTML so crawlers receive HTTP 200 and page content. */
export function listPrerenderPaths(dataRoot) {
  const exampleIds = publicExampleIds(dataRoot);
  const paths = ["/"];
  for (const locale of LOCALES) {
    for (const stack of STACKS) {
      paths.push(canonicalSitePath(`/${locale}/get-started/${stack}`));
      // English Vue get-started canonicalizes to `/`, but the locale URL stays reachable.
      if (locale === "en" && stack === "vue") paths.push("/en/get-started/vue/");
      paths.push(canonicalSitePath(`/${locale}/builder/${stack}`));
      for (const exampleId of exampleIds) {
        paths.push(canonicalSitePath(`/${locale}/examples/${stack}/${exampleId}`));
      }
    }
    paths.push(canonicalSitePath(`/${locale}/imprint`));
  }
  return [...new Set(paths)];
}

function alternateHref(siteOrigin, locale, pathTemplate) {
  return `${siteOrigin}${canonicalSitePath(`/${locale}${pathTemplate}`)}`;
}

function resolveOrigin(origin, cnamePath) {
  if (origin) return origin.replace(/\/+$/, "");
  if (cnamePath && existsSync(cnamePath)) {
    const host = readFileSync(cnamePath, "utf8").trim().split(/\s+/)[0];
    if (host) return `https://${host}`;
  }
  return DEFAULT_ORIGIN;
}

function publicExampleIds(dataRoot) {
  if (!existsSync(dataRoot)) {
    throw new Error(`Examples data root missing: ${dataRoot}`);
  }
  const ids = [];
  for (const id of readdirSync(dataRoot, { withFileTypes: true })) {
    if (!id.isDirectory()) continue;
    const metaPath = join(dataRoot, id.name, "meta.json");
    if (!existsSync(metaPath)) continue;
    const meta = JSON.parse(readFileSync(metaPath, "utf8"));
    if (meta.visibility === "public") ids.push(id.name);
  }
  return ids.sort();
}

function escapeXml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}
