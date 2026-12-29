import { ObjectSchema } from "../model/object-schema.js";
import type { SchemaNode } from "../model/node.js";

/**
 * Renames rule references to `oldName` on `object` and on every enclosing object
 * that addresses the field through a nested path.
 */
export function renameRuleReferences(
  root: SchemaNode,
  objectPath: readonly string[],
  oldName: string,
  newName: string,
  lookup: (path: string[]) => SchemaNode | undefined,
): void {
  const target = lookup([...objectPath]);
  if (target instanceof ObjectSchema) target.rules.renameField([oldName], newName);
  const relative = [oldName];
  for (let length = objectPath.length - 1; length >= 0; length -= 1) {
    const ancestor = length === 0 ? root : lookup(objectPath.slice(0, length));
    if (!(ancestor instanceof ObjectSchema)) return;
    const segment = objectPath[length];
    if (!ancestor.getProperty(segment)) return;
    relative.unshift(segment);
    ancestor.rules.renameField(relative, newName);
  }
}
