import { createContext, useContext, type ReactNode } from "react";
import type { RelationFieldProvider as RelationProvider } from "@jsonschema-editor/json-schema-extensions";

const emptyProvider: RelationProvider = {
  async search() {
    return [];
  },
};

const RelationFieldProviderContext = createContext<RelationProvider>(emptyProvider);

export interface RelationFieldProviderProps {
  provider: RelationProvider;
  children: ReactNode;
}

/** Provide entity search/open for relation form controls. */
export function RelationFieldProvider({ provider, children }: RelationFieldProviderProps) {
  return (
    <RelationFieldProviderContext.Provider value={provider}>
      {children}
    </RelationFieldProviderContext.Provider>
  );
}

/** Resolve the active relation provider (injected or empty fallback). */
export function useRelationFieldProvider(): RelationProvider {
  return useContext(RelationFieldProviderContext);
}

export { RelationFieldProviderContext as RELATION_FIELD_PROVIDER_KEY };
