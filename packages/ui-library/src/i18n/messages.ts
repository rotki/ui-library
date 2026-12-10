/**
 * Every text the library shows or announces, keyed by its translation key, with the English the
 * components fall back to when the app's i18n has no translation for the key. A `{name}` in a text
 * is a parameter the component fills in.
 *
 * A component reads these through `useRuiI18n`, never as a literal at the call site, so this map
 * stays the one list of the library's texts.
 */
export const ruiDefaultMessages = {
  'rui.auto_complete.chip_selected': '{text}, press Backspace to remove',
  'rui.avatar_group.more': '+{count} more',
  'rui.calendar.next': 'Next',
  'rui.calendar.next_month': 'Next month',
  'rui.calendar.previous': 'Previous',
  'rui.calendar.previous_month': 'Previous month',
  'rui.category_picker.all': 'All',
  'rui.category_picker.empty': 'No results',
  'rui.category_picker.search': 'Search',
  'rui.chip.remove': 'Remove',
  'rui.color_picker.blue': 'Blue',
  'rui.color_picker.click_to_copy': 'Click to copy',
  'rui.color_picker.copied': 'COPIED!',
  'rui.color_picker.green': 'Green',
  'rui.color_picker.hex': 'Hex',
  'rui.color_picker.hex_color': 'Hex color',
  'rui.color_picker.hue': 'Hue',
  'rui.color_picker.label': 'Color picker',
  'rui.color_picker.red': 'Red',
  'rui.color_picker.rgb': 'RGB',
  'rui.color_picker.saturation': 'Color saturation and brightness',
  'rui.color_picker.saturation_value': 'Saturation {saturation}%, Brightness {brightness}%',
  'rui.data_table.copy_group': 'Copy group',
  'rui.data_table.details': 'Details',
  'rui.data_table.empty': 'No item found',
  'rui.data_table.expand_group': 'Expand group',
  'rui.data_table.expand_row': 'Expand row',
  'rui.data_table.select_all': 'Select all rows',
  'rui.data_table.select_row': 'Select row',
  'rui.data_table.sort': 'Sort',
  'rui.data_table.sort_count': '{count} sorts',
  'rui.data_table.ungroup': 'Ungroup',
  'rui.date_time_picker.clear': 'Clear',
  'rui.date_time_picker.clear_value': 'Clear the date',
  'rui.date_time_picker.close_calendar': 'Close the calendar',
  'rui.date_time_picker.date_after_max': 'Date cannot be after {date}',
  'rui.date_time_picker.date_before_min': 'Date cannot be before {date}',
  'rui.date_time_picker.date_in_future': 'The selected date cannot be in the future',
  'rui.date_time_picker.label': 'Pick a date',
  'rui.date_time_picker.now': 'Now',
  'rui.date_time_picker.open_calendar': 'Open the calendar',
  'rui.date_time_picker.paste_unreadable': 'Could not read a date from the pasted text',
  'rui.date_time_picker.today': 'Today',
  'rui.field.clear': 'Clear',
  'rui.file_upload.click_to_upload': 'click to upload',
  'rui.file_upload.drop_prefix': 'Drag and drop or',
  'rui.file_upload.remove': 'Remove {name}',
  'rui.file_upload.replace': 'replace file',
  'rui.file_upload.too_large': '{name} exceeds the maximum size of {size}',
  'rui.file_upload.too_many': 'Only one file can be uploaded',
  'rui.file_upload.wrong_type': 'Only {accept} files are allowed',
  'rui.footer_stepper.back': 'Back',
  'rui.footer_stepper.label': 'Step navigation',
  'rui.footer_stepper.next': 'Next',
  'rui.footer_stepper.previous': 'Previous',
  'rui.footer_stepper.step': 'Step {step}',
  'rui.progress.label': 'Loading',
  'rui.revealable_text_field.hide': 'Hide password',
  'rui.revealable_text_field.show': 'Show password',
  'rui.select.label': 'Select',
  'rui.select.no_data': 'No data available',
  'rui.stepper.label': 'Progress steps',
  'rui.table_pagination.first_page': 'First page',
  'rui.table_pagination.last_page': 'Last page',
  'rui.table_pagination.next_page': 'Next page',
  'rui.table_pagination.of_total': 'of {total}',
  'rui.table_pagination.page': 'Page',
  'rui.table_pagination.previous_page': 'Previous page',
  'rui.table_pagination.rows_per_page': 'Rows per page:',
  'rui.table_pagination.zero_of_zero': '0 of 0',
  'rui.tabs.scroll_back': 'Scroll tabs back',
  'rui.tabs.scroll_forward': 'Scroll tabs forward',
  'rui.time_picker.am': 'AM',
  'rui.time_picker.hours': '{value} hours',
  'rui.time_picker.label': 'Time picker',
  'rui.time_picker.milliseconds': '{value} milliseconds',
  'rui.time_picker.minutes': '{value} minutes',
  'rui.time_picker.pm': 'PM',
  'rui.time_picker.seconds': '{value} seconds',
  'rui.time_picker.select_hour': 'Select hour',
  'rui.time_picker.select_millisecond': 'Select millisecond',
  'rui.time_picker.select_minute': 'Select minute',
  'rui.time_picker.select_second': 'Select second',
  'rui.time_picker.toggle_period': 'Toggle AM/PM',
  'rui.timezone_select.label': 'Timezone',
} as const satisfies Record<`rui.${string}`, string>;

/** A translation key the library reads. */
export type RuiI18nKey = keyof typeof ruiDefaultMessages;

/** The `{name}` parameters a text interpolates, as a union of their names. */
type ParamNames<Text extends string> = Text extends `${string}{${infer Name}}${infer Rest}`
  ? Name | ParamNames<Rest>
  : never;

/** The parameters the text of `Key` takes, by name. */
export type RuiI18nKeyParams<Key extends RuiI18nKey> = Record<ParamNames<(typeof ruiDefaultMessages)[Key]>, string | number>;

/**
 * Retrieves all translation keys available in the library.
 *
 * @returns the translation keys, sorted
 */
export function translationKeys(): string[] {
  return Object.keys(ruiDefaultMessages).sort();
}

/**
 * Whether a string is one of the library's translation keys.
 *
 * @param key - the string to check
 * @returns true when the library reads that key
 */
export function isRuiI18nKey(key: string): key is RuiI18nKey {
  return Object.hasOwn(ruiDefaultMessages, key);
}

/**
 * Fills a text's `{name}` parameters. A parameter the caller did not pass stays as written.
 *
 * @param text - the text, with `{name}` placeholders
 * @param params - the values by name
 * @returns the text with the placeholders filled in
 */
export function interpolate(text: string, params?: Record<string, unknown>): string {
  if (!params)
    return text;
  return text.replaceAll(/\{(\w+)\}/g, (placeholder, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : placeholder);
}
