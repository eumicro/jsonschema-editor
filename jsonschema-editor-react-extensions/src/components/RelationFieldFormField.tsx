import { useEffect, useMemo, useState } from "react";
import {
  isRelationDescriptor,
  normalizeRelationConfig,
  projectRelationDisplay,
  readRelationConfig,
  type RelationDescriptor,
} from "@jsonschema-editor/json-schema-extensions";
import {
  JseInput,
  JseSchemaFormField,
  useFormFieldLabel,
  useJseI18n,
  useScopedField,
  type FormFieldProps,
} from "@jsonschema-editor/react";
import { useRelationFieldProvider } from "../relation-field-provider.js";
import "../relation-field.css";

export function RelationFieldFormField({
  schema,
  document,
  scope,
  label,
  i18nKey,
  readonly,
}: FormFieldProps) {
  const { t } = useJseI18n();
  const provider = useRelationFieldProvider();
  const { fieldSchema, value, setValue } = useScopedField(schema, scope, document);
  const { resolvedSchema, displayLabel, description } = useFormFieldLabel(
    schema,
    scope,
    label,
    fieldSchema,
    i18nKey,
  );

  const config = useMemo(() => {
    return resolvedSchema ? normalizeRelationConfig(readRelationConfig(resolvedSchema)) : undefined;
  }, [resolvedSchema]);

  const firstTarget = config?.targets[0];
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Array<{ entityId: string; label: string; data: Record<string, unknown> }>>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected = isRelationDescriptor(value) ? value : undefined;
  const selectedLabel = (() => {
    if (!selected) return "";
    const display = selected.display;
    if (display && typeof display === "object") {
      const first = Object.values(display).find((v) => typeof v === "string" && v.length > 0);
      if (typeof first === "string") return first;
    }
    return selected.entityId;
  })();

  useEffect(() => {
    let cancelled = false;
    setError(null);
    setHits([]);
    if (!firstTarget || readonly || query.trim().length < 1) return;
    const schemaId = firstTarget.schemaIds[0];
    if (!schemaId || schemaId === "*") {
      setError(t("form.relation.needConcreteSchema"));
      return;
    }
    setSearching(true);
    void provider
      .search({
        contextId: firstTarget.contextId,
        schemaId,
        query: query.trim(),
        limit: 20,
      })
      .then((result) => {
        if (!cancelled) setHits(result);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (!cancelled) setSearching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [firstTarget, provider, query, readonly, t]);

  function pick(hit: { entityId: string; label: string; data: Record<string, unknown> }): void {
    if (!firstTarget || !config) return;
    const schemaId = firstTarget.schemaIds[0];
    if (!schemaId || schemaId === "*") return;
    const display = projectRelationDisplay(hit.data, config.display.schema);
    const next: RelationDescriptor = {
      contextId: firstTarget.contextId,
      schemaId,
      entityId: hit.entityId,
      display: Object.keys(display).length > 0 ? display : { name: hit.label },
    };
    setValue(next);
    setQuery("");
    setHits([]);
  }

  function openSelected(): void {
    if (!selected || !provider.open) return;
    void provider.open({
      contextId: selected.contextId,
      schemaId: selected.schemaId,
      entityId: selected.entityId,
      label: selectedLabel,
      data: selected.display,
    });
  }

  return (
    <JseSchemaFormField label={displayLabel} description={description} scope={scope}>
      <div className="jse-relation-field">
        {selected ? (
          <div className="jse-relation-field__selected">
            <button
              type="button"
              className="jse-relation-field__link"
              disabled={!provider.open}
              onClick={openSelected}
            >
              {selectedLabel}
            </button>
            {!readonly ? (
              <button type="button" className="jse-relation-field__clear" onClick={() => setValue(undefined)}>
                {t("form.relation.clear")}
              </button>
            ) : null}
          </div>
        ) : !readonly ? (
          <>
            <JseInput
              modelValue={query}
              placeholder={t("form.relation.searchPlaceholder")}
              disabled={!firstTarget}
              onModelValueChange={setQuery}
            />
            {error ? <p className="jse-relation-field__error">{error}</p> : null}
            {!error && searching ? <p className="jse-relation-field__hint">{t("form.relation.searching")}</p> : null}
            {!error && !searching && hits.length > 0 ? (
              <ul className="jse-relation-field__hits">
                {hits.map((hit) => (
                  <li key={hit.entityId}>
                    <button type="button" onClick={() => pick(hit)}>
                      {hit.label || hit.entityId}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : (
          <p className="jse-relation-field__hint">{t("form.relation.empty")}</p>
        )}
      </div>
    </JseSchemaFormField>
  );
}
