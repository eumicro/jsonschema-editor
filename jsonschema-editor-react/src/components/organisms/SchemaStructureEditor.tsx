import { useCallback, useEffect, useMemo, useState } from "react";
import type { SchemaDocument } from "@jsonschema-editor/json-schema";
import { SchemaTreeNode } from "../molecules/tree/SchemaTreeNode.js";
import { SchemaDefsTreeNode } from "../molecules/tree/SchemaDefsTreeNode.js";
import { SchemaAttributesPanel } from "../molecules/panels/SchemaAttributesPanel.js";
import { JseFloatingPanel } from "../molecules/JseFloatingPanel.js";
import { SchemaElementActions } from "../molecules/SchemaElementActions.js";
import {
  DEFS_SEGMENT,
  getDocumentKindLabel,
  getDocumentNodeLabel,
  isDefsContainerPath,
  isValidDocumentPath,
  removeNodeAtPath,
  tryGetNodeAtPath,
} from "../../utils/schema-document.js";
import { schemaPathKey, type SchemaPath } from "../../utils/schema-editor.js";
import { useJseI18n } from "../../context/JseI18nContext.js";
import { onTreeKeydown } from "../../hooks/useTreeKeyboard.js";
import { useEditorContext } from "../../context/EditorContext.js";
import { JseButton } from "../atoms/JseButton.js";
import { RuleNotice } from "../molecules/rules/RuleNotice.js";

export interface SchemaStructureEditorProps {
  document: SchemaDocument;
  selectedPath: SchemaPath;
  onDocumentChange: (document: SchemaDocument) => void;
  onSelectedPathChange: (path: SchemaPath) => void;
}

function pathsOverlap(deletedPath: SchemaPath, targetPath: SchemaPath): boolean {
  if (targetPath.length === 0) return false;
  if (deletedPath.length > targetPath.length) return false;
  return deletedPath.every((segment, index) => segment === targetPath[index]);
}

/** `$defs` is an editor container, not a schema node, but it is a valid add target. */
function isAddDialogPath(document: SchemaDocument, path: SchemaPath): boolean {
  return isDefsContainerPath(path) || isValidDocumentPath(document, path);
}

export function SchemaStructureEditor({
  document,
  selectedPath,
  onDocumentChange,
  onSelectedPathChange,
}: SchemaStructureEditorProps) {
  const { t } = useJseI18n();
  const { ruleOverview } = useEditorContext();
  const [pendingDelete, setPendingDelete] = useState<{ path: SchemaPath; rules: string } | null>(null);

  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(
    () => new Set(["root", DEFS_SEGMENT]),
  );
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [attributesDialogOpen, setAttributesDialogOpen] = useState(false);
  const [addTargetPath, setAddTargetPath] = useState<SchemaPath>([]);
  const [attributesTargetPath, setAttributesTargetPath] = useState<SchemaPath>([]);
  useEffect(() => {
    setExpandedKeys((current) => {
      const next = new Set(current);
      next.add("root");
      next.add(DEFS_SEGMENT);
      return next;
    });

    if (!isValidDocumentPath(document, attributesTargetPath)) {
      setAttributesDialogOpen(false);
      setAttributesTargetPath([]);
    }
    if (!isAddDialogPath(document, addTargetPath)) {
      setAddDialogOpen(false);
      setAddTargetPath([]);
    }
    if (!isValidDocumentPath(document, selectedPath)) {
      onSelectedPathChange([]);
    }
  }, [addTargetPath, attributesTargetPath, document, onSelectedPathChange, selectedPath]);

  const selectedLabel = useMemo(() => {
    const node = tryGetNodeAtPath(document, selectedPath);
    if (!node) return t("schemaStructure.noSelection");
    return getDocumentNodeLabel(node, selectedPath);
  }, [document, selectedPath, t]);

  const selectedKind = useMemo(() => {
    const node = tryGetNodeAtPath(document, selectedPath);
    return node ? getDocumentKindLabel(node) : "";
  }, [document, selectedPath]);

  const attributesPanelTitle = useMemo(() => {
    const node = tryGetNodeAtPath(document, attributesTargetPath);
    if (!node) return t("schemaStructure.attributesFallback");
    const label = getDocumentNodeLabel(node, attributesTargetPath);
    return t("schemaStructure.attributesTitle", { label });
  }, [attributesTargetPath, document, t]);

  const patchDocument = useCallback(
    (next: SchemaDocument, newPath?: SchemaPath) => {
      onDocumentChange(next);
      if (newPath) onSelectedPathChange(newPath);
    },
    [onDocumentChange, onSelectedPathChange],
  );

  const togglePath = useCallback((path: SchemaPath) => {
    const key = schemaPathKey(path);
    setExpandedKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const expandPath = useCallback((path: SchemaPath) => {
    setExpandedKeys((current) => new Set([...current, schemaPathKey(path)]));
  }, []);

  const openAddDialog = useCallback(
    (path: SchemaPath) => {
      setAttributesDialogOpen(false);
      setAddTargetPath(path);
      onSelectedPathChange(path);
      setAddDialogOpen(true);
    },
    [onSelectedPathChange],
  );

  const openAttributesDialog = useCallback(
    (path: SchemaPath) => {
      if (!isValidDocumentPath(document, path)) return;
      setAddDialogOpen(false);
      setAttributesTargetPath(path);
      onSelectedPathChange(path);
      setAttributesDialogOpen(true);
    },
    [document, onSelectedPathChange],
  );

  const deleteAtPath = useCallback(
    (path: SchemaPath) => {
      if (path.length === 0 || isDefsContainerPath(path)) return;
      if (pathsOverlap(path, attributesTargetPath)) {
        setAttributesDialogOpen(false);
        setAttributesTargetPath([]);
      }
      if (pathsOverlap(path, addTargetPath)) {
        setAddDialogOpen(false);
        setAddTargetPath([]);
      }
      patchDocument(removeNodeAtPath(document, path), []);
    },
    [addTargetPath, attributesTargetPath, document, patchDocument],
  );

  const requestDelete = useCallback(
    (path: SchemaPath) => {
      const affected = ruleOverview?.affectedByRemoval(path) ?? [];
      if (affected.length > 0) {
        setPendingDelete({ path, rules: affected.map((rule) => rule.title).join(", ") });
        return;
      }
      deleteAtPath(path);
    },
    [deleteAtPath, ruleOverview],
  );

  return (
    <div className="jse-structure-editor">
      {pendingDelete ? (
        <div className="jse-rule-confirm">
          <RuleNotice severity="warning" message={t("rules.delete.warning", { rules: pendingDelete.rules })} />
          <div className="jse-rule-actions">
            <JseButton
              variant="danger"
              onClick={() => {
                deleteAtPath(pendingDelete.path);
                setPendingDelete(null);
              }}
            >
              {t("rules.delete.confirm")}
            </JseButton>
            <JseButton onClick={() => setPendingDelete(null)}>{t("rules.delete.cancel")}</JseButton>
          </div>
        </div>
      ) : null}
      <p className="jse-structure-editor__hint jse-structure-editor__hint--top">
        {t("schemaStructure.hint")}
      </p>

      <div
        className="jse-structure-editor__tree"
        role="tree"
        aria-label={t("schemaStructure.treeAria")}
        onKeyDown={onTreeKeydown}
      >
        <SchemaTreeNode
          document={document}
          path={[]}
          selectedPath={selectedPath}
          expandedKeys={expandedKeys}
          onSelect={onSelectedPathChange}
          onToggle={togglePath}
          onAdd={openAddDialog}
          onEdit={openAttributesDialog}
          onDelete={requestDelete}
        />
        <SchemaDefsTreeNode
          document={document}
          selectedPath={selectedPath}
          expandedKeys={expandedKeys}
          onSelect={onSelectedPathChange}
          onToggle={togglePath}
          onAdd={openAddDialog}
          onEdit={openAttributesDialog}
          onDelete={requestDelete}
        />
      </div>

      <div className="jse-structure-editor__status" aria-live="polite">
        <span className="jse-structure-editor__status-label">
          {t("schemaStructure.selected")}
        </span>
        {selectedKind ? <span className="jse-tree-node__kind">{selectedKind}</span> : null}
        <span className="jse-structure-editor__status-name">{selectedLabel}</span>
      </div>

      <JseFloatingPanel
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        title={t("schemaStructure.addElement")}
        persistKey="schema-add"
      >
        <SchemaElementActions
          document={document}
          targetPath={addTargetPath}
          onDocumentChange={(next) => {
            patchDocument(next);
            expandPath(addTargetPath);
          }}
          onDone={() => setAddDialogOpen(false)}
          onItemsSet={(arrayPath) => {
            expandPath(arrayPath);
            expandPath([...arrayPath, "items"]);
          }}
        />
      </JseFloatingPanel>

      <JseFloatingPanel
        open={attributesDialogOpen}
        onOpenChange={setAttributesDialogOpen}
        title={attributesPanelTitle}
        persistKey="schema-attributes"
        initialWidth={360}
        initialHeight={420}
      >
        {isValidDocumentPath(document, attributesTargetPath) ? (
          <SchemaAttributesPanel
            document={document}
            selectedPath={attributesTargetPath}
            onDocumentChange={(next) => patchDocument(next)}
            onSelectedPathChange={(path) => {
              setAttributesTargetPath(path);
              onSelectedPathChange(path);
            }}
          />
        ) : null}
      </JseFloatingPanel>
    </div>
  );
}
