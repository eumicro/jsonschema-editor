export * from "./types.js";
export * from "./attribute-registry.js";
export { cloneJsonCompatible } from "./clone-value.js";
export {
  transferCompatibleCustomAttributes,
  enforceExclusiveCustomAttributes,
  applyCustomAttributeWithComposition,
} from "./attribute-composition.js";
export type { SchemaNode } from "./model/node.js";
export {
  SchemaMetadata,
  CustomAttributeCollection,
  PropertyCollection,
  SchemaFactory,
  defaultSchemaFactory,
  RefSchema,
  CompositionSchema,
  ObjectSchema,
  ArraySchema,
  StringSchema,
  NumberSchema,
  IntegerSchema,
  BooleanSchema,
  NullSchema,
  UntypedSchema,
  TypeVariants,
  NumericSchema,
  LeafSchema,
  CompositeSchema,
  type SchemaNodeKind,
  type SchemaVisitor,
} from "./model/index.js";
export {
  parseScope,
  scopeToPath,
  buildPropertyScope,
  buildArrayItemScope,
  buildArrayItemPropertyScope,
  scopePropertyName,
} from "./scope.js";
export {
  getValueAtPath,
  setValueAtPath,
  createDefaultForSchema,
  createEmptyDataForSchema,
  normalizeArrayValue,
} from "./data-instance.js";
export {
  createOneOfBranchValue,
  inferOneOfBranchIndex,
  rememberOneOfBranch,
} from "./one-of-branch.js";
export { isRequiredAtScope } from "./required-scope.js";
export { schemaFromJSON } from "./parse.js";
export {
  SchemaDocument,
  documentFromJSON,
  ensureSchemaDocument,
  isSchemaDocument,
  buildDefRef,
  parseDefRef,
  DEFS_SEGMENT,
  type DefsKey,
} from "./document.js";
export * from "./editor/schema-type-kinds.js";
export * from "./editor/schema-editor.js";
export * from "./editor/schema-document.js";
export * from "./editor/schema-attributes.js";
export * from "./editor/schema-tree-actions.js";
export * from "./editor/schema-editor-types.js";

