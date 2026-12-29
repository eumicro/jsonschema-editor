import type { Rule, RuleBranchName, RuleFragment, SchemaFragment } from "@jsonschema-editor/json-schema";
import { prepareSchema, type SchemaValidator } from "../validation/validator-contract.js";

export interface PreparedRule {
  readonly rule: Rule;
  readonly fragment: RuleFragment;
  readonly failed: boolean;
}

export interface RuleEvaluation {
  readonly matched: boolean;
  readonly branch?: RuleBranchName;
  readonly fragment?: SchemaFragment;
}

/** Determines the active branch of one rule for one instance. */
export class RuleEvaluator {
  constructor(private readonly validator: SchemaValidator) {}

  prepare(rule: Rule): PreparedRule {
    const fragment = rule.toJSON();
    let failed = false;
    if (fragment.if !== undefined) {
      try {
        prepareSchema(this.validator, fragment.if);
      } catch {
        failed = true;
      }
    }
    return { rule, fragment, failed };
  }

  evaluate(prepared: PreparedRule, instance: unknown): RuleEvaluation {
    if (prepared.failed || prepared.fragment.if === undefined) return { matched: false };
    return this.evaluateFragment(prepared.fragment, instance);
  }

  evaluateFragment(fragment: RuleFragment, instance: unknown): RuleEvaluation {
    if (fragment.if === undefined) return { matched: false };
    let matched: boolean;
    try {
      matched = this.validator.validate(fragment.if, instance).valid;
    } catch {
      return { matched: false };
    }
    const branch: RuleBranchName = matched ? "then" : "else";
    const active = fragment[branch];
    return active === undefined ? { matched } : { matched, branch, fragment: active };
  }
}
