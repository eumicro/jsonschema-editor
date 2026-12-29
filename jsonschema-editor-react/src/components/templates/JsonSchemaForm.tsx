import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  type FormEvent,
} from "react";
import type { UiSchema } from "@jsonschema-editor/ui-schema/bridge";
import type { SchemaDocument } from "@jsonschema-editor/json-schema";
import { FormDataProvider } from "../../context/FormDataContext.js";
import { FormRuleProvider } from "../../context/FormRuleContext.js";
import { createFormRuleState } from "@jsonschema-editor/ui-schema/rules";
import {
  FormValidationProvider,
  useFormValidation,
  type FormValidationMode,
} from "../../context/FormValidationContext.js";
import { JseI18nProvider, resolveJseI18nOptions } from "../../context/JseI18nContext.js";
import { RegistriesProvider } from "../../context/RegistriesContext.js";
import type { JseI18nOptions } from "../../i18n/types.js";
import { registerDefaultControls } from "../../registry/register-defaults.js";
import {
  applyRegisteredFormDataSync,
  setupJseReactExtensions,
  type JseReactExtension,
} from "../../registry/react-extension.js";
import { UiElementRenderer } from "../molecules/ui/UiFormElementResolver.js";
import "../../style.css";

registerDefaultControls();

function useFormSessionKey(schema: SchemaDocument, uiSchema: UiSchema): number {
  const sessionRef = useRef({ schema, uiSchema, key: 0 });
  if (sessionRef.current.schema !== schema || sessionRef.current.uiSchema !== uiSchema) {
    sessionRef.current = {
      schema,
      uiSchema,
      key: sessionRef.current.key + 1,
    };
  }
  return sessionRef.current.key;
}

export interface JsonSchemaFormProps {
  schema: SchemaDocument;
  uiSchema: UiSchema;
  data: Record<string, unknown>;
  onDataChange: (data: Record<string, unknown>) => void;
  readonly?: boolean;
  locale?: JseI18nOptions["locale"];
  fallbackLocale?: JseI18nOptions["fallbackLocale"];
  messages?: JseI18nOptions["messages"];
  translate?: JseI18nOptions["translate"];
  extensions?: JseReactExtension[];
  validation?: boolean;
  validationMode?: FormValidationMode;
  /** Removes values of fields that are forbidden or only defined in an inactive rule branch. */
  pruneInactiveRuleValues?: boolean;
  /** Field paths (`a/b`) highlighted by the rule preview. */
  highlightedRuleFields?: readonly string[];
  onSubmit?: (payload: { valid: boolean }) => void;
  onValidated?: (payload: { valid: boolean }) => void;
}

export interface JsonSchemaFormHandle {
  validate: () => boolean;
}

export const JsonSchemaForm = forwardRef<JsonSchemaFormHandle, JsonSchemaFormProps>(
  function JsonSchemaForm(props, ref) {
    setupJseReactExtensions(props.extensions);

    const i18nOptions = useMemo(
      () =>
        resolveJseI18nOptions({
          locale: props.locale,
          fallbackLocale: props.fallbackLocale,
          messages: props.messages,
          translate: props.translate,
        }),
      [props.fallbackLocale, props.locale, props.messages, props.translate],
    );
    const formSession = useFormSessionKey(props.schema, props.uiSchema);

    return (
      <JseI18nProvider options={i18nOptions}>
        <RegistriesProvider>
          <FormDataProvider data={props.data} onDataChange={props.onDataChange}>
            <FormValidationProvider
              key={formSession}
              schema={props.schema}
              data={props.data}
              enabled={props.validation !== false}
              mode={props.validationMode ?? "blur"}
            >
              <FormRuleProvider schema={props.schema} data={props.data} highlighted={props.highlightedRuleFields}>
                <JsonSchemaFormBody {...props} ref={ref} />
              </FormRuleProvider>
            </FormValidationProvider>
          </FormDataProvider>
        </RegistriesProvider>
      </JseI18nProvider>
    );
  },
);

const JsonSchemaFormBody = forwardRef<JsonSchemaFormHandle, JsonSchemaFormProps>(
  function JsonSchemaFormBody(props, ref) {
    const validation = useFormValidation();
    const rootElement = props.uiSchema.root;

    const pruner = useMemo(
      () => (props.pruneInactiveRuleValues ? createFormRuleState(props.schema) : undefined),
      [props.pruneInactiveRuleValues, props.schema],
    );

    useEffect(() => {
      let synced = applyRegisteredFormDataSync(props.schema, props.data);
      if (pruner) synced = pruner.pruneInactiveValues(synced);
      if (synced !== props.data) {
        props.onDataChange(synced);
      }
    }, [props.data, props.onDataChange, props.schema, pruner]);

    useImperativeHandle(ref, () => ({
      validate: () => validation?.validateAll() ?? true,
    }));

    const handleSubmit = useCallback(
      (event: FormEvent) => {
        event.preventDefault();
        if (props.validation === false) {
          props.onSubmit?.({ valid: true });
          return;
        }
        const valid = validation?.validateAll() ?? true;
        props.onValidated?.({ valid });
        props.onSubmit?.({ valid });
      },
      [props, validation],
    );

    return (
      <form className="jse-form" noValidate onSubmit={handleSubmit}>
        <UiElementRenderer
          element={rootElement}
          schema={props.schema.root}
          document={props.schema}
          data={props.data}
          onDataChange={props.onDataChange}
          readonly={props.readonly}
        />
      </form>
    );
  },
);
