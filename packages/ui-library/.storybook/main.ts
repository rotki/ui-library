import type { StorybookConfig } from '@storybook/vue3-vite';

const config: StorybookConfig = {
  stories: ['../docs/**/*.mdx', '../src/**/*.stories.@(js|jsx|ts|tsx)'],
  addons: [
    '@storybook/addon-links',
    '@storybook/addon-themes',
    '@storybook/addon-a11y',
    '@storybook/addon-docs',
    '@storybook/addon-vitest',
    // Serves an MCP endpoint at http://localhost:6006/mcp while `storybook dev` runs
    '@storybook/addon-mcp',
  ],
  /*
   * Docs and controls come from server-side docgen, which reads props, events and slots with
   * vue-component-meta and resolves the `@/` alias by following the references in tsconfig.json.
   */
  framework: '@storybook/vue3-vite',
  /*
   * Grouped by purpose, foundations first. Components are listed rather than sorted, since the
   * alphabetical method would also reorder each component's stories and move Default down.
   */
  storySorts: [{
    order: [
      'Foundations',
      ['Colors', 'Tokens', 'Typography', 'Icons'],
      'Actions',
      ['Button', 'Button Group'],
      'Forms',
      ['Text Field', 'Text Area', 'Revealable Text Field', 'Menu Select', 'Auto Complete', 'Simple Select', 'Category Picker', 'Checkbox', 'Checkbox Group', 'Radio', 'Radio Group', 'Switch', 'Slider', 'Color Picker', 'File Upload'],
      'Date & Time',
      ['Calendar', 'Date Time Picker', 'Time Picker', 'Timezone Select'],
      'Data Display',
      ['Data Table', 'Table', 'Chip', 'Badge', 'Avatar', 'Avatar Group', 'Card', 'Divider', 'Icon', 'Logo'],
      'Feedback',
      ['Alert', 'Notification', 'Progress', 'Skeleton'],
      'Navigation',
      ['Tabs', 'Stepper', 'Footer Stepper', 'Accordion', 'Navigation Drawer'],
      'Overlays',
      ['Dialog', 'Bottom Sheet', 'Menu', 'Tooltip'],
    ],
  }],
  typescript: {
    check: true,
  },
};

export default config;
