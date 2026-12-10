import type { TableColumn } from '@/components/tables/RuiTableHead.vue';
import { type DOMWrapper, type GlobalMountOptions, mount } from '@vue/test-utils';
import { get, set } from '@vueuse/shared';
import { describe, expect, it, vi } from 'vitest';
import { type DeepReadonly, h, nextTick, ref } from 'vue';
import RuiButton from '@/components/buttons/button/RuiButton.vue';
import RuiDataTable from '@/components/tables/RuiDataTable.vue';
import RuiTablePagination from '@/components/tables/RuiTablePagination.vue';
import { createTableDefaults, TableSymbol } from '@/composables/defaults/table';
import { assert } from '@/utils/assert';
import { expectWrapperToHaveClass } from '~/tests/helpers/dom-helpers';
import { createMounter, type MountedWrapper } from '~/tests/helpers/mount-component';

interface User {
  id: number;
  name: string;
  title: string;
  email: string;
}

function tableMountDefaults(): { global: GlobalMountOptions } {
  return {
    global: {
      provide: {
        [TableSymbol.valueOf()]: createTableDefaults({
          limits: [5, 10, 15, 25, 50, 100, 200],
        }),
      },
    },
  };
}

const createWrapper = createMounter(RuiDataTable<User>, tableMountDefaults);

describe('components/tables/RuiDataTable.vue', () => {
  let wrapper: MountedWrapper<typeof RuiDataTable<User>>;

  const data: User[] = [
    ...Array.from(new Array(50), (_, index) => ({
      email: `lindsay.walton${index}@example.com`,
      id: index + 1,
      name: `Lindsay Walton ${index}`,
      title: index % 2 === 0 ? 'Back-end Developer' : 'Front-end Developer',
    })),
  ];

  const columns: TableColumn<User>[] = [{
    key: 'id',
    label: 'ID',
  }, {
    align: 'end',
    key: 'name',
    label: 'Full name',
    sortable: true,
  }, {
    align: 'start',
    key: 'title',
    label: 'Job position',
    sortable: true,
  }, {
    key: 'email',
    label: 'Email address',
    sortable: true,
  }, {
    key: 'action',
  }];

  it('should render properly', () => {
    wrapper = createWrapper({
      props: {
        cols: columns,
        rowAttr: 'id',
        rows: data,
      },
    });

    expectWrapperToHaveClass(wrapper, 'table', /min-w-full/);
    expect(wrapper.find('table thead').exists()).toBeTruthy();
    expect(wrapper.find('table tbody').exists()).toBeTruthy();
  });

  it('should show a written column label as written, and title-case only labels made from row keys', () => {
    wrapper = createWrapper({
      props: { cols: [{ key: 'name', label: '% of net value' }], rowAttr: 'id', rows: data },
    });
    expect(wrapper.find('thead th').classes()).not.toContain('capitalize');
    wrapper.unmount();

    wrapper = createWrapper({ props: { rowAttr: 'id', rows: data } });
    expect(wrapper.find('thead th').classes()).toContain('capitalize');
  });

  it('should pass props correctly', async () => {
    wrapper = createWrapper({
      props: {
        'cols': columns,
        'dense': true,
        'expanded': [],
        'modelValue': [],
        'onUpdate:expanded': (e: any) => wrapper.setProps({ expanded: e }),
        'outlined': true,
        'pagination': { limit: 10, page: 1, total: 50 },
        'rowAttr': 'id',
        'rows': data,
        'search': '',
        'sort': [{ column: 'name', direction: 'asc' }],
      },
      slots: {
        'expanded-item': {
          template: '<div data-id="expanded-content">Expanded content</div>',
        },
      },
    });
    expect(wrapper.find('table thead th [data-id=table-toggle-check-all]').exists()).toBeTruthy();
    expect(wrapper.find('table tbody td [data-id=table-toggle-check]').exists()).toBeTruthy();
    expectWrapperToHaveClass(wrapper, 'table tbody td:nth-child(2)', /text-left/);
    expect(wrapper.find('div[data-id=table-pagination-limit-section]').exists()).toBeTruthy();
    expect(wrapper.find('div[data-id=table-pagination-ranges-section]').exists()).toBeTruthy();
    expect(wrapper.find('div[data-id=table-pagination-navigation]').exists()).toBeTruthy();
    expect(wrapper.find('div[data-id=table-pagination-navigation] button[disabled]').exists()).toBeTruthy();

    expect(wrapper.find('tbody tr:nth-child(1) button[data-id="expand-button"]').exists()).toBeTruthy();
    expect(wrapper.find('tbody tr:nth-child(2) div[data-id=expanded-content]').exists()).toBeFalsy();

    await wrapper.find('tbody tr:nth-child(1) button[data-id="expand-button"]').trigger('click');

    expect(wrapper.find('tbody tr:nth-child(1) button[data-id="expand-button"][aria-expanded="true"]').exists()).toBeTruthy();
    expect(wrapper.find('tbody tr:nth-child(2) div[data-id=expanded-content]').exists()).toBeTruthy();
    expect(wrapper.find('div[data-id=table-pagination-limit-section]').exists()).toBeTruthy();
    expect(wrapper.find('div[data-id=table-pagination-ranges-section]').exists()).toBeTruthy();
    expect(wrapper.find('div[data-id=table-pagination-navigation]').exists()).toBeTruthy();
  });

  it('should multiple expand toggles correctly', async () => {
    wrapper = createWrapper({
      props: {
        'cols': columns,
        'expanded': [],
        'modelValue': [],
        'onUpdate:expanded': (e: any) => wrapper.setProps({ expanded: e }),
        'rowAttr': 'id',
        'rows': data,
      },
      slots: {
        'expanded-item': {
          template: '<div data-id="expanded-content">Expanded content</div>',
        },
      },
    });

    expect(wrapper.props().expanded).toHaveLength(0);
    expect(wrapper.find('tbody tr[hidden]:nth-child(2) div[data-id=expanded-content]').exists()).toBeFalsy();

    await wrapper.find('tbody tr:nth-child(1) button[data-id="expand-button"]').trigger('click');

    expect(wrapper.props().expanded).toHaveLength(1);
    expect(wrapper.find('tbody tr:nth-child(1) button[data-id="expand-button"][aria-expanded="true"]').exists()).toBeTruthy();
    expect(wrapper.find('tbody tr:nth-child(2) div[data-id=expanded-content]').exists()).toBeTruthy();

    await wrapper.find('tbody tr:nth-child(3) button[data-id="expand-button"]').trigger('click');

    expect(wrapper.props().expanded).toHaveLength(2);
    expect(wrapper.find('tbody tr:nth-child(1) button[data-id="expand-button"][aria-expanded="true"]').exists()).toBeTruthy();
    expect(wrapper.find('tbody tr:nth-child(4) div[data-id=expanded-content]').exists()).toBeTruthy();
  });

  it('should selection toggles correctly', async () => {
    wrapper = createWrapper({
      props: {
        'cols': columns,
        'modelValue': [],
        'onUpdate:modelValue': (e: any) => wrapper.setProps({ modelValue: e }),
        'rowAttr': 'id',
        'rows': data,
      },
    });

    expect(wrapper.props().modelValue).toHaveLength(0);
    expect(wrapper.find('thead tr [data-id=table-toggle-check-all] input').exists()).toBeTruthy();

    await wrapper.find('thead tr [data-id=table-toggle-check-all] input').setValue(true);

    expect(wrapper.props().modelValue).toHaveLength(10);
    expect(wrapper.find('thead tr [data-id=table-toggle-check-all] label[data-checked]').exists()).toBeTruthy();
    expect(wrapper.findAll('tr [data-id=table-toggle-check] label[data-checked]')).toHaveLength(10);

    await wrapper.find('thead tr [data-id=table-toggle-check-all] input').setValue(false);

    expect(wrapper.props().modelValue).toHaveLength(0);

    await wrapper.find('tr [data-id=table-toggle-check][data-index="0"] input').setValue(true);

    expect(wrapper.props().modelValue).toHaveLength(1);
  });

  it('should single expand toggles correctly', async () => {
    wrapper = createWrapper({
      props: {
        'cols': columns,
        'expanded': [],
        'modelValue': [],
        'onUpdate:expanded': (e: any) => wrapper.setProps({ expanded: e }),
        'rowAttr': 'id',
        'rows': data,
        'singleExpand': true,
      },
      slots: {
        'expanded-item': {
          template: '<div data-id="expanded-content">Expanded content</div>',
        },
      },
    });

    expect(wrapper.props().expanded).toHaveLength(0);
    expect(wrapper.find('tbody tr:nth-child(2) div[data-id=expanded-content]').exists()).toBeFalsy();

    await wrapper.find('tbody tr:nth-child(1) button[data-id="expand-button"]').trigger('click');

    expect(wrapper.props().expanded).toHaveLength(1);
    expect(wrapper.find('tbody tr:nth-child(1) button[data-id="expand-button"][aria-expanded="true"]').exists()).toBeTruthy();
    expect(wrapper.find('tbody tr:nth-child(2) div[data-id=expanded-content]').exists()).toBeTruthy();

    await wrapper.find('tbody tr:nth-child(1) button[data-id="expand-button"]').trigger('click');

    expect(wrapper.props().expanded).toHaveLength(0);
    // the panel fades out before it leaves the DOM
    await vi.waitFor(() => {
      expect(wrapper.find('tbody tr:nth-child(2) div[data-id=expanded-content]').exists()).toBeFalsy();
    });

    await wrapper.find('tbody tr:nth-child(1) button[data-id="expand-button"]').trigger('click');

    expect(wrapper.find('tbody tr:nth-child(2) div[data-id=expanded-content]').exists()).toBeTruthy();

    await wrapper.find('tbody tr:nth-child(3) button[data-id="expand-button"]').trigger('click');

    expect(wrapper.props().expanded).toHaveLength(1);
    expect(wrapper.find('tbody tr:nth-child(1) button[data-id="expand-button"][aria-expanded="true"]').exists()).toBeFalsy();
    // row one's panel fades out first, holding its place in the row count until it leaves
    await vi.waitFor(() => {
      expect(wrapper.find('tbody tr:nth-child(4) div[data-id=expanded-content]').exists()).toBeFalsy();
    });
  });

  it('should not render an expanded row when no expanded-item slot is provided', async () => {
    wrapper = createWrapper({
      props: {
        'expanded': [data[0]!],
        'modelValue': [],
        'onUpdate:expanded': (e: any) => wrapper.setProps({ expanded: e }),
        'rowAttr': 'id',
        'rows': data,
      },
    });

    await nextTick();

    expect(wrapper.find('tr[data-id=row-expanded]').exists()).toBeFalsy();

    // Providing the slot restores the expanded row.
    wrapper = createWrapper({
      props: {
        'expanded': [data[0]!],
        'modelValue': [],
        'onUpdate:expanded': (e: any) => wrapper.setProps({ expanded: e }),
        'rowAttr': 'id',
        'rows': data,
      },
      slots: {
        'expanded-item': {
          template: '<div data-id="expanded-content">Expanded content</div>',
        },
      },
    });

    await nextTick();

    expect(wrapper.find('tr[data-id=row-expanded]').exists()).toBeTruthy();
    expect(wrapper.find('tr[data-id=row-expanded] div[data-id=expanded-content]').exists()).toBeTruthy();
  });

  it('should shade an expanded row to match its panel', async () => {
    wrapper = createWrapper({
      props: {
        expanded: [data[0]!],
        rowAttr: 'id',
        rows: data,
      },
      slots: {
        'expanded-item': {
          template: '<div data-id="expanded-content">Expanded content</div>',
        },
      },
    });

    await nextTick();

    const rows = wrapper.findAll('tr[data-id=row]');
    const rail = '[&>td:first-child]:before:bg-rui-primary';
    expect(rows[0]?.classes()).toContain(rail);
    expect(rows[1]?.classes()).not.toContain(rail);
    const panel = wrapper.find('tr[data-id=row-expanded]');
    expect(panel.classes()).toContain(rail);
    expect(panel.classes()).toContain('!border-t-0');
  });

  describe('consumer-owned expand column', () => {
    /**
     * A consumer providing `#item.expand` decides per row whether a toggle
     * exists, so the built-in fallback must not reappear on the rows they left
     * empty. Only the first row is expandable here; on every other row the
     * `v-if` leaves the slot rendering a comment, which is what used to trip
     * that fallback.
     */
    const expandSlots = {
      'expanded-item': '<div data-id="expanded-content">Expanded content</div>',
      'item.expand': `<template #item.expand="{ row }">
        <button
          v-if="row.id === 1"
          data-id="custom-expander"
        >toggle</button>
      </template>`,
    };

    it('should render the built-in toggle when no item.expand slot is provided', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          expanded: [],
          rowAttr: 'id',
          rows: data,
        },
        slots: {
          'expanded-item': '<div data-id="expanded-content">Expanded content</div>',
        },
      });

      // Control for the two tests below: with no consumer slot, only the fallback renders a toggle
      expect(wrapper.find('tbody tr:nth-child(1) button[data-id="expand-button"]').exists()).toBeTruthy();
      expect(wrapper.find('tbody tr:nth-child(2) button[data-id="expand-button"]').exists()).toBeTruthy();
    });

    it('should not fall back to the built-in toggle on a row the item.expand slot leaves empty', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          expanded: [],
          rowAttr: 'id',
          rows: data,
        },
        slots: expandSlots,
      });

      const expandable = wrapper.find('tbody tr:nth-child(1)');
      expect(expandable.find('button[data-id="custom-expander"]').exists()).toBeTruthy();
      expect(expandable.find('button[data-id="expand-button"]').exists()).toBeFalsy();

      // The row the consumer withheld a toggle from must have no toggle at all.
      const notExpandable = wrapper.find('tbody tr:nth-child(2)');
      expect(notExpandable.find('button[data-id="custom-expander"]').exists()).toBeFalsy();
      expect(notExpandable.find('button[data-id="expand-button"]').exists()).toBeFalsy();
    });

    it('should leave the expand cell empty rather than printing an `expand` field the row carries', () => {
      const rowsWithExpandField = data.map(user => ({ ...user, expand: 'leaked' }));

      wrapper = createWrapper({
        props: {
          cols: columns,
          expanded: [],
          rowAttr: 'id',
          rows: rowsWithExpandField,
        },
        slots: expandSlots,
      });

      const cells = wrapper.find('tbody tr:nth-child(2)').findAll('td');
      expect(cells.at(-1)!.text()).toBe('');
    });

    it('should let the item.expand slot win over the built-in toggle in the mobile card header', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          expanded: [],
          mobile: true,
          rowAttr: 'id',
          rows: data,
        },
        slots: expandSlots,
      });

      const header = wrapper.find('tbody tr:nth-child(1) [data-id=mobile-card-header]');
      expect(header.exists()).toBeTruthy();
      expect(header.find('button[data-id="custom-expander"]').exists()).toBeTruthy();
      expect(header.find('button[data-id="expand-button"]').exists()).toBeFalsy();
    });
  });

  it('should sticky header behaves as expected', async () => {
    wrapper = createWrapper({
      props: {
        cols: columns,
        modelValue: [],
        rowAttr: 'id',
        rows: data,
        stickyHeader: true,
        stickyOffset: 40,
      },
    });

    expect(wrapper.find('thead[data-id=head-clone]').exists()).toBeTruthy();

    await wrapper.setProps({ stickyHeader: false });

    expect(wrapper.find('thead[data-id=head-clone]').exists()).toBeFalsy();
  });

  it('should reset page number when search value is updated', async () => {
    wrapper = createWrapper({
      props: {
        'cols': columns,
        'onUpdate:pagination': (pagination: any) => wrapper.setProps({ pagination }),
        'pagination': { limit: 10, page: 5, total: 50 },
        'rowAttr': 'id',
        'rows': data,
        'search': '',
      },
    });

    await wrapper.setProps({ search: 'new search' });
    expect(wrapper.props().pagination?.page).toBe(1);
  });

  it('should auto-adjust page when current page exceeds max pages due to total decrease', async () => {
    wrapper = createWrapper({
      props: {
        'cols': columns,
        'onUpdate:pagination': (pagination: any) => wrapper.setProps({ pagination }),
        'pagination': { limit: 10, page: 6, total: 51 },
        'rowAttr': 'id',
        'rows': data,
        'search': '',
      },
    });

    expect(wrapper.props().pagination?.page).toBe(6);

    await wrapper.setProps({ pagination: { limit: 10, page: 6, total: 50 } });

    expect(wrapper.props().pagination?.page).toBe(5);
  });

  it('should multiple sort works', async () => {
    wrapper = createWrapper({
      props: {
        cols: columns,
        modelValue: [],
        outlined: true,
        pagination: { limit: 10, page: 1, total: 50 },
        rowAttr: 'id',
        rows: data,
        search: '',
        sort: [
          { column: 'title', direction: 'asc' },
          { column: 'name', direction: 'desc' },
        ],
      },
    });

    const tbody = wrapper.find('tbody');

    expect(tbody.find('tr:nth-child(1) > td:nth-child(3)').text()).toBe('Lindsay Walton 8');
    expect(tbody.find('tr:nth-child(1) > td:nth-child(4)').text()).toBe('Back-end Developer');

    expect(tbody.find('tr:nth-child(2) > td:nth-child(3)').text()).toBe('Lindsay Walton 6');
    expect(tbody.find('tr:nth-child(2) > td:nth-child(4)').text()).toBe('Back-end Developer');
  });

  describe('internal pagination', () => {
    it('should slice rows based on page and limit', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          pagination: { limit: 5, page: 1, total: 50 },
          rowAttr: 'id',
          rows: data,
        },
      });

      const rows = wrapper.findAll('tbody tr:not([data-id="row-expanded"]):not([data-id="row-empty"])');
      expect(rows).toHaveLength(5);
      expect(rows[0]?.find('td:nth-child(1)').text()).toBe('1');
    });

    it('should show correct rows on page 2', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          pagination: { limit: 5, page: 2, total: 50 },
          rowAttr: 'id',
          rows: data,
        },
      });

      const rows = wrapper.findAll('tbody tr:not([data-id="row-expanded"]):not([data-id="row-empty"])');
      expect(rows).toHaveLength(5);
      expect(rows[0]?.find('td:nth-child(1)').text()).toBe('6');
    });

    it('should show remaining rows on last page', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          pagination: { limit: 15, page: 4, total: 50 },
          rowAttr: 'id',
          rows: data,
        },
      });

      const rows = wrapper.findAll('tbody tr:not([data-id="row-expanded"]):not([data-id="row-empty"])');
      expect(rows).toHaveLength(5);
    });
  });

  describe('internal sorting', () => {
    it('should sort rows by single column ascending', async () => {
      const unsortedData: User[] = [
        { email: 'z@test.com', id: 3, name: 'Zack', title: 'Developer' },
        { email: 'a@test.com', id: 1, name: 'Alice', title: 'Designer' },
        { email: 'm@test.com', id: 2, name: 'Mike', title: 'Manager' },
      ];

      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: unsortedData,
          sort: { column: 'name', direction: 'asc' },
        },
      });

      const rows = wrapper.findAll('tbody tr');
      expect(rows[0]?.find('td:nth-child(2)').text()).toBe('Alice');
      expect(rows[1]?.find('td:nth-child(2)').text()).toBe('Mike');
      expect(rows[2]?.find('td:nth-child(2)').text()).toBe('Zack');
    });

    it('should sort rows by single column descending', async () => {
      const unsortedData: User[] = [
        { email: 'z@test.com', id: 3, name: 'Zack', title: 'Developer' },
        { email: 'a@test.com', id: 1, name: 'Alice', title: 'Designer' },
        { email: 'm@test.com', id: 2, name: 'Mike', title: 'Manager' },
      ];

      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: unsortedData,
          sort: { column: 'name', direction: 'desc' },
        },
      });

      const rows = wrapper.findAll('tbody tr');
      expect(rows[0]?.find('td:nth-child(2)').text()).toBe('Zack');
      expect(rows[1]?.find('td:nth-child(2)').text()).toBe('Mike');
      expect(rows[2]?.find('td:nth-child(2)').text()).toBe('Alice');
    });

    it('should sort numeric values correctly', async () => {
      const unsortedData: User[] = [
        { email: 'a@test.com', id: 10, name: 'Alice', title: 'Designer' },
        { email: 'z@test.com', id: 2, name: 'Zack', title: 'Developer' },
        { email: 'm@test.com', id: 100, name: 'Mike', title: 'Manager' },
      ];

      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: unsortedData,
          sort: { column: 'id', direction: 'asc' },
        },
      });

      const rows = wrapper.findAll('tbody tr');
      expect(rows[0]?.find('td:nth-child(1)').text()).toBe('2');
      expect(rows[1]?.find('td:nth-child(1)').text()).toBe('10');
      expect(rows[2]?.find('td:nth-child(1)').text()).toBe('100');
    });

    it('should toggle sort direction when clicking same column', async () => {
      const onUpdateSort = vi.fn();
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'onUpdate:sort': onUpdateSort,
          'rowAttr': 'id',
          'rows': data.slice(0, 5),
          'sort': { column: 'name', direction: 'asc' },
        },
      });

      const sortButton = wrapper.find('thead th[data-id="column-sortable"] button');
      await sortButton.trigger('click');

      expect(onUpdateSort).toHaveBeenCalledWith(
        expect.objectContaining({ direction: 'desc' }),
      );
    });

    it('should clear sort on third click (asc -> desc -> none)', async () => {
      const onUpdateSort = vi.fn();
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'onUpdate:sort': onUpdateSort,
          'rowAttr': 'id',
          'rows': data.slice(0, 5),
          'sort': { column: 'name', direction: 'desc' },
        },
      });

      const sortButton = wrapper.find('thead th[data-id="column-sortable"] button');
      await sortButton.trigger('click');

      expect(onUpdateSort).toHaveBeenCalledWith(
        expect.objectContaining({ column: undefined, direction: 'asc' }),
      );
    });

    it('should add column to multi-sort array when clicking new column', async () => {
      const onUpdateSort = vi.fn();
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'onUpdate:sort': onUpdateSort,
          'rowAttr': 'id',
          'rows': data.slice(0, 5),
          'sort': [{ column: 'name', direction: 'asc' }],
        },
      });

      const sortButtons = wrapper.findAll('thead th[data-id="column-sortable"] button');
      const titleSortButton = sortButtons[1];
      await titleSortButton?.trigger('click');

      expect(onUpdateSort).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ column: 'name' }),
          expect.objectContaining({ column: 'title', direction: 'asc' }),
        ]),
      );
    });

    it('should remove column from multi-sort on third click', async () => {
      const onUpdateSort = vi.fn();
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'onUpdate:sort': onUpdateSort,
          'rowAttr': 'id',
          'rows': data.slice(0, 5),
          'sort': [
            { column: 'name', direction: 'desc' },
            { column: 'title', direction: 'asc' },
          ],
        },
      });

      const sortButton = wrapper.find('thead th[data-id="column-sortable"] button');
      await sortButton.trigger('click');

      expect(onUpdateSort).toHaveBeenCalledWith([
        expect.objectContaining({ column: 'title' }),
      ]);
    });
  });

  describe('internal search', () => {
    it('should filter rows based on search query', async () => {
      const testData: User[] = [
        { email: 'alice@test.com', id: 1, name: 'Alice Smith', title: 'Developer' },
        { email: 'bob@test.com', id: 2, name: 'Bob Jones', title: 'Designer' },
        { email: 'charlie@test.com', id: 3, name: 'Charlie Brown', title: 'Manager' },
      ];

      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: testData,
          search: 'alice',
        },
      });

      const rows = wrapper.findAll('tbody tr:not([data-id="row-empty"])');
      expect(rows).toHaveLength(1);
      expect(rows[0]?.find('td:nth-child(2)').text()).toBe('Alice Smith');
    });

    it('should filter case-insensitively', async () => {
      const testData: User[] = [
        { email: 'alice@test.com', id: 1, name: 'Alice Smith', title: 'Developer' },
        { email: 'bob@test.com', id: 2, name: 'Bob Jones', title: 'Designer' },
      ];

      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: testData,
          search: 'ALICE',
        },
      });

      const rows = wrapper.findAll('tbody tr:not([data-id="row-empty"])');
      expect(rows).toHaveLength(1);
    });

    it('should search across all columns', async () => {
      const testData: User[] = [
        { email: 'alice@test.com', id: 1, name: 'Alice Smith', title: 'Developer' },
        { email: 'bob@test.com', id: 2, name: 'Bob Jones', title: 'Designer' },
        { email: 'charlie@special.com', id: 3, name: 'Charlie Brown', title: 'Manager' },
      ];

      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: testData,
          search: 'special',
        },
      });

      const rows = wrapper.findAll('tbody tr:not([data-id="row-empty"])');
      expect(rows).toHaveLength(1);
      expect(rows[0]?.find('td:nth-child(2)').text()).toBe('Charlie Brown');
    });

    it('should show empty state when no rows match search', async () => {
      const testData: User[] = [
        { email: 'alice@test.com', id: 1, name: 'Alice Smith', title: 'Developer' },
        { email: 'bob@test.com', id: 2, name: 'Bob Jones', title: 'Designer' },
      ];

      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: testData,
          search: 'nonexistent',
        },
      });

      const emptyRow = wrapper.find('tbody tr[data-id="row-empty"]');
      expect(emptyRow.exists()).toBeTruthy();
      expect(emptyRow.text()).toContain('No item found');

      await wrapper.setProps({ empty: null });
      expect(wrapper.find('tbody tr[data-id="row-empty"]').exists()).toBeFalsy();
    });

    it('should update filtered results when search changes', async () => {
      const testData: User[] = [
        { email: 'alice@test.com', id: 1, name: 'Alice Smith', title: 'Developer' },
        { email: 'bob@test.com', id: 2, name: 'Bob Jones', title: 'Designer' },
      ];

      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: testData,
          search: 'alice',
        },
      });

      expect(wrapper.findAll('tbody tr:not([data-id="row-empty"])')).toHaveLength(1);

      await wrapper.setProps({ search: 'bob' });

      const rows = wrapper.findAll('tbody tr:not([data-id="row-empty"])');
      expect(rows).toHaveLength(1);
      expect(rows[0]?.find('td:nth-child(2)').text()).toBe('Bob Jones');
    });
  });

  describe('combined behaviors', () => {
    it('should apply search then pagination', async () => {
      const testData: User[] = Array.from({ length: 20 }, (_, i) => ({
        email: `user${i}@test.com`,
        id: i + 1,
        name: i < 10 ? `Developer ${i}` : `Manager ${i}`,
        title: i < 10 ? 'Dev' : 'Mgr',
      }));

      wrapper = createWrapper({
        props: {
          cols: columns,
          pagination: { limit: 5, page: 1, total: 20 },
          rowAttr: 'id',
          rows: testData,
          search: 'Developer',
        },
      });

      const rows = wrapper.findAll('tbody tr:not([data-id="row-empty"])');
      expect(rows).toHaveLength(5);
    });

    it('should apply search then sort', async () => {
      const testData: User[] = [
        { email: 'z@test.com', id: 3, name: 'Zack Dev', title: 'Developer' },
        { email: 'a@test.com', id: 1, name: 'Alice Dev', title: 'Developer' },
        { email: 'm@test.com', id: 2, name: 'Mike Mgr', title: 'Manager' },
      ];

      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: testData,
          search: 'Dev',
          sort: { column: 'name', direction: 'asc' },
        },
      });

      const rows = wrapper.findAll('tbody tr:not([data-id="row-empty"])');
      expect(rows).toHaveLength(2);
      expect(rows[0]?.find('td:nth-child(2)').text()).toBe('Alice Dev');
      expect(rows[1]?.find('td:nth-child(2)').text()).toBe('Zack Dev');
    });
  });

  describe('checkbox states', () => {
    it('should pass indeterminate prop to header checkbox when some rows are selected', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          modelValue: [1, 2],
          pagination: { limit: 10, page: 1, total: 50 },
          rowAttr: 'id',
          rows: data,
        },
      });

      const headerCheckbox = wrapper.find('thead [data-id=table-toggle-check-all]');
      expect(headerCheckbox.find('label[data-checked]').exists()).toBeTruthy();
    });

    it('should not be indeterminate when no rows are selected', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          modelValue: [],
          pagination: { limit: 10, page: 1, total: 50 },
          rowAttr: 'id',
          rows: data,
        },
      });

      const headerCheckbox = wrapper.find('thead [data-id=table-toggle-check-all]');
      expect(headerCheckbox.find('label[data-checked]').exists()).toBeFalsy();
    });
  });

  describe('auto-generated columns', () => {
    it('should generate columns from first row when cols prop is not provided', async () => {
      interface Person {
        age: number;
        city: string;
        id: number;
        name: string;
      }

      const testData: Person[] = [
        { age: 25, city: 'NYC', id: 1, name: 'Alice' },
        { age: 30, city: 'LA', id: 2, name: 'Bob' },
      ];

      const wrapper = createMounter(RuiDataTable<Person>, tableMountDefaults)({
        props: {
          rowAttr: 'id',
          rows: testData,
        },
      });

      const headers = wrapper.findAll('thead th span[data-id="column-text"]');
      const headerTexts = headers.map(h => h.text());

      expect(headerTexts).toContain('id');
      expect(headerTexts).toContain('name');
      expect(headerTexts).toContain('age');
      expect(headerTexts).toContain('city');
    });

    it('should render row values when cols is not provided', async () => {
      const testData: Pick<User, 'id' | 'name'>[] = [
        { id: 1, name: 'Alice' },
      ];

      const wrapper = createMounter(RuiDataTable<Pick<User, 'id' | 'name'>>, tableMountDefaults)({
        props: {
          rowAttr: 'id',
          rows: testData,
        },
      });

      const cells = wrapper.findAll('tbody tr td');
      const cellTexts = cells.map(c => c.text());

      expect(cellTexts).toContain('1');
      expect(cellTexts).toContain('Alice');
    });
  });

  describe('pagination side effects', () => {
    it('should reset page to 1 when search changes', async () => {
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'onUpdate:pagination': (e: any) => wrapper.setProps({ pagination: e }),
          'pagination': { limit: 10, page: 3, total: 50 },
          'rowAttr': 'id',
          'rows': data,
          'search': '',
        },
      });

      expect(wrapper.props().pagination?.page).toBe(3);

      await wrapper.setProps({ search: 'new query' });

      expect(wrapper.props().pagination?.page).toBe(1);
    });

    it('should not emit update:expanded on page change when expanded is not bound', async () => {
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'onUpdate:pagination': (e: any) => wrapper.setProps({ pagination: e }),
          'pagination': { limit: 10, page: 1, total: 50 },
          'rowAttr': 'id',
          'rows': data,
        },
      });

      expect(wrapper.find('tbody tr:nth-child(1) button[data-id="expand-button"]').exists()).toBe(false);

      const innerPagination = wrapper.findComponent(RuiTablePagination);
      innerPagination.vm.$emit('update:modelValue', { limit: 10, page: 2, total: 50 });
      await nextTick();

      expect(wrapper.props().pagination?.page).toBe(2);
      expect(wrapper.emitted('update:expanded')).toBeUndefined();
      expect(wrapper.find('tbody tr:nth-child(1) button[data-id="expand-button"]').exists()).toBe(false);
    });

    it('should clear selection when toggling all off', async () => {
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'modelValue': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          'multiPageSelect': false,
          'onUpdate:modelValue': (e: any) => wrapper.setProps({ modelValue: e }),
          'pagination': { limit: 10, page: 1, total: 50 },
          'rowAttr': 'id',
          'rows': data,
        },
      });

      expect(wrapper.props().modelValue).toHaveLength(10);

      await wrapper.find('thead tr [data-id=table-toggle-check-all] input').setValue(false);

      expect(wrapper.props().modelValue).toHaveLength(0);
    });
  });

  describe('ungroup behavior', () => {
    it('should emit update:group when ungrouping', async () => {
      const onUpdateGroup = vi.fn();
      const onUpdateCollapsed = vi.fn();
      wrapper = createWrapper({
        props: {
          'collapsed': [],
          'cols': columns,
          'group': 'title',
          'onUpdate:collapsed': onUpdateCollapsed,
          'onUpdate:group': onUpdateGroup,
          'rowAttr': 'id',
          'rows': data,
        },
      });

      const ungroupButton = wrapper.find('tr[data-id="row-group"] [data-id="group-ungroup-button"]');
      expect(ungroupButton.exists()).toBe(true);
      await ungroupButton.trigger('click');
      expect(onUpdateGroup).toHaveBeenCalledWith(undefined);
      expect(onUpdateCollapsed).toHaveBeenCalledWith([]);
    });

    it('should name the ungroup button and show its tooltip on hover', async () => {
      vi.useFakeTimers();
      wrapper = createWrapper({
        props: { collapsed: [], cols: columns, group: 'title', rowAttr: 'id', rows: data },
      });

      const ungroupButton = wrapper.find('tr[data-id="row-group"] [data-id="group-ungroup-button"]');
      expect(ungroupButton.attributes('aria-label')).toBe('Ungroup');

      try {
        await ungroupButton.trigger('mouseover');
        await vi.runAllTimersAsync();
        expect(document.body.querySelector('[role=tooltip]')?.textContent).toContain('Ungroup');
      }
      finally {
        vi.useRealTimers();
      }
    });
  });

  describe('global settings', () => {
    it('should follow global settings', async () => {
      const itemsPerPage = ref(25);
      const stickyOffset = ref(64);
      const wrapperComponent = {
        template: '<div><RuiDataTable :rows=\'[{ id: 1 }]\' row-attr=\'id\'/><RuiDataTable :rows=\'[{ id: 1 }]\' row-attr=\'id\'/></div>',
      };

      const wrapper = mount(wrapperComponent, {
        global: {
          components: {
            RuiDataTable,
          },
          provide: {
            [TableSymbol.valueOf()]: createTableDefaults({
              globalItemsPerPage: true,
              itemsPerPage,
              limits: [5, 10, 15, 25, 50, 100, 200],
              stickyOffset,
            }),
          },
        },
      });

      await nextTick();

      const paginationInstances = wrapper.findAllComponents(RuiTablePagination);
      expect(paginationInstances).toHaveLength(2);

      paginationInstances.forEach((instance) => {
        expect(instance.vm.modelValue).toMatchObject(expect.objectContaining({ limit: 25 }));
      });

      const firstPagination = paginationInstances[0];
      assert(firstPagination);
      const select = firstPagination.findComponent({ name: 'RuiMenuSelect' });
      select.vm.$emit('update:modelValue', 10);

      await nextTick();

      paginationInstances.forEach((instance) => {
        expect(instance.vm.modelValue).toMatchObject(expect.objectContaining({ limit: 10 }));
      });

      expect(get(itemsPerPage)).toBe(10);
    });

    it('should respect local setting override', async () => {
      const itemsPerPage = ref(25);
      const wrapperComponent = {
        template:
          '<div><RuiDataTable :rows=\'[{ id: 1 }]\' row-attr=\'id\'/><RuiDataTable :globalItemsPerPage=\'false\' :rows=\'[{ id: 1 }]\' row-attr=\'id\'/></div>',
      };

      const wrapper = mount(wrapperComponent, {
        global: {
          components: {
            RuiDataTable,
          },
          provide: {
            [TableSymbol.valueOf()]: createTableDefaults({
              globalItemsPerPage: true,
              itemsPerPage,
              limits: [5, 10, 15, 25, 50, 100, 200],
            }),
          },
        },
      });

      await nextTick();

      const paginate = wrapper.findAllComponents(RuiTablePagination);
      expect(paginate).toHaveLength(2);

      const paginate0 = paginate[0];
      const paginate2 = paginate[1];
      assert(paginate0);
      assert(paginate2);

      expect(paginate0.vm.modelValue).toMatchObject(expect.objectContaining({ limit: 25 }));
      expect(paginate2.vm.modelValue).toMatchObject(expect.objectContaining({ limit: 10 }));

      const globalSelect = paginate0.findComponent({ name: 'RuiMenuSelect' });
      const localSelect = paginate2.findComponent({ name: 'RuiMenuSelect' });
      globalSelect.vm.$emit('update:modelValue', 10);
      localSelect.vm.$emit('update:modelValue', 25);

      await nextTick();

      expect(paginate0.vm.modelValue).toMatchObject(expect.objectContaining({ limit: 10 }));
      expect(paginate2.vm.modelValue).toMatchObject(expect.objectContaining({ limit: 25 }));

      expect(get(itemsPerPage)).toBe(10);
    });

    it('should follow single global setting', async () => {
      const itemsPerPage = ref(25);
      const wrapperComponent = {
        template:
          '<div><RuiDataTable :rows=\'[{ id: 1 }]\' row-attr=\'id\'/><RuiDataTable :globalItemsPerPage=\'true\' :rows=\'[{ id: 1 }]\' row-attr=\'id\'/></div>',
      };

      const wrapper = mount(wrapperComponent, {
        global: {
          components: {
            RuiDataTable,
          },
          provide: {
            [TableSymbol.valueOf()]: createTableDefaults({
              itemsPerPage,
              limits: [5, 10, 15, 25, 50, 100, 200],
            }),
          },
        },
      });

      await nextTick();

      const paginate = wrapper.findAllComponents(RuiTablePagination);
      expect(paginate).toHaveLength(2);

      const paginate0 = paginate[0];
      const paginate2 = paginate[1];
      assert(paginate0);
      assert(paginate2);

      expect(paginate0.vm.modelValue).toMatchObject(expect.objectContaining({ limit: 10 }));
      expect(paginate2.vm.modelValue).toMatchObject(expect.objectContaining({ limit: 25 }));

      const globalSelect = paginate0.findComponent({ name: 'RuiMenuSelect' });
      const localSelect = paginate2.findComponent({ name: 'RuiMenuSelect' });
      globalSelect.vm.$emit('update:modelValue', 25);
      localSelect.vm.$emit('update:modelValue', 10);

      await nextTick();

      expect(paginate0.vm.modelValue).toMatchObject(expect.objectContaining({ limit: 25 }));
      expect(paginate2.vm.modelValue).toMatchObject(expect.objectContaining({ limit: 10 }));

      expect(get(itemsPerPage)).toBe(10);
    });
  });

  it('should pagination limit and range works as expected', async () => {
    wrapper = createWrapper({
      props: {
        'cols': columns,
        'onUpdate:pagination': (e: any) => wrapper.setProps({ pagination: e }),
        'rowAttr': 'id',
        'rows': data,
      },
    });

    await nextTick();

    await wrapper.setProps({ pagination: { limit: 10, page: 1, total: data.length } });

    const paginator = wrapper.findComponent(RuiTablePagination);
    expect(paginator.exists()).toBeTruthy();
    expect(paginator.find('div[data-id=table-pagination-limit-section]').exists()).toBeTruthy();
    expect(paginator.find('div[data-id=table-pagination-ranges-section]').exists()).toBeTruthy();
    expect(paginator.find('div[data-id=table-pagination-navigation]').exists()).toBeTruthy();

    const navButtons = paginator.findAllComponents(RuiButton);
    expect(navButtons).toHaveLength(4);

    expect(navButtons.filter(b => b.attributes('disabled') === '')).toHaveLength(2);
    expect(navButtons.filter(b => b.attributes('disabled') === undefined)).toHaveLength(2);

    const menuSelects = paginator.findAllComponents({ name: 'RuiMenuSelect' });
    const limits = menuSelects[0];
    const ranges = menuSelects[1];
    assert(limits);
    assert(ranges);
    expect(limits.exists()).toBeTruthy();
    expect(ranges.exists()).toBeTruthy();

    limits.vm.$emit('update:modelValue', 5);

    await nextTick();

    expect(limits.vm.modelValue).toBe(5);
    expect(limits.find('[data-id="activator"]').text()).toBe('5');
    expect(limits.find('input[type=hidden]').element).toHaveProperty('value', '5');
    expect(navButtons.filter(b => b.attributes('disabled') === '')).toHaveLength(2);
    expect(navButtons.filter(b => b.attributes('disabled') === undefined)).toHaveLength(2);

    ranges.vm.$emit('update:modelValue', 2);

    await nextTick();

    expect(ranges.props().modelValue).toBe(2);
    expect(ranges.find('[data-id="activator"]').text()).toBe('6–10');
    expect(ranges.find('input[type=hidden]').element).toHaveProperty('value', '2');

    limits.vm.$emit('update:modelValue', 10);

    await nextTick();

    expect(limits.props().modelValue).toBe(10);
    expect(limits.find('[data-id="activator"]').text()).toBe('10');
    expect(limits.find('input[type=hidden]').element).toHaveProperty('value', '10');

    expect(ranges.props().modelValue).toBe(1);
    expect(ranges.find('[data-id="activator"]').text()).toBe('1–10');
    expect(ranges.find('input[type=hidden]').element).toHaveProperty('value', '1');
  });

  it('should render one pagination bar, under the rows, sticking to the bottom', () => {
    wrapper = createWrapper({
      props: {
        cols: columns,
        rowAttr: 'id',
        rows: data,
      },
    });

    expect(wrapper.findAllComponents(RuiTablePagination)).toHaveLength(1);

    const wrapperEl = wrapper.find('[data-id="table-wrapper"]').element;
    const pagination = wrapper.find('[data-id="table-pagination"]');
    const scroller = wrapper.find('[data-id="table-scroller"]').element;
    const children = Array.from(wrapperEl.children);
    expect(children.indexOf(pagination.element)).toBeGreaterThan(children.indexOf(scroller));
    expect(pagination.attributes('data-sticky')).toBe('true');
    expect(pagination.classes()).toEqual(expect.arrayContaining(['sticky', 'bottom-0']));
  });

  it('should leave the pagination bar under the rows with disableStickyPagination', () => {
    wrapper = createWrapper({
      props: {
        cols: columns,
        disableStickyPagination: true,
        rowAttr: 'id',
        rows: data,
      },
    });

    const pagination = wrapper.find('[data-id="table-pagination"]');
    expect(pagination.exists()).toBe(true);
    expect(pagination.attributes('data-sticky')).toBeUndefined();
    expect(pagination.classes()).not.toContain('sticky');
    expect(pagination.classes()).not.toContain('bottom-0');
  });

  it('should keep the pagination bar of an empty table', () => {
    wrapper = createWrapper({
      props: {
        cols: columns,
        rowAttr: 'id',
        rows: [],
      },
    });

    expect(wrapper.findAllComponents(RuiTablePagination)).toHaveLength(1);
  });

  it('should hide the pagination bar with hidePagination', () => {
    wrapper = createWrapper({
      props: {
        cols: columns,
        hidePagination: true,
        rowAttr: 'id',
        rows: data,
      },
    });

    expect(wrapper.findAllComponents(RuiTablePagination)).toHaveLength(0);
  });

  it('should not stick the pagination bar of a nested table with more rows than the smallest page', () => {
    const manyRows: User[] = Array.from({ length: 12 }, (_, i) => {
      const row = data[i % data.length];
      assert(row);
      return { ...row, id: 1000 + i };
    });
    wrapper = createWrapper({
      props: {
        cols: columns,
        expanded: data.slice(0, 1),
        rowAttr: 'id',
        rows: data,
      },
      slots: {
        'expanded-item': () => h(RuiDataTable<User>, {
          cols: columns,
          rowAttr: 'id',
          rows: manyRows,
        }),
      },
    });

    const bars = wrapper.findAll('[data-id=table-pagination]');
    expect(bars).toHaveLength(2);

    const nested = wrapper.find('[data-id=row-expanded] [data-id=table-pagination]');
    expect(nested.attributes('data-sticky')).toBeUndefined();
    expect(nested.classes()).not.toContain('sticky');

    const outer = bars.find(bar => !bar.element.closest('[data-id=row-expanded]'));
    assert(outer);
    expect(outer.attributes('data-sticky')).toBe('true');
  });

  it('should drop the pagination bar of a nested table whose rows fit the smallest page', () => {
    wrapper = createWrapper({
      props: {
        cols: columns,
        expanded: data.slice(0, 1),
        rowAttr: 'id',
        rows: data,
      },
      slots: {
        'expanded-item': () => h(RuiDataTable<User>, {
          cols: columns,
          rowAttr: 'id',
          rows: data.slice(0, 4),
        }),
      },
    });

    expect(wrapper.find('[data-id=row-expanded] [data-id=table-pagination]').exists()).toBe(false);
    // the top-level table keeps its bar as a summary, however few its rows
    expect(wrapper.findAll('[data-id=table-pagination]')).toHaveLength(1);
  });

  describe('stale rows', () => {
    it('should mark rows from an earlier read as stale without dimming them', () => {
      wrapper = createWrapper({
        props: { cols: columns, loading: true, rowAttr: 'id', rows: data.slice(0, 3) },
      });

      const tbody = wrapper.find('tbody');
      expect(tbody.attributes('data-stale')).toBe('true');
      expect(tbody.classes()).not.toContain('opacity-50');
      expect(wrapper.find('[data-id=thead-loader]').exists()).toBe(true);
    });

    it('should not mark the loading row of an empty table as stale', () => {
      wrapper = createWrapper({
        props: { cols: columns, loading: true, rowAttr: 'id', rows: [] },
      });

      expect(wrapper.find('tbody').attributes('data-stale')).toBeUndefined();
    });

    it('should drop the stale mark once loading ends', () => {
      wrapper = createWrapper({
        props: { cols: columns, rowAttr: 'id', rows: data.slice(0, 3) },
      });

      expect(wrapper.find('tbody').attributes('data-stale')).toBeUndefined();
    });
  });

  describe('row identity', () => {
    function rowElement(name: string): Element | undefined {
      return wrapper.findAll('tbody tr[data-id=row]').find(row => row.text().includes(name))?.element;
    }

    it('should keep the element of a row that is still there when the rows shift by one', async () => {
      wrapper = createWrapper({
        props: { cols: columns, hidePagination: true, rowAttr: 'id', rows: data.slice(0, 5) },
      });
      const kept = rowElement('Lindsay Walton 3');
      assert(kept);

      await wrapper.setProps({ rows: data.slice(1, 6) });

      expect(rowElement('Lindsay Walton 3')).toBe(kept);
    });

    it('should keep the element of a row when a row is added above it', async () => {
      wrapper = createWrapper({
        props: { cols: columns, hidePagination: true, rowAttr: 'id', rows: data.slice(1, 5) },
      });
      const kept = rowElement('Lindsay Walton 2');
      assert(kept);

      await wrapper.setProps({ rows: data.slice(0, 5) });

      expect(rowElement('Lindsay Walton 2')).toBe(kept);
    });
  });

  describe('error state', () => {
    it('should replace the empty state with the error', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          error: 'The request timed out',
          errorTitle: 'Could not load users',
          rowAttr: 'id',
          rows: [],
        },
      });

      const errorRow = wrapper.find('tr[data-id="row-error"]');
      expect(errorRow.exists()).toBe(true);
      expect(errorRow.text()).toContain('Could not load users');
      expect(errorRow.text()).toContain('The request timed out');
      expect(wrapper.find('tr[data-id="row-empty"]').exists()).toBe(false);
    });

    it('should keep rows from an earlier read below the error', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          error: 'The request timed out',
          rowAttr: 'id',
          rows: data.slice(0, 3),
        },
      });

      const bodyRows = wrapper.findAll('tbody tr');
      expect(bodyRows[0]?.attributes('data-id')).toBe('row-error');
      expect(wrapper.findAll('tr[data-id="row"]')).toHaveLength(3);
    });

    it('should let loading take precedence over the error', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          error: 'The request timed out',
          loading: true,
          rowAttr: 'id',
          rows: [],
        },
      });

      expect(wrapper.find('tr[data-id="row-error"]').exists()).toBe(false);
      expect(wrapper.find('[data-id="tbody-loader"]').exists()).toBe(true);
    });

    it('should emit retry from the retry control', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          error: 'The request timed out',
          retryText: 'Retry',
          rowAttr: 'id',
          rows: [],
        },
      });

      const retry = wrapper.find('tr[data-id="row-error"]').findAll('button').find(button => button.text() === 'Retry');
      assert(retry);
      await retry.trigger('click');
      expect(wrapper.emitted('retry')).toHaveLength(1);
    });

    it('should render a custom error slot', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          error: 'The request timed out',
          rowAttr: 'id',
          rows: [],
        },
        slots: {
          error: '<div data-id="custom-error">Custom failure</div>',
        },
      });

      expect(wrapper.find('tr[data-id="row-error"] [data-id="custom-error"]').exists()).toBe(true);
      expect(wrapper.find('[data-id="table-error"]').exists()).toBe(false);
    });
  });

  it('should set aria-sort on sortable column headers', () => {
    wrapper = createWrapper({
      props: {
        cols: columns,
        rowAttr: 'id',
        rows: data,
        sort: { column: 'name', direction: 'desc' },
      },
    });

    const headers = wrapper.findAll('thead th');
    const byText = (text: string) => headers.find(th => th.text().includes(text));
    expect(byText('ID')?.attributes('aria-sort')).toBeUndefined();
    expect(byText('Full name')?.attributes('aria-sort')).toBe('descending');
    expect(byText('Job position')?.attributes('aria-sort')).toBe('none');
  });

  describe('row grouping', () => {
    it('should render grouped rows with group headers', async () => {
      wrapper = createWrapper({
        props: {
          'collapsed': [],
          'cols': columns,
          'group': 'title',
          'onUpdate:collapsed': (e: any) => wrapper.setProps({ collapsed: e }),
          'rowAttr': 'id',
          'rows': data,
        },
      });

      const groupHeaders = wrapper.findAll('tr[data-id="row-group"]');
      expect(groupHeaders.length).toBeGreaterThan(0);
    });

    it('should label a group header with the column label and its row count', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          group: 'title',
          rowAttr: 'id',
          rows: data,
        },
      });

      const header = wrapper.find('tr[data-id="row-group"]');
      expect(header.find('[data-id="group-label"]').text()).toMatch(/^Job position:\s*Back-end Developer$/);
      expect(header.find('[data-id="group-size"]').text()).toBe('25');
    });

    it('should collapse and expand groups', async () => {
      wrapper = createWrapper({
        props: {
          'collapsed': [],
          'cols': columns,
          'group': 'title',
          'onUpdate:collapsed': (e: any) => wrapper.setProps({ collapsed: e }),
          'rowAttr': 'id',
          'rows': data,
        },
      });

      const groupExpandButton = wrapper.find('tr[data-id="row-group"] button[data-id="expand-button"]');
      expect(groupExpandButton.exists()).toBeTruthy();

      await groupExpandButton.trigger('click');

      expect(wrapper.props().collapsed?.length).toBeGreaterThan(0);
    });

    it('should emit update:collapsed when toggling groups', async () => {
      const onUpdateCollapsed = vi.fn();
      wrapper = createWrapper({
        props: {
          'collapsed': [],
          'cols': columns,
          'group': 'title',
          'onUpdate:collapsed': onUpdateCollapsed,
          'rowAttr': 'id',
          'rows': data,
        },
      });

      const groupExpandButton = wrapper.find('tr[data-id="row-group"] button[data-id="expand-button"]');
      await groupExpandButton.trigger('click');

      expect(onUpdateCollapsed).toHaveBeenCalled();
    });

    it('should render group expand button at start position by default', async () => {
      wrapper = createWrapper({
        props: {
          collapsed: [],
          cols: columns,
          group: 'title',
          rowAttr: 'id',
          rows: data,
        },
      });

      const groupHeader = wrapper.find('tr[data-id="row-group"]');
      expect(groupHeader.exists()).toBeTruthy();

      const expandButton = groupHeader.find('button[data-id="expand-button"]');
      expect(expandButton.exists()).toBeTruthy();
    });

    it('should render group expand button at end position when specified', async () => {
      wrapper = createWrapper({
        props: {
          collapsed: [],
          cols: columns,
          group: 'title',
          groupExpandButtonPosition: 'end',
          rowAttr: 'id',
          rows: data,
        },
      });

      const groupHeader = wrapper.find('tr[data-id="row-group"]');
      expect(groupHeader.exists()).toBeTruthy();

      const expandButton = groupHeader.find('button[data-id="expand-button"]');
      expect(expandButton.exists()).toBeTruthy();
    });

    it('should emit copy:group when clicking copy button in group header', async () => {
      const onCopyGroup = vi.fn();
      wrapper = createWrapper({
        props: {
          'collapsed': [],
          'cols': columns,
          'group': 'title',
          'onCopy:group': onCopyGroup,
          'rowAttr': 'id',
          'rows': data,
        },
      });

      const copyButton = wrapper.find('tr[data-id="row-group"] [data-id="group-copy-button"]');
      expect(copyButton.exists()).toBe(true);
      await copyButton.trigger('click');
      expect(onCopyGroup).toHaveBeenCalled();
    });
  });

  describe('selection edge cases', () => {
    it('should not allow selection of disabled rows', async () => {
      const disabledRow = data[0];
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'disabledRows': [disabledRow!],
          'modelValue': [],
          'onUpdate:modelValue': (e: any) => wrapper.setProps({ modelValue: e }),
          'rowAttr': 'id',
          'rows': data,
        },
      });

      const firstRowCheckbox = wrapper.find('tr [data-id=table-toggle-check][data-index="0"] input');
      expect(firstRowCheckbox.attributes('disabled')).toBeDefined();

      await wrapper.find('thead tr [data-id=table-toggle-check-all] input').setValue(true);

      expect(wrapper.props().modelValue).toHaveLength(9);
      expect(wrapper.props().modelValue).not.toContain(disabledRow!.id);
    });

    it('should keep disabled rows selected when already selected', async () => {
      const disabledRow = data[0];
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'disabledRows': [disabledRow!],
          'modelValue': [disabledRow!.id],
          'onUpdate:modelValue': (e: any) => wrapper.setProps({ modelValue: e }),
          'rowAttr': 'id',
          'rows': data,
        },
      });

      await wrapper.find('thead tr [data-id=table-toggle-check-all] input').setValue(false);

      expect(wrapper.props().modelValue).toContain(disabledRow!.id);
    });

    it('should support multi-page selection', async () => {
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'modelValue': [],
          'multiPageSelect': true,
          'onUpdate:modelValue': (e: any) => wrapper.setProps({ modelValue: e }),
          'onUpdate:pagination': (e: any) => wrapper.setProps({ pagination: e }),
          'pagination': { limit: 10, page: 1, total: 50 },
          'rowAttr': 'id',
          'rows': data,
        },
      });

      await wrapper.find('thead tr [data-id=table-toggle-check-all] input').setValue(true);
      expect(wrapper.props().modelValue).toHaveLength(10);

      await wrapper.setProps({ pagination: { limit: 10, page: 2, total: 50 } });

      expect(wrapper.props().modelValue).toHaveLength(10);

      await wrapper.find('thead tr [data-id=table-toggle-check-all] input').setValue(true);

      expect(wrapper.props().modelValue).toHaveLength(20);
    });

    it('should clear page selection when multiPageSelect is false and changing page', async () => {
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'modelValue': [],
          'multiPageSelect': false,
          'onUpdate:modelValue': (e: any) => wrapper.setProps({ modelValue: e }),
          'onUpdate:pagination': (e: any) => wrapper.setProps({ pagination: e }),
          'pagination': { limit: 10, page: 1, total: 50 },
          'rowAttr': 'id',
          'rows': data,
        },
      });

      await wrapper.find('thead tr [data-id=table-toggle-check-all] input').setValue(true);
      expect(wrapper.props().modelValue).toHaveLength(10);

      const paginator = wrapper.findComponent(RuiTablePagination);
      paginator.vm.$emit('update:modelValue', { limit: 10, page: 2, total: 50 });

      await nextTick();

      expect(wrapper.props().modelValue).toHaveLength(0);
    });
  });

  describe('external pagination and sorting', () => {
    it('should not modify rows internally when paginationModifiers.external is true', async () => {
      const externalPageData = data.slice(0, 5);
      wrapper = createWrapper({
        props: {
          cols: columns,
          pagination: { limit: 5, page: 1, total: 50 },
          paginationModifiers: { external: true },
          rowAttr: 'id',
          rows: externalPageData,
        },
      });

      const tbodyRows = wrapper.findAll('tbody tr:not([data-id="row-expanded"])');
      expect(tbodyRows).toHaveLength(5);
    });

    it('should use external total when paginationModifiers.external is true', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          pagination: { limit: 5, page: 1, total: 100 },
          paginationModifiers: { external: true },
          rowAttr: 'id',
          rows: data.slice(0, 5),
        },
      });

      const paginator = wrapper.findComponent(RuiTablePagination);
      expect(paginator.vm.modelValue.total).toBe(100);
    });

    it('should not sort rows internally when sortModifiers.external is true', async () => {
      const unsortedData = [
        { email: 'z@test.com', id: 1, name: 'Zack', title: 'Developer' },
        { email: 'a@test.com', id: 2, name: 'Alice', title: 'Designer' },
        { email: 'm@test.com', id: 3, name: 'Mike', title: 'Manager' },
      ];

      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: unsortedData,
          sort: { column: 'name', direction: 'asc' },
          sortModifiers: { external: true },
        },
      });

      const firstRow = wrapper.find('tbody tr:first-child td:nth-child(2)');
      expect(firstRow.text()).toBe('Zack');
    });

    it('should sort rows internally when sortModifiers.external is false', async () => {
      const unsortedData = [
        { email: 'z@test.com', id: 1, name: 'Zack', title: 'Developer' },
        { email: 'a@test.com', id: 2, name: 'Alice', title: 'Designer' },
        { email: 'm@test.com', id: 3, name: 'Mike', title: 'Manager' },
      ];

      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: unsortedData,
          sort: { column: 'name', direction: 'asc' },
        },
      });

      const firstRow = wrapper.find('tbody tr:first-child td:nth-child(2)');
      expect(firstRow.text()).toBe('Alice');
    });
  });

  describe('slots', () => {
    it('should render custom item slot with correct props', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: data.slice(0, 3),
        },
        slots: {
          'item.name': `<template #item.name="{ row, column, index }">
            <span data-id="custom-name">{{ row.name }} - {{ column.key }} - {{ index }}</span>
          </template>`,
        },
      });

      const customCell = wrapper.find('[data-id=custom-name]');
      expect(customCell.exists()).toBeTruthy();
      expect(customCell.text()).toContain('Lindsay Walton 0');
      expect(customCell.text()).toContain('name');
      expect(customCell.text()).toContain('0');
    });

    it('should render custom header slot with correct props', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: data.slice(0, 3),
        },
        slots: {
          'header.name': `<template #header.name="{ column }">
            <span data-id="custom-header">Custom: {{ column.label }}</span>
          </template>`,
        },
      });

      const customHeader = wrapper.find('[data-id=custom-header]');
      expect(customHeader.exists()).toBeTruthy();
      expect(customHeader.text()).toBe('Custom: Full name');
    });

    it('should render body.prepend slot', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: data.slice(0, 3),
        },
        slots: {
          'body.prepend': `<template #body.prepend="{ colspan }">
            <tr data-id="prepend-row"><td :colspan="colspan">Prepended content</td></tr>
          </template>`,
        },
      });

      const prependRow = wrapper.find('[data-id=prepend-row]');
      expect(prependRow.exists()).toBeTruthy();
      expect(prependRow.text()).toBe('Prepended content');
    });

    it('should render body.append slot', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: data.slice(0, 3),
        },
        slots: {
          'body.append': `<template #body.append="{ colspan }">
            <tr data-id="append-row"><td :colspan="colspan">Appended content</td></tr>
          </template>`,
        },
      });

      const appendRow = wrapper.find('[data-id=append-row]');
      expect(appendRow.exists()).toBeTruthy();
      expect(appendRow.text()).toBe('Appended content');
    });

    it('should render no-data slot when table is empty', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: [],
        },
        slots: {
          'no-data': '<div data-id="custom-no-data">Custom empty state</div>',
        },
      });

      const customNoData = wrapper.find('[data-id=custom-no-data]');
      expect(customNoData.exists()).toBeTruthy();
      expect(customNoData.text()).toBe('Custom empty state');
    });

    it('should render empty state with custom label and description', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          empty: {
            description: 'Try adjusting your filters',
            label: 'No results found',
          },
          rowAttr: 'id',
          rows: [],
        },
      });

      const emptyLabel = wrapper.find('p[data-id="empty-label"]');
      const emptyDescription = wrapper.find('p[data-id="empty-description"]');

      expect(emptyLabel.exists()).toBeTruthy();
      expect(emptyLabel.text()).toBe('No results found');
      expect(emptyDescription.exists()).toBeTruthy();
      expect(emptyDescription.text()).toBe('Try adjusting your filters');
    });

    it('should render empty-description slot', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          empty: { label: 'No data' },
          rowAttr: 'id',
          rows: [],
        },
        slots: {
          'empty-description': '<span data-id="custom-description">Custom description content</span>',
        },
      });

      const customDescription = wrapper.find('[data-id=custom-description]');
      expect(customDescription.exists()).toBeTruthy();
      expect(customDescription.text()).toBe('Custom description content');
    });

    it('should render tfoot slot', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: data.slice(0, 3),
        },
        slots: {
          tfoot: '<tr data-id="custom-tfoot"><td>Footer content</td></tr>',
        },
      });

      const customTfoot = wrapper.find('tfoot [data-id=custom-tfoot]');
      expect(customTfoot.exists()).toBeTruthy();
      expect(customTfoot.text()).toBe('Footer content');
    });

    it('should give tfoot cells the body cell padding and density, and skip tfoot without the slot', async () => {
      wrapper = createWrapper({
        props: { cols: columns, rowAttr: 'id', rows: data.slice(0, 3) },
        slots: { tfoot: '<tr><td>Total</td></tr>' },
      });
      const tfoot = (): string[] => wrapper.find('tfoot').classes();

      expect(tfoot()).toEqual(expect.arrayContaining(['[:where(&>tr>*)]:px-4', '[:where(&>tr>*)]:py-1', '[:where(&>tr>*)]:h-11', 'tabular-nums']));
      await wrapper.setProps({ dense: true });
      expect(tfoot()).toContain('[:where(&>tr>*)]:h-9');
      expect(tfoot()).not.toContain('[:where(&>tr>*)]:h-11');
      wrapper.unmount();

      wrapper = createWrapper({ props: { cols: columns, rowAttr: 'id', rows: data.slice(0, 3) } });
      expect(wrapper.find('tfoot').exists()).toBe(false);
    });

    const wrapperRows = (): (string | null)[] =>
      Array.from(wrapper.find('[data-id=table-wrapper]').element.children, child => child.getAttribute('data-id'));

    it('should render the toolbar and status slots inside the table surface, above the table', () => {
      wrapper = createWrapper({
        props: { cols: columns, outlined: true, rowAttr: 'id', rows: data.slice(0, 3) },
        slots: {
          status: '<p data-id="custom-status">Failed to refresh</p>',
          toolbar: '<input data-id="custom-search">',
        },
      });

      expect(wrapperRows().slice(0, 3)).toEqual(['table-toolbar', 'table-status', 'table-scroller']);
      expect(wrapper.find('[data-id=table-toolbar] [data-id=custom-search]').exists()).toBe(true);
      expect(wrapper.find('[data-id=table-status] [data-id=custom-status]').text()).toBe('Failed to refresh');
    });

    it('should render the status row on its own, without a toolbar', () => {
      wrapper = createWrapper({
        props: { cols: columns, rowAttr: 'id', rows: data.slice(0, 3) },
        slots: { status: '<p>Failed to refresh</p>' },
      });

      expect(wrapperRows().slice(0, 2)).toEqual(['table-status', 'table-scroller']);
    });

    it('should leave out an empty toolbar and keep an empty status row as a hidden live region', async () => {
      const shown = ref<boolean>(false);
      wrapper = createWrapper({
        props: { cols: columns, rowAttr: 'id', rows: data.slice(0, 3) },
        slots: {
          status: () => (get(shown) ? h('p', 'Failed to refresh') : null),
          toolbar: () => (get(shown) ? h('input') : null),
        },
      });
      const status = (): DOMWrapper<Element> => wrapper.find('[data-id=table-status]');

      expect(wrapperRows().slice(0, 2)).toEqual(['table-status', 'table-scroller']);
      expect(status().attributes()).toMatchObject({ 'aria-live': 'polite', 'hidden': '' });

      set(shown, true);
      await nextTick();
      expect(wrapperRows().slice(0, 3)).toEqual(['table-toolbar', 'table-status', 'table-scroller']);
      expect(status().attributes('hidden')).toBeUndefined();

      wrapper.unmount();
      wrapper = createWrapper({ props: { cols: columns, rowAttr: 'id', rows: data.slice(0, 3) } });
      expect(wrapperRows()[0]).toBe('table-scroller');
    });
  });

  describe('visual props', () => {
    it('should apply striped class to tbody', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: data,
          striped: true,
        },
      });

      // at zero specificity, so selected, hovered, expanded and group rows keep their own background
      const stripes = wrapper.find('tbody').classes().filter(name => name.includes('data-stripe'));
      expect(stripes).toHaveLength(2);
      expect(stripes.every(name => name.includes('[:where(&>tr[data-stripe])]'))).toBe(true);
    });

    it('should mark every second item for the stripe, whatever rows an open panel adds', async () => {
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'expanded': [],
          'onUpdate:expanded': async (expanded: User[] | undefined) => wrapper.setProps({ expanded }),
          'rowAttr': 'id',
          'rows': data,
          'singleExpand': true,
          'striped': true,
        },
        slots: { 'expanded-item': '<div data-id="expanded-content" />' },
      });

      const stripedIds = (): (string | undefined)[] =>
        wrapper.findAll('tbody tr[data-id=row]').map(row => row.attributes('data-stripe'));
      const before = stripedIds();

      await wrapper.find('tbody tr[data-id=row] button[data-id=expand-button]').trigger('click');

      expect(wrapper.find('[data-id=row-expanded]').exists()).toBe(true);
      expect(before[0]).toBeUndefined();
      expect(before[1]).toBe('');
      expect(stripedIds()).toEqual(before);
    });

    /** A table whose every row has a follow-up row naming the row's id. */
    function appendWrapper(props: Record<string, unknown> = {}) {
      return createWrapper({
        props: { cols: columns, rowAttr: 'id', rows: data, ...props },
        slots: { 'row-append': '<template #row-append="{ row }"><span data-id="note">note {{ row.id }}</span></template>' },
      });
    }

    it('should render a follow-up row after every row', () => {
      wrapper = appendWrapper();

      const rows = wrapper.findAll('tbody > tr');
      const dataRows = wrapper.findAll('tbody tr[data-id=row]');
      const appendRows = wrapper.findAll('tbody tr[data-id=row-append]');

      expect(appendRows).toHaveLength(dataRows.length);
      expect(rows[0]?.attributes('data-id')).toBe('row');
      expect(rows[1]?.attributes('data-id')).toBe('row-append');
      expect(appendRows[0]?.find('[data-id=note]').text()).toBe(`note ${data[0]?.id}`);
    });

    it('should span a follow-up row across the row without the divider above it', () => {
      wrapper = appendWrapper();

      const append = wrapper.find('tbody tr[data-id=row-append]');
      const headerCells = wrapper.findAll('thead tr:first-child th').length;
      expect(append.classes()).toContain('border-t-0!');
      expect(append.find('td').attributes('colspan')).toBe(String(headerCells));
    });

    it('should give a follow-up row its row stripe and selected shade', () => {
      wrapper = appendWrapper({ 'modelValue': [data[1]?.id], 'onUpdate:modelValue': () => {}, 'striped': true });

      const dataRows = wrapper.findAll('tbody tr[data-id=row]');
      const appendRows = wrapper.findAll('tbody tr[data-id=row-append]');

      expect(appendRows[1]?.attributes('data-stripe')).toBe(dataRows[1]?.attributes('data-stripe'));
      expect(appendRows[1]?.classes()).toContain('bg-rui-primary-soft');
    });

    it('should put a follow-up row before an open expanded panel', async () => {
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'expanded': [],
          'onUpdate:expanded': async (expanded: User[] | undefined) => wrapper.setProps({ expanded }),
          'rowAttr': 'id',
          'rows': data,
          'singleExpand': true,
        },
        slots: {
          'expanded-item': '<div data-id="expanded-content" />',
          'row-append': '<span data-id="note">note</span>',
        },
      });

      await wrapper.find('tbody tr[data-id=row] button[data-id=expand-button]').trigger('click');

      const ids = wrapper.findAll('tbody > tr').slice(0, 3).map(row => row.attributes('data-id'));
      expect(ids).toEqual(['row', 'row-append', 'row-expanded']);
    });

    it('should apply rounded variants to wrapper', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          rounded: 'sm',
          rowAttr: 'id',
          rows: data,
        },
      });

      const wrapperEl = wrapper.find('div[data-id="table-wrapper"]');
      expect(wrapperEl.classes()).toContain('rounded-rui-sm');
    });

    it('should apply rounded lg variant to wrapper', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          rounded: 'lg',
          rowAttr: 'id',
          rows: data,
        },
      });

      const wrapperEl = wrapper.find('div[data-id="table-wrapper"]');
      expect(wrapperEl.classes()).toContain('rounded-rui-lg');
    });

    it('should apply itemClass as string to rows', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          itemClass: 'custom-row-class',
          rowAttr: 'id',
          rows: data.slice(0, 3),
        },
      });

      const rows = wrapper.findAll('tbody tr:not([data-id="row-expanded"]):not([data-id="row-empty"])');
      rows.forEach((row) => {
        expect(row.classes()).toContain('custom-row-class');
      });
    });

    it('should apply itemClass as function to rows', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          itemClass: (item: User) => `row-${item.id}`,
          rowAttr: 'id',
          rows: data.slice(0, 3),
        },
      });

      const firstRow = wrapper.find('tbody tr:first-child');
      expect(firstRow.classes()).toContain('row-1');

      const secondRow = wrapper.find('tbody tr:nth-child(2)');
      expect(secondRow.classes()).toContain('row-2');
    });

    it('should pass disablePerPage prop to pagination component', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          disablePerPage: true,
          pagination: { limit: 10, page: 1, total: 50 },
          rowAttr: 'id',
          rows: data,
        },
      });

      const paginator = wrapper.findComponent(RuiTablePagination);
      expect(paginator.props('disablePerPage')).toBe(true);
    });
  });

  describe('loading state', () => {
    it('should show loading spinner when loading with no data', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          loading: true,
          rowAttr: 'id',
          rows: [],
        },
      });

      const loader = wrapper.find('td[data-id="tbody-loader"]');
      expect(loader.exists()).toBeTruthy();

      // The loader reserves the same height as the empty state, so a table does not resize as it swaps between them
      const content = loader.find('[data-id="table-loading"]');
      expect(content.classes()).toContain('min-h-56');
      expect(content.classes()).not.toContain('py-6');

      // one loader at a time: no header bar over an empty table
      expect(wrapper.find('[data-id="thead-loader"]').exists()).toBe(false);
    });

    it('should show progress bar when loading with data', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          loading: true,
          rowAttr: 'id',
          rows: data.slice(0, 5),
        },
      });

      const rows = wrapper.findAll('tbody tr:not([data-id="row-empty"])');
      expect(rows.length).toBeGreaterThan(0);

      const circularLoader = wrapper.find('td[data-id="tbody-loader"]');
      expect(circularLoader.exists()).toBeFalsy();

      const progressBar = wrapper.findComponent({ name: 'RuiProgress' });
      expect(progressBar.exists()).toBeTruthy();
    });

    it('should not show loading elements when not loading', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          loading: false,
          rowAttr: 'id',
          rows: data.slice(0, 5),
        },
      });

      const circularLoader = wrapper.find('td[data-id="tbody-loader"]');
      expect(circularLoader.exists()).toBeFalsy();
    });
  });

  describe('array group keys', () => {
    it('should support array of group keys', async () => {
      const groupableData: User[] = [ // two fields either of which could group
        { email: 'a@test.com', id: 1, name: 'Alice', title: 'Developer' },
        { email: 'b@test.com', id: 2, name: 'Bob', title: 'Developer' },
        { email: 'c@test.com', id: 3, name: 'Charlie', title: 'Manager' },
      ];

      wrapper = createWrapper({
        props: {
          collapsed: [],
          cols: columns,
          group: ['title'], // Array form of group
          rowAttr: 'id',
          rows: groupableData,
        },
      });

      // Group headers should be rendered
      const groupHeaders = wrapper.findAll('tr[data-id="row-group"]');
      expect(groupHeaders.length).toBeGreaterThan(0);
    });
  });

  describe('row deselection on data change', () => {
    it('should deselect rows that are no longer visible when multiPageSelect is false', async () => {
      const testData: User[] = [
        { email: 'a@test.com', id: 1, name: 'Alice', title: 'Developer' },
        { email: 'b@test.com', id: 2, name: 'Bob', title: 'Designer' },
        { email: 'c@test.com', id: 3, name: 'Charlie', title: 'Manager' },
      ];

      wrapper = createWrapper({
        props: {
          'cols': columns,
          'modelValue': [1, 2, 3],
          'multiPageSelect': false,
          'onUpdate:modelValue': (e: any) => wrapper.setProps({ modelValue: e }),
          'rowAttr': 'id',
          'rows': testData,
        },
      });

      expect(wrapper.props().modelValue).toHaveLength(3);

      // Change data to only have 1 row
      await wrapper.setProps({
        rows: [testData[0]!],
      });

      // Selection should be reduced to only visible rows
      expect(wrapper.props().modelValue).toHaveLength(1);
      expect(wrapper.props().modelValue).toContain(1);
    });
  });

  describe('dense mode', () => {
    it('should apply dense styling to table', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          dense: true,
          rowAttr: 'id',
          rows: data.slice(0, 3),
        },
      });

      const td = wrapper.find('tbody td');
      expect(td.classes()).toContain('[:where(&)]:py-1');
      expect(td.classes()).toContain('[:where(&)]:h-9');
      expect(td.classes()).not.toContain('[:where(&)]:h-11');
    });

    it('should not apply dense styling when dense is false', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          dense: false,
          rowAttr: 'id',
          rows: data.slice(0, 3),
        },
      });

      const td = wrapper.find('tbody td');
      // both densities pad by 4px; the height floor sets the row
      expect(td.classes()).toContain('[:where(&)]:py-1');
      expect(td.classes()).toContain('[:where(&)]:h-11');
      expect(td.classes()).not.toContain('[:where(&)]:h-9');
    });

    it('should keep cell padding and height at zero specificity so a column cellClass wins', () => {
      const withCellClass: TableColumn<User>[] = columns.map(column => ({ ...column, cellClass: 'py-0', class: 'py-0' }));
      wrapper = createWrapper({
        props: {
          cols: withCellClass,
          rowAttr: 'id',
          rows: data.slice(0, 3),
        },
      });

      // a plain `py-3` would outrank a consumer's `py-0` by stylesheet order alone
      const layoutRule = /^(?:\[:where\(&\)\]:)?(?:p|px|py|h)-/;
      for (const cell of [wrapper.find('tbody td'), wrapper.find('thead th')]) {
        const ownRules = cell.classes().filter(name => layoutRule.test(name) && name !== 'py-0');
        expect(ownRules.length).toBeGreaterThan(0);
        expect(ownRules.every(name => name.startsWith('[:where(&)]:'))).toBe(true);
        expect(cell.classes()).toContain('py-0');
      }
    });

    it('should not put a height floor on stacked mobile cells', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          mobile: true,
          rowAttr: 'id',
          rows: data.slice(0, 3),
        },
      });

      const td = wrapper.find('tbody td:not([data-id=mobile-card-header])');
      expect(td.classes()).toContain('block');
      expect(td.classes().some(c => c.startsWith('[:where(&)]:h-'))).toBe(false);
    });
  });

  describe('outlined mode', () => {
    it('should apply outlined styling to wrapper', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          outlined: true,
          rowAttr: 'id',
          rows: data.slice(0, 3),
        },
      });

      expectWrapperToHaveClass(wrapper, 'div[data-id="table-wrapper"]', /\bborder\b/);
    });
  });

  describe('events', () => {
    it('should emit update:sort when clicking sortable column button', async () => {
      const onUpdateSort = vi.fn();
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'onUpdate:sort': onUpdateSort,
          'rowAttr': 'id',
          'rows': data,
          'sort': { column: undefined, direction: 'asc' },
        },
      });

      const sortableButton = wrapper.find('thead th[data-id="column-sortable"] button');
      await sortableButton.trigger('click');

      expect(onUpdateSort).toHaveBeenCalled();
    });

    it('should emit update:options when sort changes', async () => {
      const onUpdateOptions = vi.fn();
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'onUpdate:options': onUpdateOptions,
          'rowAttr': 'id',
          'rows': data,
          'sort': { column: undefined, direction: 'asc' },
        },
      });

      const sortableButton = wrapper.find('thead th[data-id="column-sortable"] button');
      await sortableButton.trigger('click');

      expect(onUpdateOptions).toHaveBeenCalledWith(
        expect.objectContaining({
          sort: expect.any(Object),
        }),
      );
    });

    it('should emit update:options when pagination changes', async () => {
      const onUpdateOptions = vi.fn();
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'onUpdate:options': onUpdateOptions,
          'onUpdate:pagination': (e: any) => wrapper.setProps({ pagination: e }),
          'pagination': { limit: 10, page: 1, total: 50 },
          'rowAttr': 'id',
          'rows': data,
        },
      });

      const paginator = wrapper.findComponent(RuiTablePagination);
      const menuSelects = paginator.findAllComponents({ name: 'RuiMenuSelect' });
      const limits = menuSelects[0];
      limits?.vm.$emit('update:modelValue', 5);

      await nextTick();

      expect(onUpdateOptions).toHaveBeenCalled();
    });
  });

  describe('itemsPerPage without pagination prop', () => {
    it('should use itemsPerPage for default pagination limit', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          itemsPerPage: 5,
          rowAttr: 'id',
          rows: data,
        },
      });

      const rows = wrapper.findAll('tbody tr:not([data-id="row-expanded"]):not([data-id="row-empty"])');
      expect(rows).toHaveLength(5);
    });
  });

  describe('column features', () => {
    it('should apply colspan and rowspan to cells', async () => {
      const columnsWithSpan: TableColumn<User>[] = [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Name', colspan: 2 },
        { key: 'title', label: 'Title', rowspan: 2 },
      ];

      wrapper = createWrapper({
        props: {
          cols: columnsWithSpan,
          rowAttr: 'id',
          rows: data.slice(0, 3),
        },
      });

      // Check that colspan is applied
      const nameCell = wrapper.find('tbody tr:first-child td:nth-child(2)');
      expect(nameCell.attributes('colspan')).toBe('2');

      // Check that rowspan is applied
      const titleCell = wrapper.find('tbody tr:first-child td:nth-child(3)');
      expect(titleCell.attributes('rowspan')).toBe('2');
    });

    it('should apply center alignment to columns', async () => {
      const columnsWithCenter: TableColumn<User>[] = [
        { key: 'id', label: 'ID', align: 'center' },
        { key: 'name', label: 'Name' },
      ];

      wrapper = createWrapper({
        props: {
          cols: columnsWithCenter,
          rowAttr: 'id',
          rows: data.slice(0, 3),
        },
      });

      const idCell = wrapper.find('tbody tr:first-child td:first-child');
      expect(idCell.classes().some(c => c.includes('text-center'))).toBeTruthy();
    });

    it('should not render sort button for non-sortable columns', async () => {
      const columnsWithNonSortable: TableColumn<User>[] = [
        { key: 'id', label: 'ID', sortable: false },
        { key: 'name', label: 'Name', sortable: true },
      ];

      wrapper = createWrapper({
        props: {
          cols: columnsWithNonSortable,
          rowAttr: 'id',
          rows: data.slice(0, 3),
          sort: { column: undefined, direction: 'asc' },
        },
      });

      // First column (ID) should not be sortable
      const idHeader = wrapper.find('thead th:first-child');
      expect(idHeader.attributes('data-id')).not.toBe('column-sortable');

      // Second column (Name) should be sortable
      const nameHeader = wrapper.find('thead th:nth-child(2)');
      expect(nameHeader.attributes('data-id')).toBe('column-sortable');
    });

    it('should apply cellClass to cells', async () => {
      const columnsWithCellClass: TableColumn<User>[] = [
        { key: 'id', label: 'ID', cellClass: 'custom-cell-class' },
        { key: 'name', label: 'Name' },
      ];

      wrapper = createWrapper({
        props: {
          cols: columnsWithCellClass,
          rowAttr: 'id',
          rows: data.slice(0, 3),
        },
      });

      const idCell = wrapper.find('tbody tr:first-child td:first-child');
      expect(idCell.classes()).toContain('custom-cell-class');
    });
  });

  describe('columnAttr prop', () => {
    it('should use custom columnAttr for header display', async () => {
      const columnsWithCustomAttr: (TableColumn<User> & { customTitle: string })[] = [
        { key: 'id', label: 'ID Label', customTitle: 'Custom ID' },
        { key: 'name', label: 'Name Label', customTitle: 'Custom Name' },
      ];

      wrapper = createWrapper({
        props: {
          columnAttr: 'customTitle',
          cols: columnsWithCustomAttr,
          rowAttr: 'id',
          rows: data.slice(0, 3),
        },
      });

      const headers = wrapper.findAll('thead th span[data-id="column-text"]');
      expect(headers[0]?.text()).toBe('Custom ID');
      expect(headers[1]?.text()).toBe('Custom Name');
    });
  });

  describe('pagination clears expanded rows', () => {
    it('should clear expanded rows when pagination emits update', async () => {
      const onUpdateExpanded = vi.fn();
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'expanded': [data[0]!],
          'onUpdate:expanded': onUpdateExpanded,
          'onUpdate:pagination': (e: any) => wrapper.setProps({ pagination: e }),
          'pagination': { limit: 10, page: 1, total: 50 },
          'rowAttr': 'id',
          'rows': data,
        },
        slots: {
          'expanded-item': {
            template: '<div>Expanded</div>',
          },
        },
      });

      // Trigger pagination update through the component
      const paginator = wrapper.findComponent(RuiTablePagination);
      paginator.vm.$emit('update:modelValue', { limit: 10, page: 2, total: 50 });

      await nextTick();

      // Should emit update:expanded with empty array
      expect(onUpdateExpanded).toHaveBeenCalledWith([]);
    });
  });

  describe('selected row styling', () => {
    it('should apply selected class to selected rows', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          modelValue: [1],
          rowAttr: 'id',
          rows: data.slice(0, 5),
        },
      });

      const firstRow = wrapper.find('tbody tr:first-child');
      expect(firstRow.classes()).toContain('bg-rui-primary-soft');

      const secondRow = wrapper.find('tbody tr:nth-child(2)');
      expect(secondRow.classes()).not.toContain('bg-rui-primary-soft');
    });
  });

  describe('empty table without rows', () => {
    it('should not show pagination controls when there are no rows and no pagination', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          hidePagination: true,
          rowAttr: 'id',
          rows: [],
        },
      });

      const paginators = wrapper.findAllComponents(RuiTablePagination);
      expect(paginators).toHaveLength(0);
    });

    it('should show empty state when rows array is empty', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          empty: { label: 'No data available' },
          rowAttr: 'id',
          rows: [],
        },
      });

      const emptyRow = wrapper.find('tr[data-id="row-empty"]');
      expect(emptyRow.exists()).toBeTruthy();

      const emptyLabel = wrapper.find('p[data-id="empty-label"]');
      expect(emptyLabel.text()).toBe('No data available');
    });
  });

  describe('sort clears selection when multiPageSelect is false', () => {
    it('should clear selection when sort changes', async () => {
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'modelValue': [1, 2, 3],
          'multiPageSelect': false,
          'onUpdate:modelValue': (e: any) => wrapper.setProps({ modelValue: e }),
          'onUpdate:sort': (e: any) => wrapper.setProps({ sort: e }),
          'rowAttr': 'id',
          'rows': data.slice(0, 10),
          'sort': { column: undefined, direction: 'asc' },
        },
      });

      expect(wrapper.props().modelValue).toHaveLength(3);

      // Click sort button
      const sortButton = wrapper.find('thead th[data-id="column-sortable"] button');
      await sortButton.trigger('click');

      // Selection should be cleared
      expect(wrapper.props().modelValue).toHaveLength(0);
    });
  });

  describe('readonly and DeepReadonly rows', () => {
    const readonlyData: readonly User[] = Object.freeze([
      { id: 1, name: 'Alice', title: 'Engineer', email: 'alice@example.com' },
      { id: 2, name: 'Bob', title: 'Designer', email: 'bob@example.com' },
      { id: 3, name: 'Charlie', title: 'Manager', email: 'charlie@example.com' },
    ]) as readonly User[];

    it('should render with readonly rows', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: readonlyData,
        },
      });

      expect(wrapper.find('table tbody').exists()).toBeTruthy();
      expect(wrapper.findAll('table tbody tr')).toHaveLength(3);
    });

    it('should render with DeepReadonly rows', () => {
      const deepReadonlyData: DeepReadonly<User[]> = readonlyData as DeepReadonly<User[]>;

      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: deepReadonlyData,
        },
      });

      expect(wrapper.find('table tbody').exists()).toBeTruthy();
      expect(wrapper.findAll('table tbody tr')).toHaveLength(3);
    });

    it('should support sorting with readonly rows', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: readonlyData,
          sort: { column: 'name', direction: 'asc' },
        },
      });

      const firstRowCells = wrapper.findAll('table tbody tr:first-child td');
      expect(firstRowCells[1]?.text()).toBe('Alice');
    });

    it('should support search with readonly rows', async () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: readonlyData,
          search: 'Bob',
        },
      });

      const rows = wrapper.findAll('table tbody tr');
      expect(rows).toHaveLength(1);
      expect(rows[0]?.text()).toContain('Bob');
    });

    it('should support selection with readonly rows', async () => {
      wrapper = createWrapper({
        props: {
          'cols': columns,
          'modelValue': [],
          'onUpdate:modelValue': (e: any) => wrapper.setProps({ modelValue: e }),
          'rowAttr': 'id',
          'rows': readonlyData,
        },
      });

      const checkboxes = wrapper.findAll('table tbody tr input[type="checkbox"]');
      expect(checkboxes.length).toBeGreaterThan(0);
      await checkboxes[0]?.setValue(true);
      expect(wrapper.props().modelValue).toHaveLength(1);
    });

    it('should support disabledRows with readonly arrays', () => {
      const disabledRows: readonly User[] = [readonlyData[0]!] as readonly User[];

      wrapper = createWrapper({
        props: {
          cols: columns,
          disabledRows,
          modelValue: [1],
          rowAttr: 'id',
          rows: readonlyData,
        },
      });

      expect(wrapper.find('table tbody').exists()).toBeTruthy();
    });
  });

  describe('mobile stacked layout', () => {
    it('should keep the default table layout when neither mobile prop is set', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          rowAttr: 'id',
          rows: data,
        },
      });

      expect(wrapper.find('table thead').exists()).toBeTruthy();
      expect(wrapper.find('[data-id=cell-label]').exists()).toBeFalsy();
    });

    it('should hide the header and render inline cell labels when mobile is forced on', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          mobile: true,
          rowAttr: 'id',
          rows: data,
        },
      });

      expect(wrapper.find('table thead').exists()).toBeFalsy();

      const labels = wrapper.findAll('[data-id=cell-label]');
      expect(labels.length).toBeGreaterThan(0);
      expect(labels.map(label => label.text())).toContain('Full name');
    });

    it('should drop columns flagged mobileHidden in the stacked layout', () => {
      const cols: TableColumn<User>[] = [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Full name' },
        { key: 'email', label: 'Email address', mobileHidden: true },
      ];

      wrapper = createWrapper({
        props: {
          cols,
          mobile: true,
          rowAttr: 'id',
          rows: data,
        },
      });

      const labels = wrapper.findAll('[data-id=cell-label]').map(label => label.text());
      expect(labels).toContain('Full name');
      expect(labels).not.toContain('Email address');
    });

    it('should pin columns flagged mobileHeader to the card header in the stacked layout', () => {
      const cols: TableColumn<User>[] = [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Full name' },
        { key: 'action', mobileHeader: true },
      ];

      wrapper = createWrapper({
        props: {
          cols,
          mobile: true,
          rowAttr: 'id',
          rows: data,
        },
        slots: {
          'item.action': '<span data-id="row-action">action</span>',
        },
      });

      const header = wrapper.find('[data-id=mobile-card-header]');
      expect(header.exists()).toBeTruthy();
      // The action lives in the header, not as a stacked label/value body row.
      expect(header.find('[data-id=row-action]').exists()).toBeTruthy();
    });

    it('should not render a card header when there is nothing to pin', () => {
      const cols: TableColumn<User>[] = [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Full name' },
      ];

      wrapper = createWrapper({
        props: {
          cols,
          mobile: true,
          rowAttr: 'id',
          rows: data,
        },
      });

      expect(wrapper.find('[data-id=mobile-card-header]').exists()).toBeFalsy();
    });

    it('should expose a mobile sort control only when sorting is enabled', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          mobile: true,
          rowAttr: 'id',
          rows: data,
        },
      });

      // No `sort` model provided → no mobile sort control.
      expect(wrapper.find('[data-id=table-mobile-sort]').exists()).toBeFalsy();
    });

    it('should render the mobile sort activator reflecting the active column', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          mobile: true,
          rowAttr: 'id',
          rows: data,
          sort: { column: 'name', direction: 'asc' },
        },
      });

      const activator = wrapper.find('[data-id=table-mobile-sort-activator]');
      expect(activator.exists()).toBeTruthy();
      // Active single-column sort surfaces the column label on the activator.
      expect(activator.text()).toContain('Full name');
    });

    it('should auto-switch to the stacked layout below mobileBreakpoint, which an absent Boolean `mobile` prop used to prevent', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          mobileBreakpoint: 5000, // jsdom renders at ~1024px, so this is always below the breakpoint
          rowAttr: 'id',
          rows: data,
        },
      });

      expect(wrapper.find('table thead').exists()).toBeFalsy();
      expect(wrapper.find('[data-id=cell-label]').exists()).toBeTruthy();
    });

    it('should stay a normal table when the width is above mobileBreakpoint', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          mobileBreakpoint: 1,
          rowAttr: 'id',
          rows: data,
        },
      });

      expect(wrapper.find('table thead').exists()).toBeTruthy();
    });

    it('should not render a card header for a mobileHeader column with neither a slot nor a row value', () => {
      const cols: TableColumn<User>[] = [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Full name' },
        { key: 'action', mobileHeader: true },
      ];

      wrapper = createWrapper({
        props: {
          cols,
          mobile: true,
          rowAttr: 'id',
          rows: data,
        },
      });

      expect(wrapper.find('[data-id=mobile-card-header]').exists()).toBeFalsy();
    });

    it('should fall back to the global mobileBreakpoint default, overridable per table', () => {
      const globalDefaults = createTableDefaults({ limits: [5, 10], mobileBreakpoint: 5000 });

      // No per-table breakpoint → inherits the global 5000 → stacked cards.
      const globalWrapper = createWrapper({
        props: { cols: columns, rowAttr: 'id', rows: data },
        global: { provide: { [TableSymbol.valueOf()]: globalDefaults } },
      });
      expect(globalWrapper.find('table thead').exists()).toBeFalsy();
      globalWrapper.unmount();

      // Per-table breakpoint overrides the global → normal table.
      const overrideWrapper = createWrapper({
        props: { cols: columns, mobileBreakpoint: 1, rowAttr: 'id', rows: data },
        global: { provide: { [TableSymbol.valueOf()]: globalDefaults } },
      });
      expect(overrideWrapper.find('table thead').exists()).toBeTruthy();
    });

    it('should keep only the outermost table toolbar sticky when tables are nested', () => {
      const cols: TableColumn<User>[] = [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Full name', sortable: true },
      ];

      wrapper = createWrapper({
        props: {
          cols,
          mobile: true,
          stickyHeader: true,
          expanded: data.slice(0, 1),
          pagination: { limit: 5, page: 1, total: data.length },
          rowAttr: 'id',
          rows: data,
          sort: [],
        },
        slots: {
          'expanded-item': () => h(RuiDataTable<User>, {
            cols,
            mobile: true,
            stickyHeader: true,
            pagination: { limit: 5, page: 1, total: data.length },
            rowAttr: 'id',
            rows: data,
            sort: [],
          }),
        },
      });

      const toolbars = wrapper.findAll('[data-id=table-mobile-toolbar-sticky]');
      expect(toolbars).toHaveLength(2);

      // The nested toolbar (inside the expanded row) does not pin.
      const nested = wrapper.find('[data-id=row-expanded] [data-id=table-mobile-toolbar-sticky]');
      expect(nested.classes()).toContain('contents');
      expect(nested.classes()).not.toContain('sticky');

      // The outermost toolbar pins.
      const outer = toolbars.find(toolbar => !toolbar.element.closest('[data-id=row-expanded]'));
      assert(outer);
      expect(outer.classes()).toContain('sticky');
    });

    it('should render a custom item slot for a body column in the stacked layout', () => {
      const cols: TableColumn<User>[] = [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Full name' },
      ];

      wrapper = createWrapper({
        props: {
          cols,
          mobile: true,
          rowAttr: 'id',
          rows: data,
        },
        slots: {
          'item.name': '<span data-id="custom-name">custom cell</span>',
        },
      });

      // The custom cell slot renders once per rendered card.
      const rowCount = wrapper.findAll('[data-id=row]').length;
      const custom = wrapper.findAll('[data-id=custom-name]');
      expect(rowCount).toBeGreaterThan(0);
      expect(custom).toHaveLength(rowCount);
      expect(custom[0]?.text()).toBe('custom cell');

      // It is a body cell, not the pinned header (nothing to pin here).
      expect(wrapper.find('[data-id=mobile-card-header]').exists()).toBeFalsy();

      // The column keeps its inline label alongside the custom content.
      const labels = wrapper.findAll('[data-id=cell-label]').map(label => label.text());
      expect(labels).toContain('Full name');
    });

    it('should route a mobileHeader column custom slot to the header, not the body', () => {
      const cols: TableColumn<User>[] = [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Full name' },
        { key: 'action', mobileHeader: true },
      ];

      wrapper = createWrapper({
        props: {
          cols,
          mobile: true,
          rowAttr: 'id',
          rows: data,
        },
        slots: {
          'item.action': '<span data-id="row-action">action</span>',
        },
      });

      const firstCard = wrapper.findAll('[data-id=row]')[0];
      assert(firstCard);
      const header = firstCard.find('[data-id=mobile-card-header]');
      expect(header.exists()).toBeTruthy();
      // The slot content lives in the header, not among the stacked body cells.
      expect(header.find('[data-id=row-action]').exists()).toBeTruthy();
      const bodyCells = firstCard.findAll('td:not([data-id=mobile-card-header]) [data-id=row-action]');
      expect(bodyCells).toHaveLength(0);
    });
  });

  describe('mobile pagination', () => {
    it('should drop the first/last jump buttons in mobile mode', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          mobile: true,
          pagination: { limit: 5, page: 1, total: 50 },
          rowAttr: 'id',
          rows: data,
        },
      });

      expect(wrapper.find('[data-id=table-pagination-first]').exists()).toBeFalsy();
      expect(wrapper.find('[data-id=table-pagination-last]').exists()).toBeFalsy();
      // Prev/next remain available.
      expect(wrapper.find('[data-id=table-pagination-prev]').exists()).toBeTruthy();
      expect(wrapper.find('[data-id=table-pagination-next]').exists()).toBeTruthy();
    });

    it('should keep the first/last jump buttons in the default layout', () => {
      wrapper = createWrapper({
        props: {
          cols: columns,
          pagination: { limit: 5, page: 1, total: 50 },
          rowAttr: 'id',
          rows: data,
        },
      });

      expect(wrapper.find('[data-id=table-pagination-first]').exists()).toBeTruthy();
      expect(wrapper.find('[data-id=table-pagination-last]').exists()).toBeTruthy();
    });
  });
});
