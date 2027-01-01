import { useEffect, useMemo, useRef, useState } from "react";
import type { SchemaDocument } from "@jsonschema-editor/json-schema";
import type { UiSchema } from "@jsonschema-editor/ui-schema/bridge";
import { JsonSchemaForm, JsonSchemaFormEditor } from "@jsonschema-editor/react";
import type { AppLocale } from "../../app-routing.js";
import { BuilderCodeEditor } from "../../builder/BuilderCodeEditor.js";
import { BuilderIcon } from "../../builder/BuilderIcon.js";
import { extractAssignedJson, reactExample, vueExample } from "../../../../jsonschema-editor-examples/src/builder/embed.js";
import { translateBuilder } from "../../../../jsonschema-editor-examples/src/builder/i18n.js";
import { errorMessage, parseJsonObject } from "../../../../jsonschema-editor-examples/src/builder/parse.js";
import {
  createEmptyDocument,
  createUiSchema,
  documentFromStored,
  schemaToJson,
  uiSchemaFromStored,
  uiSchemaToJson,
} from "../../../../jsonschema-editor-examples/src/builder/schema.js";
import {
  createFormRecord,
  loadStore,
  nextFormName,
  saveStore,
  type BuilderFormRecord,
} from "../../../../jsonschema-editor-examples/src/builder/storage.js";
import "../../../../jsonschema-editor-examples/src/builder/builder.css";

type PreviewTab = "form" | "schema" | "ui" | "vue" | "react";

interface BuilderPageProps {
  locale: AppLocale;
}

function hasSchemaFields(schemaJson: Record<string, unknown>): boolean {
  const properties = schemaJson.properties;
  return Boolean(
    properties && typeof properties === "object" && !Array.isArray(properties) && Object.keys(properties).length > 0,
  );
}

export function BuilderPage({ locale }: BuilderPageProps) {
  const [forms, setForms] = useState<BuilderFormRecord[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [schema, setSchema] = useState<SchemaDocument>(() => createEmptyDocument());
  const [uiSchema, setUiSchema] = useState<UiSchema>(() => createUiSchema(createEmptyDocument()));
  const [data, setData] = useState<Record<string, unknown>>({});
  const [previewTab, setPreviewTab] = useState<PreviewTab>("form");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [ready, setReady] = useState(false);
  const [schemaDraft, setSchemaDraft] = useState("");
  const [uiDraft, setUiDraft] = useState("");
  const [vueDraft, setVueDraft] = useState("");
  const [reactDraft, setReactDraft] = useState("");
  const [schemaError, setSchemaError] = useState("");
  const [uiError, setUiError] = useState("");
  const [vueError, setVueError] = useState("");
  const [reactError, setReactError] = useState("");
  const syncing = useRef(false);
  const stateRef = useRef({
    forms,
    activeId,
    schema,
    uiSchema,
    ready,
  });
  stateRef.current = { forms, activeId, schema, uiSchema, ready };

  const activeForm = forms.find((form) => form.id === activeId) ?? null;
  const schemaObject = useMemo(() => schemaToJson(schema), [schema]);
  const hasFields = hasSchemaFields(schemaObject);
  function t(key: string, params?: Record<string, string | number>) {
    return translateBuilder(locale, key, params);
  }

  function persist(next?: Partial<{ forms: BuilderFormRecord[]; activeId: string | null; schema: SchemaDocument; uiSchema: UiSchema }>) {
    const current = stateRef.current;
    if (!current.ready && !next) return;
    const nextForms = next?.forms ?? current.forms;
    const nextActiveId = next?.activeId ?? current.activeId;
    const nextSchema = next?.schema ?? current.schema;
    const nextUi = next?.uiSchema ?? current.uiSchema;
    const active = nextForms.find((form) => form.id === nextActiveId);
    const storedForms = nextForms.map((form) =>
      form.id === nextActiveId && active
        ? {
            ...form,
            schema: schemaToJson(nextSchema),
            uiSchema: uiSchemaToJson(nextUi),
            updatedAt: Date.now(),
          }
        : form,
    );
    saveStore({
      activeId: nextActiveId,
      forms: storedForms,
    });
  }

  function refreshDrafts(nextSchema = schema, nextUi = uiSchema) {
    const nextSchemaJson = schemaToJson(nextSchema);
    const nextUiJson = uiSchemaToJson(nextUi);
    setSchemaDraft(JSON.stringify(nextSchemaJson, null, 2));
    setUiDraft(JSON.stringify(nextUiJson, null, 2));
    setVueDraft(vueExample(nextSchemaJson, nextUiJson));
    setReactDraft(reactExample(nextSchemaJson, nextUiJson));
  }

  function applyModels(nextSchema: SchemaDocument, nextUi: UiSchema, source: string) {
    syncing.current = true;
    setSchema(nextSchema);
    setUiSchema(nextUi);
    setData({});
    const nextSchemaJson = schemaToJson(nextSchema);
    const nextUiJson = uiSchemaToJson(nextUi);
    if (source !== "schema") setSchemaDraft(JSON.stringify(nextSchemaJson, null, 2));
    if (source !== "ui") setUiDraft(JSON.stringify(nextUiJson, null, 2));
    if (source !== "vue") setVueDraft(vueExample(nextSchemaJson, nextUiJson));
    if (source !== "react") setReactDraft(reactExample(nextSchemaJson, nextUiJson));
    setSchemaError("");
    setUiError("");
    setVueError("");
    setReactError("");
    syncing.current = false;
  }

  function onSchemaDraft(value: string) {
    setSchemaDraft(value);
    if (syncing.current) return;
    try {
      const parsed = parseJsonObject(value, t("jsonObject"));
      const document = documentFromStored(parsed);
      applyModels(document, createUiSchema(document), "schema");
    } catch (error) {
      setSchemaError(errorMessage(error));
    }
  }

  function onUiDraft(value: string) {
    setUiDraft(value);
    if (syncing.current) return;
    try {
      const parsed = parseJsonObject(value, t("jsonObject"));
      const nextUi = uiSchemaFromStored(parsed, schema);
      if (uiSchemaToJson(nextUi).type !== parsed.type) {
        throw new Error(t("jsonObject"));
      }
      applyModels(schema, nextUi, "ui");
    } catch (error) {
      setUiError(errorMessage(error));
    }
  }

  function onEmbedDraft(kind: "vue" | "react", value: string) {
    if (kind === "vue") setVueDraft(value);
    else setReactDraft(value);
    if (syncing.current) return;
    try {
      const nextSchemaJson = extractAssignedJson(value, "schemaJson");
      const nextUiJson = extractAssignedJson(value, "uiSchemaJson");
      if (!nextSchemaJson || typeof nextSchemaJson !== "object" || Array.isArray(nextSchemaJson)) {
        throw new Error(t("jsonObject"));
      }
      const document = documentFromStored(nextSchemaJson);
      const nextUi = uiSchemaFromStored(nextUiJson, document);
      applyModels(document, nextUi, kind);
    } catch (error) {
      const message = errorMessage(error);
      if (kind === "vue") setVueError(message);
      else setReactError(message);
    }
  }

  function applyForm(form: BuilderFormRecord) {
    const document = documentFromStored(form.schema);
    let nextUi: UiSchema;
    try {
      nextUi = uiSchemaFromStored(form.uiSchema, document);
    } catch {
      nextUi = createUiSchema(document);
    }
    setSchema(document);
    setUiSchema(nextUi);
    setData({});
    setPreviewTab("form");
    refreshDrafts(document, nextUi);
    setSchemaError("");
    setUiError("");
    setVueError("");
    setReactError("");
  }

  function selectForm(id: string) {
    if (id === activeId) return;
    persist();
    const form = forms.find((item) => item.id === id);
    if (!form) return;
    setActiveId(id);
    applyForm(form);
  }

  function addForm() {
    persist();
    const document = createEmptyDocument();
    const record = createFormRecord(
      nextFormName(forms, t("formPrefix")),
      schemaToJson(document),
      uiSchemaToJson(createUiSchema(document)),
    );
    const nextForms = [...forms, record];
    setForms(nextForms);
    setActiveId(record.id);
    applyForm(record);
  }

  function startRename(form: BuilderFormRecord) {
    setRenamingId(form.id);
    setRenameValue(form.name);
    queueMicrotask(() => {
      const input = document.querySelector<HTMLInputElement>(".jsb-rename-input");
      input?.focus();
      input?.select();
    });
  }

  function finishRename() {
    const form = forms.find((item) => item.id === renamingId);
    const name = renameValue.trim();
    if (form && name) {
      setForms((current) => current.map((item) => (item.id === form.id ? { ...item, name } : item)));
    }
    setRenamingId(null);
  }

  function deleteForm(form: BuilderFormRecord) {
    const confirmed = window.confirm(t("deleteConfirm", { name: form.name }));
    if (!confirmed) return;
    const remaining = forms.filter((item) => item.id !== form.id);
    if (remaining.length === 0) {
      const document = createEmptyDocument();
      const record = createFormRecord(
        `${t("formPrefix")} 1`,
        schemaToJson(document),
        uiSchemaToJson(createUiSchema(document)),
      );
      setForms([record]);
      setActiveId(record.id);
      applyForm(record);
      return;
    }
    setForms(remaining);
    if (activeId === form.id) {
      setActiveId(remaining[0].id);
      applyForm(remaining[0]);
    }
  }

  useEffect(() => {
    const stored = loadStore();
    if (stored.forms.length === 0) {
      const document = createEmptyDocument();
      const record = createFormRecord(
        `${translateBuilder(locale, "formPrefix")} 1`,
        schemaToJson(document),
        uiSchemaToJson(createUiSchema(document)),
      );
      setForms([record]);
      setActiveId(record.id);
      applyForm(record);
    } else {
      const nextForms = stored.forms.map((form) => {
        const document = documentFromStored(form.schema);
        return {
          ...form,
          schema: schemaToJson(document),
          uiSchema: uiSchemaToJson(uiSchemaFromStored(form.uiSchema, document)),
        };
      });
      setForms(nextForms);
      setActiveId(stored.activeId);
      const current = nextForms.find((form) => form.id === stored.activeId) ?? nextForms[0];
      if (current) applyForm(current);
    }
    setReady(true);
    // Boot once from local storage.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only restore
  }, []);

  useEffect(() => {
    if (!ready) return;
    persist({ schema, uiSchema, forms, activeId });
    if (!syncing.current) refreshDrafts(schema, uiSchema);
  }, [schema, uiSchema, ready]);

  useEffect(() => {
    if (!ready) return;
    persist({ forms });
  }, [forms, ready]);

  return (
    <div className="jsb">
      <main className="jsb-workspace">
        <nav className="jsb-pane jsb-pane-list" aria-label={t("listAria")}>
          <div className="jsb-list-head">
            <strong>
              <BuilderIcon name="forms" /> {t("forms")}
            </strong>
            <button type="button" className="jsb-btn" onClick={addForm}>
              <BuilderIcon name="plus" /> {t("newForm")}
            </button>
          </div>
          <p className="jsb-list-note">{t("storedLocally")}</p>
          <ul className="jsb-form-list">
            {forms.map((form) => (
              <li key={form.id} className={form.id === activeId ? "active" : undefined}>
                {renamingId === form.id ? (
                  <form
                    className="jsb-rename-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      finishRename();
                    }}
                  >
                    <input
                      className="jsb-rename-input"
                      maxLength={80}
                      aria-label={t("formName")}
                      value={renameValue}
                      onChange={(event) => setRenameValue(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") {
                          event.preventDefault();
                          setRenamingId(null);
                        }
                      }}
                      onBlur={finishRename}
                    />
                  </form>
                ) : (
                  <button
                    type="button"
                    className="jsb-form-select"
                    aria-current={form.id === activeId ? "true" : undefined}
                    onClick={() => selectForm(form.id)}
                  >
                    <BuilderIcon name="form" /> {form.name}
                  </button>
                )}
                <div className="jsb-form-actions">
                  <button type="button" className="jsb-linkish" onClick={() => startRename(form)}>
                    <BuilderIcon name="pencil" /> {t("rename")}
                  </button>
                  <button type="button" className="jsb-linkish danger" onClick={() => deleteForm(form)}>
                    <BuilderIcon name="trash" /> {t("delete")}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </nav>

        <section className="jsb-pane jsb-pane-editor" aria-label={t("editorAria")}>
          <h2 className="jsb-pane-title">
            <BuilderIcon name="editor" /> {t("editorAria")}
          </h2>
          <JsonSchemaFormEditor
            key={`${activeId}-${locale}`}
            schema={schema}
            uiSchema={uiSchema}
            locale={locale}
            fallbackLocale="de"
            onSchemaChange={setSchema}
            onUiSchemaChange={setUiSchema}
          />
        </section>

        <aside className="jsb-pane jsb-pane-preview" aria-label={t("previewAria")}>
          <h2 className="jsb-pane-title">
            <BuilderIcon name="form" /> {t("previewAria")}
          </h2>
          <div className="jsb-preview-tabs" role="tablist">
            {(
              [
                ["form", "form", t("previewForm")],
                ["schema", "json", t("previewSchema")],
                ["ui", "layout", t("previewUi")],
                ["vue", "code", "Vue"],
                ["react", "code", "React"],
              ] as const
            ).map(([tab, icon, label]) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={previewTab === tab}
                className={previewTab === tab ? "active" : undefined}
                onClick={() => setPreviewTab(tab)}
              >
                <BuilderIcon name={icon} /> {label}
              </button>
            ))}
          </div>

          {previewTab === "form" ? (
            <div className="jsb-preview-body" role="tabpanel">
              {activeForm ? <p className="jsb-preview-title">{activeForm.name}</p> : null}
              {!hasFields ? <p className="jsb-empty">{t("emptyFields")}</p> : null}
              {hasFields ? (
                <JsonSchemaForm
                  key={`${activeId}-${locale}`}
                  schema={schema}
                  uiSchema={uiSchema}
                  data={data}
                  onDataChange={setData}
                  locale={locale}
                  fallbackLocale="de"
                  validationMode="blur"
                />
              ) : null}
            </div>
          ) : null}

          {previewTab === "schema" ? (
            <div className="jsb-code-pane" role="tabpanel">
              {schemaError ? (
                <p className="jsb-code-error" role="alert">
                  {schemaError}
                </p>
              ) : null}
              <BuilderCodeEditor
                value={schemaDraft}
                language="json"
                ariaLabel={t("previewSchema")}
                onChange={onSchemaDraft}
              />
            </div>
          ) : null}

          {previewTab === "ui" ? (
            <div className="jsb-code-pane" role="tabpanel">
              {uiError ? (
                <p className="jsb-code-error" role="alert">
                  {uiError}
                </p>
              ) : null}
              <BuilderCodeEditor
                value={uiDraft}
                language="json"
                ariaLabel={t("previewUi")}
                onChange={onUiDraft}
              />
            </div>
          ) : null}

          {previewTab === "vue" ? (
            <div className="jsb-code-pane" role="tabpanel">
              {vueError ? (
                <p className="jsb-code-error" role="alert">
                  {vueError}
                </p>
              ) : null}
              <BuilderCodeEditor
                value={vueDraft}
                language="javascript"
                ariaLabel="Vue"
                onChange={(value) => onEmbedDraft("vue", value)}
              />
            </div>
          ) : null}

          {previewTab === "react" ? (
            <div className="jsb-code-pane" role="tabpanel">
              {reactError ? (
                <p className="jsb-code-error" role="alert">
                  {reactError}
                </p>
              ) : null}
              <BuilderCodeEditor
                value={reactDraft}
                language="javascript"
                ariaLabel="React"
                onChange={(value) => onEmbedDraft("react", value)}
              />
            </div>
          ) : null}
        </aside>
      </main>
    </div>
  );
}
