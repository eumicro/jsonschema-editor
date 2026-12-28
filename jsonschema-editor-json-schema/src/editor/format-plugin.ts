export type FormatValidator = (value: unknown) => boolean;

export interface FormatPlugin {
  /** Value of the JSON Schema `format` keyword. */
  name: string;
  /**
   * Required for custom formats.
   * Optional when `ajv-formats` already validates this name.
   */
  validate?: FormatValidator;
  /** Visible combobox text. Falls back to `name`. */
  label?: string;
  /** Optional i18n key resolved by Vue and React. */
  labelKey?: string;
  /** Module or extension id used to unregister a group of formats. */
  source?: string;
  /** HTML input `type` for generated string fields. Defaults to `text`. */
  inputType?: string;
  /** Named form control rendered instead of a text input. */
  formControl?: string;
}

/** Resolved form presentation for a JSON Schema `format` value. */
export interface FormatFormPresentation {
  inputType: string;
  formControl?: string;
}
