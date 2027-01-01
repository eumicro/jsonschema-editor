import { basicSetup } from "codemirror";
import { json } from "@codemirror/lang-json";
import { javascript } from "@codemirror/lang-javascript";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";

export type BuilderCodeEditorLanguage = "json" | "javascript";

export type BuilderCodeEditorHandle = {
  setValue: (value: string) => void;
  destroy: () => void;
};

function languageExtension(language: BuilderCodeEditorLanguage) {
  return language === "javascript" ? javascript({ jsx: true }) : json();
}

/** Editable CodeMirror surface for builder JSON and embed snippets. */
export function createBuilderCodeEditor(
  parent: HTMLElement,
  options: {
    value: string;
    language: BuilderCodeEditorLanguage;
    ariaLabel?: string;
    onChange?: (value: string) => void;
  },
): BuilderCodeEditorHandle {
  let applying = false;

  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc: options.value,
      extensions: [
        basicSetup,
        languageExtension(options.language),
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (!update.docChanged || applying) return;
          options.onChange?.(update.state.doc.toString());
        }),
        EditorView.theme({
          "&": { height: "100%", fontSize: "0.8rem" },
          ".cm-scroller": {
            overflow: "auto",
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
          },
          ".cm-content": { minHeight: "16rem" },
        }),
      ],
    }),
  });

  if (options.ariaLabel) {
    view.contentDOM.setAttribute("aria-label", options.ariaLabel);
  }

  return {
    setValue(value: string) {
      const current = view.state.doc.toString();
      if (current === value) return;
      applying = true;
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
      applying = false;
    },
    destroy() {
      view.destroy();
    },
  };
}
