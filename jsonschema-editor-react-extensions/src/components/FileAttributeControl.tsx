import { useEffect, useId, useMemo, useState } from "react";
import {
  isFileExtensionConfig,
  normalizeFileConfig,
  type FileExtensionConfig,
} from "@jsonschema-editor/json-schema-extensions";
import {
  JseInput,
  useJseI18n,
  type AttributeControlProps,
} from "@jsonschema-editor/react";

function readConfig(value: unknown): FileExtensionConfig {
  return isFileExtensionConfig(value) ? value : {};
}

export function FileAttributeControl({
  label: _label,
  readonly,
  modelValue,
  onModelValueChange,
}: AttributeControlProps) {
  const { t } = useJseI18n();
  const acceptId = useId();
  const maxSizeId = useId();
  const maxFilesId = useId();
  const [draft, setDraft] = useState<FileExtensionConfig>(() =>
    readConfig(modelValue)
  );

  useEffect(() => {
    setDraft(readConfig(modelValue));
  }, [modelValue]);

  const acceptText = useMemo(
    () => (draft.accept ?? []).join(", "),
    [draft.accept]
  );

  function commit(next: FileExtensionConfig): void {
    onModelValueChange?.(normalizeFileConfig(next));
  }

  function setMultiple(multiple: boolean): void {
    const next = { ...draft, multiple };
    setDraft(next);
    commit(next);
  }

  return (
    <div className="jse-file-attr">
      <label className="jse-file-attr__row">
        <input
          type="checkbox"
          checked={draft.multiple ?? false}
          disabled={readonly}
          onChange={(event) => setMultiple(event.target.checked)}
        />
        <span>{t("schemaAttributes.x-file.multiple")}</span>
      </label>

      <label className="jse-file-attr__field" htmlFor={acceptId}>
        <span className="jse-file-attr__label">
          {t("schemaAttributes.x-file.acceptTypes")}
        </span>
        <JseInput
          id={acceptId}
          modelValue={acceptText}
          readOnly={readonly}
          placeholder="image/*, application/pdf"
          onModelValueChange={(text) => {
            const next = {
              ...draft,
              accept: text
                .split(",")
                .map((part) => part.trim())
                .filter(Boolean),
            };
            setDraft(next);
            commit(next);
          }}
        />
      </label>

      <label className="jse-file-attr__field" htmlFor={maxSizeId}>
        <span className="jse-file-attr__label">
          {t("schemaAttributes.x-file.maxSize")}
        </span>
        <JseInput
          id={maxSizeId}
          modelValue={draft.maxSize?.toString() ?? ""}
          readOnly={readonly}
          inputMode="numeric"
          placeholder={t("schemaAttributes.x-file.optionalPlaceholder")}
          onModelValueChange={(text) => {
            const next = { ...draft, maxSize: text ? Number(text) : undefined };
            setDraft(next);
            commit(next);
          }}
        />
      </label>

      {draft.multiple ? (
        <label className="jse-file-attr__field" htmlFor={maxFilesId}>
          <span className="jse-file-attr__label">
            {t("schemaAttributes.x-file.maxFiles")}
          </span>
          <JseInput
            id={maxFilesId}
            modelValue={(draft.maxFiles ?? 10).toString()}
            readOnly={readonly}
            inputMode="numeric"
            onModelValueChange={(text) => {
              const next = { ...draft, maxFiles: text ? Number(text) : 10 };
              setDraft(next);
              commit(next);
            }}
          />
        </label>
      ) : null}
    </div>
  );
}
