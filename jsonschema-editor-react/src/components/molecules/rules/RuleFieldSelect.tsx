import { useId } from "react";
import { JseSelect } from "../../atoms/JseSelect.js";

export interface RuleFieldSelectProps {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  disabled?: boolean;
  onChange: (value: string) => void;
}

export function RuleFieldSelect({ label, value, options, disabled, onChange }: RuleFieldSelectProps) {
  const id = useId();
  const known = options.some((option) => option.value === value);
  return (
    <div className="jse-rule-control">
      <label className="jse-rule-control__label" htmlFor={id}>
        {label}
      </label>
      <JseSelect id={id} modelValue={value} disabled={disabled} onModelValueChange={(next) => onChange(String(next))}>
        {known ? null : <option value={value}>{value}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </JseSelect>
    </div>
  );
}
