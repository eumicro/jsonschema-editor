import type { ComponentType } from "react";
import { evaluateUiRule } from "@jsonschema-editor/ui-schema";
import { useUiFormTypeRegistry } from "../../../context/RegistriesContext.js";
import type { UiElementRendererProps } from "../../../types/form-field-props.js";
import { ControlUiElement } from "./ControlUiElement.js";

export function UiFormElementResolver(props: UiElementRendererProps) {
  const typeRegistry = useUiFormTypeRegistry();
  const ruleState = evaluateUiRule(props.element.rule, props.data);
  if (!ruleState.visible) return null;

  const Resolved =
    (typeRegistry.resolve(props.element) as ComponentType<UiElementRendererProps>) ??
    ControlUiElement;
  return <Resolved {...props} readonly={props.readonly || !ruleState.enabled} />;
}

export function UiElementRenderer(props: UiElementRendererProps) {
  return <UiFormElementResolver {...props} />;
}
