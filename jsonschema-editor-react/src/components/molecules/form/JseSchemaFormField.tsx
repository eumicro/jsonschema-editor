import {
  Children,
  cloneElement,
  isValidElement,
  useId,
  type FocusEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { isRequiredAtScope } from "@jsonschema-editor/json-schema";
import { useFieldValidation, useFormValidation } from "../../../context/FormValidationContext.js";
import { isRuleHighlighted, useFormRules } from "../../../context/FormRuleContext.js";
import { useJseI18n } from "../../../context/JseI18nContext.js";

export interface JseSchemaFormFieldProps {
  label: string;
  description?: string;
  scope?: string;
  boolean?: boolean;
  children?: ReactNode;
}

function isLabelableControl(element: ReactElement): boolean {
  const type = element.type;
  if (type === "input" || type === "select" || type === "textarea") {
    return true;
  }
  const props = element.props as Record<string, unknown>;
  // Custom controls (JseInput, JseSwitch, …) expose modelValue. Action buttons do not.
  return "modelValue" in props;
}

function withControlId(children: ReactNode, id: string, required: boolean): ReactNode {
  let assigned = false;

  function walk(node: ReactNode): ReactNode {
    return Children.map(node, (child) => {
      if (!isValidElement(child) || assigned) return child;
      const element = child as ReactElement<{
        id?: string;
        children?: ReactNode;
        required?: boolean;
        "aria-required"?: boolean;
      }>;
      if (isLabelableControl(element)) {
        assigned = true;
        return cloneElement(element, {
          id: element.props.id ?? id,
          required: required || element.props.required,
          "aria-required": required || element.props["aria-required"],
        });
      }
      if (element.props.children != null) {
        return cloneElement(element, { children: walk(element.props.children) });
      }
      return child;
    });
  }

  return walk(children);
}

export function JseSchemaFormField({
  label,
  description,
  scope,
  boolean: isBoolean,
  children,
}: JseSchemaFormFieldProps) {
  const { error, onBlur } = useFieldValidation(scope ?? "");
  const validation = useFormValidation();
  const fieldId = useId();
  const rules = useFormRules();
  const { t } = useJseI18n();
  const required = !scope
    ? false
    : rules?.reader.active
      ? rules.reader.isRequired(scope)
      : !!validation?.schema && isRequiredAtScope(validation.schema, scope);
  const forbidden = !!scope && !!rules?.reader.isForbidden(scope);
  const highlighted = isRuleHighlighted(rules, scope);
  const labelledChildren = withControlId(children, fieldId, required);

  function onFieldBlur(event: FocusEvent<HTMLFieldSetElement>) {
    if (!scope) return;
    const current = event.currentTarget;
    const next = event.relatedTarget as Node | null;
    if (!next || !current.contains(next)) {
      onBlur();
    }
  }

  return (
    <fieldset
      className={`jse-field${error ? " jse-field--invalid" : ""}${highlighted ? " jse-field--rule-highlight" : ""}`}
      onBlur={onFieldBlur}
    >
      <label className="jse-field__label" htmlFor={fieldId}>
        {isBoolean ? (
          <>
            {labelledChildren}
            {label}
          </>
        ) : (
          label
        )}
        {required ? (
          <span className="jse-field__required" aria-hidden="true">
            *
          </span>
        ) : null}
        {description ? <span className="jse-field__hint">{description}</span> : null}
      </label>
      {!isBoolean ? labelledChildren : null}
      {forbidden && !error ? <p className="jse-field__hint">{t("form.rules.forbidden")}</p> : null}
      {error ? (
        <p className="jse-field__error" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
