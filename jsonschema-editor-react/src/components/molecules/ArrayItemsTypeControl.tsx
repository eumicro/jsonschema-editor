import { useEffect, useState } from "react";
import { JseButton } from "../atoms/JseButton.js";
import { JseSelect } from "../atoms/JseSelect.js";
import { useJseI18n } from "../../context/JseI18nContext.js";
import {
  COMPOSITE_SCHEMA_KINDS,
  listExtensionTypeOptions,
  PRIMITIVE_SCHEMA_KINDS,
  STRING_FORMAT_SCHEMA_KINDS,
} from "../../utils/schema-editor-types.js";

export interface ArrayItemsTypeControlProps {
  currentKind?: string;
  currentDefName?: string;
  availableDefs?: string[];
  compact?: boolean;
  onSelect: (kind: string) => void;
  onSelectDef?: (defName: string) => void;
}

export function ArrayItemsTypeControl({
  currentKind,
  currentDefName,
  availableDefs = [],
  compact,
  onSelect,
  onSelectDef,
}: ArrayItemsTypeControlProps) {
  const { t } = useJseI18n();
  const extensionTypeOptions = listExtensionTypeOptions();
  const [selectedDef, setSelectedDef] = useState("");

  useEffect(() => {
    setSelectedDef(
      currentDefName && availableDefs.includes(currentDefName)
        ? currentDefName
        : (availableDefs[0] ?? ""),
    );
  }, [availableDefs, currentDefName]);

  return (
    <div className="jse-array-items-type">
      {currentDefName ? (
        <p className="jse-array-items-type__current">
          {t("arrayItems.current", { kind: `$ref → ${currentDefName}` })}
        </p>
      ) : currentKind ? (
        <p className="jse-array-items-type__current">
          {t("arrayItems.current", { kind: currentKind })}
        </p>
      ) : (
        <p className="jse-array-items-type__current jse-array-items-type__current--empty">
          {t("arrayItems.none")}
        </p>
      )}

      <div className="jse-array-items-type__group">
        <span className="jse-structure-editor__hint">{t("arrayItems.primitive")}</span>
        <div className="jse-structure-editor__buttons">
          {PRIMITIVE_SCHEMA_KINDS.map((kind) => (
            <JseButton
              key={kind}
              type="button"
              className={currentKind === kind ? "jse-btn--active" : ""}
              aria-pressed={currentKind === kind}
              onClick={() => onSelect(kind)}
            >
              {kind}
            </JseButton>
          ))}
          {extensionTypeOptions.map((option) => (
            <JseButton
              key={option.id}
              type="button"
              className={currentKind === option.id ? "jse-btn--active" : ""}
              aria-pressed={currentKind === option.id}
              onClick={() => onSelect(option.id)}
            >
              {option.label}
            </JseButton>
          ))}
        </div>
      </div>

      <div className="jse-array-items-type__group">
        <span className="jse-structure-editor__hint">{t("arrayItems.stringFormat")}</span>
        <div className="jse-structure-editor__buttons">
          {STRING_FORMAT_SCHEMA_KINDS.map((kind) => (
            <JseButton
              key={kind}
              type="button"
              className={currentKind === kind ? "jse-btn--active" : ""}
              aria-pressed={currentKind === kind}
              onClick={() => onSelect(kind)}
            >
              {kind}
            </JseButton>
          ))}
        </div>
      </div>

      <div className="jse-array-items-type__group">
        <span className="jse-structure-editor__hint">{t("arrayItems.structure")}</span>
        <div className="jse-structure-editor__buttons">
          {COMPOSITE_SCHEMA_KINDS.map((kind) => (
            <JseButton
              key={kind}
              type="button"
              className={currentKind === kind ? "jse-btn--active" : ""}
              aria-pressed={currentKind === kind}
              onClick={() => onSelect(kind)}
            >
              {kind}
            </JseButton>
          ))}
        </div>
      </div>

      {availableDefs.length ? (
        <div className="jse-array-items-type__group">
          <span className="jse-structure-editor__hint">{t("arrayItems.definitions")}</span>
          <JseSelect
            modelValue={selectedDef}
            className="jse-field__input"
            onModelValueChange={(value) => setSelectedDef(String(value))}
          >
            {availableDefs.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </JseSelect>
          <div className="jse-structure-editor__buttons">
            <JseButton
              type="button"
              className={currentDefName === selectedDef ? "jse-btn--active" : ""}
              aria-pressed={currentDefName === selectedDef}
              onClick={() => {
                if (selectedDef) onSelectDef?.(selectedDef);
              }}
            >
              {t("arrayItems.refAsItems")}
            </JseButton>
          </div>
        </div>
      ) : null}

      {!compact ? (
        <p className="jse-structure-editor__note">{t("arrayItems.note")}</p>
      ) : null}
    </div>
  );
}
