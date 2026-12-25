import { createContext, useContext, type ReactNode } from "react";
import type { FileFieldProvider as FileFieldProviderApi } from "@jsonschema-editor/json-schema-extensions";
import { createInMemoryFileFieldProvider } from "./in-memory-file-field-provider.js";

const FileFieldProviderContext = createContext<FileFieldProviderApi | null>(null);

let fallbackProvider: FileFieldProviderApi | undefined;

function getFallbackFileFieldProvider(): FileFieldProviderApi {
  fallbackProvider ??= createInMemoryFileFieldProvider();
  return fallbackProvider;
}

export interface FileFieldProviderComponentProps {
  provider: FileFieldProviderApi;
  children: ReactNode;
}

/** Provide a custom file storage/preview implementation for descendant form fields. */
export function FileFieldProvider({ provider, children }: FileFieldProviderComponentProps) {
  return (
    <FileFieldProviderContext.Provider value={provider}>{children}</FileFieldProviderContext.Provider>
  );
}

/** Resolve the active file provider (injected or in-memory fallback for demos). */
export function useFileFieldProvider(): FileFieldProviderApi {
  return useContext(FileFieldProviderContext) ?? getFallbackFileFieldProvider();
}

export { FileFieldProviderContext as FILE_FIELD_PROVIDER_KEY };
