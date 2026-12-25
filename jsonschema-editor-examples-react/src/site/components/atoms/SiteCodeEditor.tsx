import { useEffect, useRef } from "react";
import {
  createSiteCodeEditor,
  type SiteCodeEditorHandle,
  type SiteCodeEditorLanguage,
} from "../../../../../jsonschema-editor-examples/src/site/code-editor/createSiteCodeEditor.js";

interface SiteCodeEditorProps {
  value: string;
  language: SiteCodeEditorLanguage;
  ariaLabel?: string;
  editable?: boolean;
  onChange?: (value: string) => void;
}

export function SiteCodeEditor({
  value,
  language,
  ariaLabel,
  editable,
  onChange,
}: SiteCodeEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<SiteCodeEditorHandle | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!hostRef.current) return;
    editorRef.current?.destroy();
    editorRef.current = createSiteCodeEditor(hostRef.current, {
      value,
      language,
      editable,
      onChange: (next) => onChangeRef.current?.(next),
    });
    return () => {
      editorRef.current?.destroy();
      editorRef.current = null;
    };
    // Remount when language or editability changes; value updates via the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional remount on language/editable
  }, [language, editable]);

  useEffect(() => {
    editorRef.current?.setValue(value);
  }, [value]);

  return (
    <div
      ref={hostRef}
      className="app__site-code-editor"
      role="region"
      aria-label={ariaLabel}
    />
  );
}
