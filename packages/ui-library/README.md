# @rotki/ui-library

A Vue component library and design system for rotki. Every component is documented in
[Storybook](https://rotki.github.io/ui-library/).

[![npm (scoped)](https://img.shields.io/npm/v/@rotki/ui-library?style=flat-square)](https://www.npmjs.com/package/@rotki/ui-library)
[![ci](https://github.com/rotki/ui-library/actions/workflows/ci.yml/badge.svg)](https://github.com/rotki/ui-library/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/rotki/ui-library/graph/badge.svg?token=9PIS7KMFC7)](https://codecov.io/gh/rotki/ui-library)
[![license](https://img.shields.io/github/license/rotki/ui-library)](https://github.com/rotki/ui-library/blob/main/LICENSE.md)

## Getting started

### Installing the library

You can start using the library after installing it from npm along with the Inter and Geist Mono fonts:

```bash
pnpm install -D --save-exact @rotki/ui-library @fontsource-variable/inter @fontsource-variable/geist-mono
```

### Importing the stylesheets

With Tailwind CSS 4 in the app, import the library into your Tailwind entry (see
[Use the @rotki/ui-library Tailwind CSS theme](#use-the-rotkiui-library-tailwind-css-theme)) and the fonts in
the project root (e.g. main.ts):

```typescript
import '@fontsource-variable/inter/opsz.css';
import '@fontsource-variable/geist-mono';
```

Without Tailwind, import the prebuilt stylesheet as well:

```typescript
import '@rotki/ui-library/style.css';
```

The library names the fonts but does not ship them. Inter's `opsz.css` adds the optical size axis, so large
headings get the display cut; `@fontsource-variable/inter` alone is about a third smaller. The static
`@fontsource/inter` and `@fontsource/geist-mono` builds work too. Self-host the fonts rather than loading
them from a CDN, so an offline app still renders them.

### Tree-shaking

The package declares no side effects apart from its CSS, so your bundler ships only the components you
import. Importing the library does not set anything up globally. In particular, it registers the dayjs
`utc`, `timezone` and `customParseFormat` plugins only when `RuiDateTimePicker` is part of your bundle. If
your own code relies on those plugins, register them yourself.

### Using the plugin

To use the library you must install the library plugin:

```typescript
import { createRui } from '@rotki/ui-library';

const RuiPlugin = createRui(options);
app.use(RuiPlugin);
```

### Using the components

Then you can use the library components e.g.:

```vue
<script setup lang="ts">
import { RuiButton } from '@rotki/ui-library';
</script>

<template>
  <div>
    <RuiButton outlined>
      This is button
    </RuiButton>
  </div>
</template>
```

### Managing the theme

To dynamically manage the theme you can use the theme manager

```typescript
import { useRotkiTheme } from '@rotki/ui-library';
const { toggleThemeMode, setThemeConfig, switchThemeScheme, state, store } = useRotkiTheme();

// to change the theme (pass colors as described by `ThemeConfig`) anytime:
setThemeConfig(newTheme);

// to switch between auto|light|dark
toggleThemeMode();

// to switch to a specific theme mode
switchThemeScheme(ThemeMode.dark);
```

### Using the icons

Icons must be registered when installing the RuiPlugin. There are two approaches:

#### Option 1: Auto-detection with Vite Plugin (Recommended)

The library provides a Vite plugin that automatically detects icon usage in your source files:

```typescript
// vite.config.ts
import { ruiIconsPlugin } from '@rotki/ui-library/vite-plugin';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

// eslint-disable-next-line import/no-default-export
export default defineConfig({
  plugins: [
    vue(),
    ruiIconsPlugin({
      // Optional: icons that are used dynamically and can't be statically detected
      include: ['lu-dynamic-icon'],
      // Optional: fail build on invalid icon names
      strict: false,
      // Optional: enable debug logging
      debug: false,
    }),
  ],
});
```

Then import and use the detected icons:

```typescript
// main.ts
import { createRui } from '@rotki/ui-library';
import icons from 'virtual:rotki-icons';

const RuiPlugin = createRui({
  theme: { icons },
});
app.use(RuiPlugin);
```

Add type support for the virtual module in your `tsconfig.json`:

```json
{
  "compilerOptions": {
    "types": ["@rotki/ui-library/vite-plugin/client"]
  }
}
```

**Handling Dynamic Icons:**

The plugin can only detect icons that are statically analyzable. For dynamic icon names (e.g., computed from variables), you must manually include them:

```vue
<!-- These CAN be auto-detected: -->
<RuiIcon name="lu-star" />

<RuiIcon :name="'lu-check'" />

<!-- These CANNOT be auto-detected (use `include` option): -->
<RuiIcon :name="iconName" />              <!-- Variable reference -->

<RuiIcon :name="`lu-${direction}`" />     <!-- Template literal with variable -->
```

```typescript
// These CAN be auto-detected:
const icon = 'lu-arrow-down';

// These CANNOT be auto-detected (use `include` option):
const icons = props.items.map(i => i.icon); // Dynamic mapping
```

#### Option 2: Manual Registration

You can manually import and register specific icons:

```typescript
import { createRui, LuArrowDown, LuCheck, LuStar } from '@rotki/ui-library';

const RuiPlugin = createRui({
  theme: {
    icons: [LuStar, LuCheck, LuArrowDown],
  },
});
app.use(RuiPlugin);
```

#### App-provided (brand/custom) icons

The library ships general-purpose icons only. Brand and logo icons (social,
company, product marks) are intentionally **not** included: they are
third-party trademarks with their own usage rules, so they belong in the
application, not in the shared design system.

To use one, register its data yourself and tell the plugin the name is
app-provided so it is not reported as an unknown icon:

```typescript
// vite.config.ts: mark app-provided names as valid (not shipped by the library)
ruiIconsPlugin({ customIcons: ['lu-example-logo'] });
```

```typescript
// main.ts: supply the actual SVG data alongside the auto-detected icons
import icons from 'virtual:rotki-icons';

const exampleLogo = {
  name: 'lu-example-logo',
  components: [['path', { d: 'M…' }]], // one [tag, attrs] tuple per SVG primitive
};

const RuiPlugin = createRui({
  theme: { icons: [...icons, exampleLogo] },
});
```

Source brand logos from a dedicated, maintained set such as
[Simple Icons](https://simpleicons.org), and follow each brand's usage
guidelines. `<RuiIcon name="lu-example-logo" />` then renders as usual.

#### Using Icons in Templates

```vue
<script lang="ts" setup>
import { RuiIcon } from '@rotki/ui-library';
</script>

<template>
  <div>
    <RuiIcon name="lu-star" />
    <RuiIcon name="lu-check" />
  </div>
</template>
```

### Logo images

The library makes no network requests. `RuiLogo` shows its bundled logo until the app tells it where a
named logo lives, through the `logo.resolve` option of `createRui`:

```typescript
const RuiPlugin = createRui({
  logo: {
    // Return an image URL for a logo name, or undefined to keep the bundled logo
    resolve: name => `/api/logo/${name}`,
  },
});
```

```vue
<RuiLogo logo="website" />
```

The resolver runs in the browser after mount, never on the server, so server-rendered pages hydrate
without mismatches. It may return a promise. Fetching, caching and validating the URL are up to the app,
and a resolver that throws leaves the bundled logo in place.

To keep the seasonal logos that rotki publishes in [rotki/data](https://github.com/rotki/data), the app
looks up the mapping itself:

```typescript
const branch = 'main';
const base = `https://raw.githubusercontent.com/rotki/data/${branch}`;
let mappings: Promise<Record<string, string> | undefined> | undefined;

async function loadMappings(): Promise<Record<string, string> | undefined> {
  const response = await fetch(`${base}/constants/asset-mappings.json`);
  return response.ok ? (await response.json()).logo : undefined;
}

const RuiPlugin = createRui({
  logo: {
    async resolve(name) {
      mappings ??= loadMappings().catch(() => undefined);
      const file = (await mappings)?.[name];
      // Accept only a plain image filename, so the mapping cannot point anywhere else
      if (!file || !/^[\w.-]+\.(?:png|svg|webp|gif|jpe?g)$/i.test(file))
        return undefined;
      return `${base}/assets/icons/${file}`;
    },
  },
});
```

Keys are looked up as they appear in `asset-mappings.json` (for example `empty_screen`). `uniqueKey` still
appends `key=<value>` to the resolved URL, and `src` still bypasses the resolver.

### Setting up internationalization (i18n)

The UI library supports internationalization through the `createRuiI8nPlugin` function. This allows you to provide translations for UI components.

#### Setting up the i18n plugin

First, you need to set up your Vue i18n instance and then connect it to the UI library:

```typescript
import { createRui, createRuiI8nPlugin } from '@rotki/ui-library';
import { createApp } from 'vue';
import { createI18n } from 'vue-i18n';

// Create your i18n instance
const i18n = createI18n({
  legacy: false, // You must set `false`, to use Composition API
  locale: 'en',
  messages: {
    en: {
      // Your app translations, then the UI library's own (see below)
      rui: {
        date_time_picker: {
          date_after_max: 'Date cannot be after {date}',
          date_before_min: 'Date cannot be before {date}',
          date_in_future: 'The selected date cannot be in the future',
          paste_unreadable: 'Could not read a date from the pasted text',
        },
      },
    },
    // Other languages...
  },
});

const app = createApp(App);

// Create and use the Rotki UI plugin
const RuiPlugin = createRui();
app.use(RuiPlugin);

// Create and use the Rotki UI i18n plugin
const RuiI18nPlugin = createRuiI8nPlugin(i18n);
app.use(RuiI18nPlugin);

app.use(i18n);
app.mount('#app');
```

#### Available translation keys

Every text a component shows or announces, its accessible names included, is read through one of these
keys. The library ships no translations: add the keys for each of your locales to your own messages. A key
your messages leave out shows its English default, and in a development build the library
warns once per such key, so a key added in a new release does not stay English unnoticed. A text a
component also takes as a prop (`label`, `noDataText`, `empty`, ...) shows the prop when you pass it.

The keys and their defaults are exported as data, for generating or checking your own `en.json`:
`ruiDefaultMessages` maps each key to its English text, `translationKeys()` lists the keys, and the
`RuiI18nKey` and `RuiI18nKeyParams` types describe them. `{name}` is a parameter the component fills in.

| Key                                     | English default                                        |
| --------------------------------------- | ------------------------------------------------------ |
| `rui.auto_complete.chip_selected`       | `{text}`, press Backspace to remove                    |
| `rui.avatar_group.more`                 | +`{count}` more                                        |
| `rui.calendar.next`                     | Next                                                   |
| `rui.calendar.next_month`               | Next month                                             |
| `rui.calendar.previous`                 | Previous                                               |
| `rui.calendar.previous_month`           | Previous month                                         |
| `rui.category_picker.all`               | All                                                    |
| `rui.category_picker.empty`             | No results                                             |
| `rui.category_picker.search`            | Search                                                 |
| `rui.chip.remove`                       | Remove                                                 |
| `rui.color_picker.blue`                 | Blue                                                   |
| `rui.color_picker.click_to_copy`        | Click to copy                                          |
| `rui.color_picker.copied`               | COPIED!                                                |
| `rui.color_picker.green`                | Green                                                  |
| `rui.color_picker.hex`                  | Hex                                                    |
| `rui.color_picker.hex_color`            | Hex color                                              |
| `rui.color_picker.hue`                  | Hue                                                    |
| `rui.color_picker.label`                | Color picker                                           |
| `rui.color_picker.red`                  | Red                                                    |
| `rui.color_picker.rgb`                  | RGB                                                    |
| `rui.color_picker.saturation`           | Color saturation and brightness                        |
| `rui.color_picker.saturation_value`     | Saturation `{saturation}`%, Brightness `{brightness}`% |
| `rui.data_table.copy_group`             | Copy group                                             |
| `rui.data_table.details`                | Details                                                |
| `rui.data_table.empty`                  | No item found                                          |
| `rui.data_table.expand_group`           | Expand group                                           |
| `rui.data_table.expand_row`             | Expand row                                             |
| `rui.data_table.select_all`             | Select all rows                                        |
| `rui.data_table.select_row`             | Select row                                             |
| `rui.data_table.sort`                   | Sort                                                   |
| `rui.data_table.sort_count`             | `{count}` sorts                                        |
| `rui.data_table.ungroup`                | Ungroup                                                |
| `rui.date_time_picker.clear`            | Clear                                                  |
| `rui.date_time_picker.clear_value`      | Clear the date                                         |
| `rui.date_time_picker.close_calendar`   | Close the calendar                                     |
| `rui.date_time_picker.date_after_max`   | Date cannot be after `{date}`                          |
| `rui.date_time_picker.date_before_min`  | Date cannot be before `{date}`                         |
| `rui.date_time_picker.date_in_future`   | The selected date cannot be in the future              |
| `rui.date_time_picker.label`            | Pick a date                                            |
| `rui.date_time_picker.now`              | Now                                                    |
| `rui.date_time_picker.open_calendar`    | Open the calendar                                      |
| `rui.date_time_picker.paste_unreadable` | Could not read a date from the pasted text             |
| `rui.date_time_picker.today`            | Today                                                  |
| `rui.field.clear`                       | Clear                                                  |
| `rui.file_upload.click_to_upload`       | click to upload                                        |
| `rui.file_upload.drop_prefix`           | Drag and drop or                                       |
| `rui.file_upload.remove`                | Remove `{name}`                                        |
| `rui.file_upload.replace`               | replace file                                           |
| `rui.file_upload.too_large`             | `{name}` exceeds the maximum size of `{size}`          |
| `rui.file_upload.too_many`              | Only one file can be uploaded                          |
| `rui.file_upload.wrong_type`            | Only `{accept}` files are allowed                      |
| `rui.footer_stepper.back`               | Back                                                   |
| `rui.footer_stepper.label`              | Step navigation                                        |
| `rui.footer_stepper.next`               | Next                                                   |
| `rui.footer_stepper.previous`           | Previous                                               |
| `rui.footer_stepper.step`               | Step `{step}`                                          |
| `rui.progress.label`                    | Loading                                                |
| `rui.revealable_text_field.hide`        | Hide password                                          |
| `rui.revealable_text_field.show`        | Show password                                          |
| `rui.select.label`                      | Select                                                 |
| `rui.select.no_data`                    | No data available                                      |
| `rui.stepper.label`                     | Progress steps                                         |
| `rui.table_pagination.first_page`       | First page                                             |
| `rui.table_pagination.last_page`        | Last page                                              |
| `rui.table_pagination.next_page`        | Next page                                              |
| `rui.table_pagination.of_total`         | of `{total}`                                           |
| `rui.table_pagination.page`             | Page                                                   |
| `rui.table_pagination.previous_page`    | Previous page                                          |
| `rui.table_pagination.rows_per_page`    | Rows per page:                                         |
| `rui.table_pagination.zero_of_zero`     | 0 of 0                                                 |
| `rui.tabs.scroll_back`                  | Scroll tabs back                                       |
| `rui.tabs.scroll_forward`               | Scroll tabs forward                                    |
| `rui.time_picker.am`                    | AM                                                     |
| `rui.time_picker.hours`                 | `{value}` hours                                        |
| `rui.time_picker.label`                 | Time picker                                            |
| `rui.time_picker.milliseconds`          | `{value}` milliseconds                                 |
| `rui.time_picker.minutes`               | `{value}` minutes                                      |
| `rui.time_picker.pm`                    | PM                                                     |
| `rui.time_picker.seconds`               | `{value}` seconds                                      |
| `rui.time_picker.select_hour`           | Select hour                                            |
| `rui.time_picker.select_millisecond`    | Select millisecond                                     |
| `rui.time_picker.select_minute`         | Select minute                                          |
| `rui.time_picker.select_second`         | Select second                                          |
| `rui.time_picker.toggle_period`         | Toggle AM/PM                                           |
| `rui.timezone_select.label`             | Timezone                                               |

#### File upload errors

`RuiFileUpload` emits a rejected selection twice: `error` with the message it shows, and `error-detail`
with `{ code, params, message }` (`FileUploadError`), for an app that words or handles each case itself.
`code` is `too_many`, `wrong_type` (`params: { accept }`) or `too_large` (`params: { name, size }`).

### Use the @rotki/ui-library Tailwind CSS theme

The library is built for Tailwind CSS 4. Import it right after Tailwind in your CSS entry:

```css
/* main.css */
@import 'tailwindcss';
@import '@rotki/ui-library/tailwind.css';
```

That is the whole setup: there is no `style.css` to import. `tailwind.css` brings the theme, the color
values and the library's variants and utilities, and points your Tailwind build at the library's components,
so your build generates the classes they use, once, next to your own. A class you pass to a component then
competes with the component's own classes as any two Tailwind classes do, whatever order your stylesheets
load in.

`@rotki/ui-library/style.css` is the same library prebuilt with Tailwind itself, for an app without its own
Tailwind build. Don't import it alongside `tailwind.css`: everything would ship twice, and the prebuilt
classes would override your responsive ones (`lg:grid-cols-3`) by loading later.

The theme gives you the `rui-*` colors (`bg-rui-primary`, `text-rui-text-secondary`), the semantic surfaces and lines (`bg-rui-surface`, `border-rui-divider`, `border-rui-outline`), the role radii (`rounded-rui-control`, `rounded-rui-card`), the role shadows (`shadow-rui-menu`, `shadow-rui-drawer`, `shadow-rui-tooltip`, `shadow-rui-control`), the typography classes (`text-body-1`, `text-h6`) and a `dark:` variant that follows the theme `useRotkiTheme` sets. The tokens are CSS variables, so `--radius-rui-control` and the other role tokens can be retuned in your own CSS.

## Upgrading

Moving from 2.x to 3.0 is covered in [UPGRADING.md](https://github.com/rotki/ui-library/blob/main/UPGRADING.md).
Later releases list their changes, and any migration notes, on the
[releases page](https://github.com/rotki/ui-library/releases).

## Development

Working on the library itself (setup, tests, releases) is described in the repository's
[CONTRIBUTING.md](https://github.com/rotki/ui-library/blob/main/CONTRIBUTING.md) and
[MAINTAINING.md](https://github.com/rotki/ui-library/blob/main/MAINTAINING.md).

## License

[AGPL-3.0](./LICENSE.md) License &copy; 2023- [Rotki Solutions GmbH](https://github.com/rotki)
