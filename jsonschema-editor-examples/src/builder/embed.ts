function literal(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

export function vueExample(schemaJson: unknown, uiSchemaJson: unknown): string {
  return `<script setup>
import { ref } from "vue";
import { JsonSchemaForm } from "@jsonschema-editor/vue";
import { documentFromJSONWithExtensions } from "@jsonschema-editor/json-schema-extensions";
import { UiSchema } from "@jsonschema-editor/ui-schema/bridge";
import "@jsonschema-editor/vue/style.css";

const schemaJson = ${literal(schemaJson)};

const uiSchemaJson = ${literal(uiSchemaJson)};

const schema = ref(documentFromJSONWithExtensions(schemaJson));
const uiSchema = ref(UiSchema.fromJSON(uiSchemaJson));
const data = ref({});
</script>

<template>
  <JsonSchemaForm
    v-model="data"
    :schema="schema"
    :ui-schema="uiSchema"
  />
</template>
`;
}

export function reactExample(schemaJson: unknown, uiSchemaJson: unknown): string {
  return `import { useState } from "react";
import { JsonSchemaForm } from "@jsonschema-editor/react";
import { documentFromJSONWithExtensions } from "@jsonschema-editor/json-schema-extensions";
import { UiSchema } from "@jsonschema-editor/ui-schema/bridge";
import "@jsonschema-editor/react/style.css";

const schemaJson = ${literal(schemaJson)};

const uiSchemaJson = ${literal(uiSchemaJson)};

const schema = documentFromJSONWithExtensions(schemaJson);
const uiSchema = UiSchema.fromJSON(uiSchemaJson);

export function Form() {
  const [data, setData] = useState({});

  return (
    <JsonSchemaForm
      schema={schema}
      uiSchema={uiSchema}
      data={data}
      onDataChange={setData}
      validationMode="blur"
    />
  );
}
`;
}

export function extractAssignedJson(source: string, name: string): unknown {
  const marker = `const ${name} = `;
  const start = source.indexOf(marker);
  if (start < 0) {
    throw new Error(`const ${name} fehlt`);
  }
  let index = start + marker.length;
  while (source[index] === " " || source[index] === "\n") index += 1;
  if (source[index] !== "{") {
    throw new Error(`const ${name} ist kein Objekt`);
  }
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = index; i < source.length; i += 1) {
    const char = source[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === "{") depth += 1;
    if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        return JSON.parse(source.slice(index, i + 1));
      }
    }
  }
  throw new Error(`const ${name} ist unvollständig`);
}
