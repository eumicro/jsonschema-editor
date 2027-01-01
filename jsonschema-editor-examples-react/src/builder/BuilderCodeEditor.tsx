import { useEffect, useRef } from "react";
import {
  createBuilderCodeEditor,
  type BuilderCodeEditorHandle,
  type BuilderCodeEditorLanguage,
} from "../../../jsonschema-editor-examples/src/builder/createBuilderCodeEditor.js";

interface BuilderCodeEditorProps {
  value: string;
  language?: BuilderCodeEditorLanguage;
  ariaLabel?: string;
  onChange: (value: string) => void;
}

export function BuilderCodeEditor({
  value,
  language = "json",
  ariaLabel,
  onChange,
}: BuilderCodeEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<BuilderCodeEditorHandle | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!hostRef.current) return;
    editorRef.current = createBuilderCodeEditor(hostRef.current, {
      value,
      language,
      ariaLabel,
      onChange: (next) => onChangeRef.current(next),
    });
    return () => {
      editorRef.current?.destroy();
      editorRef.current = null;
    };
    // Remount when language changes; value updates via the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional remount on language
  }, [language, ariaLabel]);

  useEffect(() => {
    editorRef.current?.setValue(value);
  }, [value]);

  return <div ref={hostRef} className="jsb-code-editor" />;
}
