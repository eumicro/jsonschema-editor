import { ConstKeywordStrategy } from "./const-keyword-strategy.js";
import { DefaultKeywordStrategy } from "./default-keyword-strategy.js";
import { DescriptionKeywordStrategy } from "./description-keyword-strategy.js";
import { EnumKeywordStrategy } from "./enum-keyword-strategy.js";
import { ExamplesKeywordStrategy } from "./examples-keyword-strategy.js";
import { ExclusiveMaximumKeywordStrategy } from "./exclusive-maximum-keyword-strategy.js";
import { ExclusiveMinimumKeywordStrategy } from "./exclusive-minimum-keyword-strategy.js";
import { FormatKeywordStrategy } from "./format-keyword-strategy.js";
import { ItemsTypeKeywordStrategy } from "./items-type-keyword-strategy.js";
import { MaxItemsKeywordStrategy } from "./max-items-keyword-strategy.js";
import { MaxLengthKeywordStrategy } from "./max-length-keyword-strategy.js";
import { MaxPropertiesKeywordStrategy } from "./max-properties-keyword-strategy.js";
import { MaximumKeywordStrategy } from "./maximum-keyword-strategy.js";
import { MinItemsKeywordStrategy } from "./min-items-keyword-strategy.js";
import { MinLengthKeywordStrategy } from "./min-length-keyword-strategy.js";
import { MinPropertiesKeywordStrategy } from "./min-properties-keyword-strategy.js";
import { MinimumKeywordStrategy } from "./minimum-keyword-strategy.js";
import { MultipleOfKeywordStrategy } from "./multiple-of-keyword-strategy.js";
import { PatternKeywordStrategy } from "./pattern-keyword-strategy.js";
import { PropertyNameKeywordStrategy } from "./property-name-keyword-strategy.js";
import { RefKeywordStrategy } from "./ref-keyword-strategy.js";
import { RequiredKeywordStrategy } from "./required-keyword-strategy.js";
import { TitleKeywordStrategy } from "./title-keyword-strategy.js";
import { TypeKeywordStrategy } from "./type-keyword-strategy.js";
import { UniqueItemsKeywordStrategy } from "./unique-items-keyword-strategy.js";
import type { SchemaKeywordStrategy } from "./schema-keyword-strategy.js";

export const BUILT_IN_SCHEMA_KEYWORD_STRATEGIES: readonly (new () => SchemaKeywordStrategy)[] = [
  ConstKeywordStrategy,
  DefaultKeywordStrategy,
  DescriptionKeywordStrategy,
  EnumKeywordStrategy,
  ExamplesKeywordStrategy,
  ExclusiveMaximumKeywordStrategy,
  ExclusiveMinimumKeywordStrategy,
  FormatKeywordStrategy,
  ItemsTypeKeywordStrategy,
  MaxItemsKeywordStrategy,
  MaxLengthKeywordStrategy,
  MaxPropertiesKeywordStrategy,
  MaximumKeywordStrategy,
  MinItemsKeywordStrategy,
  MinLengthKeywordStrategy,
  MinPropertiesKeywordStrategy,
  MinimumKeywordStrategy,
  MultipleOfKeywordStrategy,
  PatternKeywordStrategy,
  PropertyNameKeywordStrategy,
  RefKeywordStrategy,
  RequiredKeywordStrategy,
  TitleKeywordStrategy,
  TypeKeywordStrategy,
  UniqueItemsKeywordStrategy,
];
