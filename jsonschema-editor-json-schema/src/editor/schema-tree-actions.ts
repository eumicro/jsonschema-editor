import type { SchemaNode } from "../model/node.js";
import {
  ArraySchema,
  CompositionSchema,
  ObjectSchema,
} from "../model/index.js";
import type { SchemaPath } from "./schema-editor.js";

export function canAcceptSchemaChildren(node: SchemaNode): boolean {
  return (
    node instanceof ObjectSchema ||
    node instanceof CompositionSchema ||
    node instanceof ArraySchema
  );
}

export function canDeleteSchemaNode(path: SchemaPath): boolean {
  return path.length > 0;
}
