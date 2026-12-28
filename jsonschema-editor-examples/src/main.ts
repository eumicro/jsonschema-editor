import { createApp } from "vue";
import { registerDefaultVueExtensions } from "@jsonschema-editor/vue-extensions";
import { registerFormatPlugin } from "@jsonschema-editor/vue";
import App from "./App.vue";
import "../../jsonschema-editor-vue/src/style.css";
import "./app.css";
import { colorFormatPlugin } from "./extensions/color-format-plugin";
import { ibanFormatPlugin } from "./extensions/iban-format-plugin";

registerDefaultVueExtensions();
registerFormatPlugin(ibanFormatPlugin);
registerFormatPlugin(colorFormatPlugin);

createApp(App).mount("#app");
