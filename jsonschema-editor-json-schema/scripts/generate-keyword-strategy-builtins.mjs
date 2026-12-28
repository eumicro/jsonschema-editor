import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const strategiesDir = path.join(root, "src", "editor", "keyword-strategies");
const output = path.join(strategiesDir, "builtins.ts");

const files = fs
  .readdirSync(strategiesDir)
  .filter((name) => name.endsWith("-keyword-strategy.ts") && name !== "schema-keyword-strategy.ts")
  .sort();

const imports = files
  .map((name) => `import "./${name.replace(/\.ts$/, ".js")}";`)
  .join("\n");

const contents = `${imports}\n\nexport function loadBuiltInSchemaKeywordStrategies(): void {}\n`;

fs.writeFileSync(output, contents);
