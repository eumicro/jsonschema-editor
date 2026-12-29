import { computed, inject, provide, shallowRef, toRaw, watch, type ComputedRef, type InjectionKey, type Ref } from "vue";
import { type SchemaDocument } from "@jsonschema-editor/json-schema";
import type { SchemaValidator } from "@jsonschema-editor/ui-schema";
import {
  createFormRuleState,
  createUiRuleValidator,
  type FormRuleState,
  type FormRuleStateViewModel,
  type RuleStateReader,
} from "@jsonschema-editor/ui-schema/rules";

export interface FormRuleContext {
  readonly reader: ComputedRef<RuleStateReader>;
  readonly state: Ref<FormRuleState>;
  readonly uiRuleValidator: ComputedRef<SchemaValidator>;
}

export const FORM_RULES_KEY: InjectionKey<FormRuleContext> = Symbol("jseFormRules");

export function provideFormRules(
  schema: Ref<SchemaDocument>,
  data: Ref<Record<string, unknown>>,
): FormRuleContext {
  const viewModel = computed<FormRuleStateViewModel>(() => createFormRuleState(toRaw(schema.value)));
  const state = shallowRef<FormRuleState>(viewModel.value.state);
  watch(
    () => (viewModel.value.active ? [viewModel.value, data.value] : [viewModel.value]),
    () => {
      state.value = viewModel.value.update(toRaw(data.value));
    },
    { immediate: true, deep: true, flush: "sync" },
  );
  const context: FormRuleContext = {
    reader: viewModel,
    state,
    uiRuleValidator: computed(() => createUiRuleValidator(toRaw(schema.value))),
  };
  provide(FORM_RULES_KEY, context);
  return context;
}

export function useFormRules(): FormRuleContext | null {
  return inject(FORM_RULES_KEY, null);
}

/** Reads the rule state reader and tracks changes to the rule state. */
export function readFormRules(context: FormRuleContext | null): RuleStateReader | undefined {
  if (!context) return undefined;
  void context.state.value;
  return context.reader.value;
}
