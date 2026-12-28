import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerDefaultReactExtensions } from "@jsonschema-editor/react-extensions";
import { registerFormatPlugin } from "@jsonschema-editor/react";
import { App } from "./App.js";
import "../../jsonschema-editor-examples/src/app.css";
import "../../jsonschema-editor-react/src/style.css";
import { colorFormatPlugin } from "../../jsonschema-editor-examples/src/extensions/color-format-plugin";
import { ibanFormatPlugin } from "../../jsonschema-editor-examples/src/extensions/iban-format-plugin";

registerDefaultReactExtensions();
registerFormatPlugin(ibanFormatPlugin);
registerFormatPlugin(colorFormatPlugin);

const mount = document.getElementById("app");
if (!mount) {
  throw new Error('Missing mount element "#app"');
}

createRoot(mount).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
