import { computed, inject, type ComputedRef, type InjectionKey } from "vue";

export const jseFieldRequiredKey: InjectionKey<ComputedRef<boolean>> = Symbol("jseFieldRequired");

const fallbackRequired = computed(() => false);

export function useFieldRequired(): ComputedRef<boolean> {
  return inject(jseFieldRequiredKey, fallbackRequired);
}
