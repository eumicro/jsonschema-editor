export interface PropertyListItemProps {
  label: string;
  baseLabel: string;
  baseValue: string;
  valueLabel: string;
  value: string;
  takenLabel?: string;
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

export function PropertyListItem({
  label,
  baseLabel,
  baseValue,
  valueLabel,
  value,
  takenLabel,
  selected,
  disabled,
  onSelect,
}: PropertyListItemProps) {
  return (
    <li>
      <button
        type="button"
        className={`jse-property-item${selected ? " jse-property-item--selected" : ""}`}
        aria-pressed={selected}
        disabled={disabled}
        onClick={onSelect}
      >
        <span className="jse-property-item__label">{label}</span>
        <span className="jse-property-item__meta">
          {baseLabel}: {baseValue}
        </span>
        <span className="jse-property-item__meta">
          {takenLabel ?? `${valueLabel}: ${value}`}
        </span>
      </button>
    </li>
  );
}
