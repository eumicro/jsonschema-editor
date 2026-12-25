import { statSync } from "node:fs";
import { resolve } from "node:path";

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
