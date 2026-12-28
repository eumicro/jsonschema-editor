import type { SchemaDocument } from "../../document.js";
import type { SchemaNode } from "../../model/index.js";
import type { SchemaPath } from "../schema-editor.js";

export type SchemaKeywordGroup =
  | "identity"
  | "presentation"
  | "validation"
  | "structure"
  | "extensions";

export interface SchemaKeywordContext {
  node: SchemaNode;
  document?: SchemaDocument;
  path?: SchemaPath;
}

export interface SchemaKeywordStrategy {
  readonly keyword: string;
  readonly labelKey: string;
  readonly group: SchemaKeywordGroup;
  readonly priority: number;
  readonly order: number;
  readonly control: string;

  appliesTo(context: SchemaKeywordContext): boolean;
  matches(context: SchemaKeywordContext): boolean;
  read(context: SchemaKeywordContext): unknown;
  write(context: SchemaKeywordContext, value: unknown): void;
}

export interface ResolvedSchemaKeyword {
  keyword: string;
  labelKey: string;
  group: SchemaKeywordGroup;
  priority: number;
  order: number;
  control: string;
  strategy: SchemaKeywordStrategy;
}

export const SCHEMA_KEYWORD_GROUP_ORDER: readonly SchemaKeywordGroup[] = [
  "identity",
  "presentation",
  "validation",
  "structure",
  "extensions",
];

export abstract class SchemaKeywordStrategyBase implements SchemaKeywordStrategy {
  abstract readonly keyword: string;
  abstract readonly labelKey: string;
  abstract readonly group: SchemaKeywordGroup;
  abstract readonly control: string;
  abstract readonly order: number;
  readonly priority: number = 10;

  abstract appliesTo(context: SchemaKeywordContext): boolean;

  matches(context: SchemaKeywordContext): boolean {
    return this.appliesTo(context);
  }

  abstract read(context: SchemaKeywordContext): unknown;
  abstract write(context: SchemaKeywordContext, value: unknown): void;
}
