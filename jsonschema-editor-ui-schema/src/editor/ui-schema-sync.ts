import type { SchemaDocument, SchemaNode } from "@jsonschema-editor/json-schema";
import {
  CompositionSchema,
  ObjectSchema,
  RefSchema,
} from "@jsonschema-editor/json-schema";
import {
  Categorization,
  Category,
  Control,
  Step,
  Stepper,
  VerticalLayout,
  type UiElement,
} from "../model/index.js";
import { buildPropertyScope, scopePropertyName } from "../scope.js";
import {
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
  control: Control,
  label: string,
  createSection: boolean,
): UiElement {
  const categorization = getUiElementAt(root, categorizationPath);
  if (!(categorization instanceof Categorization)) return root;
  if (createSection || categorization.elements.length === 0) {
    const category = new Category(label);
    category.addChild(control);
    return insertUiElement(root, categorizationPath, category);
  }
  const categoryPath = [...categorizationPath, categorization.elements.length - 1];
  const category = getUiElementAt(root, categoryPath);
  if (category instanceof Category) {
    return insertUiElement(root, categoryPath, control);
  }
  const fallback = new Category(label);
  fallback.addChild(control);
  return insertUiElement(root, categorizationPath, fallback);
}

function insertControlIntoContainer(
  root: UiElement,
  containerPath: UiPath,
  control: Control,
  label: string,
  createSection: boolean,
): UiElement {
  const container = getUiElementAt(root, containerPath);

  if (container instanceof Stepper) {
    if (createSection || container.elements.length === 0) {
      const step = new Step(label);
      const layout = new VerticalLayout();
      layout.addChild(control);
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
        return insertIntoCategorization(root, lastPath, control, label, false);
      }
      if (isLayoutElement(last) && !(last instanceof Category)) {
        return insertUiElement(root, lastPath, control);
      }
      if (last instanceof Category) {
        return insertUiElement(root, lastPath, control);
      }
    }
    return insertUiElement(root, stepPath, control);
  }

  if (container instanceof Categorization) {
    return insertIntoCategorization(root, containerPath, control, label, createSection);
  }

  if (isLayoutElement(container)) {
    return insertUiElement(root, containerPath, control);
  }

  return root;
}

function insertControlAtDefaultLocation(
  root: UiElement,
  parentScope: string,
  scope: string,
  label: string,
): UiElement {
  const control = new Control(scope, label);

  if (parentScope === "#") {
    return insertControlIntoContainer(root, [], control, label, true);
  }

  const parentControlPath = findControlPathByScope(root, parentScope);
  if (parentControlPath) {
    const layoutPath = getUiParentPath(parentControlPath);
    return insertUiElement(root, layoutPath, control);
  }

  return insertControlIntoContainer(root, [], control, label, false);
}

export function insertControlForScope(
  root: UiElement,
  scope: string,
  label: string,
): UiElement {
  const parentScope = parentScopeOf(scope);
  const siblings = findControlsWithParentScope(root, parentScope);

  if (siblings.length > 0) {
    const lastSibling = siblings[siblings.length - 1];
    const controlPath = findControlPathByScope(root, lastSibling.scope);
    if (controlPath) {
      const parentPath = getUiParentPath(controlPath);
      const last = controlPath[controlPath.length - 1];
      if (typeof last !== "number") {
        return insertControlAtDefaultLocation(root, parentScope, scope, label);
      }
      return insertUiElement(root, parentPath, new Control(scope, label), last + 1);
    }
  }

  return insertControlAtDefaultLocation(root, parentScope, scope, label);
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

  return next;
}
