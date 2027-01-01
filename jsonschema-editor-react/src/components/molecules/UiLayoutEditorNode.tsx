import { Fragment, useMemo, useState } from "react";
import type { SchemaDocument } from "@jsonschema-editor/json-schema";
import type { UiElement } from "@jsonschema-editor/ui-schema";
import { Control, HorizontalLayout, VerticalLayout } from "@jsonschema-editor/ui-schema";
import {
  canAcceptUiChild,
  canMoveUiElementTo,
  controlAllowsDetail,
  createUiElement,
  getUiElementAt,
  getUiElementLabel,
  isLayoutElement,
  listUiChildren,
  parseUiPathKey,
  uiPathKey,
  type UiPath,
} from "../../utils/ui-editor.js";
import { canAcceptUiChildren, canDeleteUiElement } from "../../utils/ui-tree-actions.js";
import {
  getActiveLayoutDragSourcePath,
  getActivePaletteKind,
  parsePaletteDragData,
  resolveStackInsertIndex,
  setActiveLayoutDragSourcePath,
} from "../../utils/ui-layout-drag.js";
import type { UiPaletteKind } from "../../utils/ui-palette.js";
import { useEditorContext } from "../../context/EditorContext.js";
import { useJseI18n } from "../../context/JseI18nContext.js";
import { useTreeNodeActionLabels } from "../../hooks/useTreeNodeActionLabels.js";
import { UiLayoutDropZone } from "../atoms/UiLayoutDropZone.js";
import { JseTreeNodeActions } from "./JseTreeNodeActions.js";
import { JseBadge } from "../atoms/JseBadge.js";

export interface UiLayoutEditorNodeProps {
  root: UiElement;
  path: UiPath;
  selectedPath: UiPath;
  dragSourcePath: UiPath | null;
  document?: SchemaDocument | null;
  paletteKind?: string | null;
  depth?: number;
  onSelect: (path: UiPath) => void;
  onAdd: (path: UiPath, event: React.MouseEvent) => void;
  onEdit: (path: UiPath, event: React.MouseEvent) => void;
  onDelete: (path: UiPath) => void;
  onDragStart: (path: UiPath) => void;
  onDropAt: (parentPath: UiPath, insertIndex: number, event?: React.DragEvent) => void;
}

export function UiLayoutEditorNode({
  root,
  path,
  selectedPath,
  dragSourcePath,
  document,
  paletteKind = null,
  depth = 0,
  onSelect,
  onAdd,
  onEdit,
  onDelete,
  onDragStart,
  onDropAt,
}: UiLayoutEditorNodeProps) {
  const [activeDropIndex, setActiveDropIndex] = useState<number | null>(null);
  const { t } = useJseI18n();
  const { readonly, ruleOverview } = useEditorContext();

  const element = getUiElementAt(root, path);
  const label = getUiElementLabel(element);
  const pathKey = uiPathKey(path);
  const isSelected = uiPathKey(selectedPath) === pathKey;
  const isLayout = isLayoutElement(element);
  const showDetail = controlAllowsDetail(element, document);
  const stackParentPath: UiPath =
    showDetail && !isLayout ? [...path, "detail"] : path;
  const isHorizontal = element instanceof HorizontalLayout;
  const children = useMemo(
    () => listUiChildren(element, path),
    [element, path],
  );
  const showAdd = !readonly && canAcceptUiChildren(element, document);
  const showDelete = !readonly && canDeleteUiElement(path);
  const { addLabel, editLabel, deleteLabel } = useTreeNodeActionLabels(label, "ui");
  const isDragging =
    dragSourcePath !== null && uiPathKey(dragSourcePath) === pathKey;

  const scopeHint = useMemo(() => {
    if (!(element instanceof Control)) return "";
    const segments = element.scope.split("/");
    return segments[segments.length - 1] ?? element.scope;
  }, [element]);

  const scopeRules = useMemo(
    () => (ruleOverview && element instanceof Control && !path.includes("detail") ? ruleOverview.forScope(element.scope) : []),
    [element, path, ruleOverview],
  );

  const blockClass = useMemo(() => {
    const kind = element.elementKind;
    if (kind === "Control") return "jse-layout-block--control";
    if (kind === "Group") return "jse-layout-block--group";
    if (kind === "Label") return "jse-layout-block--label";
    if (kind === "HorizontalLayout") return "jse-layout-block--horizontal";
    if (kind === "VerticalLayout") return "jse-layout-block--vertical";
    if (kind === "Category" || kind === "Step") return "jse-layout-block--section";
    if (kind === "Categorization" || kind === "Stepper") return "jse-layout-block--container";
    return "jse-layout-block--default";
  }, [element.elementKind]);

  function resolvePaletteKind(event?: React.DragEvent): string | null {
    if (paletteKind) return paletteKind;
    const active = getActivePaletteKind();
    if (active) return active;
    return parsePaletteDragData(event?.dataTransfer?.getData("text/plain"));
  }

  function resolveDragSourcePath(event?: React.DragEvent): UiPath | null {
    if (resolvePaletteKind(event)) return null;
    if (dragSourcePath) return dragSourcePath;
    const activePath = getActiveLayoutDragSourcePath(parseUiPathKey);
    if (activePath) return activePath;
    const key = event?.dataTransfer?.getData("text/plain");
    if (!key || parsePaletteDragData(key)) return null;
    return parseUiPathKey(key);
  }

  function dropParentForAccept(): UiElement {
    if (showDetail && !isLayout) {
      const control = element as Control;
      if (control.detail && isLayoutElement(control.detail)) return control.detail;
      return new VerticalLayout();
    }
    return element;
  }

  function canDropAt(insertIndex: number, event?: React.DragEvent): boolean {
    if (readonly) return false;
    const kind = resolvePaletteKind(event);
    if (kind) {
      if (!isLayout && !showDetail) return false;
      return canAcceptUiChild(
        dropParentForAccept(),
        createUiElement(kind as UiPaletteKind),
      );
    }
    const sourcePath = resolveDragSourcePath(event);
    if (!sourcePath) return false;
    return canMoveUiElementTo(root, sourcePath, stackParentPath, insertIndex);
  }

  const hasActiveDrag = !readonly && (dragSourcePath !== null || Boolean(paletteKind));
  const showStack = isLayout || showDetail;

  function handleDragStart(event: React.DragEvent) {
    if (readonly) {
      event.preventDefault();
      return;
    }
    onDragStart(path);
    setActiveLayoutDragSourcePath(path, uiPathKey);
    event.dataTransfer?.setData("text/plain", pathKey);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
  }

  function onLayoutDragEnter(event: React.DragEvent) {
    if (!showStack) return;
    if (!resolveDragSourcePath(event) && !resolvePaletteKind(event)) return;
    event.preventDefault();
  }

  function onLayoutDragOver(event: React.DragEvent) {
    if (!showStack) return;
    event.stopPropagation();
    const stack = (event.currentTarget as HTMLElement).querySelector(
      ":scope > .jse-layout-editor__stack",
    );
    if (!(stack instanceof HTMLElement)) return;
    const insertIndex = resolveStackInsertIndex(stack, event.clientY);
    if (!canDropAt(insertIndex, event)) return;
    event.preventDefault();
    setActiveDropIndex(insertIndex);
  }

  function detailDropIndex(insertIndex: number): number {
    if (!(showDetail && !isLayout)) return insertIndex;
    if (!(element instanceof Control) || !element.detail || !isLayoutElement(element.detail)) {
      return insertIndex;
    }
    return insertIndex <= 0 ? 0 : element.detail.elements.length;
  }

  function onLayoutDrop(event: React.DragEvent) {
    if (!showStack) return;
    event.stopPropagation();
    const stack = (event.currentTarget as HTMLElement).querySelector(
      ":scope > .jse-layout-editor__stack",
    );
    if (!(stack instanceof HTMLElement)) return;
    event.preventDefault();
    const insertIndex = resolveStackInsertIndex(stack, event.clientY);
    setActiveDropIndex(null);
    if (!canDropAt(insertIndex, event)) return;
    onDropAt(stackParentPath, detailDropIndex(insertIndex), event);
  }

  function onStackDragOver(event: React.DragEvent) {
    if (!showStack) return;
    const stack = event.currentTarget;
    if (!(stack instanceof HTMLElement)) return;
    const insertIndex = resolveStackInsertIndex(stack, event.clientY);
    if (!canDropAt(insertIndex, event)) return;
    event.preventDefault();
    event.stopPropagation();
    setActiveDropIndex(insertIndex);
  }

  function onStackDrop(event: React.DragEvent) {
    if (!showStack) return;
    const stack = event.currentTarget;
    if (!(stack instanceof HTMLElement)) return;
    event.preventDefault();
    event.stopPropagation();
    const insertIndex = resolveStackInsertIndex(stack, event.clientY);
    setActiveDropIndex(null);
    if (!canDropAt(insertIndex, event)) return;
    onDropAt(stackParentPath, detailDropIndex(insertIndex), event);
  }

  function onDropZoneDragOver(insertIndex: number, event: React.DragEvent) {
    if (!canDropAt(insertIndex, event)) return;
    event.preventDefault();
    setActiveDropIndex(insertIndex);
  }

  function onDropZoneDrop(insertIndex: number, event: React.DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    setActiveDropIndex(null);
    if (!canDropAt(insertIndex, event)) return;
    onDropAt(stackParentPath, detailDropIndex(insertIndex), event);
  }

  return (
    <article
      className={[
        "jse-layout-block",
        blockClass,
        isSelected ? "jse-layout-block--selected" : "",
        isDragging ? "jse-layout-block--dragging" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      data-ui-path={pathKey}
      onDragEnter={onLayoutDragEnter}
      onDragOver={onLayoutDragOver}
      onDrop={onLayoutDrop}
    >
      <header className="jse-layout-block__header">
        {path.length > 0 ? (
          <span
            className="jse-layout-block__drag-handle"
            draggable={!readonly}
            role="presentation"
            aria-hidden="true"
            onDragStart={(event) => {
              event.stopPropagation();
              handleDragStart(event);
            }}
            onDragEnd={() => setActiveDropIndex(null)}
          >
            ⠿
          </span>
        ) : null}
        <span className="jse-tree-node__kind">{element.elementKind}</span>
        <button
          type="button"
          className="jse-layout-block__title"
          aria-pressed={isSelected}
          onClick={(event) => {
            event.stopPropagation();
            onSelect(path);
          }}
        >
          {label}
        </button>
        {scopeHint ? <span className="jse-tree-node__meta">{scopeHint}</span> : null}
        {showDetail && !isLayout ? (
          <span className="jse-tree-node__meta">{t("layout.detailHint")}</span>
        ) : null}
        {scopeRules.length > 0 ? (
          <JseBadge
            tone="muted"
            title={scopeRules.map((rule) => `${rule.title}: ${rule.summary}`).join("\n")}
            label={t("rules.badge.affected")}
          >
            ⑂
          </JseBadge>
        ) : null}
        <JseTreeNodeActions
          showAdd={showAdd}
          showEdit
          showDelete={showDelete}
          addLabel={addLabel}
          editLabel={editLabel}
          deleteLabel={deleteLabel}
          onAdd={(event) => onAdd(path, event)}
          onEdit={(event) => onEdit(path, event)}
          onDelete={() => onDelete(path)}
        />
      </header>

      {showStack ? (
        <fieldset
          className={[
            "jse-layout-editor__stack",
            isHorizontal ? "jse-layout-editor__stack--horizontal" : "",
            showDetail && !isLayout ? "jse-layout-editor__stack--detail" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          onDragOver={onStackDragOver}
          onDragLeave={() => setActiveDropIndex(null)}
          onDrop={onStackDrop}
        >
          {children.map((childPath, index) => (
            <Fragment key={uiPathKey(childPath)}>
              <UiLayoutDropZone
                active={activeDropIndex === index && hasActiveDrag}
                onDragOver={(event) => onDropZoneDragOver(index, event)}
                onDragLeave={() => setActiveDropIndex(null)}
                onDrop={(event) => onDropZoneDrop(index, event)}
              />
              <UiLayoutEditorNode
                root={root}
                path={childPath}
                selectedPath={selectedPath}
                dragSourcePath={dragSourcePath}
                document={document}
                paletteKind={paletteKind}
                depth={depth + 1}
                onSelect={onSelect}
                onAdd={onAdd}
                onEdit={onEdit}
                onDelete={onDelete}
                onDragStart={onDragStart}
                onDropAt={onDropAt}
              />
            </Fragment>
          ))}

          {children.length === 0 || hasActiveDrag ? (
            <UiLayoutDropZone
              active={activeDropIndex === children.length && hasActiveDrag}
              label={children.length === 0 ? t("layout.dropElement") : undefined}
              onDragOver={(event) => onDropZoneDragOver(children.length, event)}
              onDragLeave={() => setActiveDropIndex(null)}
              onDrop={(event) => onDropZoneDrop(children.length, event)}
            />
          ) : null}
        </fieldset>
      ) : null}
    </article>
  );
}
