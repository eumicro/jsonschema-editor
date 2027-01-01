import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canonicalAppPath,
  parseAppLocation,
  pathFor,
  withTrailingSlash,
} from "./app-routing.ts";

describe("app routing SEO paths", () => {
  it("treats the site root as the English Vue landing page", () => {
    const location = parseAppLocation("/", {
      defaultExampleId: "car-configurator",
      ownedStack: "vue",
    });
    assert.deepEqual(location, {
      locale: "en",
      page: "get-started",
      stack: "vue",
      exampleId: "car-configurator",
    });
    assert.equal(
      pathFor({
        locale: "en",
        page: "get-started",
        stack: "vue",
        defaultExampleId: "car-configurator",
        ownedStack: "vue",
      }),
      "/",
    );
  });

  it("canonicalizes the English Vue get-started URL to the landing page", () => {
    assert.equal(canonicalAppPath("/en/get-started/vue"), "/");
    assert.equal(canonicalAppPath("/en/get-started/vue/"), "/");
    assert.equal(canonicalAppPath("/"), "/");
  });

  it("emits trailing slashes for directory routes", () => {
    assert.equal(withTrailingSlash("/de/imprint"), "/de/imprint/");
    assert.equal(
      pathFor({
        locale: "de",
        page: "get-started",
        stack: "vue",
        defaultExampleId: "car-configurator",
        ownedStack: "vue",
      }),
      "/de/get-started/vue/",
    );
    assert.equal(
      pathFor({
        locale: "en",
        page: "examples",
        stack: "react",
        exampleId: "car-configurator",
        defaultExampleId: "car-configurator",
        ownedStack: "react",
      }),
      "/en/examples/react/car-configurator/",
    );
    assert.equal(
      pathFor({
        locale: "de",
        page: "builder",
        stack: "vue",
        defaultExampleId: "car-configurator",
        ownedStack: "vue",
      }),
      "/de/builder/vue/",
    );
  });

  it("parses builder URLs for both stacks", () => {
    assert.deepEqual(
      parseAppLocation("/de/builder/vue/", {
        defaultExampleId: "car-configurator",
        ownedStack: "vue",
      }),
      {
        locale: "de",
        page: "builder",
        stack: "vue",
        exampleId: "car-configurator",
      },
    );
    assert.equal(
      pathFor({
        locale: "en",
        page: "builder",
        stack: "react",
        defaultExampleId: "field-extensions-qa",
        ownedStack: "react",
      }),
      "/en/builder/react/",
    );
  });
});
