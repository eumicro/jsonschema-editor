import type { ObjectSchema, SchemaNode } from "./model/index.js";

function isObjectSchemaNode(node: SchemaNode): node is ObjectSchema {
  return node.nodeKind === "object";
}

function branchRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

/**
 * Builds instance data for a oneOf/anyOf branch.
 * Restores cached values, copies keys that still exist on the target branch,
 * applies `const` and explicit `default`, and leaves other properties unset.
 */
export function createOneOfBranchValue(
  branch: SchemaNode,
  current: Record<string, unknown>,
  cached?: Record<string, unknown>,
): Record<string, unknown> {
  if (!isObjectSchemaNode(branch)) {
    return { ...branchRecord(cached) };
  }

  const next: Record<string, unknown> = {};
  const source = cached ?? current;

  for (const [name, prop] of branch.properties) {
    if (Object.hasOwn(source, name)) {
      next[name] = source[name];
    } else if (prop.defaultValue !== undefined) {
      next[name] = prop.defaultValue;
    }
    if (prop.constValue !== undefined) {
      next[name] = prop.constValue;
    }
  }

  return next;
}

/** Stores the branch being left so a later switch can restore it. */
export function rememberOneOfBranch(
  cache: Map<number, Record<string, unknown>>,
  index: number,
  current: Record<string, unknown>,
): void {
  cache.set(index, { ...current });
}

function branchPropertyKeys(
  branch: SchemaNode,
  resolveNode: (node: SchemaNode) => SchemaNode,
): string[] {
  const resolved = resolveNode(branch);
  if (!isObjectSchemaNode(resolved)) return [];
  return [...resolved.properties.keys()];
}

/**
 * Picks the oneOf/anyOf branch that matches instance data.
 * Empty or ambiguous data keeps `fallbackIndex` so a user switch is not undone
 * when the target branch has no values yet.
 */
export function inferOneOfBranchIndex(
  branches: readonly SchemaNode[],
  data: unknown,
  resolveNode: (node: SchemaNode) => SchemaNode = (node) => node,
  fallbackIndex = 0,
): number {
  const record = branchRecord(data);

  for (let i = 0; i < branches.length; i++) {
    const resolved = resolveNode(branches[i]);
    if (!isObjectSchemaNode(resolved)) continue;

    const constProps = [...resolved.properties.entries()].filter(
      ([, prop]) => prop.constValue !== undefined,
    );
    if (
      constProps.length > 0 &&
      constProps.every(([name, prop]) => record[name] === prop.constValue)
    ) {
      return i;
    }
  }

  const allBranchKeys = branches.map((branch) => branchPropertyKeys(branch, resolveNode));
  for (let i = 0; i < branches.length; i++) {
    const uniqueKeys = allBranchKeys[i].filter((key) =>
      allBranchKeys.filter((_, j) => j !== i).every((keys) => !keys.includes(key)),
    );
    if (uniqueKeys.some((key) => key in record)) return i;
  }

  for (let i = 0; i < branches.length; i++) {
    if (allBranchKeys[i].some((key) => key in record)) return i;
  }

  if (fallbackIndex >= 0 && fallbackIndex < branches.length) return fallbackIndex;
  return 0;
}
