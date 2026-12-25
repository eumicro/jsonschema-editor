import type { SchemaDocument } from "./document.js";
import type { ArraySchema, CompositionSchema, ObjectSchema, SchemaNode } from "./model/index.js";
import { parseScope } from "./scope.js";

function resolve(document: SchemaDocument, node: SchemaNode): SchemaNode {
  return document.resolveNode(node);
}

function childNode(
  document: SchemaDocument,
  node: SchemaNode,
  segment: string,
): SchemaNode | undefined {
  const current = resolve(document, node);

  if (current.nodeKind === "object") {
    return (current as ObjectSchema).properties.get(segment);
  }

  if (current.nodeKind === "array" && /^\d+$/.test(segment)) {
    return (current as ArraySchema).items ?? undefined;
  }

  if (current.nodeKind === "composition") {
    const composition = current as CompositionSchema;
    const branches = [...composition.allOf, ...composition.oneOf, ...composition.anyOf];
    for (const branch of branches) {
      const child = childNode(document, branch, segment);
      if (child) return child;
    }
  }

  return undefined;
}

function nodeRequires(document: SchemaDocument, node: SchemaNode, propertyName: string): boolean {
  const current = resolve(document, node);
  if (current.nodeKind === "object") {
    return (current as ObjectSchema).required.includes(propertyName);
  }
  if (current.nodeKind === "composition") {
    const composition = current as CompositionSchema;
    const branches = [...composition.allOf, ...composition.oneOf, ...composition.anyOf];
    return branches.some((branch) => nodeRequires(document, branch, propertyName));
  }
  return false;
}

/** True when the property addressed by `scope` is listed in its parent `required`. */
export function isRequiredAtScope(document: SchemaDocument, scope: string): boolean {
  const path = parseScope(scope);
  if (path.length === 0) return false;

  const propertyName = path[path.length - 1];
  if (/^\d+$/.test(propertyName)) return false;

  let current: SchemaNode = document.root;
  for (let index = 0; index < path.length - 1; index += 1) {
    const next = childNode(document, current, path[index]);
    if (!next) return false;
    current = next;
  }

  return nodeRequires(document, current, propertyName);
}
