import rotki from '@rotki/eslint-config';
import betterTailwind from 'eslint-plugin-better-tailwindcss';

/*
 * Tailwind class checks, read against the CSS entry each project builds with:
 * a class that Tailwind 4 renamed, or that it does not generate at all, fails
 * the lint instead of silently styling nothing.
 */
function tailwindRules(markers) {
  return {
    'better-tailwindcss/no-deprecated-classes': 'error',
    // markers are plain class names the tests and consumers select by, with no styles of their own
    'better-tailwindcss/no-unknown-classes': ['error', { ignore: markers }],
    'better-tailwindcss/no-duplicate-classes': 'error',
    'better-tailwindcss/no-conflicting-classes': 'error',
  };
}

/*
 * The library's colors, corners and shadows come from the theme tokens, so a
 * restyle changes them in theme-css.ts and nowhere else. A one-off value in a
 * component is the thing that would not follow.
 */
const tokenRule = ['error', {
  restrict: [{
    pattern: String.raw`^.*\[#[0-9a-fA-F]{3,8}\].*$`,
    message: 'Use a theme color (bg-rui-surface, border-rui-divider, text-rui-text, ...) instead of a hex value.',
  }, {
    pattern: String.raw`^(.*:)?!?rounded(-[a-z]{1,2})?-\[.*$`,
    message: 'Use a role radius (rounded-rui-control, -panel, -card, -table, -sm, -lg) instead of an arbitrary one.',
  }, {
    pattern: String.raw`^(.*:)?!?(bg|text|border(-[trblxyse])?|ring|outline|divide|fill|stroke|from|via|to|placeholder|shadow|accent|decoration|caret)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}(/.*)?!?$`,
    message: 'Use the theme palette (rui-neutral-*, rui-grey-*, rui-primary, ...) instead of Tailwind\'s own colors.',
  }, {
    pattern: String.raw`^(.*:)?!?shadow-\[.*$`,
    message: 'Use a role shadow (shadow-rui-menu, ...) or Tailwind\'s own (shadow-sm to shadow-2xl) instead of an arbitrary one.',
  }],
}];

/*
 * A `data-id` is a literal that tests select by; the value that varies goes in an attribute of its
 * own (`data-id="chip" :data-index="index"`, then `[data-id=chip][data-index="1"]`).
 */
const testIdMessage = 'Keep data-id a literal and put the varying value in its own data attribute: data-id="chip" :data-index="index".';

/** Template syntax no `.vue` file may use; the first three are the shared config's own. */
const templateSyntax = ['DebuggerStatement', 'LabeledStatement', 'WithStatement', {
  selector: 'VAttribute[directive=true][key.argument.name=/^data-(test)?id$/] :matches(TemplateLiteral[expressions.length>0], BinaryExpression[operator=\'+\'])',
  message: testIdMessage,
}];

/** The attributes and component props a person reads or hears. */
const textAttributes = [
  'title',
  'aria-label',
  'aria-placeholder',
  'aria-roledescription',
  'aria-valuetext',
  'placeholder',
  'alt',
  'label',
  'text',
  'hint',
  'description',
  'tooltip',
  'no-data-text',
  'empty-text',
];

/** A text attribute's binding, and the spots inside it whose value is the text: a branch, a fallback or a part. */
const textBinding = `VAttribute[directive=true][key.argument.name=/^(${textAttributes.join('|')})$/] :matches(VExpressionContainer, ConditionalExpression, LogicalExpression, BinaryExpression[operator='+'])`;

/** Syntax the package source must not use, shared by its `.ts` and `.vue` rules. */
const packageSyntax = ['TSEnumDeclaration[const=true]', 'TSExportAssignment', {
  selector: 'ImportDeclaration[specifiers.length=0]:not([importKind=\'type\']):not([source.value=/\\.s?css$/])',
  message: 'The package is side-effect free, so a bundler may drop a module imported only for its effect. Export what it sets up and import that.',
}];

export default rotki({
  vue: true,
  typescript: true,
  stylistic: true,
  formatters: true,
  storybook: true,
  test: true,
  regexp: true,
  slop: true,
  sonarjs: { cognitiveComplexity: 15 },
  rotki: {
    overrides: {
      '@rotki/consistent-ref-type-annotation': 'off',
    },
  },
}, {
  /*
   * In a template, an import wins over a prop of the same name: importing `readonly`
   * from vue made every field with a `readonly` prop read-only. The shared config
   * turns this rule off.
   */
  files: ['**/*.vue'],
  rules: {
    'vue/no-dupe-keys': 'error',
    'vue/no-restricted-syntax': ['error', ...templateSyntax],
  },
}, {
  // the specs select by those literals: no data-id assembled from a prefix and a value
  files: ['**/*.spec.ts', 'apps/example/e2e/**/*.ts', 'packages/ui-library/tests/**/*.ts'],
  rules: {
    'no-restricted-syntax': ['error', 'TSEnumDeclaration[const=true]', 'TSExportAssignment', {
      selector: 'CallExpression[callee.property.name=\'getByTestId\'] > TemplateLiteral[expressions.length>0]',
      message: testIdMessage,
    }, {
      selector: String.raw`TemplateElement[value.raw=/data-id=["']?[\w-]+$/]`,
      message: testIdMessage,
    }],
  },
}, {
  /*
   * Text a component shows or announces goes through `useRuiI18n`. Literal text in a template, or in
   * an attribute a person reads or hears, fails here, as does text built in its binding (the
   * bare-strings rule reads only static values). Text built in a script is caught only in review.
   */
  files: ['packages/ui-library/src/components/**/*.vue'],
  ignores: ['**/__test__/**', 'packages/ui-library/src/components/icons/IconBrowser.vue'],
  rules: {
    'vue/no-bare-strings-in-template': ['error', {
      attributes: {
        '/.+/': textAttributes,
      },
    }],
    'vue/no-restricted-syntax': ['error', ...templateSyntax, {
      selector: `${textBinding} > Literal[value=/[A-Za-z]{2,}/], ${textBinding} > TemplateLiteral > TemplateElement[value.raw=/[A-Za-z]{2,}/]`,
      message: 'Text a person reads or hears goes through t() with a rui.* key in src/i18n/messages.ts, not a literal in the binding.',
    }],
  },
}, {
  /*
   * A component takes more props than the default eight, but a sub-component
   * the package never exports has no public API to answer for and stays near
   * the widest of them, RuiAutoCompleteOptionList at 16.
   */
  files: ['packages/ui-library/src/components/**/*.vue'],
  rules: {
    'vue/max-props': ['error', { maxProps: 20 }],
  },
}, {
  /*
   * The exported components whose props are wider than that. Each is public
   * API, so cutting them into object props would break every consumer, and the
   * ceiling still holds: RuiAutoComplete, the widest, declares 39.
   */
  files: [
    'packages/ui-library/src/components/date-time-picker/RuiDateTimePicker.vue',
    'packages/ui-library/src/components/forms/auto-complete/RuiAutoComplete.vue',
    'packages/ui-library/src/components/forms/category-picker/RuiCategoryPicker.vue',
    'packages/ui-library/src/components/forms/select/RuiMenuSelect.vue',
    'packages/ui-library/src/components/forms/text-area/RuiTextArea.vue',
    'packages/ui-library/src/components/overlays/menu/RuiMenu.vue',
    'packages/ui-library/src/components/tables/RuiDataTable.vue',
  ],
  rules: {
    'vue/max-props': ['error', { maxProps: 40 }],
  },
}, {
  /*
   * The table wires a composable per concern (columns, sort, pagination, grouping, selection, ...),
   * and its optional models one more, `usePropModel`, as does the date-time picker. Splitting
   * either component to drop an import would only move that wiring somewhere less obvious.
   * Counts include the explicit `vue` and VueUse imports.
   */
  files: [
    'packages/ui-library/src/components/date-time-picker/RuiDateTimePicker.vue',
    'packages/ui-library/src/components/tables/RuiDataTable.vue',
  ],
  rules: {
    '@rotki/max-dependencies': ['error', { max: 23 }],
  },
}, {
  /*
   * One above the cap each for `useRuiI18n`, which every component with text of its own imports.
   * Passing the texts through another composable to save the import would only hide where they come from.
   */
  files: ['packages/ui-library/src/components/forms/auto-complete/RuiAutoComplete.vue'],
  rules: {
    '@rotki/max-dependencies': ['error', { max: 23 }],
  },
}, {
  files: ['packages/ui-library/src/components/forms/category-picker/RuiCategoryPicker.vue'],
  rules: {
    '@rotki/max-dependencies': ['error', { max: 21 }],
  },
}, {
  /*
   * `/* @vue-ignore *\/` keeps the HTML attributes a component forwards out of its runtime props.
   * Rewritten as a JSDoc block it fails tsdoc, which takes no hyphen in a tag name.
   */
  files: ['packages/ui-library/src/**/*.vue'],
  rules: {
    'jsdoc/no-bad-blocks': ['error', { ignore: ['ts-check', 'ts-expect-error', 'ts-ignore', 'ts-nocheck', 'vue-ignore'] }],
  },
}, {
  /*
   * These two keep deprecated props declared, so passing one stays a no-op
   * instead of falling through as an attribute. The rule cannot read
   * `@deprecated`, and its `ignorePublicMembers` option skips props.
   */
  files: [
    'packages/ui-library/src/components/forms/select/RuiMenuSelect.vue',
    'packages/ui-library/src/components/tabs/tab/RuiTab.vue',
  ],
  rules: {
    'vue/no-unused-properties': 'off',
  },
}, {
  // The library's index files are its export surface, which is what a consumer tree-shakes
  files: ['packages/ui-library/src/**/index.ts'],
  rules: {
    'unicorn/no-barrel-files': 'off',
  },
}, {
  /*
   * The package declares no side effects except CSS (`sideEffects` in its
   * package.json), so a consumer's bundler drops any module imported only for
   * its effect. Export what the module sets up and import that instead. dayjs
   * needs setup, so it comes from the module that registers its plugins.
   */
  files: ['packages/ui-library/src/**/*.{ts,vue}'],
  ignores: ['**/*.spec.ts', '**/*.stories.ts', '**/__test__/**'],
  rules: {
    'no-restricted-syntax': ['error', ...packageSyntax],
    '@typescript-eslint/no-restricted-imports': ['error', {
      paths: [{
        name: 'dayjs',
        allowTypeImports: true,
        message: 'Import { dayjs } from \'@/components/date-time-picker/dayjs-setup\', which registers the plugins the library relies on.',
      }],
    }],
  },
}, {
  /*
   * Component scripts here are `<script setup>`, run per instance, so a `tv()`
   * in a `.vue` file builds its factory for every copy on the page.
   */
  files: ['packages/ui-library/src/**/*.vue'],
  ignores: ['**/__test__/**'],
  rules: {
    'no-restricted-syntax': ['error', ...packageSyntax, {
      selector: 'CallExpression[callee.name=\'tv\']',
      message: 'Build the style factory in a sibling *-styles.ts, which runs once, not in the component script, which runs per instance.',
    }],
  },
}, {
  files: ['packages/ui-library/src/components/date-time-picker/dayjs-setup.ts'],
  rules: {
    '@typescript-eslint/no-restricted-imports': 'off',
  },
}, {
  // vue-router writes this one, bare `eslint-disable` and all, on every build
  files: ['apps/example/src/route-map.d.ts'],
  rules: {
    'eslint-comments/require-description': 'off',
  },
}, {
  files: ['packages/ui-library/src/**/*.{ts,vue}'],
  ignores: ['**/*.spec.ts', '**/__test__/**'],
  plugins: { 'better-tailwindcss': betterTailwind },
  settings: { 'better-tailwindcss': { entryPoint: 'packages/ui-library/.storybook/preview.css' } },
  rules: {
    ...tailwindRules(['^details$', '^rui-icon$', '^rui-time-picker-period$']),
    'better-tailwindcss/no-restricted-classes': tokenRule,
  },
}, {
  files: ['apps/example/src/**/*.{ts,vue}'],
  plugins: { 'better-tailwindcss': betterTailwind },
  settings: { 'better-tailwindcss': { entryPoint: 'apps/example/src/assets/main.css' } },
  // `wrapper` is the example app's own layout class, defined in assets/main.css
  rules: tailwindRules(['^wrapper$']),
}, {
  // `pnpm run generate-theme` writes it from src/theme/theme-css.ts
  ignores: ['packages/ui-library/src/theme/theme.css'],
}, {
  // `__test__` is this repo's test-fixtures directory convention, so the directory-name rule skips it
  files: ['**/__test__/**'],
  rules: {
    'unicorn/filename-case': 'off',
  },
}, {
  files: ['**/*.stories.ts', '**/vue-shim.d.ts', '**/.storybook/**/*.ts'],
  rules: {
    'import/no-default-export': 'off',
    'max-lines': 'off',
  },
}, {
  files: ['**/*.ts'],
  rules: {
    'storybook/no-uninstalled-addons': 'off', // until storybook eslint official supports eslint 9
  },
}, {
  files: ['**/*.scss'],
  rules: {
    'max-lines': 'off',
  },
}, {
  files: ['**/*.yml', '**/*.yaml'],
  rules: {
    '@stylistic/spaced-comment': 'off', // rotki/eslint-config#80
  },
}, {
  files: ['pnpm-workspace.yaml'],
  rules: {
    'pnpm/yaml-enforce-settings': 'off',
  },
});
