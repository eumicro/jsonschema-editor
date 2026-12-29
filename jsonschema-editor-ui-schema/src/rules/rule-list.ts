import type { RuleHostInfo, RuleReader, RuleWriter } from "@jsonschema-editor/json-schema";
import type { RuleSummarizer } from "./rule-summary.js";
import { ViewModel } from "./view-model.js";

export interface RuleListItemState {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly structured: boolean;
  readonly selected: boolean;
  readonly canMoveUp: boolean;
  readonly canMoveDown: boolean;
}

export interface RuleListState {
  readonly hosts: readonly RuleHostInfo[];
  readonly hostId: string;
  readonly filter: string;
  readonly items: readonly RuleListItemState[];
  readonly selectedId?: string;
  readonly readonly: boolean;
}

/** Lists, selects and orders the rules of one host. */
export class RuleListViewModel extends ViewModel<RuleListState> {
  private hostId = "";
  private selectedId?: string;
  private filter = "";
  private readonlyMode = false;

  constructor(
    private readonly reader: RuleReader,
    private readonly writer: RuleWriter,
    private readonly summarizer: RuleSummarizer,
    private readonly onSelect: (hostId: string, ruleId: string | undefined) => void = () => undefined,
  ) {
    super();
    this.refresh();
  }

  setReadonly(readonly: boolean): void {
    this.readonlyMode = readonly;
    this.publish();
  }

  refresh(keepSelection = false): void {
    if (keepSelection) {
      this.publish();
      return;
    }
    const hosts = this.reader.listHosts();
    if (!hosts.some((host) => host.id === this.hostId)) {
      const host = hosts.find((entry) => entry.ruleCount > 0) ?? hosts[0];
      this.hostId = host?.id ?? "";
      this.selectedId = undefined;
    }
    const rules = this.reader.listRules(this.hostId);
    if (!this.selectedId || !rules.some((rule) => rule.id === this.selectedId)) {
      const next = rules[0]?.id;
      if (next !== this.selectedId || (next === undefined && this.state?.hostId !== this.hostId)) {
        this.selectedId = next;
        this.publish();
        this.onSelect(this.hostId, next);
        return;
      }
    }
    this.publish();
  }

  selectHost(hostId: string): void {
    if (!this.reader.getHost(hostId)) return;
    this.hostId = hostId;
    this.selectedId = this.reader.listRules(hostId)[0]?.id;
    this.publish();
    this.onSelect(hostId, this.selectedId);
  }

  select(ruleId: string | undefined, notify = true): void {
    this.selectedId = ruleId;
    this.publish();
    if (notify) this.onSelect(this.hostId, ruleId);
  }

  focus(hostId: string, ruleId?: string): void {
    if (!this.reader.getHost(hostId)) return;
    this.hostId = hostId;
    this.select(ruleId ?? this.reader.listRules(hostId)[0]?.id);
  }

  setFilter(filter: string): void {
    this.filter = filter;
    this.publish();
  }

  duplicate(ruleId: string): void {
    if (this.readonlyMode) return;
    const id = this.writer.duplicateRule(this.hostId, ruleId);
    if (id) this.select(id);
  }

  remove(ruleId: string): void {
    if (this.readonlyMode) return;
    const rules = this.reader.listRules(this.hostId);
    const index = rules.findIndex((rule) => rule.id === ruleId);
    this.writer.removeRule(this.hostId, ruleId);
    const remaining = this.reader.listRules(this.hostId);
    if (this.selectedId === ruleId) this.select(remaining[Math.min(index, remaining.length - 1)]?.id);
    else this.publish();
  }

  move(ruleId: string, delta: number): void {
    if (this.readonlyMode) return;
    const index = this.reader.listRules(this.hostId).findIndex((rule) => rule.id === ruleId);
    if (index < 0) return;
    this.writer.moveRule(this.hostId, ruleId, index + delta);
    this.publish();
  }

  private publish(): void {
    const rules = this.reader.listRules(this.hostId);
    const filter = this.filter.trim().toLowerCase();
    const items = rules
      .map((rule, index) => ({
        id: rule.id,
        title: this.summarizer.title(rule, index),
        summary: this.summarizer.summarize(this.hostId, rule),
        structured: rule.isStructured,
        selected: rule.id === this.selectedId,
        canMoveUp: index > 0,
        canMoveDown: index < rules.length - 1,
      }))
      .filter((item) => !filter || `${item.title} ${item.summary}`.toLowerCase().includes(filter));
    this.setState({
      hosts: this.reader.listHosts(),
      hostId: this.hostId,
      filter: this.filter,
      items,
      selectedId: this.selectedId,
      readonly: this.readonlyMode,
    });
  }
}
