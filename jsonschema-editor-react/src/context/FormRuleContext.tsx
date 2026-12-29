import { createContext, useContext, useMemo, useRef, type ReactNode } from "react";
import { type SchemaDocument } from "@jsonschema-editor/json-schema";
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
}

const FormRuleContext = createContext<FormRuleContextValue | null>(null);

export interface FormRuleProviderProps {
  schema: SchemaDocument;
  data: Record<string, unknown>;
  children: ReactNode;
}

export function FormRuleProvider({ schema, data, children }: FormRuleProviderProps) {
  const viewModel = useMemo<FormRuleStateViewModel>(() => createFormRuleState(schema), [schema]);
  const uiRuleValidator = useMemo(() => createUiRuleValidator(schema), [schema]);
  const last = useRef<{ viewModel?: FormRuleStateViewModel; data?: Record<string, unknown> }>({});
  if (last.current.viewModel !== viewModel || last.current.data !== data) {
    viewModel.update(data);
    last.current = { viewModel, data };
  }
  const state = viewModel.state;
  const value = useMemo(
    () => ({ reader: viewModel, state, uiRuleValidator }),
    [state, uiRuleValidator, viewModel],
  );
  return <FormRuleContext.Provider value={value}>{children}</FormRuleContext.Provider>;
}

export function useFormRules(): FormRuleContextValue | null {
  return useContext(FormRuleContext);
}
