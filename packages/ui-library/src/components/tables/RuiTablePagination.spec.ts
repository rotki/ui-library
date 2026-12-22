import type { ComponentMountingOptions } from '@vue/test-utils';
import type { TablePaginationData } from '@/components/tables/use-pagination-navigation';
import { describe, expect, it } from 'vitest';
import RuiTablePagination from '@/components/tables/RuiTablePagination.vue';
import { createTableDefaults, TableSymbol } from '@/composables/defaults/table';
import { RUI_I18N_INJECTION_KEY, type RuiI18nProvider } from '@/composables/use-rui-i18n';
import { createMounter, type MountedWrapper } from '~/tests/helpers/mount-component';

const mountPagination = createMounter(RuiTablePagination, () => ({
  global: {
    provide: {
      [TableSymbol.valueOf()]: createTableDefaults({ limits: [5, 10, 25] }),
    },
  },
}));

function createWrapper(
  modelValue: TablePaginationData,
  options?: ComponentMountingOptions<typeof RuiTablePagination>,
): MountedWrapper<typeof RuiTablePagination> {
  return mountPagination({
    ...options,
    props: {
      modelValue,
      ...options?.props,
    },
  });
}

describe('components/tables/RuiTablePagination.vue', () => {
  let wrapper: MountedWrapper<typeof RuiTablePagination>;

  it('renders the pagination limit section', () => {
    wrapper = createWrapper({ page: 1, total: 50, limit: 10 });

    expect(wrapper.find('[data-id="table-pagination-limit-section"]').exists()).toBeTruthy();
    expect(wrapper.find('[data-id="table-pagination-limit-section"]').text()).toContain('Rows per page:');
  });

  it('labels the page-size select with the per-page label', () => {
    wrapper = createWrapper(
      { page: 1, total: 50, limit: 10 },
      { props: { modelValue: { page: 1, total: 50, limit: 10 }, perPageLabel: 'Items per page:' } },
    );

    const section = wrapper.find('[data-id="table-pagination-limit-section"]');
    const label = section.find('label');
    expect(label.text()).toBe('Items per page:');
    expect(section.text()).not.toContain('Rows per page:');
    expect(section.find(`#${label.attributes('for')}`).exists()).toBe(true);
  });

  it('renders the pagination ranges section', () => {
    wrapper = createWrapper({ page: 1, total: 50, limit: 10 });

    const section = wrapper.find('[data-id="table-pagination-ranges-section"]');
    expect(section.exists()).toBeTruthy();

    // the range select reads as "1–10 of 50" on its own; its label is for screen readers
    const label = section.find('label');
    expect(label.text()).toBe('Page');
    expect(label.classes()).toContain('sr-only');
    expect(section.find(`#${label.attributes('for')}`).exists()).toBe(true);
  });

  it('keeps the page label visible beside the page input', () => {
    wrapper = createWrapper({ page: 1, total: 50, limit: 10 }, { props: { modelValue: { page: 1, total: 50, limit: 10 }, rangesThreshold: 1 } });

    const label = wrapper.find('[data-id="table-pagination-ranges-section"] label');
    expect(label.text()).toBe('Page');
    expect(label.classes()).not.toContain('sr-only');
  });

  describe('single page', () => {
    function selects(): { limit: boolean; range: boolean } {
      const [limit, range] = wrapper.findAllComponents({ name: 'RuiMenuSelect' });
      return { limit: !!limit?.props('disabled'), range: !!range?.props('disabled') };
    }

    function navigationDisabled(): boolean {
      return wrapper.findAll('[data-id="table-pagination-navigation"] button').every(button => button.attributes('disabled') !== undefined);
    }

    it('disables the whole bar when every rows-per-page option fits all rows', () => {
      wrapper = createWrapper({ page: 1, total: 4, limit: 10 });

      expect(selects()).toEqual({ limit: true, range: true });
      expect(navigationDisabled()).toBe(true);
    });

    it('keeps the rows-per-page select live when a smaller option would page', () => {
      wrapper = createWrapper({ page: 1, total: 8, limit: 10 });

      expect(selects()).toEqual({ limit: false, range: true });
      expect(navigationDisabled()).toBe(true);
    });

    it('keeps the rows-per-page select live under a custom limit that pages', () => {
      wrapper = createWrapper({ page: 1, total: 4, limit: 3 });

      expect(selects()).toEqual({ limit: false, range: false });
    });

    it('enables every control across several pages', () => {
      wrapper = createWrapper({ page: 2, total: 50, limit: 10 });

      expect(selects()).toEqual({ limit: false, range: false });
      expect(navigationDisabled()).toBe(false);
    });
  });

  it('renders all navigation buttons', () => {
    wrapper = createWrapper({ page: 2, total: 50, limit: 10 });

    expect(wrapper.find('[data-id="table-pagination-first"]').exists()).toBeTruthy();
    expect(wrapper.find('[data-id="table-pagination-prev"]').exists()).toBeTruthy();
    expect(wrapper.find('[data-id="table-pagination-next"]').exists()).toBeTruthy();
    expect(wrapper.find('[data-id="table-pagination-last"]').exists()).toBeTruthy();
  });

  it('disables prev and first buttons on the first page', () => {
    wrapper = createWrapper({ page: 1, total: 50, limit: 10 });

    const firstBtn = wrapper.find('[data-id="table-pagination-first"]');
    const prevBtn = wrapper.find('[data-id="table-pagination-prev"]');

    expect(firstBtn.attributes('disabled')).toBeDefined();
    expect(prevBtn.attributes('disabled')).toBeDefined();
  });

  it('disables next and last buttons on the last page', () => {
    wrapper = createWrapper({ page: 5, total: 50, limit: 10 });

    const nextBtn = wrapper.find('[data-id="table-pagination-next"]');
    const lastBtn = wrapper.find('[data-id="table-pagination-last"]');

    expect(nextBtn.attributes('disabled')).toBeDefined();
    expect(lastBtn.attributes('disabled')).toBeDefined();
  });

  it('enables all navigation buttons on a middle page', () => {
    wrapper = createWrapper({ page: 3, total: 50, limit: 10 });

    const firstBtn = wrapper.find('[data-id="table-pagination-first"]');
    const prevBtn = wrapper.find('[data-id="table-pagination-prev"]');
    const nextBtn = wrapper.find('[data-id="table-pagination-next"]');
    const lastBtn = wrapper.find('[data-id="table-pagination-last"]');

    expect(firstBtn.attributes('disabled')).toBeUndefined();
    expect(prevBtn.attributes('disabled')).toBeUndefined();
    expect(nextBtn.attributes('disabled')).toBeUndefined();
    expect(lastBtn.attributes('disabled')).toBeUndefined();
  });

  it('shows correct indicator text', () => {
    wrapper = createWrapper({ page: 1, total: 50, limit: 10 });

    const rangesSection = wrapper.find('[data-id="table-pagination-ranges-section"]');
    expect(rangesSection.text()).toContain('of 50');
  });

  it('shows "0 of 0" when total is zero', () => {
    wrapper = createWrapper({ page: 1, total: 0, limit: 10 });

    const rangesSection = wrapper.find('[data-id="table-pagination-ranges-section"]');
    expect(rangesSection.text()).toContain('0 of 0');
  });

  it('keeps the section gap in dense mode and shrinks the selects to the button height', () => {
    wrapper = createWrapper(
      { page: 1, total: 50, limit: 10 },
      { props: { modelValue: { page: 1, total: 50, limit: 10 }, dense: true } },
    );

    const wrapperEl = wrapper.find('[data-id="table-pagination-navigation"]').element.parentElement;
    expect(wrapperEl?.className).toContain('gap-x-4');
    expect(wrapper.find('[data-id="table-pagination-limit"] [data-id="activator"]').classes()).toContain('min-h-7!');
  });

  it('uses 32px selects outside dense mode', () => {
    wrapper = createWrapper({ page: 1, total: 50, limit: 10 });

    expect(wrapper.find('[data-id="table-pagination-limit"] [data-id="activator"]').classes()).toContain('min-h-8!');
  });

  it('links each section label to its control', () => {
    wrapper = createWrapper({ page: 1, total: 50, limit: 10 });

    for (const [section, control] of [['table-pagination-limit-section', 'table-pagination-limit'], ['table-pagination-ranges-section', 'table-pagination-ranges']]) {
      const label = wrapper.find(`[data-id="${section}"] label`);
      const activator = wrapper.find(`[data-id="${control}"] [data-id="activator"]`);
      expect(label.attributes('for')).toBeTruthy();
      expect(activator.attributes('id')).toBe(label.attributes('for'));
    }
  });

  it('names the icon-only navigation buttons', () => {
    wrapper = createWrapper({ page: 2, total: 50, limit: 10 });

    expect(wrapper.find('[data-id="table-pagination-first"]').attributes('aria-label')).toBe('First page');
    expect(wrapper.find('[data-id="table-pagination-prev"]').attributes('aria-label')).toBe('Previous page');
    expect(wrapper.find('[data-id="table-pagination-next"]').attributes('aria-label')).toBe('Next page');
    expect(wrapper.find('[data-id="table-pagination-last"]').attributes('aria-label')).toBe('Last page');
  });

  it('does not apply dense gap class by default', () => {
    wrapper = createWrapper({ page: 1, total: 50, limit: 10 });

    const wrapperEl = wrapper.find('[data-id="table-pagination-navigation"]').element.parentElement;
    expect(wrapperEl?.className).toContain('gap-x-4');
  });

  it('disables all navigation buttons when loading', () => {
    wrapper = createWrapper(
      { page: 3, total: 50, limit: 10 },
      { props: { modelValue: { page: 3, total: 50, limit: 10 }, loading: true } },
    );

    expect(wrapper.find('[data-id="table-pagination-first"]').attributes('disabled')).toBeDefined();
    expect(wrapper.find('[data-id="table-pagination-prev"]').attributes('disabled')).toBeDefined();
    expect(wrapper.find('[data-id="table-pagination-next"]').attributes('disabled')).toBeDefined();
    expect(wrapper.find('[data-id="table-pagination-last"]').attributes('disabled')).toBeDefined();
  });

  it('takes its texts and button names from the app translations', () => {
    const messages: Record<string, string> = {
      'rui.table_pagination.next_page': 'Nächste Seite',
      'rui.table_pagination.of_total': 'von {total}',
      'rui.table_pagination.rows_per_page': 'Zeilen pro Seite:',
    };
    const translator: RuiI18nProvider = {
      t: (key: string, params?: Record<string, unknown>): string =>
        (messages[key] ?? key).replace(/\{(\w+)\}/g, (_, name: string) => String(params?.[name] ?? '')),
      te: (key: string): boolean => key in messages,
    };

    wrapper = createWrapper(
      { page: 1, total: 50, limit: 10 },
      { global: { provide: { [RUI_I18N_INJECTION_KEY]: translator } } },
    );

    expect(wrapper.find('[data-id="table-pagination-limit-section"]').text()).toContain('Zeilen pro Seite:');
    expect(wrapper.find('[data-id="table-pagination-ranges-section"]').text()).toContain('von 50');
    expect(wrapper.find('[data-id="table-pagination-next"]').attributes('aria-label')).toBe('Nächste Seite');
    // a key the app leaves out keeps its English default
    expect(wrapper.find('[data-id="table-pagination-prev"]').attributes('aria-label')).toBe('Previous page');
  });

  it('lets the per-page label win over the app translation', () => {
    const translator: RuiI18nProvider = {
      t: (key: string): string => (key === 'rui.table_pagination.rows_per_page' ? 'Zeilen pro Seite:' : key),
      te: (key: string): boolean => key === 'rui.table_pagination.rows_per_page',
    };

    wrapper = createWrapper(
      { page: 1, total: 50, limit: 10 },
      {
        global: { provide: { [RUI_I18N_INJECTION_KEY]: translator } },
        props: { modelValue: { page: 1, total: 50, limit: 10 }, perPageLabel: 'Elemente pro Seite:' },
      },
    );

    const label = wrapper.find('[data-id="table-pagination-limit-section"] label');
    expect(label.text()).toBe('Elemente pro Seite:');
  });
});
