<script setup lang="ts">
import { computed, ref, watch } from "vue";
import JseButton from "../atoms/JseButton.vue";
import JseSelect from "../atoms/JseSelect.vue";
import { useJseI18n } from "../../composables/useJseI18n";
import {
  COMPOSITE_SCHEMA_KINDS,
  listExtensionTypeOptions,
  PRIMITIVE_SCHEMA_KINDS,
  STRING_FORMAT_SCHEMA_KINDS,
} from "../../utils/schema-editor-types";

const props = defineProps<{
  currentKind?: string;
  currentDefName?: string;
  availableDefs?: string[];
  compact?: boolean;
}>();

const emit = defineEmits<{
  select: [kind: string];
  "select-def": [defName: string];
}>();

const { t } = useJseI18n();

const extensionTypeOptions = computed(() => listExtensionTypeOptions());
const defs = computed(() => props.availableDefs ?? []);
const selectedDef = ref("");

watch(
  () => [props.currentDefName, defs.value] as const,
  () => {
    selectedDef.value = props.currentDefName && defs.value.includes(props.currentDefName)
      ? props.currentDefName
      : (defs.value[0] ?? "");
  },
  { immediate: true },
);

function select(kind: string) {
  emit("select", kind);
}

function applyDef() {
  if (!selectedDef.value) return;
  emit("select-def", selectedDef.value);
}
</script>

<template>
  <div class="jse-array-items-type">
    <p v-if="currentDefName" class="jse-array-items-type__current">
      {{ t("arrayItems.current", { kind: `$ref → ${currentDefName}` }) }}
    </p>
    <p v-else-if="currentKind" class="jse-array-items-type__current">
      {{ t("arrayItems.current", { kind: currentKind }) }}
    </p>
    <p v-else class="jse-array-items-type__current jse-array-items-type__current--empty">
      {{ t("arrayItems.none") }}
    </p>

    <div class="jse-array-items-type__group">
      <span class="jse-structure-editor__hint">{{ t("arrayItems.primitive") }}</span>
      <div class="jse-structure-editor__buttons">
        <JseButton
          v-for="kind in PRIMITIVE_SCHEMA_KINDS"
          :key="kind"
          type="button"
          :class="{ 'jse-btn--active': currentKind === kind }"
          :aria-pressed="currentKind === kind"
          @click="select(kind)"
        >
          {{ kind }}
        </JseButton>
        <JseButton
          v-for="option in extensionTypeOptions"
          :key="option.id"
          type="button"
          :class="{ 'jse-btn--active': currentKind === option.id }"
          :aria-pressed="currentKind === option.id"
          @click="select(option.id)"
        >
          {{ option.label }}
        </JseButton>
      </div>
    </div>

    <div class="jse-array-items-type__group">
      <span class="jse-structure-editor__hint">{{ t("arrayItems.stringFormat") }}</span>
      <div class="jse-structure-editor__buttons">
        <JseButton
          v-for="kind in STRING_FORMAT_SCHEMA_KINDS"
          :key="kind"
          type="button"
          :class="{ 'jse-btn--active': currentKind === kind }"
          :aria-pressed="currentKind === kind"
          @click="select(kind)"
        >
          {{ kind }}
        </JseButton>
      </div>
    </div>

    <div class="jse-array-items-type__group">
      <span class="jse-structure-editor__hint">{{ t("arrayItems.structure") }}</span>
      <div class="jse-structure-editor__buttons">
        <JseButton
          v-for="kind in COMPOSITE_SCHEMA_KINDS"
          :key="kind"
          type="button"
          :class="{ 'jse-btn--active': currentKind === kind }"
          :aria-pressed="currentKind === kind"
          @click="select(kind)"
        >
          {{ kind }}
        </JseButton>
      </div>
    </div>

    <div v-if="defs.length" class="jse-array-items-type__group">
      <span class="jse-structure-editor__hint">{{ t("arrayItems.definitions") }}</span>
      <JseSelect v-model="selectedDef" class="jse-field__input">
        <option v-for="name in defs" :key="name" :value="name">{{ name }}</option>
      </JseSelect>
      <div class="jse-structure-editor__buttons">
        <JseButton
          type="button"
          :class="{ 'jse-btn--active': currentDefName === selectedDef }"
          :aria-pressed="currentDefName === selectedDef"
          @click="applyDef"
        >
          {{ t("arrayItems.refAsItems") }}
        </JseButton>
      </div>
    </div>

    <p v-if="!compact" class="jse-structure-editor__note">
      {{ t("arrayItems.note") }}
    </p>
  </div>
</template>
