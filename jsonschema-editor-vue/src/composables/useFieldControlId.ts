import { inject, type InjectionKey } from "vue";

export const jseFieldControlIdKey: InjectionKey<string> = Symbol("jseFieldControlId");

export function useFieldControlId(explicit?: string): string | undefined {
  return explicit ?? inject(jseFieldControlIdKey, undefined);
}
