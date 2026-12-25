import { uiSchemaFromJSON } from "./parse.js";
import type { UiElement } from "./model/node.js";
import type { UiSchemaObject } from "./types.js";

/** True when a control scope addresses the array `elementLabelProp`. */
export function isElementLabelPropScope(scope: string, propertyName: string): boolean {
  return scope === `#/properties/${propertyName}` || scope.endsWith(`/properties/${propertyName}`);
}

function omitFromJson(json: UiSchemaObject, propertyName: string): UiSchemaObject | null {
  if (
    json.type === "Control" &&
    typeof json.scope === "string" &&
    isElementLabelPropScope(json.scope, propertyName)
  ) {
    return null;
  }

  const next: UiSchemaObject = { ...json };
  if (Array.isArray(json.elements)) {
    next.elements = json.elements
      .map((child) => omitFromJson(child, propertyName))
      .filter((child): child is UiSchemaObject => child !== null);
  }

  if (json.options && typeof json.options === "object") {
    const options = { ...json.options };
    const detail = options.detail;
    if (detail && typeof detail === "object" && !Array.isArray(detail)) {
      const omitted = omitFromJson(detail as UiSchemaObject, propertyName);
      if (omitted) options.detail = omitted;
      else delete options.detail;
    }
    next.options = options;
  }

  return next;
}

/** Returns a UI tree without the control that edits `elementLabelProp`. */
export function omitElementLabelPropFromUi(element: UiElement, propertyName: string): UiElement {
  const omitted = omitFromJson(element.toJSON(), propertyName);
  return omitted ? uiSchemaFromJSON(omitted) : element;
}
