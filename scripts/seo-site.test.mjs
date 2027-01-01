import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
  canonicalSitePath,
  generateExamplesSitemap,
  listPrerenderPaths,
} from "./generate-examples-sitemap.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataRoot = join(root, "jsonschema-editor-examples", "src", "examples", "data");

describe("canonical site paths", () => {
  it("maps the English Vue get-started URL to the landing page", () => {
    assert.equal(canonicalSitePath("/en/get-started/vue"), "/");
    assert.equal(canonicalSitePath("/en/get-started/vue/"), "/");
  });

  it("keeps directory URLs on the trailing-slash form", () => {
    assert.equal(canonicalSitePath("/de/get-started/vue"), "/de/get-started/vue/");
    assert.equal(canonicalSitePath("/en/get-started/react"), "/en/get-started/react/");
    assert.equal(canonicalSitePath("/"), "/");
  });
});

describe("sitemap and prerender paths", () => {
  it("lists the landing page and slash URLs, and prerenders React routes", () => {
    const outDir = mkdtempSync(join(tmpdir(), "jse-seo-"));
    const result = generateExamplesSitemap({
      dataRoot,
      outDir,
      origin: "https://jsonschema-editor.cloudapplication.net",
    });
    const sitemap = readFileSync(join(outDir, "sitemap.xml"), "utf8");
    const prerender = listPrerenderPaths(dataRoot);

    assert.equal(result.paths[0], "/");
    assert.match(sitemap, /<loc>https:\/\/jsonschema-editor\.cloudapplication\.net\/<\/loc>/);
    assert.doesNotMatch(sitemap, /<loc>https:\/\/jsonschema-editor\.cloudapplication\.net\/en\/get-started\/vue\/?<\/loc>/);
    assert.match(
      sitemap,
      /<loc>https:\/\/jsonschema-editor\.cloudapplication\.net\/de\/get-started\/vue\/<\/loc>/,
    );
    assert.match(sitemap, /hreflang="en" href="https:\/\/jsonschema-editor\.cloudapplication\.net\/"/);
    assert.doesNotMatch(sitemap, /<lastmod>/);
    assert.doesNotMatch(sitemap, /\/examples\/react\//);

    assert.ok(prerender.includes("/"));
    assert.ok(prerender.includes("/en/get-started/vue/"));
    assert.ok(prerender.includes("/en/get-started/react/"));
    assert.ok(prerender.includes("/en/examples/react/car-configurator/"));
    assert.ok(prerender.includes("/en/builder/vue/"));
    assert.ok(prerender.includes("/en/builder/react/"));
    assert.match(
      sitemap,
      /<loc>https:\/\/jsonschema-editor\.cloudapplication\.net\/en\/builder\/vue\/<\/loc>/,
    );
    assert.ok(prerender.every((path) => path === "/" || path.endsWith("/")));
  });
});
