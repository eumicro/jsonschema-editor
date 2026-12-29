import { createContext, useContext, useMemo, useRef, type ReactNode } from "react";
import { parseScope, type SchemaDocument } from "@jsonschema-editor/json-schema";
import type { SchemaValidator } from "@jsonschema-editor/ui-schema";
import {
  createFormRuleState,
  createUiRuleValidator,
  type FormRuleState,
  type FormRuleStateViewModel,
  type RuleStateReader,
} from "@jsonschema-editor/ui-schema/rules";

export interface FormRuleContextValue {
  readonly reader: RuleStateReader;
  readonly state: FormRuleState;
  readonly uiRuleValidator: SchemaValidator;
  readonly highlighted: ReadonlySet<string>;
}

const FormRuleContext = createContext<FormRuleContextValue | null>(null);

export interface FormRuleProviderProps {
  schema: SchemaDocument;
  data: Record<string, unknown>;
  highlighted?: readonly string[];
  children: ReactNode;
}

export function FormRuleProvider({ schema, data, highlighted, children }: FormRuleProviderProps) {
  const viewModel = useMemo<FormRuleStateViewModel>(() => createFormRuleState(schema), [schema]);
  const uiRuleValidator = useMemo(() => createUiRuleValidator(schema), [schema]);
  const last = useRef<{ viewModel?: FormRuleStateViewModel; data?: Record<string, unknown> }>({});
  if (last.current.viewModel !== viewModel || last.current.data !== data) {
    viewModel.update(data);
    last.current = { viewModel, data };
  }
  const state = viewModel.state;
  const highlightSet = useMemo(() => new Set(highlighted ?? []), [highlighted]);
  const value = useMemo(
    () => ({ reader: viewModel, state, uiRuleValidator, highlighted: highlightSet }),
    [highlightSet, state, uiRuleValidator, viewModel],
  );
  return <FormRuleContext.Provider value={value}>{children}</FormRuleContext.Provider>;
}

export function useFormRules(): FormRuleContextValue | null {
  return useContext(FormRuleContext);
}

export function isRuleHighlighted(context: FormRuleContextValue | null, scope: string | undefined): boolean {
  if (!context || !scope || context.highlighted.size === 0) return false;
  return context.highlighted.has(parseScope(scope).join("/"));
}
