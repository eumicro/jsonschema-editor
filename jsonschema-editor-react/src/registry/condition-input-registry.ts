import type { ComponentType } from "react";
import type { ConditionRowState } from "@jsonschema-editor/ui-schema/rules";

export interface ConditionInputProps {
  condition: ConditionRowState;
  label: string;
  readonly?: boolean;
  onChange: (value: unknown) => void;
}

/** Maps a condition input identifier to the molecule that edits its value. */
export class ConditionInputRegistry {
  private readonly inputs = new Map<string, ComponentType<ConditionInputProps>>();

  register(input: string, component: ComponentType<ConditionInputProps>): this {
    this.inputs.set(input, component);
    return this;
  }

  resolve(input: string): ComponentType<ConditionInputProps> | undefined {
    return this.inputs.get(input);
  }
}
