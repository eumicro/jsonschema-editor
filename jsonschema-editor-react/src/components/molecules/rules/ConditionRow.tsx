import type { ReactNode } from "react";
import { JseButton } from "../../atoms/JseButton.js";
import { JseIconButton } from "../../atoms/JseIconButton.js";
import { RuleFieldSelect } from "./RuleFieldSelect.js";

type Option = { value: string; label: string };

export interface ConditionRowProps {
  fieldKey: string;
  operator: string;
  fields: readonly Option[];
  operators: readonly Option[];
  labels: { field: string; operator: string; remove: string; optional: string; requirePresence: string };
  optional: boolean;
  readonly?: boolean;
  valueInput: ReactNode;
  onFieldChange: (value: string) => void;
  onOperatorChange: (value: string) => void;
  onRequirePresence: () => void;
  onRemove: () => void;
}

export function ConditionRow({
  fieldKey,
  operator,
  fields,
  operators,
  labels,
  optional,
  readonly,
  valueInput,
  onFieldChange,
  onOperatorChange,
  onRequirePresence,
  onRemove,
}: ConditionRowProps) {
  return (
    <div className="jse-condition-row">
      <div className="jse-rule-row">
        <RuleFieldSelect label={labels.field} value={fieldKey} options={fields} disabled={readonly} onChange={onFieldChange} />
        <RuleFieldSelect
          label={labels.operator}
          value={operator}
          options={operators}
          disabled={readonly}
          onChange={onOperatorChange}
        />
        {valueInput}
        <JseIconButton label={labels.remove} variant="danger" disabled={readonly} onClick={onRemove}>
          ×
        </JseIconButton>
      </div>
      {optional ? (
        <p className="jse-rule-hint">
          {labels.optional}{" "}
          {readonly ? null : <JseButton onClick={onRequirePresence}>{labels.requirePresence}</JseButton>}
        </p>
      ) : null}
    </div>
  );
}
