import { computed, inject, provide, shallowRef, toRaw, watch, type ComputedRef, type InjectionKey, type Ref } from "vue";
import { parseScope, type SchemaDocument } from "@jsonschema-editor/json-schema";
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
  readonly highlighted: ComputedRef<ReadonlySet<string>>;
}

export const FORM_RULES_KEY: InjectionKey<FormRuleContext> = Symbol("jseFormRules");

export function provideFormRules(
  schema: Ref<SchemaDocument>,
  data: Ref<Record<string, unknown>>,
  highlighted: Ref<readonly string[] | undefined>,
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
    highlighted: computed(() => new Set(highlighted.value ?? [])),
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

export function isRuleHighlighted(context: FormRuleContext | null, scope: string | undefined): boolean {
  if (!context || !scope || context.highlighted.value.size === 0) return false;
  return context.highlighted.value.has(parseScope(scope).join("/"));
}
