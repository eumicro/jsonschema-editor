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

const strategies = files.map((name) => {
  const source = fs.readFileSync(path.join(strategiesDir, name), "utf8");
  const className = source.match(/export class (\w+KeywordStrategy)\b/)?.[1];
  if (!className) throw new Error(`No exported keyword strategy class found in ${name}`);
  return { className, module: `./${name.replace(/\.ts$/, ".js")}` };
});

// Reference every strategy explicitly: the package declares "sideEffects": false,
// so bundlers drop modules that are only imported for their side effects.
const imports = strategies
  .map(({ className, module }) => `import { ${className} } from "${module}";`)
  .join("\n");
const entries = strategies.map(({ className }) => `  ${className},`).join("\n");

const contents = `${imports}
import type { SchemaKeywordStrategy } from "./schema-keyword-strategy.js";

export const BUILT_IN_SCHEMA_KEYWORD_STRATEGIES: readonly (new () => SchemaKeywordStrategy)[] = [
${entries}
];
`;

fs.writeFileSync(output, contents);
