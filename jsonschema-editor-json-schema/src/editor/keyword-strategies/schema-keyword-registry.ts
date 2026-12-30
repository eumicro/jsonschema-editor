import { applyCustomAttributeWithComposition } from "../../attribute-composition.js";
import { globalJsonSchemaAttributeRegistry } from "../../attribute-registry.js";
import { BUILT_IN_SCHEMA_KEYWORD_STRATEGIES } from "./builtins.js";
import {
  SCHEMA_KEYWORD_GROUP_ORDER,
  type ResolvedSchemaKeyword,
  type SchemaKeywordContext,
  type SchemaKeywordStrategy,
} from "./schema-keyword-strategy.js";

export class SchemaKeywordStrategyRegistry {
  private entries: SchemaKeywordStrategy[] = [];

  private get strategies(): SchemaKeywordStrategy[] {
    if (this === globalSchemaKeywordStrategyRegistry && !builtInsLoaded) {
      builtInsLoaded = true;
      this.entries = BUILT_IN_SCHEMA_KEYWORD_STRATEGIES.map((Strategy) => new Strategy());
    }
    return this.entries;
  }

  register(strategy: SchemaKeywordStrategy): this {
    this.strategies.push(strategy);
    return this;
  }

  unregister(keyword: string, priority?: number): boolean {
    const before = this.strategies.length;
    this.entries = this.strategies.filter((strategy) => {
      if (strategy.keyword !== keyword) return true;
      if (priority !== undefined && strategy.priority !== priority) return true;
      return false;
    });
    return this.entries.length < before;
  }

  list(): readonly SchemaKeywordStrategy[] {
    return this.strategies;
  }

  resolve(context: SchemaKeywordContext): ResolvedSchemaKeyword[] {
    const winners = new Map<string, SchemaKeywordStrategy>();

    for (const strategy of this.strategies) {
      const current = winners.get(strategy.keyword);
      if (!current || strategy.priority > current.priority) {
        winners.set(strategy.keyword, strategy);
      }
    }

    const resolved: ResolvedSchemaKeyword[] = [];
    for (const strategy of winners.values()) {
      if (!strategy.matches(context)) continue;
      resolved.push(toResolved(strategy));
    }

    for (const custom of listCustomKeywords(context, winners)) {
      resolved.push(custom);
    }

    return resolved.sort(compareResolvedKeywords);
  }

  find(keyword: string): SchemaKeywordStrategy | undefined {
    let winner: SchemaKeywordStrategy | undefined;
    for (const strategy of this.strategies) {
      if (strategy.keyword !== keyword) continue;
      if (!winner || strategy.priority > winner.priority) winner = strategy;
    }
    return winner;
  }
}

function toResolved(strategy: SchemaKeywordStrategy): ResolvedSchemaKeyword {
  return {
    keyword: strategy.keyword,
    labelKey: strategy.labelKey,
    group: strategy.group,
    priority: strategy.priority,
    order: strategy.order,
    control: strategy.control,
    strategy,
  };
}

function listCustomKeywords(
  context: SchemaKeywordContext,
  claimed: Map<string, SchemaKeywordStrategy>,
): ResolvedSchemaKeyword[] {
  const names: string[] = [];
  const seen = new Set<string>();

  const add = (name: string) => {
    if (seen.has(name) || claimed.has(name)) return;
    seen.add(name);
    names.push(name);
  };

  for (const name of context.node.listCustomAttributeNames()) add(name);
  for (const definition of globalJsonSchemaAttributeRegistry.listFieldScoped()) {
    add(definition.name);
  }
  for (const definition of globalJsonSchemaAttributeRegistry.listOfferedForKind(context.node.kind)) {
    add(definition.name);
  }

  return names.map((name, index) => {
    const strategy = createCustomStrategy(name);
    return {
      keyword: name,
      labelKey: `schemaAttributes.${name}`,
      group: name.startsWith("x-") ? "extensions" : "validation",
      priority: 5,
      order: 1000 + index,
      control: "custom",
      strategy,
    };
  });
}

function createCustomStrategy(name: string): SchemaKeywordStrategy {
  return {
    keyword: name,
    labelKey: `schemaAttributes.${name}`,
    group: name.startsWith("x-") ? "extensions" : "validation",
    priority: 5,
    order: 1000,
    control: "custom",
    appliesTo: () => true,
    matches: () => true,
    read: (context) => {
      const definition = globalJsonSchemaAttributeRegistry.get(name);
      if (definition?.scope === "field") {
        return context.node.getCustomAttribute(name) === true;
      }
      return context.node.getCustomAttribute(name);
    },
    write: (context, value) => {
      const definition = globalJsonSchemaAttributeRegistry.get(name);
      if (definition?.scope === "field" && typeof value === "boolean") {
        if (value) context.node.setCustomAttribute(name, true);
        else context.node.deleteCustomAttribute(name);
        return;
      }
      applyCustomAttributeWithComposition(
        context.node,
        globalJsonSchemaAttributeRegistry,
        name,
        value,
      );
    },
  };
}

function compareResolvedKeywords(a: ResolvedSchemaKeyword, b: ResolvedSchemaKeyword): number {
  const groupDelta =
    SCHEMA_KEYWORD_GROUP_ORDER.indexOf(a.group) - SCHEMA_KEYWORD_GROUP_ORDER.indexOf(b.group);
  if (groupDelta !== 0) return groupDelta;
  if (a.priority !== b.priority) return b.priority - a.priority;
  return a.order - b.order;
}

let builtInsLoaded = false;

export const globalSchemaKeywordStrategyRegistry = new SchemaKeywordStrategyRegistry();

export function registerSchemaKeywordStrategy(strategy: SchemaKeywordStrategy): void {
  globalSchemaKeywordStrategyRegistry.register(strategy);
}
