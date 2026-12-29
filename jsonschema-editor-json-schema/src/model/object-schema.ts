import type { JsonSchemaAttributeRegistry } from "../attribute-registry.js";
import type { JsonSchemaObject } from "../types.js";
import { CustomAttributeCollection } from "./custom-attributes.js";
import type { SchemaFactory } from "./factory.js";
import { CompositeSchema, SchemaNode } from "./node.js";
import { SchemaMetadata } from "./metadata.js";
import { PropertyCollection } from "./property-collection.js";
import type { SchemaVisitor } from "./visitor.js";
import { RuleCollection, type RuleHost } from "../rules/rule-collection.js";
import { collectConditionalProperties } from "../rules/conditional-properties.js";
import type { RuleFragmentKey } from "../rules/fragment.js";

export class ObjectSchema extends CompositeSchema implements RuleHost {
  readonly nodeKind = "object" as const;

  private readonly propertyCollection = new PropertyCollection();
  private _additionalProperties: boolean | SchemaNode = true;
  private readonly _patternProperties = new Map<string, SchemaNode>();
  private _minProperties?: number;
  private _maxProperties?: number;
  private _rules = new RuleCollection();
  private conditionalCache?: { revision: number; size: number; properties: ReadonlyMap<string, SchemaNode> };

  constructor(
    registry?: JsonSchemaAttributeRegistry,
    metadata: SchemaMetadata = new SchemaMetadata(),
    customAttributes?: CustomAttributeCollection,
  ) {
    super(metadata, customAttributes ?? new CustomAttributeCollection(registry));
  }

  get properties(): ReadonlyMap<string, SchemaNode> {
    return this.propertyCollection.asMap();
  }

  get required(): readonly string[] {
    return this.propertyCollection.requiredNames;
  }

  get propertyCount(): number {
    return this.propertyCollection.size;
  }

  get additionalProperties(): boolean | SchemaNode {
    return this._additionalProperties;
  }

  set additionalProperties(value: boolean | SchemaNode) {
    this._additionalProperties = value;
  }

  get patternProperties(): ReadonlyMap<string, SchemaNode> {
    return this._patternProperties;
  }

  setPatternProperty(pattern: string, schema: SchemaNode): this {
    this._patternProperties.set(pattern, schema);
    return this;
  }

  get minProperties(): number | undefined {
    return this._minProperties;
  }

  set minProperties(value: number | undefined) {
    this._minProperties = value;
  }

  get maxProperties(): number | undefined {
    return this._maxProperties;
  }

  set maxProperties(value: number | undefined) {
    this._maxProperties = value;
  }

  get rules(): RuleCollection {
    return this._rules;
  }

  /** Fields that are only defined inside a `then` or `else` branch. */
  get conditionalProperties(): ReadonlyMap<string, SchemaNode> {
    if (this._rules.size === 0) return EMPTY_PROPERTIES;
    const cache = this.conditionalCache;
    if (cache && cache.revision === this._rules.revision && cache.size === this.propertyCollection.size) {
      return cache.properties;
    }
    const properties = collectConditionalProperties(this._rules.items, (name) => this.propertyCollection.has(name));
    this.conditionalCache = { revision: this._rules.revision, size: this.propertyCollection.size, properties };
    return properties;
  }

  get ifSchema(): JsonSchemaObject | undefined {
    return this.readDirect("if");
  }

  set ifSchema(value: JsonSchemaObject | undefined) {
    this._rules.setDirectFragment("if", value);
  }

  get thenSchema(): JsonSchemaObject | undefined {
    return this.readDirect("then");
  }

  set thenSchema(value: JsonSchemaObject | undefined) {
    this._rules.setDirectFragment("then", value);
  }

  get elseSchema(): JsonSchemaObject | undefined {
    return this.readDirect("else");
  }

  set elseSchema(value: JsonSchemaObject | undefined) {
    this._rules.setDirectFragment("else", value);
  }

  private readDirect(key: RuleFragmentKey): JsonSchemaObject | undefined {
    return this._rules.directRule?.fragment(key) as JsonSchemaObject | undefined;
  }

  getProperty(name: string): SchemaNode | undefined {
    return this.propertyCollection.get(name);
  }

  setProperty(name: string, schema: SchemaNode, isRequired = false): this {
    this.propertyCollection.add(name, schema, { required: isRequired });
    return this;
  }

  removeProperty(name: string): boolean {
    return this.propertyCollection.remove(name);
  }

  isPropertyRequired(name: string): boolean {
    return this.propertyCollection.isRequired(name);
  }

  setPropertyRequired(name: string, isRequired: boolean): this {
    this.propertyCollection.setRequired(name, isRequired);
    return this;
  }

  getChildren(): readonly SchemaNode[] {
    const children = [...this.propertyCollection.entries()].map(([, schema]) => schema);
    children.push(...this._patternProperties.values());
    if (this._additionalProperties !== true && this._additionalProperties !== false) {
      children.push(this._additionalProperties);
    }
    return children;
  }

  static fromJSON(json: JsonSchemaObject, factory: SchemaFactory): ObjectSchema {
    const node = new ObjectSchema(factory.attributeRegistry);
    node.applyMetadata(json);
    node.applyTypeFrom(json);

    for (const [name, propJson] of Object.entries(json.properties ?? {})) {
      const prop = factory.fromJSON(propJson);
      const isRequired = (json.required ?? []).includes(name);
      node.propertyCollection.add(name, prop, { required: isRequired });
    }

    if (json.additionalProperties === false) {
      node._additionalProperties = false;
    } else if (
      json.additionalProperties &&
      typeof json.additionalProperties === "object"
    ) {
      node._additionalProperties = factory.fromJSON(json.additionalProperties);
    }

    if (json.patternProperties) {
      for (const [pattern, schemaJson] of Object.entries(json.patternProperties)) {
        node._patternProperties.set(pattern, factory.fromJSON(schemaJson));
      }
    }

    node._minProperties = json.minProperties;
    node._maxProperties = json.maxProperties;

    node.rawConditional = undefined;
    node._rules.applyFrom(json);

    return node;
  }

  accept<T>(visitor: SchemaVisitor<T>): T {
    return visitor.visitObject(this);
  }

  deepClone(): ObjectSchema {
    const { metadata, customAttributes, typeVariants } = this.cloneBase();
    const copy = new ObjectSchema(undefined, metadata, customAttributes);
    copy.typeVariants = typeVariants;
    this.copyConditionalTo(copy);

    for (const [name, schema] of this.propertyCollection.entries()) {
      copy.setProperty(name, schema.deepClone(), this.propertyCollection.isRequired(name));
    }

    copy._additionalProperties =
      this._additionalProperties === true || this._additionalProperties === false
        ? this._additionalProperties
        : this._additionalProperties.deepClone();
    for (const [pattern, schema] of this._patternProperties) {
      copy._patternProperties.set(pattern, schema.deepClone());
    }
    copy._minProperties = this._minProperties;
    copy._maxProperties = this._maxProperties;
    copy._rules = this._rules.clone();
    return copy;
  }

  createDefaultValue(): Record<string, unknown> {
    const data: Record<string, unknown> = {};
    for (const [name, schema] of this.propertyCollection) {
      data[name] = schema.createDefaultValue();
    }
    return data;
  }

  protected writeTypeDefinition(json: JsonSchemaObject): void {
    const properties: Record<string, JsonSchemaObject> = {};
    for (const [name, schema] of this.propertyCollection) {
      properties[name] = schema.toJSON();
    }

    this.writeTypeTo(json, "object");
    json.properties = properties;

    const required = this.propertyCollection.requiredNames;
    if (required.length) json.required = [...required];

    if (this._additionalProperties === false) {
      json.additionalProperties = false;
    } else if (this._additionalProperties !== true) {
      json.additionalProperties = this._additionalProperties.toJSON();
    }

    if (this._patternProperties.size > 0) {
      const patternProperties: Record<string, JsonSchemaObject> = {};
      for (const [pattern, schema] of this._patternProperties) {
        patternProperties[pattern] = schema.toJSON();
      }
      json.patternProperties = patternProperties;
    }

    if (this._minProperties !== undefined) json.minProperties = this._minProperties;
    if (this._maxProperties !== undefined) json.maxProperties = this._maxProperties;

    this._rules.writeTo(json);
  }

  protected resolvePathImpl(segments: readonly string[]): SchemaNode | undefined {
    if (segments.length === 0) return this;
    const [head, ...tail] = segments;
    const child = this.propertyCollection.get(head);
    if (!child) return undefined;
    return tail.length ? child.resolvePath(tail) : child;
  }
}

const EMPTY_PROPERTIES: ReadonlyMap<string, SchemaNode> = new Map();
