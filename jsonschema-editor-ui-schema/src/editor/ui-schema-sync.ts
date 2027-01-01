import type { SchemaDocument, SchemaNode } from "@jsonschema-editor/json-schema";
import {
  ArraySchema,
  CompositionSchema,
  ObjectSchema,
  RefSchema,
} from "@jsonschema-editor/json-schema";
import {
  Categorization,
  Category,
  Control,
  Group,
  Step,
  Stepper,
  VerticalLayout,
  type UiElement,
} from "../model/index.js";
import { resolveControlDetailSchema } from "../bridge/control-detail.js";
import { resolveSchemaAtScope } from "../bridge/scope-resolution.js";
import { buildPropertyScope, scopePropertyName } from "../scope.js";
import {
  ensureControlDetailLayout,
  getUiElementAt,
  getUiParentPath,
  insertUiElement,
  isLayoutElement,
  type UiPath,
} from "./ui-editor.js";

export interface RequiredControlScope {
  scope: string;
  label: string;
}

function resolveSchemaNode(
  schema: SchemaNode,
  resolveRef?: (ref: string) => SchemaNode | undefined,
): SchemaNode {
  if (!(schema instanceof RefSchema) || !resolveRef) return schema;
  const resolved = resolveRef(schema.ref);
  return resolved ? resolveSchemaNode(resolved, resolveRef) : schema;
}

export function parentScopeOf(scope: string): string {
  const marker = "/properties/";
  const index = scope.lastIndexOf(marker);
  if (index <= 0) return "#";
  return scope.slice(0, index);
}

export function collectControlScopesFromUi(root: UiElement): string[] {
  const scopes: string[] = [];
  walkUi(root, (element) => {
    if (element.elementKind === "Control") {
      scopes.push((element as Control).scope);
    }
  });
  return scopes;
}

function walkUi(
  element: UiElement,
  visit: (element: UiElement) => void,
  includeDetail = true,
): void {
  visit(element);
  if (includeDetail && element.elementKind === "Control") {
    const detail = (element as Control).detail;
    if (detail) walkUi(detail, visit, includeDetail);
  }
  if (!isLayoutElement(element)) return;
  for (const child of element.elements) {
    walkUi(child, visit, includeDetail);
  }
}

export function collectRequiredControlScopes(
  schema: SchemaNode,
  scope: string,
  resolveRef?: (ref: string) => SchemaNode | undefined,
): RequiredControlScope[] {
  schema = resolveSchemaNode(schema, resolveRef);

  if (schema instanceof ObjectSchema) {
    const scopes: RequiredControlScope[] = [];
    for (const [name, propSchema] of [...schema.properties, ...schema.conditionalProperties]) {
      const propScope = buildPropertyScope(scope, name);
      scopes.push(...collectRequiredControlScopes(propSchema, propScope, resolveRef));
    }
    return scopes;
  }

  if (schema instanceof CompositionSchema) {
    if (schema.oneOf.length > 0 || schema.anyOf.length > 0) {
      return [
        {
          scope,
          label: schema.title ?? scopePropertyName(scope) ?? "Feld",
        },
      ];
    }

    const scopes: RequiredControlScope[] = [];
    for (const branch of schema.allOf) {
      scopes.push(...collectRequiredControlScopes(branch, scope, resolveRef));
    }
    return scopes;
  }

  return [
    {
      scope,
      label: schema.title ?? scopePropertyName(scope) ?? "Feld",
    },
  ];
}

function findControlPathByScope(root: UiElement, scope: string, path: UiPath = []): UiPath | null {
  if (root.elementKind === "Control" && (root as Control).scope === scope) {
    return path;
  }
  if (!isLayoutElement(root)) return null;

  for (let index = 0; index < root.elements.length; index += 1) {
    const found = findControlPathByScope(root.elements[index], scope, [...path, index]);
    if (found) return found;
  }

  return null;
}

function findControlsWithParentScope(root: UiElement, parentScope: string): Control[] {
  const controls: Control[] = [];
  // Detail scopes are relative to an array item / object and must not steer root insertions.
  walkUi(root, (element) => {
    if (element.elementKind !== "Control") return;
    const control = element as Control;
    if (parentScopeOf(control.scope) === parentScope) {
      controls.push(control);
    }
  }, false);
  return controls.sort((a, b) => a.scope.localeCompare(b.scope));
}

/** Categorization accepts only Category children; Controls belong in the last Category. */
function insertIntoCategorization(
  root: UiElement,
  categorizationPath: UiPath,
  element: UiElement,
  label: string,
  createSection: boolean,
): UiElement {
  const categorization = getUiElementAt(root, categorizationPath);
  if (!(categorization instanceof Categorization)) return root;
  if (createSection || categorization.elements.length === 0) {
    const category = new Category(label);
    category.addChild(element);
    return insertUiElement(root, categorizationPath, category);
  }
  const categoryPath = [...categorizationPath, categorization.elements.length - 1];
  const category = getUiElementAt(root, categoryPath);
  if (category instanceof Category) {
    return insertUiElement(root, categoryPath, element);
  }
  const fallback = new Category(label);
  fallback.addChild(element);
  return insertUiElement(root, categorizationPath, fallback);
}

function insertElementIntoContainer(
  root: UiElement,
  containerPath: UiPath,
  element: UiElement,
  label: string,
  createSection: boolean,
): UiElement {
  const container = getUiElementAt(root, containerPath);

  if (container instanceof Stepper) {
    if (createSection || container.elements.length === 0) {
      const step = new Step(label);
      const layout = new VerticalLayout();
      layout.addChild(element);
      step.addChild(layout);
      return insertUiElement(root, containerPath, step);
    }
    const stepPath = [...containerPath, container.elements.length - 1];
    const step = getUiElementAt(root, stepPath);
    if (isLayoutElement(step) && step.elements.length > 0) {
      const lastIndex = step.elements.length - 1;
      const last = step.elements[lastIndex];
      const lastPath = [...stepPath, lastIndex];
      if (last instanceof Categorization) {
        return insertIntoCategorization(root, lastPath, element, label, false);
      }
      if (isLayoutElement(last) && !(last instanceof Category)) {
        return insertUiElement(root, lastPath, element);
      }
      if (last instanceof Category) {
        return insertUiElement(root, lastPath, element);
      }
    }
    return insertUiElement(root, stepPath, element);
  }

  if (container instanceof Categorization) {
    return insertIntoCategorization(root, containerPath, element, label, createSection);
  }

  if (isLayoutElement(container)) {
    return insertUiElement(root, containerPath, element);
  }

  return root;
}

function scopeBelongsToObject(scope: string, objectScope: string): boolean {
  return scope === objectScope || scope.startsWith(`${objectScope}/`);
}

function groupContainsOnlyObjectScopes(group: Group, objectScope: string): boolean {
  const scopes = collectControlScopesFromUi(group);
  return scopes.length > 0 && scopes.every((scope) => scopeBelongsToObject(scope, objectScope));
}

/** Outermost group whose controls all belong to one object reuse site. */
function findObjectSiteGroupPath(root: UiElement, objectScope: string, path: UiPath = []): UiPath | null {
  if (root instanceof Group && groupContainsOnlyObjectScopes(root, objectScope)) {
    return path;
  }
  if (!isLayoutElement(root)) return null;
  for (let index = 0; index < root.elements.length; index += 1) {
    const found = findObjectSiteGroupPath(root.elements[index], objectScope, [...path, index]);
    if (found) return found;
  }
  return null;
}

function objectSiteLayoutPath(root: UiElement, groupPath: UiPath): UiPath {
  const group = getUiElementAt(root, groupPath);
  if (!isLayoutElement(group)) return groupPath;
  const layoutIndex = group.elements.findIndex(
    (child) => isLayoutElement(child) && !(child instanceof Group),
  );
  return layoutIndex >= 0 ? [...groupPath, layoutIndex] : groupPath;
}

function insertBesideScope(root: UiElement, siblingScope: string, element: UiElement): UiElement | null {
  const siblingPath = findControlPathByScope(root, siblingScope);
  if (!siblingPath) return null;
  const parentPath = getUiParentPath(siblingPath);
  const last = siblingPath[siblingPath.length - 1];
  if (typeof last !== "number") return null;
  return insertUiElement(root, parentPath, element, last + 1);
}

function insertElementAtDefaultLocation(
  root: UiElement,
  parentScope: string,
  element: UiElement,
  label: string,
): UiElement {
  if (parentScope === "#") {
    return insertElementIntoContainer(root, [], element, label, true);
  }

  const parentSite = findObjectSiteGroupPath(root, parentScope);
  if (parentSite) {
    return insertUiElement(root, objectSiteLayoutPath(root, parentSite), element);
  }

  const parentControlPath = findControlPathByScope(root, parentScope);
  if (parentControlPath) {
    const layoutPath = getUiParentPath(parentControlPath);
    return insertUiElement(root, layoutPath, element);
  }

  return insertElementIntoContainer(root, [], element, label, false);
}

function createObjectSiteGroup(objectScope: string, child: UiElement): Group {
  const group = new Group(scopePropertyName(objectScope) ?? objectScope);
  const layout = new VerticalLayout();
  layout.addChild(child);
  group.addChild(layout);
  return group;
}

/** Creates a layout group for one object reuse site, nested inside ancestor sites. */
function insertObjectSite(root: UiElement, objectScope: string, child: UiElement): UiElement {
  const group = createObjectSiteGroup(objectScope, child);
  const parentScope = parentScopeOf(objectScope);
  if (parentScope === "#") {
    const createSection = !isLayoutElement(root) || root.elements.length === 0;
    return insertElementIntoContainer(root, [], group, group.label ?? objectScope, createSection);
  }

  const parentSite = findObjectSiteGroupPath(root, parentScope);
  if (parentSite) {
    return insertUiElement(root, objectSiteLayoutPath(root, parentSite), group);
  }

  const siblings = findControlsWithParentScope(root, parentScope);
  if (siblings.length > 0) {
    const beside = insertBesideScope(root, siblings[siblings.length - 1].scope, group);
    if (beside) return beside;
  }

  return insertObjectSite(root, parentScope, group);
}

function insertControlAtDefaultLocation(
  root: UiElement,
  parentScope: string,
  scope: string,
  label: string,
): UiElement {
  const control = new Control(scope, label);
  if (parentScope === "#") {
    return insertElementAtDefaultLocation(root, "#", control, label);
  }
  return insertObjectSite(root, parentScope, control);
}

export function insertControlForScope(
  root: UiElement,
  scope: string,
  label: string,
): UiElement {
  const parentScope = parentScopeOf(scope);
  const control = new Control(scope, label);

  if (parentScope !== "#") {
    const site = findObjectSiteGroupPath(root, parentScope);
    if (site) {
      const layoutPath = objectSiteLayoutPath(root, site);
      const siblings = findControlsWithParentScope(root, parentScope);
      if (siblings.length > 0) {
        const beside = insertBesideScope(root, siblings[siblings.length - 1].scope, control);
        if (beside) return beside;
      }
      return insertUiElement(root, layoutPath, control);
    }

    const siblings = findControlsWithParentScope(root, parentScope);
    if (siblings.length > 0) {
      const beside = insertBesideScope(root, siblings[siblings.length - 1].scope, control);
      if (beside) return beside;
    }

    return insertObjectSite(root, parentScope, control);
  }

  const siblings = findControlsWithParentScope(root, parentScope);
  if (siblings.length > 0) {
    const beside = insertBesideScope(root, siblings[siblings.length - 1].scope, control);
    if (beside) return beside;
  }

  return insertControlAtDefaultLocation(root, parentScope, scope, label);
}

function detailHasControlScope(detail: UiElement, scope: string): boolean {
  let found = false;
  walkUi(detail, (element) => {
    if (element.elementKind === "Control" && (element as Control).scope === scope) found = true;
  });
  return found;
}

function collectArrayControlPaths(root: UiElement, path: UiPath, paths: UiPath[]): void {
  if (root instanceof Control) {
    paths.push(path);
    return;
  }
  if (!isLayoutElement(root)) return;
  root.elements.forEach((child, index) => {
    collectArrayControlPaths(child, [...path, index], paths);
  });
}

/**
 * Gives every array of object items its own `options.detail` layout.
 * Field scopes are relative to the item and come from the resolved item schema.
 */
function seedArrayItemDetails(document: SchemaDocument, uiRoot: UiElement): UiElement {
  const paths: UiPath[] = [];
  collectArrayControlPaths(uiRoot, [], paths);

  let next = uiRoot;
  for (const path of paths) {
    const control = getUiElementAt(next, path);
    if (!(control instanceof Control)) continue;

    const schema = resolveSchemaAtScope(document.root, control.scope, (ref) => document.resolveRef(ref));
    if (!(schema instanceof ArraySchema)) continue;

    const itemSchema = resolveControlDetailSchema(document, control.scope);
    if (!(itemSchema instanceof ObjectSchema) || itemSchema.propertyCount === 0) continue;

    if (!control.detail) {
      next = ensureControlDetailLayout(next, path);
    }

    const detailPath: UiPath = [...path, "detail"];
    for (const [name, property] of [...itemSchema.properties, ...itemSchema.conditionalProperties]) {
      const scope = buildPropertyScope("#", name);
      const detail = getUiElementAt(next, detailPath);
      if (detailHasControlScope(detail, scope)) continue;
      next = insertUiElement(
        next,
        detailPath,
        new Control(scope, property.title ?? name),
      );
    }
  }

  return next;
}

export function syncUiSchemaWithSchema(document: SchemaDocument, uiRoot: UiElement): UiElement {
  const resolveRef = (ref: string) => document.resolveRef(ref);
  const required = collectRequiredControlScopes(document.root, "#", resolveRef);
  const existing = new Set<string>();
  walkUi(
    uiRoot,
    (element) => {
      if (element.elementKind === "Control") existing.add((element as Control).scope);
    },
    false,
  );

  let next = uiRoot;
  for (const entry of required) {
    if (existing.has(entry.scope)) continue;
    next = insertControlForScope(next, entry.scope, entry.label);
    existing.add(entry.scope);
  }

  return seedArrayItemDetails(document, next);
}
