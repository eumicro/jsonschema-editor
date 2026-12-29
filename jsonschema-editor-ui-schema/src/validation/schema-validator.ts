import Ajv, { type ErrorObject, type ValidateFunction } from "ajv";
import addFormats from "ajv-formats";
import {
  CompositionSchema,
  ObjectSchema,
  RefSchema,
  buildPropertyScope,
  getFormatPlugin,
  registerFormatPlugin as registerFormatCatalogEntry,
  scopeToPath,
  type FormatPlugin,
  type JsonSchemaObject,
  type SchemaDocument,
  type SchemaFragment,
  type SchemaNode,
} from "@jsonschema-editor/json-schema";
import { FormRuleStateViewModel, type FormRuleState } from "../rules/form-rule-state.js";
import { RuleEvaluator } from "../rules/rule-evaluator.js";
import type { SchemaValidationResult, SchemaValidator } from "./validator-contract.js";
import { ConditionSchemaValidator } from "../rule-eval.js";

export * from "./validator-contract.js";

export type FormValidationTranslate = (
  key: string,
  params?: Record<string, string | number>,
) => string;

export type FormFormatValidator = (value: unknown) => boolean;

const registeredFormats = new Map<string, FormFormatValidator>();

let sharedAjv: Ajv | null = null;

/** Registers a string format used by {@link createFormValidator}. Safe to call before or after the first compile. */
export function registerFormFormat(format: string, validate: FormFormatValidator): void {
  registeredFormats.set(format, validate);
  if (sharedAjv) {
    sharedAjv.addFormat(format, { type: "string", validate });
  }
  if (!getFormatPlugin(format)) {
    registerFormatCatalogEntry({ name: format, validate });
  }
}

/**
 * Registers a format for the attribute combobox and, when `validate` is set,
 * for AJV form validation via {@link registerFormFormat}.
 */
export function registerFormatPlugin(plugin: FormatPlugin): void {
  registerFormatCatalogEntry(plugin);
  if (plugin.validate) {
    registerFormFormat(plugin.name, plugin.validate);
  }
}

function getAjv(): Ajv {
  if (!sharedAjv) {
    sharedAjv = addFormats(
      new Ajv({
        allErrors: true,
        strict: false,
        validateFormats: true,
      }),
    );
    for (const [format, validate] of registeredFormats) {
      sharedAjv.addFormat(format, { type: "string", validate });
    }
  }
  return sharedAjv;
}

export function instancePathToScope(instancePath: string): string {
  if (!instancePath || instancePath === "/") return "#";
  const segments = instancePath.split("/").filter(Boolean);
  return segments.reduce((scope, segment) => buildPropertyScope(scope, segment), "#");
}

export function mapErrorToScope(error: ErrorObject): string {
  if (error.keyword === "required") {
    const missing = error.params.missingProperty;
    if (typeof missing === "string") {
      return buildPropertyScope(instancePathToScope(error.instancePath), missing);
    }
  }

  if (error.keyword === "additionalProperties") {
    const additional = error.params.additionalProperty;
    if (typeof additional === "string") {
      return buildPropertyScope(instancePathToScope(error.instancePath), additional);
    }
  }

  return instancePathToScope(error.instancePath);
}

export function formatValidationError(
  error: ErrorObject,
  t: FormValidationTranslate,
): string {
  switch (error.keyword) {
    case "required":
      return t("form.validation.required");
    case "minLength":
      return t("form.validation.minLength", { limit: String(error.params.limit ?? "") });
    case "maxLength":
      return t("form.validation.maxLength", { limit: String(error.params.limit ?? "") });
    case "minimum":
      return t("form.validation.minimum", { limit: String(error.params.limit ?? "") });
    case "maximum":
      return t("form.validation.maximum", { limit: String(error.params.limit ?? "") });
    case "pattern":
      return t("form.validation.pattern");
    case "format":
      return t("form.validation.format");
    case "type":
      return t("form.validation.type");
    case "enum":
      return t("form.validation.enum");
    case "if":
      return t("form.validation.conditional");
    case "false schema":
      return isBranchRoot(error.schemaPath) ? t("form.validation.conditional") : t("form.validation.forbidden");
    default:
      return error.message ?? t("form.validation.invalid");
  }
}

export function validationSchemaFromDocument(schema: JsonSchemaObject): JsonSchemaObject {
  const { $schema: _schema, ...rest } = schema;
  return rest;
}

export function createFormValidator(schema: JsonSchemaObject): ValidateFunction {
  return getAjv().compile(validationSchemaFromDocument(schema));
}

function isBranchRoot(schemaPath: string): boolean {
  return /\/(then|else)\/false schema$/.test(schemaPath);
}

/** Drops AJV's accompanying `if` error when the failing branch reports a concrete error. */
export function filterConditionalErrors<E extends { keyword: string; schemaPath: string; instancePath: string; params: Record<string, unknown> }>(
  errors: readonly E[],
): E[] {
  return errors.filter((error) => {
    if (error.keyword !== "if") return true;
    const branch = `${error.schemaPath.replace(/\/if$/, "")}/${String(error.params.failingKeyword ?? "then")}/`;
    return !errors.some(
      (other) =>
        other !== error &&
        other.schemaPath.startsWith(branch) &&
        (other.instancePath === error.instancePath || other.instancePath.startsWith(`${error.instancePath}/`)),
    );
  });
}

export function collectValidationErrorsByScope(
  errors: ErrorObject[] | null | undefined,
  t: FormValidationTranslate,
): Map<string, string[]> {
  const map = new Map<string, string[]>();

  for (const error of filterConditionalErrors(errors ?? [])) {
    const scope = mapErrorToScope(error);
    const message = formatValidationError(error, t);
    const existing = map.get(scope) ?? [];
    if (!existing.includes(message)) {
      existing.push(message);
    }
    map.set(scope, existing);
  }

  return map;
}

export function validateFormData(
  validate: ValidateFunction,
  data: unknown,
  t: FormValidationTranslate,
  document?: SchemaDocument,
): Map<string, string[]> {
  validate(data);
  const map = collectValidationErrorsByScope(validate.errors, t);
  if (document) {
    augmentEmptyRequiredErrors(document, data, map, t);
    augmentConditionalRequiredErrors(ruleStateFor(document, data), data, map, t);
  }
  return map;
}

function getDataAtScope(data: unknown, scope: string): unknown {
  if (scope === "#") return data;
  let current: unknown = data;
  for (const key of scopeToPath(scope)) {
    if (current === null || current === undefined || typeof current !== "object") {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

function resolveDocumentNode(
  document: SchemaDocument,
  node: SchemaNode,
): SchemaNode {
  if (node instanceof RefSchema) {
    const resolved = document.resolveRef(node.ref);
    return resolved ? resolveDocumentNode(document, resolved) : node;
  }
  return node;
}

function isEmptyRequiredValue(value: unknown): boolean {
  return value === undefined || value === null || value === "";
}

export function augmentEmptyRequiredErrors(
  document: SchemaDocument,
  data: unknown,
  map: Map<string, string[]>,
  t: FormValidationTranslate,
  node: SchemaNode = document.root,
  scope = "#",
): void {
  const resolved = resolveDocumentNode(document, node);

  if (resolved instanceof ObjectSchema) {
    const record = getDataAtScope(data, scope);
    const objectData =
      record && typeof record === "object" && !Array.isArray(record)
        ? (record as Record<string, unknown>)
        : undefined;

    for (const name of resolved.required) {
      const propScope = buildPropertyScope(scope, name);
      const value = objectData?.[name];
      if (isEmptyRequiredValue(value)) {
        addScopeError(map, propScope, t("form.validation.required"));
      }
    }

    for (const [name, propSchema] of resolved.properties) {
      augmentEmptyRequiredErrors(
        document,
        data,
        map,
        t,
        propSchema,
        buildPropertyScope(scope, name),
      );
    }
    return;
  }

  if (resolved instanceof CompositionSchema) {
    if (resolved.oneOf.length > 0 || resolved.anyOf.length > 0) {
      const branchData = getDataAtScope(data, scope);
      if (!branchData || typeof branchData !== "object" || Array.isArray(branchData)) {
        return;
      }

      const branches = (resolved.oneOf.length > 0 ? resolved.oneOf : resolved.anyOf).map((branch) =>
        resolveDocumentNode(document, branch),
      );
      const record = branchData as Record<string, unknown>;

      let activeBranch: SchemaNode | undefined;
      for (const branch of branches) {
        if (!(branch instanceof ObjectSchema)) continue;
        if ([...branch.properties.keys()].some((key) => key in record)) {
          activeBranch = branch;
          break;
        }
      }
      activeBranch ??= branches.find((branch): branch is ObjectSchema => branch instanceof ObjectSchema);

      if (activeBranch) {
        augmentEmptyRequiredErrors(document, data, map, t, activeBranch, scope);
      }
      return;
    }

    for (const branch of resolved.allOf) {
      augmentEmptyRequiredErrors(document, data, map, t, branch, scope);
    }
  }
}

function addScopeError(map: Map<string, string[]>, scope: string, message: string): void {
  const existing = map.get(scope) ?? [];
  if (!existing.includes(message)) {
    existing.push(message);
  }
  map.set(scope, existing);
}

/** Reports empty values of conditionally required fields. */
export function augmentConditionalRequiredErrors(
  state: FormRuleState,
  data: unknown,
  map: Map<string, string[]>,
  t: FormValidationTranslate,
): void {
  if (!state.active) return;
  for (const field of state.fields.values()) {
    if (!field.required) continue;
    const scope = field.path.reduce((current, segment) => buildPropertyScope(current, segment), "#");
    if (isEmptyRequiredValue(getDataAtScope(data, scope))) {
      addScopeError(map, scope, t("form.validation.required"));
    }
  }
}

/** AJV-backed {@link SchemaValidator}. Fragments can resolve `$ref`s into the given document. */
export class AjvSchemaValidator implements SchemaValidator {
  private readonly cache = new WeakMap<object, ValidateFunction>();
  private readonly definitions: JsonSchemaObject;

  constructor(document?: JsonSchemaObject) {
    this.definitions = {};
    if (document?.$defs) this.definitions.$defs = document.$defs;
    if (document?.definitions) this.definitions.definitions = document.definitions;
  }

  prepare(schema: SchemaFragment): void {
    if (typeof schema !== "boolean") this.compile(schema);
  }

  validate(schema: SchemaFragment, value: unknown): SchemaValidationResult {
    if (typeof schema === "boolean") return { valid: schema, errors: [] };
    const validate = this.compile(schema);
    const valid = validate(value) as boolean;
    return { valid, errors: valid ? [] : ((validate.errors ?? []) as SchemaValidationResult["errors"]) };
  }

  private compile(schema: JsonSchemaObject): ValidateFunction {
    let validate = this.cache.get(schema);
    if (!validate) {
      const { $id: _id, ...rest } = validationSchemaFromDocument(schema);
      validate = getAjv().compile({ ...this.definitions, ...rest });
      this.cache.set(schema, validate);
    }
    return validate;
  }
}

/** Creates the runtime rule state for a document. */
export function createFormRuleState(document: SchemaDocument, validator?: SchemaValidator): FormRuleStateViewModel {
  return new FormRuleStateViewModel(document, new RuleEvaluator(validator ?? new LazyDocumentValidator(document)));
}

class LazyDocumentValidator implements SchemaValidator {
  private inner?: AjvSchemaValidator;

  constructor(private readonly document: SchemaDocument) {}

  private get target(): AjvSchemaValidator {
    this.inner ??= new AjvSchemaValidator(this.document.toJSON());
    return this.inner;
  }

  prepare(schema: SchemaFragment): void {
    this.target.prepare(schema);
  }

  validate(schema: SchemaFragment, value: unknown): SchemaValidationResult {
    return this.target.validate(schema, value);
  }
}

const ruleStates = new WeakMap<SchemaDocument, FormRuleStateViewModel>();

function ruleStateFor(document: SchemaDocument, data: unknown): FormRuleState {
  let state = ruleStates.get(document);
  if (!state) {
    state = createFormRuleState(document);
    ruleStates.set(document, state);
  }
  return state.update((data ?? {}) as Record<string, unknown>);
}

/** Validates form data with any {@link SchemaValidator}. */
export class FormValidator {
  private readonly schema: JsonSchemaObject;
  private readonly rules: FormRuleStateViewModel;

  constructor(
    private readonly document: SchemaDocument,
    private readonly validator: SchemaValidator = new AjvSchemaValidator(),
    ruleValidator?: SchemaValidator,
  ) {
    this.schema = document.toJSON();
    this.rules = createFormRuleState(document, ruleValidator);
  }

  validate(data: unknown, t: FormValidationTranslate): Map<string, string[]> {
    const result = this.validator.validate(this.schema, data);
    const map = collectValidationErrorsByScope(result.errors as ErrorObject[], t);
    augmentEmptyRequiredErrors(this.document, data, map, t);
    augmentConditionalRequiredErrors(this.rules.update((data ?? {}) as Record<string, unknown>), data, map, t);
    return map;
  }
}

/** Validator for UI rule conditions that shares the AJV contract and falls back for unusable fragments. */
export class UiRuleSchemaValidator implements SchemaValidator {
  private readonly fallback = new ConditionSchemaValidator();

  constructor(private readonly primary: SchemaValidator) {}

  validate(schema: SchemaFragment, value: unknown): SchemaValidationResult {
    if (value === undefined) return this.fallback.validate(schema, value);
    try {
      return this.primary.validate(schema, value);
    } catch {
      return this.fallback.validate(schema, value);
    }
  }
}

export function createUiRuleValidator(document: SchemaDocument): SchemaValidator {
  return new UiRuleSchemaValidator(new LazyDocumentValidator(document));
}
