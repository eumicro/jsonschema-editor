import {
  buildPropertyScope,
  cloneJsonCompatible,
  isRecord,
  jsonEqual,
  type FieldPath,
  type Rule,
  type RuleHostInfo,
} from "@jsonschema-editor/json-schema";
import { Control } from "../model/control.js";
import { UiLayout, type UiElement } from "../model/node.js";
import { UiRule } from "../model/ui-rule.js";

export type PresentationEffect = "SHOW" | "ENABLE";

/** Reads and writes the UI rules that accompany a conditional rule. */
export interface PresentationRuleStore {
  available(host: RuleHostInfo, target: FieldPath): boolean;
  current(host: RuleHostInfo, target: FieldPath): UiRule | undefined;
  write(host: RuleHostInfo, target: FieldPath, rule: UiRule | undefined): void;
}

export function fieldScope(hostScope: string, path: FieldPath): string {
  return path.reduce((scope, segment) => buildPropertyScope(scope, segment), hostScope);
}

export function findControlByScope(root: UiElement, scope: string): Control | undefined {
  if (root instanceof Control && root.scope === scope) return root;
  if (root instanceof UiLayout) {
    for (const child of root.elements) {
      const found = findControlByScope(child, scope);
      if (found) return found;
    }
  }
  return undefined;
}

export function createPresentationRule(host: RuleHostInfo, rule: Rule, effect: PresentationEffect): UiRule | undefined {
  const condition = rule.fragment("if");
  if (!host.scope || !isRecord(condition)) return undefined;
  return new UiRule(effect, host.scope, cloneJsonCompatible(condition));
}

export function isLinkedPresentationRule(host: RuleHostInfo, rule: Rule, uiRule: UiRule | undefined): boolean {
  if (!uiRule || !host.scope) return false;
  return uiRule.conditionScope === host.scope && jsonEqual(uiRule.conditionSchema, rule.fragment("if"));
}

/** {@link PresentationRuleStore} backed by a UI schema root. */
export class UiSchemaPresentationStore implements PresentationRuleStore {
  constructor(
    private readonly read: () => UiElement,
    private readonly commit: (root: UiElement) => void,
  ) {}

  available(host: RuleHostInfo, target: FieldPath): boolean {
    return host.scope !== undefined && findControlByScope(this.read(), fieldScope(host.scope, target)) !== undefined;
  }

  current(host: RuleHostInfo, target: FieldPath): UiRule | undefined {
    if (host.scope === undefined) return undefined;
    return findControlByScope(this.read(), fieldScope(host.scope, target))?.rule;
  }

  write(host: RuleHostInfo, target: FieldPath, rule: UiRule | undefined): void {
    if (host.scope === undefined) return;
    const root = this.read().clone();
    const control = findControlByScope(root, fieldScope(host.scope, target));
    if (!control) return;
    control.rule = rule;
    this.commit(root);
  }
}
