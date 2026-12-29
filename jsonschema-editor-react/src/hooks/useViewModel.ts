import { useSyncExternalStore } from "react";
import type { ViewModel } from "@jsonschema-editor/ui-schema/rules";

/** Binds a framework-independent view model to React. */
export function useViewModel<S>(viewModel: ViewModel<S>): S {
  return useSyncExternalStore(viewModel.subscribe, viewModel.getState, viewModel.getState);
}
