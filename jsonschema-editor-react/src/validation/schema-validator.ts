import {
  dateTodayExtension,
  phoneExtension,
} from "@jsonschema-editor/json-schema-extensions";
import { registerFormFormat } from "@jsonschema-editor/ui-schema/validation";

registerFormFormat(phoneExtension.format, phoneExtension.validate);
registerFormFormat(dateTodayExtension.format, dateTodayExtension.validate);

export {
  augmentEmptyRequiredErrors,
  collectValidationErrorsByScope,
  createFormValidator,
  formatValidationError,
  instancePathToScope,
  mapErrorToScope,
  registerFormFormat,
  validateFormData,
  validationSchemaFromDocument,
  type FormFormatValidator,
  type FormValidationTranslate,
} from "@jsonschema-editor/ui-schema/validation";
