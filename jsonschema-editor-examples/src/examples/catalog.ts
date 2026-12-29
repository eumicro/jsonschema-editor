import type { JsonSchemaObject } from "@jsonschema-editor/json-schema";
import type { UiSchemaObject } from "@jsonschema-editor/ui-schema";
import type { AppLocale } from "../app-routing.js";

import carConfiguratorDefaults from "./data/car-configurator/defaults.json";
import carConfiguratorMeta from "./data/car-configurator/meta.json";
import carConfiguratorMessages from "./data/car-configurator/messages.json";
import carConfiguratorSchema from "./data/car-configurator/schema.json";
import carConfiguratorUi from "./data/car-configurator/ui.schema.json";
import occupationalHealthG37Defaults from "./data/occupational-health-g37/defaults.json";
import occupationalHealthG37Meta from "./data/occupational-health-g37/meta.json";
import occupationalHealthG37Messages from "./data/occupational-health-g37/messages.json";
import occupationalHealthG37Schema from "./data/occupational-health-g37/schema.json";
import occupationalHealthG37Ui from "./data/occupational-health-g37/ui.schema.json";
import personOneOfDefaults from "./data/person-one-of/defaults.json";
import personOneOfMeta from "./data/person-one-of/meta.json";
import personOneOfMessages from "./data/person-one-of/messages.json";
import personOneOfSchema from "./data/person-one-of/schema.json";
import personOneOfUi from "./data/person-one-of/ui.schema.json";
import personWithDefsDefaults from "./data/person-with-defs/defaults.json";
import personWithDefsMeta from "./data/person-with-defs/meta.json";
import personWithDefsMessages from "./data/person-with-defs/messages.json";
import personWithDefsSchema from "./data/person-with-defs/schema.json";
import personWithDefsUi from "./data/person-with-defs/ui.schema.json";
import simpleCompositionDefaults from "./data/simple-composition/defaults.json";
import simpleCompositionMeta from "./data/simple-composition/meta.json";
import simpleCompositionMessages from "./data/simple-composition/messages.json";
import simpleCompositionSchema from "./data/simple-composition/schema.json";
import simpleCompositionUi from "./data/simple-composition/ui.schema.json";
import computedCostQaDefaults from "./data/computed-cost-qa/defaults.json";
import computedCostQaMeta from "./data/computed-cost-qa/meta.json";
import computedCostQaMessages from "./data/computed-cost-qa/messages.json";
import computedCostQaSchema from "./data/computed-cost-qa/schema.json";
import computedCostQaUi from "./data/computed-cost-qa/ui.schema.json";
import computedStatusQaDefaults from "./data/computed-status-qa/defaults.json";
import computedStatusQaMeta from "./data/computed-status-qa/meta.json";
import computedStatusQaMessages from "./data/computed-status-qa/messages.json";
import computedStatusQaSchema from "./data/computed-status-qa/schema.json";
import computedStatusQaUi from "./data/computed-status-qa/ui.schema.json";
import arrayListQaDefaults from "./data/array-list-qa/defaults.json";
import arrayListQaMeta from "./data/array-list-qa/meta.json";
import arrayListQaMessages from "./data/array-list-qa/messages.json";
import arrayListQaSchema from "./data/array-list-qa/schema.json";
import arrayListQaUi from "./data/array-list-qa/ui.schema.json";
import fieldExtensionsQaDefaults from "./data/field-extensions-qa/defaults.json";
import fieldExtensionsQaMeta from "./data/field-extensions-qa/meta.json";
import fieldExtensionsQaMessages from "./data/field-extensions-qa/messages.json";
import fieldExtensionsQaSchema from "./data/field-extensions-qa/schema.json";
import fieldExtensionsQaUi from "./data/field-extensions-qa/ui.schema.json";
import geometryQaDefaults from "./data/geometry-qa/defaults.json";
import geometryQaMeta from "./data/geometry-qa/meta.json";
import geometryQaMessages from "./data/geometry-qa/messages.json";
import geometryQaSchema from "./data/geometry-qa/schema.json";
import geometryQaUi from "./data/geometry-qa/ui.schema.json";
import insuranceClaimDefaults from "./data/insurance-claim/defaults.json";
import insuranceClaimMeta from "./data/insurance-claim/meta.json";
import insuranceClaimMessages from "./data/insurance-claim/messages.json";
import insuranceClaimSchema from "./data/insurance-claim/schema.json";
import insuranceClaimUi from "./data/insurance-claim/ui.schema.json";
import logisticsFreightOrderDefaults from "./data/logistics-freight-order/defaults.json";
import logisticsFreightOrderMeta from "./data/logistics-freight-order/meta.json";
import logisticsFreightOrderMessages from "./data/logistics-freight-order/messages.json";
import logisticsFreightOrderSchema from "./data/logistics-freight-order/schema.json";
import logisticsFreightOrderUi from "./data/logistics-freight-order/ui.schema.json";
import constructionProjectApplicationDefaults from "./data/construction-project-application/defaults.json";
import constructionProjectApplicationMeta from "./data/construction-project-application/meta.json";
import constructionProjectApplicationMessages from "./data/construction-project-application/messages.json";
import constructionProjectApplicationSchema from "./data/construction-project-application/schema.json";
import constructionProjectApplicationUi from "./data/construction-project-application/ui.schema.json";
import fileQaDefaults from "./data/file-qa/defaults.json";
import fileQaMeta from "./data/file-qa/meta.json";
import fileQaMessages from "./data/file-qa/messages.json";
import fileQaSchema from "./data/file-qa/schema.json";
import fileQaUi from "./data/file-qa/ui.schema.json";
import pvGridConnectionDefaults from "./data/pv-grid-connection/defaults.json";
import pvGridConnectionMeta from "./data/pv-grid-connection/meta.json";
import pvGridConnectionMessages from "./data/pv-grid-connection/messages.json";
import pvGridConnectionSchema from "./data/pv-grid-connection/schema.json";
import pvGridConnectionUi from "./data/pv-grid-connection/ui.schema.json";
import formatExamplesDefaults from "./data/format-examples/defaults.json";
import formatExamplesMeta from "./data/format-examples/meta.json";
import formatExamplesMessages from "./data/format-examples/messages.json";
import formatExamplesSchema from "./data/format-examples/schema.json";
import formatExamplesUi from "./data/format-examples/ui.schema.json";
import conditionalRulesDefaults from "./data/conditional-rules/defaults.json";
import conditionalRulesMeta from "./data/conditional-rules/meta.json";
import conditionalRulesMessages from "./data/conditional-rules/messages.json";
import conditionalRulesSchema from "./data/conditional-rules/schema.json";
import conditionalRulesUi from "./data/conditional-rules/ui.schema.json";
import leasingApplicationDefaults from "./data/leasing-application/defaults.json";
import leasingApplicationMeta from "./data/leasing-application/meta.json";
import leasingApplicationMessages from "./data/leasing-application/messages.json";
import leasingApplicationSchema from "./data/leasing-application/schema.json";
import leasingApplicationUi from "./data/leasing-application/ui.schema.json";

export type ExampleId =
  | "person-one-of"
  | "person-with-defs"
  | "simple-composition"
  | "car-configurator"
  | "occupational-health-g37"
  | "insurance-claim"
  | "logistics-freight-order"
  | "construction-project-application"
  | "pv-grid-connection"
  | "geometry-qa"
  | "field-extensions-qa"
  | "computed-cost-qa"
  | "computed-status-qa"
  | "array-list-qa"
  | "file-qa"
  | "format-examples"
  | "conditional-rules"
  | "leasing-application";

export type ExampleVisibility = "public" | "internal";

export type ExampleCategory =
  | "Gesundheit & Arbeitsschutz"
  | "Versicherung & Service"
  | "Logistik & Transport"
  | "Vertrieb & Konfiguration"
  | "Anträge & Prozesse"
  | "Stammdaten"
  | "Standort & Planung";

export type ExampleUiMessages = Partial<Record<AppLocale, Record<string, string>>>;

export type ExampleMetaLocales = Partial<
  Record<AppLocale, { label?: string; tagline?: string; description?: string }>
>;

interface ExampleMetaSource {
  label: string;
  tagline: string;
  description: string;
  category: ExampleCategory;
  visibility: ExampleVisibility;
  locales?: ExampleMetaLocales;
}

export interface ExampleManifest {
  id: ExampleId;
  label: string;
  tagline: string;
  description: string;
  category: ExampleCategory;
  visibility: ExampleVisibility;
  locales?: ExampleMetaLocales;
  schema: JsonSchemaObject;
  uiSchema: UiSchemaObject;
  defaults: Record<string, unknown>;
  messages: ExampleUiMessages;
}

/** Display order of categories in the example gallery. */
export const exampleCategoryOrder: ExampleCategory[] = [
  "Gesundheit & Arbeitsschutz",
  "Versicherung & Service",
  "Logistik & Transport",
  "Vertrieb & Konfiguration",
  "Anträge & Prozesse",
  "Standort & Planung",
  "Stammdaten",
];

function manifest(
  id: ExampleId,
  meta: ExampleMetaSource,
  schema: JsonSchemaObject,
  uiSchema: UiSchemaObject,
  defaults: Record<string, unknown>,
  messages: ExampleUiMessages,
): ExampleManifest {
  return {
    id,
    label: meta.label,
    tagline: meta.tagline,
    description: meta.description,
    category: meta.category,
    visibility: meta.visibility,
    locales: meta.locales,
    schema,
    uiSchema,
    defaults,
    messages,
  };
}

export const exampleManifests: ExampleManifest[] = [
  manifest(
    "occupational-health-g37",
    occupationalHealthG37Meta as ExampleMetaSource,
    occupationalHealthG37Schema as unknown as JsonSchemaObject,
    occupationalHealthG37Ui as unknown as UiSchemaObject,
    occupationalHealthG37Defaults,
    occupationalHealthG37Messages as ExampleUiMessages,
  ),
  manifest(
    "insurance-claim",
    insuranceClaimMeta as ExampleMetaSource,
    insuranceClaimSchema as unknown as JsonSchemaObject,
    insuranceClaimUi as unknown as UiSchemaObject,
    insuranceClaimDefaults,
    insuranceClaimMessages as ExampleUiMessages,
  ),
  manifest(
    "logistics-freight-order",
    logisticsFreightOrderMeta as ExampleMetaSource,
    logisticsFreightOrderSchema as unknown as JsonSchemaObject,
    logisticsFreightOrderUi as unknown as UiSchemaObject,
    logisticsFreightOrderDefaults,
    logisticsFreightOrderMessages as ExampleUiMessages,
  ),
  manifest(
    "construction-project-application",
    constructionProjectApplicationMeta as ExampleMetaSource,
    constructionProjectApplicationSchema as unknown as JsonSchemaObject,
    constructionProjectApplicationUi as unknown as UiSchemaObject,
    constructionProjectApplicationDefaults,
    constructionProjectApplicationMessages as ExampleUiMessages,
  ),
  manifest(
    "pv-grid-connection",
    pvGridConnectionMeta as ExampleMetaSource,
    pvGridConnectionSchema as unknown as JsonSchemaObject,
    pvGridConnectionUi as unknown as UiSchemaObject,
    pvGridConnectionDefaults,
    pvGridConnectionMessages as ExampleUiMessages,
  ),
  manifest(
    "car-configurator",
    carConfiguratorMeta as ExampleMetaSource,
    carConfiguratorSchema as unknown as JsonSchemaObject,
    carConfiguratorUi as unknown as UiSchemaObject,
    carConfiguratorDefaults,
    carConfiguratorMessages as ExampleUiMessages,
  ),
  manifest(
    "computed-status-qa",
    computedStatusQaMeta as ExampleMetaSource,
    computedStatusQaSchema as unknown as JsonSchemaObject,
    computedStatusQaUi as unknown as UiSchemaObject,
    computedStatusQaDefaults,
    computedStatusQaMessages as ExampleUiMessages,
  ),
  manifest(
    "computed-cost-qa",
    computedCostQaMeta as ExampleMetaSource,
    computedCostQaSchema as unknown as JsonSchemaObject,
    computedCostQaUi as unknown as UiSchemaObject,
    computedCostQaDefaults,
    computedCostQaMessages as ExampleUiMessages,
  ),
  manifest(
    "person-with-defs",
    personWithDefsMeta as ExampleMetaSource,
    personWithDefsSchema as unknown as JsonSchemaObject,
    personWithDefsUi as unknown as UiSchemaObject,
    personWithDefsDefaults,
    personWithDefsMessages as ExampleUiMessages,
  ),
  manifest(
    "field-extensions-qa",
    fieldExtensionsQaMeta as ExampleMetaSource,
    fieldExtensionsQaSchema as unknown as JsonSchemaObject,
    fieldExtensionsQaUi as unknown as UiSchemaObject,
    fieldExtensionsQaDefaults,
    fieldExtensionsQaMessages as ExampleUiMessages,
  ),
  manifest(
    "person-one-of",
    personOneOfMeta as ExampleMetaSource,
    personOneOfSchema as unknown as JsonSchemaObject,
    personOneOfUi as unknown as UiSchemaObject,
    personOneOfDefaults,
    personOneOfMessages as ExampleUiMessages,
  ),
  manifest(
    "simple-composition",
    simpleCompositionMeta as ExampleMetaSource,
    simpleCompositionSchema as unknown as JsonSchemaObject,
    simpleCompositionUi as unknown as UiSchemaObject,
    simpleCompositionDefaults,
    simpleCompositionMessages as ExampleUiMessages,
  ),
  manifest(
    "array-list-qa",
    arrayListQaMeta as ExampleMetaSource,
    arrayListQaSchema as unknown as JsonSchemaObject,
    arrayListQaUi as unknown as UiSchemaObject,
    arrayListQaDefaults,
    arrayListQaMessages as ExampleUiMessages,
  ),
  manifest(
    "geometry-qa",
    geometryQaMeta as ExampleMetaSource,
    geometryQaSchema as unknown as JsonSchemaObject,
    geometryQaUi as unknown as UiSchemaObject,
    geometryQaDefaults,
    geometryQaMessages as ExampleUiMessages,
  ),
  manifest(
    "file-qa",
    fileQaMeta as ExampleMetaSource,
    fileQaSchema as unknown as JsonSchemaObject,
    fileQaUi as unknown as UiSchemaObject,
    fileQaDefaults,
    fileQaMessages as ExampleUiMessages,
  ),
  manifest(
    "format-examples",
    formatExamplesMeta as ExampleMetaSource,
    formatExamplesSchema as unknown as JsonSchemaObject,
    formatExamplesUi as unknown as UiSchemaObject,
    formatExamplesDefaults,
    formatExamplesMessages as ExampleUiMessages,
  ),
  manifest(
    "conditional-rules",
    conditionalRulesMeta as ExampleMetaSource,
    conditionalRulesSchema as unknown as JsonSchemaObject,
    conditionalRulesUi as unknown as UiSchemaObject,
    conditionalRulesDefaults,
    conditionalRulesMessages as ExampleUiMessages,
  ),
  manifest(
    "leasing-application",
    leasingApplicationMeta as ExampleMetaSource,
    leasingApplicationSchema as unknown as JsonSchemaObject,
    leasingApplicationUi as unknown as UiSchemaObject,
    leasingApplicationDefaults,
    leasingApplicationMessages as ExampleUiMessages,
  ),
];

export const exampleCatalog: Record<ExampleId, ExampleManifest> = Object.fromEntries(
  exampleManifests.map((entry) => [entry.id, entry]),
) as Record<ExampleId, ExampleManifest>;

export const publicExampleManifests: ExampleManifest[] = exampleManifests.filter(
  (entry) => entry.visibility === "public",
);

export const examplesByCategory: Record<ExampleCategory, ExampleManifest[]> =
  exampleCategoryOrder.reduce(
    (acc, category) => {
      acc[category] = publicExampleManifests.filter((entry) => entry.category === category);
      return acc;
    },
    {} as Record<ExampleCategory, ExampleManifest[]>,
  );

export const defaultExampleId: ExampleId = "occupational-health-g37";

export { exampleCopyFor, type ExampleCopy } from "./example-copy.js";
