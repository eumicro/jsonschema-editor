import { onScopeDispose, shallowRef, type ShallowRef } from "vue";
import type { ViewModel } from "@jsonschema-editor/ui-schema/rules";

/** Binds a framework-independent view model to Vue reactivity. */
export function useViewModel<S>(viewModel: ViewModel<S>): Readonly<ShallowRef<S>> {
  const state = shallowRef(viewModel.state);
  const unsubscribe = viewModel.subscribe(() => {
    state.value = viewModel.state;
  });
  onScopeDispose(unsubscribe);
  return state;
}
