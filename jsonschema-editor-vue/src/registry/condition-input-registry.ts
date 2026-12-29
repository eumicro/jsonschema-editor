import { markRaw, type Component } from "vue";
import type { ConditionRowState } from "@jsonschema-editor/ui-schema/rules";

export interface ConditionInputProps {
  condition: ConditionRowState;
  label: string;
  readonly?: boolean;
}

/** Maps a condition input identifier to the molecule that edits its value. */
export class ConditionInputRegistry {
  private readonly inputs = new Map<string, Component>();

  register(input: string, component: Component): this {
    this.inputs.set(input, markRaw(component));
    return this;
  }

  resolve(input: string): Component | undefined {
    return this.inputs.get(input);
  }
}
