import { mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const budgets = [
  { file: "jsonschema-editor-vue/dist/jsonschema-editor-vue.js", maxKb: 700 },
  { file: "jsonschema-editor-react/dist/jsonschema-editor-react.js", maxKb: 700 },
  { file: "jsonschema-editor-vue-extensions/dist/jsonschema-editor-vue-extensions.js", maxKb: 1200 },
  { file: "jsonschema-editor-react-extensions/dist/jsonschema-editor-react-extensions.js", maxKb: 1200 },
];

let failed = false;
for (const budget of budgets) {
  const path = resolve(budget.file);
  const sizeKb = statSync(path).size / 1024;
  const ok = sizeKb <= budget.maxKb;
  console.log(`${ok ? "OK" : "OVER"} ${budget.file}: ${sizeKb.toFixed(1)} KiB (budget ${budget.maxKb} KiB)`);
  if (!ok) failed = true;
}

if (failed) {
  process.exit(1);
}

// Bundlers drop modules that are only imported for side effects when a package
// declares "sideEffects": false, so check that the built-in keyword strategies
// survive a production bundle.
const requireFromVue = createRequire(resolve("jsonschema-editor-vue/package.json"));
const { build } = await import(pathToFileURL(requireFromVue.resolve("vite")).href);
const outDir = mkdtempSync(join(tmpdir(), "jse-bundle-check-"));
const entry = join(outDir, "entry.mjs");
writeFileSync(
  entry,
  `import { listSchemaAttributeFields, schemaFromJSON } from ${JSON.stringify(resolve("jsonschema-editor-json-schema/dist/index.js"))};
export const names = listSchemaAttributeFields(schemaFromJSON({ type: "string" })).map((field) => field.name);
`,
);
try {
  await build({
    configFile: false,
    root: resolve("jsonschema-editor-vue"),
    logLevel: "error",
    build: {
      outDir: join(outDir, "out"),
      minify: false,
      rolldownOptions: {
        input: entry,
        preserveEntrySignatures: "strict",
        output: { entryFileNames: "bundle.mjs", format: "es" },
      },
    },
  });
  const { names } = await import(pathToFileURL(join(outDir, "out", "bundle.mjs")).href);
  const missing = ["title", "description", "minLength", "maxLength", "pattern", "format", "enum", "default", "const", "examples"].filter(
    (name) => !names.includes(name),
  );
  if (missing.length) {
    console.log(`MISSING keyword strategies in production bundle: ${missing.join(", ")}`);
    process.exitCode = 1;
  } else {
    console.log("OK keyword strategies survive a production bundle");
  }
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
