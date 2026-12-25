import {
  changeUiLayoutKind as changeUiLayoutKindShared,
  createUiElement as createUiElementShared,
  type UiEditorTranslate,
  type UiElement,
  type UiLayoutKind,
  type UiPath,
} from "@jsonschema-editor/ui-schema";
import { createTranslator } from "../i18n/createTranslator.js";

export type { UiPath, UiPathSegment, UiLayoutKind } from "@jsonschema-editor/ui-schema";
export {
  buildPropertyScope,
  canAcceptUiChild,
  canMoveUiElementTo,
  controlAllowsDetail,
  controlPathOfDetail,
  ensureControlDetailLayout,
  findEnclosingDetailPath,
  getUiElementAt,
  getUiElementLabel,
  getUiInsertParentPath,
  getUiParentPath,
  insertUiElement,
  isLayoutElement,
  listUiChildren,
  moveUiElement,
  moveUiElementTo,
  parseUiPathKey,
  removeUiElement,
  uiPathKey,
  updateControlOption,
  updateControlScope,
  updateElementI18n,
  updateElementLabel,
  updateGroupLabel,
  updateLabelText,
} from "@jsonschema-editor/ui-schema";

const defaultTranslate = createTranslator().t;

export function createUiElement(
  kind:
    | "Control"
    | "Group"
    | "VerticalLayout"
    | "HorizontalLayout"
    | "Label"
    | "Categorization"
    | "Category"
    | "Stepper"
    | "Step",
  options?: { scope?: string; label?: string; text?: string; translate?: UiEditorTranslate },
): UiElement {
  return createUiElementShared(kind, {
    ...options,
    translate: options?.translate ?? defaultTranslate,
  });
}

export function changeUiLayoutKind(
  root: UiElement,
  path: UiPath,
  kind: UiLayoutKind,
  groupLabel?: string,
  translate?: UiEditorTranslate,
): UiElement {
  return changeUiLayoutKindShared(
    root,
    path,
    kind,
    groupLabel,
    translate ?? defaultTranslate,
  );
}
