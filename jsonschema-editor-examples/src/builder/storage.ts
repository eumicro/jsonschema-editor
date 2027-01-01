const STORAGE_KEY = "jsonschema-builder.session.v1";

export type BuilderFormRecord = {
  id: string;
  name: string;
  schema: Record<string, unknown> | null;
  uiSchema: Record<string, unknown> | null;
  updatedAt: number;
};

export type BuilderStore = {
  activeId: string | null;
  forms: BuilderFormRecord[];
};

function uid(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `form-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function emptyStore(): BuilderStore {
  return { activeId: null, forms: [] };
}

function asObject(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

export function loadStore(): BuilderStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as {
      activeId?: unknown;
      forms?: unknown;
    };
    if (!parsed || !Array.isArray(parsed.forms)) return emptyStore();
    const forms = parsed.forms
      .filter((form): form is Record<string, unknown> => Boolean(form) && typeof form === "object")
      .filter((form) => typeof form.id === "string")
      .map((form) => ({
        id: form.id as string,
        name: typeof form.name === "string" && form.name.trim() ? form.name.trim() : "Formular",
        schema: asObject(form.schema),
        uiSchema: asObject(form.uiSchema),
        updatedAt: typeof form.updatedAt === "number" ? form.updatedAt : Date.now(),
      }));
    const activeId =
      typeof parsed.activeId === "string" && forms.some((form) => form.id === parsed.activeId)
        ? parsed.activeId
        : (forms[0]?.id ?? null);
    return {
      activeId,
      forms,
    };
  } catch {
    return emptyStore();
  }
}

export function saveStore(store: BuilderStore): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      activeId: store.activeId,
      forms: store.forms,
    }),
  );
}

export function createFormRecord(
  name: string,
  schema: Record<string, unknown>,
  uiSchema: Record<string, unknown>,
): BuilderFormRecord {
  return {
    id: uid(),
    name,
    schema,
    uiSchema,
    updatedAt: Date.now(),
  };
}

export function nextFormName(forms: readonly { name: string }[], prefix: string): string {
  const used = new Set(forms.map((form) => form.name));
  let index = forms.length + 1;
  let name = `${prefix} ${index}`;
  while (used.has(name)) {
    index += 1;
    name = `${prefix} ${index}`;
  }
  return name;
}
