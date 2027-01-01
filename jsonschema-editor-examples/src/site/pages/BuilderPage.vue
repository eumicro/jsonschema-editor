<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, watch } from "vue";
import type { SchemaDocument } from "@jsonschema-editor/json-schema";
import type { UiSchema } from "@jsonschema-editor/ui-schema/bridge";
import { JsonSchemaForm, JsonSchemaFormEditor } from "@jsonschema-editor/vue";
import type { AppLocale } from "../../app-routing";
import BuilderCodeEditor from "../../builder/BuilderCodeEditor.vue";
import BuilderIcon from "../../builder/BuilderIcon.vue";
import { extractAssignedJson, reactExample, vueExample } from "../../builder/embed";
import { translateBuilder } from "../../builder/i18n";
import { errorMessage, parseJsonObject } from "../../builder/parse";
import {
  createEmptyDocument,
  createUiSchema,
  documentFromStored,
  schemaToJson,
  uiSchemaFromStored,
  uiSchemaToJson,
} from "../../builder/schema";
import {
  createFormRecord,
  loadStore,
  nextFormName,
  saveStore,
  type BuilderFormRecord,
} from "../../builder/storage";
import "../../builder/builder.css";

const props = defineProps<{
  locale: AppLocale;
}>();

const forms = ref<BuilderFormRecord[]>([]);
const activeId = ref<string | null>(null);
const schema = shallowRef<SchemaDocument>(createEmptyDocument());
const uiSchema = shallowRef<UiSchema>(createUiSchema(schema.value));
const data = ref<Record<string, unknown>>({});
const previewTab = ref<"form" | "schema" | "ui" | "vue" | "react">("form");
const renamingId = ref<string | null>(null);
const renameValue = ref("");
const ready = ref(false);

const schemaDraft = ref("");
const uiDraft = ref("");
const vueDraft = ref("");
const reactDraft = ref("");
const schemaError = ref("");
const uiError = ref("");
const vueError = ref("");
const reactError = ref("");
let syncing = false;

const activeForm = computed(() => forms.value.find((form) => form.id === activeId.value) ?? null);
const schemaObject = computed(() => schemaToJson(schema.value));
const hasFields = computed(() => {
  const properties = schemaObject.value.properties;
  return Boolean(
    properties && typeof properties === "object" && !Array.isArray(properties) && Object.keys(properties).length > 0,
  );
});
const schemaJson = computed(() => JSON.stringify(schemaObject.value, null, 2));
const uiSchemaJson = computed(() => JSON.stringify(uiSchemaToJson(uiSchema.value), null, 2));

function t(key: string, params?: Record<string, string | number>) {
  return translateBuilder(props.locale, key, params);
}

function persist() {
  if (!ready.value) return;
  const current = activeForm.value;
  if (current) {
    current.schema = schemaToJson(schema.value);
    current.uiSchema = uiSchemaToJson(uiSchema.value);
    current.updatedAt = Date.now();
  }
  saveStore({
    activeId: activeId.value,
    forms: forms.value,
  });
}

function refreshDrafts() {
  schemaDraft.value = schemaJson.value;
  uiDraft.value = uiSchemaJson.value;
  vueDraft.value = vueExample(schemaObject.value, uiSchemaToJson(uiSchema.value));
  reactDraft.value = reactExample(schemaObject.value, uiSchemaToJson(uiSchema.value));
}

function applyModels(nextSchema: SchemaDocument, nextUi: UiSchema, source: string) {
  syncing = true;
  schema.value = nextSchema;
  uiSchema.value = nextUi;
  data.value = {};
  if (source !== "schema") schemaDraft.value = schemaJson.value;
  if (source !== "ui") uiDraft.value = uiSchemaJson.value;
  if (source !== "vue") vueDraft.value = vueExample(schemaToJson(nextSchema), uiSchemaToJson(nextUi));
  if (source !== "react") {
    reactDraft.value = reactExample(schemaToJson(nextSchema), uiSchemaToJson(nextUi));
  }
  schemaError.value = "";
  uiError.value = "";
  vueError.value = "";
  reactError.value = "";
  syncing = false;
}

function onSchemaDraft(value: string) {
  schemaDraft.value = value;
  if (syncing) return;
  try {
    const parsed = parseJsonObject(value, t("jsonObject"));
    const document = documentFromStored(parsed);
    applyModels(document, createUiSchema(document), "schema");
  } catch (error) {
    schemaError.value = errorMessage(error);
  }
}

function onUiDraft(value: string) {
  uiDraft.value = value;
  if (syncing) return;
  try {
    const parsed = parseJsonObject(value, t("jsonObject"));
    const nextUi = uiSchemaFromStored(parsed, schema.value);
    if (uiSchemaToJson(nextUi).type !== parsed.type) {
      throw new Error(t("jsonObject"));
    }
    applyModels(schema.value, nextUi, "ui");
  } catch (error) {
    uiError.value = errorMessage(error);
  }
}

function onEmbedDraft(kind: "vue" | "react", value: string) {
  if (kind === "vue") vueDraft.value = value;
  else reactDraft.value = value;
  if (syncing) return;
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
    if (kind === "vue") vueError.value = message;
    else reactError.value = message;
  }
}

function applyForm(form: BuilderFormRecord) {
  const document = documentFromStored(form.schema);
  schema.value = document;
  try {
    uiSchema.value = uiSchemaFromStored(form.uiSchema, document);
  } catch {
    uiSchema.value = createUiSchema(document);
  }
  data.value = {};
  previewTab.value = "form";
  refreshDrafts();
  schemaError.value = "";
  uiError.value = "";
  vueError.value = "";
  reactError.value = "";
}

function selectForm(id: string) {
  if (id === activeId.value) return;
  persist();
  const form = forms.value.find((item) => item.id === id);
  if (!form) return;
  activeId.value = id;
  applyForm(form);
  persist();
}

function addForm() {
  persist();
  const document = createEmptyDocument();
  const record = createFormRecord(
    nextFormName(forms.value, t("formPrefix")),
    schemaToJson(document),
    uiSchemaToJson(createUiSchema(document)),
  );
  forms.value = [...forms.value, record];
  activeId.value = record.id;
  applyForm(record);
  persist();
}

function startRename(form: BuilderFormRecord) {
  renamingId.value = form.id;
  renameValue.value = form.name;
  nextTick(() => {
    const input = document.querySelector<HTMLInputElement>(".jsb-rename-input");
    input?.focus();
    input?.select();
  });
}

function finishRename() {
  const form = forms.value.find((item) => item.id === renamingId.value);
  const name = renameValue.value.trim();
  if (form && name) {
    form.name = name;
    persist();
  }
  renamingId.value = null;
}

function cancelRename() {
  renamingId.value = null;
}

function deleteForm(form: BuilderFormRecord) {
  const confirmed = window.confirm(t("deleteConfirm", { name: form.name }));
  if (!confirmed) return;
  const remaining = forms.value.filter((item) => item.id !== form.id);
  if (remaining.length === 0) {
    const document = createEmptyDocument();
    const record = createFormRecord(
      `${t("formPrefix")} 1`,
      schemaToJson(document),
      uiSchemaToJson(createUiSchema(document)),
    );
    forms.value = [record];
    activeId.value = record.id;
    applyForm(record);
    persist();
    return;
  }
  forms.value = remaining;
  if (activeId.value === form.id) {
    activeId.value = remaining[0].id;
    applyForm(remaining[0]);
  }
  persist();
}

watch([schema, uiSchema], () => {
  persist();
  if (syncing) return;
  refreshDrafts();
});

onMounted(() => {
  const stored = loadStore();
  if (stored.forms.length === 0) {
    const document = createEmptyDocument();
    const record = createFormRecord(
      `${translateBuilder(props.locale, "formPrefix")} 1`,
      schemaToJson(document),
      uiSchemaToJson(createUiSchema(document)),
    );
    forms.value = [record];
    activeId.value = record.id;
    applyForm(record);
  } else {
    forms.value = stored.forms.map((form) => {
      const document = documentFromStored(form.schema);
      return {
        ...form,
        schema: schemaToJson(document),
        uiSchema: uiSchemaToJson(uiSchemaFromStored(form.uiSchema, document)),
      };
    });
    activeId.value = stored.activeId;
    const current = forms.value.find((form) => form.id === activeId.value) ?? forms.value[0];
    if (current) applyForm(current);
  }
  ready.value = true;
  persist();
});
</script>

<template>
  <div class="jsb">
    <main class="jsb-workspace">
      <nav class="jsb-pane jsb-pane-list" :aria-label="t('listAria')">
        <div class="jsb-list-head">
          <strong><BuilderIcon name="forms" /> {{ t("forms") }}</strong>
          <button type="button" class="jsb-btn" @click="addForm">
            <BuilderIcon name="plus" /> {{ t("newForm") }}
          </button>
        </div>
        <p class="jsb-list-note">{{ t("storedLocally") }}</p>
        <ul class="jsb-form-list">
          <li
            v-for="form in forms"
            :key="form.id"
            :class="{ active: form.id === activeId }"
          >
            <form
              v-if="renamingId === form.id"
              class="jsb-rename-form"
              @submit.prevent="finishRename"
            >
              <input
                v-model="renameValue"
                class="jsb-rename-input"
                maxlength="80"
                :aria-label="t('formName')"
                @keydown.escape.prevent="cancelRename"
                @blur="finishRename"
              />
            </form>
            <button
              v-else
              type="button"
              class="jsb-form-select"
              :aria-current="form.id === activeId ? 'true' : undefined"
              @click="selectForm(form.id)"
            >
              <BuilderIcon name="form" /> {{ form.name }}
            </button>
            <div class="jsb-form-actions">
              <button type="button" class="jsb-linkish" @click="startRename(form)">
                <BuilderIcon name="pencil" /> {{ t("rename") }}
              </button>
              <button type="button" class="jsb-linkish danger" @click="deleteForm(form)">
                <BuilderIcon name="trash" /> {{ t("delete") }}
              </button>
            </div>
          </li>
        </ul>
      </nav>

      <section class="jsb-pane jsb-pane-editor" :aria-label="t('editorAria')">
        <h2 class="jsb-pane-title"><BuilderIcon name="editor" /> {{ t("editorAria") }}</h2>
        <JsonSchemaFormEditor
          :key="`${activeId}-${locale}`"
          :schema="schema"
          :ui-schema="uiSchema"
          :locale="locale"
          fallback-locale="de"
          @update:schema="schema = $event"
          @update:ui-schema="uiSchema = $event"
        />
      </section>

      <aside class="jsb-pane jsb-pane-preview" :aria-label="t('previewAria')">
        <h2 class="jsb-pane-title"><BuilderIcon name="form" /> {{ t("previewAria") }}</h2>
        <div class="jsb-preview-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            :aria-selected="previewTab === 'form'"
            :class="{ active: previewTab === 'form' }"
            @click="previewTab = 'form'"
          >
            <BuilderIcon name="form" /> {{ t("previewForm") }}
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="previewTab === 'schema'"
            :class="{ active: previewTab === 'schema' }"
            @click="previewTab = 'schema'"
          >
            <BuilderIcon name="json" /> {{ t("previewSchema") }}
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="previewTab === 'ui'"
            :class="{ active: previewTab === 'ui' }"
            @click="previewTab = 'ui'"
          >
            <BuilderIcon name="layout" /> {{ t("previewUi") }}
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="previewTab === 'vue'"
            :class="{ active: previewTab === 'vue' }"
            @click="previewTab = 'vue'"
          >
            <BuilderIcon name="code" /> Vue
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="previewTab === 'react'"
            :class="{ active: previewTab === 'react' }"
            @click="previewTab = 'react'"
          >
            <BuilderIcon name="code" /> React
          </button>
        </div>

        <div v-if="previewTab === 'form'" class="jsb-preview-body" role="tabpanel">
          <p v-if="activeForm" class="jsb-preview-title">{{ activeForm.name }}</p>
          <p v-if="!hasFields" class="jsb-empty">{{ t("emptyFields") }}</p>
          <JsonSchemaForm
            v-else
            :key="`${activeId}-${locale}`"
            :schema="schema"
            :ui-schema="uiSchema"
            v-model="data"
            :locale="locale"
            fallback-locale="de"
            validation-mode="blur"
          />
        </div>

        <div v-else-if="previewTab === 'schema'" class="jsb-code-pane" role="tabpanel">
          <p v-if="schemaError" class="jsb-code-error" role="alert">{{ schemaError }}</p>
          <BuilderCodeEditor
            :model-value="schemaDraft"
            language="json"
            :aria-label="t('previewSchema')"
            @update:model-value="onSchemaDraft"
          />
        </div>

        <div v-else-if="previewTab === 'ui'" class="jsb-code-pane" role="tabpanel">
          <p v-if="uiError" class="jsb-code-error" role="alert">{{ uiError }}</p>
          <BuilderCodeEditor
            :model-value="uiDraft"
            language="json"
            :aria-label="t('previewUi')"
            @update:model-value="onUiDraft"
          />
        </div>

        <div v-else-if="previewTab === 'vue'" class="jsb-code-pane" role="tabpanel">
          <p v-if="vueError" class="jsb-code-error" role="alert">{{ vueError }}</p>
          <BuilderCodeEditor
            :model-value="vueDraft"
            language="javascript"
            aria-label="Vue"
            @update:model-value="onEmbedDraft('vue', $event)"
          />
        </div>

        <div v-else class="jsb-code-pane" role="tabpanel">
          <p v-if="reactError" class="jsb-code-error" role="alert">{{ reactError }}</p>
          <BuilderCodeEditor
            :model-value="reactDraft"
            language="javascript"
            aria-label="React"
            @update:model-value="onEmbedDraft('react', $event)"
          />
        </div>
      </aside>
    </main>
  </div>
</template>
