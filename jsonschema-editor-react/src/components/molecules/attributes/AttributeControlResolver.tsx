import { useMemo } from "react";
import type { SchemaDocument, SchemaNode } from "@jsonschema-editor/json-schema";
import type { UiElement } from "@jsonschema-editor/ui-schema";
import {
  useSchemaAttributeControlRegistry,
  useUiAttributeControlRegistry,
} from "../../../context/RegistriesContext.js";
import { StringAttributeControl } from "./StringAttributeControl.js";
import { DescriptionAttributeControl } from "./DescriptionAttributeControl.js";
import { NumberAttributeControl } from "./NumberAttributeControl.js";
import { BooleanAttributeControl } from "./BooleanAttributeControl.js";
import { JsonAttributeControl } from "./JsonAttributeControl.js";
import { EnumAttributeControl } from "./EnumAttributeControl.js";
import { FormatAttributeControl } from "./FormatAttributeControl.js";

const controlsByKind = {
  string: StringAttributeControl,
  description: DescriptionAttributeControl,
  number: NumberAttributeControl,
  boolean: BooleanAttributeControl,
  json: JsonAttributeControl,
  enum: EnumAttributeControl,
  format: FormatAttributeControl,
} as const;

export interface AttributeControlResolverProps {
  node: SchemaNode | UiElement;
  attributeName: string;
  label: string;
  readonly?: boolean;
  mode: "schema" | "ui";
  modelValue?: unknown;
  onModelValueChange?: (value: unknown) => void;
  document?: SchemaDocument;
  control?: string;
}

export function AttributeControlResolver({
  node,
  attributeName,
  label,
  readonly,
  mode,
  modelValue,
  onModelValueChange,
  document,
  control,
}: AttributeControlResolverProps) {
  const schemaRegistry = useSchemaAttributeControlRegistry();
  const uiRegistry = useUiAttributeControlRegistry();

  const Resolved = useMemo(() => {
    const context = {
      node,
      attributeName,
      label,
      value: modelValue,
      readonly,
    };

    if (mode === "schema") {
      const named = schemaRegistry.resolveByAttributeName(attributeName);
      if (named) return named;
      if (control && control in controlsByKind) {
        return controlsByKind[control as keyof typeof controlsByKind];
      }
      return schemaRegistry.resolve(context as never) ?? StringAttributeControl;
    }

    return uiRegistry.resolve(context as never) ?? StringAttributeControl;
  }, [attributeName, control, label, mode, modelValue, node, readonly, schemaRegistry, uiRegistry]);

  return (
    <Resolved
      label={label}
      readonly={readonly}
      modelValue={modelValue}
      onModelValueChange={onModelValueChange}
      document={document}
    />
  );
}
