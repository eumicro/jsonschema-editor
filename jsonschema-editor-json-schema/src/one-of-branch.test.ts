import { describe, expect, it } from "vitest";
import { documentFromJSON } from "./document.js";
import {
  createOneOfBranchValue,
  inferOneOfBranchIndex,
  rememberOneOfBranch,
} from "./one-of-branch.js";
import { isRequiredAtScope } from "./required-scope.js";
import type { CompositionSchema } from "./model/composition-schema.js";
import type { ObjectSchema } from "./model/object-schema.js";

describe("createOneOfBranchValue", () => {
  it("does not invent numeric zeros and restores a cached branch", () => {
    const car = documentFromJSON({
      type: "object",
      properties: {
        kind: { const: "car" },
        doors: { type: "integer" },
        wheelbase: { type: "integer" },
      },
    }).root as ObjectSchema;

    const next = createOneOfBranchValue(car, { kind: "person", name: "Erika" });
    expect(next).toEqual({ kind: "car" });

    const person = documentFromJSON({
      type: "object",
      properties: {
        kind: { const: "person" },
        name: { type: "string" },
      },
    }).root as ObjectSchema;

    const cache = new Map<number, Record<string, unknown>>();
    rememberOneOfBranch(cache, 0, { kind: "person", name: "Erika" });
    expect(createOneOfBranchValue(person, { kind: "car" }, cache.get(0))).toEqual({
      kind: "person",
      name: "Erika",
    });
  });

  it("keeps the selected branch when the new instance has no identifying keys", () => {
    const document = documentFromJSON({
      oneOf: [
        {
          type: "object",
          properties: { name: { type: "string" } },
        },
        {
          type: "object",
          properties: { nummer: { type: "string" } },
        },
      ],
    });
    expect(document.root.nodeKind).toBe("composition");
    const branches = (document.root as CompositionSchema).oneOf;

    expect(inferOneOfBranchIndex(branches, { name: "Max" })).toBe(0);
    expect(inferOneOfBranchIndex(branches, { nummer: "A-1" })).toBe(1);
    expect(inferOneOfBranchIndex(branches, {}, (node) => document.resolveNode(node), 1)).toBe(1);

    const defsDocument = documentFromJSON({
      oneOf: [{ $ref: "#/$defs/Mensch" }, { $ref: "#/$defs/Maschine" }],
      $defs: {
        Mensch: { type: "object", properties: { name: { type: "string" } } },
        Maschine: { type: "object", properties: { nummer: { type: "string" } } },
      },
    });
    const defBranches = (defsDocument.root as CompositionSchema).oneOf;
    expect(
      inferOneOfBranchIndex(defBranches, { name: "Max" }, (node) => defsDocument.resolveNode(node)),
    ).toBe(0);
    expect(
      inferOneOfBranchIndex(defBranches, {}, (node) => defsDocument.resolveNode(node), 1),
    ).toBe(1);
  });

  it("keeps shared values and leaves new branch fields unset", () => {
    const document = documentFromJSON({
      oneOf: [{ $ref: "#/$defs/ProgrammErst" }, { $ref: "#/$defs/ProgrammErgaenzung" }],
      $defs: {
        ProgrammErst: {
          type: "object",
          properties: {
            art: { const: "erst" },
            siebtest: { type: "object", properties: { rechts: { type: "number" } } },
          },
        },
        ProgrammErgaenzung: {
          type: "object",
          properties: {
            art: { const: "ergaenzung" },
            ausloeser: { type: "string", enum: ["Beschwerden"] },
            siebtest: { type: "object", properties: { rechts: { type: "number" } } },
            detailuntersuchung: {
              type: "object",
              properties: { ferneKorrigiert: { type: "number" } },
            },
          },
        },
      },
    });
    const branches = (document.root as CompositionSchema).oneOf;
    const next = createOneOfBranchValue(document.resolveNode(branches[1]), {
      art: "erst",
      siebtest: { rechts: 1 },
    });

    expect(next).toEqual({
      art: "ergaenzung",
      siebtest: { rechts: 1 },
    });
  });
});

describe("isRequiredAtScope", () => {
  it("reads required properties through a root oneOf", () => {
    const document = documentFromJSON({
      oneOf: [
        {
          type: "object",
          properties: { name: { type: "string" }, email: { type: "string" } },
          required: ["name"],
        },
      ],
    });

    expect(isRequiredAtScope(document, "#/properties/name")).toBe(true);
    expect(isRequiredAtScope(document, "#/properties/email")).toBe(false);
  });
});
