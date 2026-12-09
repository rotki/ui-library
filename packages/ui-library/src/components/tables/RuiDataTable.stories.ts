import type { ComponentPropsAndSlots, Decorator } from '@storybook/vue3-vite';
import type { TableColumn } from '@/components/tables/RuiTableHead.vue';
import { objectOmit } from '@vueuse/shared';
import { expect } from 'storybook/test';
import { computed, ref } from 'vue';
import RuiAlert from '@/components/alerts/RuiAlert.vue';
import RuiButton from '@/components/buttons/button/RuiButton.vue';
import RuiCard from '@/components/cards/RuiCard.vue';
import RuiTextField from '@/components/forms/text-field/RuiTextField.vue';
import RuiIcon from '@/components/icons/RuiIcon.vue';
import RuiDataTable from '@/components/tables/RuiDataTable.vue';
import preview from '~/.storybook/preview';

interface User {
  id: number;
  name: string;
  title: string;
  email: string;
  role: string;
  date: string;
}

type DataTableProps = ComponentPropsAndSlots<typeof RuiDataTable<User>>;

type DataTableMetaArgs = Required<
  Pick<
    DataTableProps,
    'columnAttr' | 'dense' | 'loading' | 'outlined' | 'rounded' | 'rowAttr' | 'rows' | 'striped'
  >
> &
Partial<Pick<DataTableProps, 'modelValue'>>;

function render(args: DataTableProps) {
  return {
    components: { RuiButton, RuiCard, RuiDataTable: RuiDataTable<User>, RuiIcon, RuiTextField },
    setup() {
      const modelValue = computed({
        get() {
          return args.modelValue;
        },
        set(val) {
          args.modelValue = val;
        },
      });
      const pagination = computed({
        get() {
          return args.pagination;
        },
        set(val) {
          args.pagination = val;
        },
      });
      const sort = computed({
        get() {
          return args.sort;
        },
        set(val) {
          args.sort = val;
        },
      });
      const search = computed({
        get() {
          return args.search;
        },
        set(val) {
          args.search = val;
        },
      });
      const expanded = computed({
        get() {
          return args.expanded;
        },
        set(val) {
          args.expanded = val;
        },
      });
      const group = computed({
        get() {
          return args.group;
        },
        set(val) {
          args.group = val;
        },
      });
      const collapsed = computed({
        get() {
          return args.collapsed;
        },
        set(val) {
          args.collapsed = val;
        },
      });

      return {
        args,
        collapsed,
        expanded,
        group,
        modelValue,
        objectOmit,
        pagination,
        search,
        sort,
      };
    },
    template: `
    <div class="flex flex-col space-y-4">
      <div class="flex items-center space-x-4">
        <RuiTextField
          v-if="search !== undefined"
          v-model="search"
          placeholder="Search"
          label="Search"
          label-placement="hidden"
          class="w-1/2 lg:w-2/5"
          color="primary"
          details="hidden"
        />
        <span v-if="modelValue">selected: {{ modelValue.length }}</span>
      </div>
      <RuiDataTable
        v-bind="
                objectOmit(args, [
                  'modelValue',
                  'pagination',
                  'sort',
                  'expanded',
                  'group',
                  'collapsed',
                ])
            "
        v-model="modelValue"
        v-model:pagination="pagination"
        v-model:sort="sort"
        :search="search"
        v-model:expanded="expanded"
        v-model:group="group"
        v-model:collapsed="collapsed"
        :row-attr="args.rowAttr"
        :rows="args.rows"
      >
        <template #item.action>
          <RuiButton icon variant="text" size="sm" aria-label="Row actions">
            <RuiIcon name="lu-ellipsis" color="primary" />
          </RuiButton>
        </template>
        <template v-if="args.expanded" #expanded-item>
          <RuiCard>
            <template #header> Expanded content</template>
            <RuiDataTable
              v-bind="
                    objectOmit(args, [
                      'modelValue',
                      'pagination',
                      'sort',
                      'expanded',
                      'group',
                      'collapsed',
                    ])
                  "
              :row-attr="args.rowAttr"
              :rows="args.rows"
            />
          </RuiCard>
        </template>
      </RuiDataTable>
    </div>`,
  };
}

const names: string[] = [
  'Alice',
  'Bob',
  'Carol',
  'Dave',
  'Eve',
  'Frank',
  'Grace',
  'Hank',
  'Ivy',
  'Jack',
];
const titles: string[] = [
  'Frontend Engineer',
  'Backend Engineer',
  'Designer',
  'QA Engineer',
  'DevOps Engineer',
  'Product Manager',
];
const roles: string[] = ['Member', 'Member', 'Admin'];

const data: User[] = Array.from({ length: 50 }, (_, i): User => {
  const name = names[i % names.length]!;
  return {
    date: `${((i % 28) + 1).toString().padStart(2, '0')}.${((i % 12) + 1).toString().padStart(2, '0')}.2024`,
    email: `${name.toLowerCase()}.${i + 1}@example.com`,
    id: i + 1,
    name,
    role: roles[i % roles.length]!,
    title: titles[i % titles.length]!,
  };
});

const columns: TableColumn<User>[] = [
  {
    key: 'id',
    label: 'ID',
  },
  {
    key: 'name',
    label: 'Full name',
    sortable: true,
  },
  {
    key: 'title',
    label: 'Job position',
    sortable: true,
  },
  {
    key: 'email',
    label: 'Email address',
    sortable: true,
  },
  {
    key: 'role',
    label: 'Role',
    sortable: true,
  },
  {
    key: 'action',
    mobileHeader: true,
  },
];

const meta = preview.meta<typeof RuiDataTable<User>, Decorator, DataTableMetaArgs>({
  args: {
    columnAttr: 'label',
    dense: false,
    loading: false,
    modelValue: undefined,
    outlined: false,
    rounded: 'md',
    rowAttr: 'id',
    rows: [],
    striped: false,
  },
  argTypes: {
    rounded: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
    },
  },
  component: RuiDataTable<User>,
  parameters: {
    docs: {
      controls: {
        exclude: [
          'default',
          'update:model-value',
          'update:pagination',
          'update:sort',
          'update:options',
          'update:expanded',
          'tfoot',
          'toolbar',
          'status',
          'no-data',
          'empty-description',
          // eslint-disable-next-line no-template-curly-in-string -- documents the dynamic slot name, it is not an interpolation
          '`header.${column.key.toString()}`',
          // eslint-disable-next-line no-template-curly-in-string -- documents the dynamic slot name, it is not an interpolation
          '`item.${column.key.toString()}`',
          'body.append',
          'item.expand',
          'group.header',
          'expanded-item',
        ],
      },
    },
  },
  render,
  tags: ['autodocs'],
  title: 'Data Display/Data Table',
});

export const Default = meta.story({
  args: {
    cols: columns,
    pagination: { limit: 10, page: 1, total: 50 },
    rows: data,
    sort: [{ column: 'name', direction: 'asc' }],
  },
  async play({ canvas, userEvent }) {
    await expect(canvas.getByRole('table')).toBeVisible();
    // The fixture cycles 10 names over 50 rows, so "Alice" matches several cells
    await expect(canvas.getAllByText('Alice')[0]).toBeVisible();
    const fullNameHeader = canvas.getByRole('columnheader', { name: /Full name/ });
    await userEvent.click(fullNameHeader);
  },
});

export const Dense = meta.story({
  args: {
    cols: columns,
    dense: true,
    pagination: { limit: 10, page: 1, total: 50 },
    rows: data,
  },
});

export const Selectable = meta.story({
  args: {
    cols: columns,
    modelValue: [],
    rows: data,
  },
});

export const Outlined = meta.story({
  args: {
    cols: columns,
    modelValue: [],
    outlined: true,
    pagination: { limit: 10, page: 1, total: 50 },
    rows: data,
  },
});

export const Striped = meta.story({
  args: {
    cols: columns,
    modelValue: [],
    pagination: { limit: 10, page: 1, total: 50 },
    rows: data,
    striped: true,
  },
});

export const SingleSort = meta.story({
  args: {
    cols: columns,
    modelValue: [],
    pagination: { limit: 10, page: 1, total: 50 },
    rows: data,
    sort: { column: 'name', direction: 'asc' },
  },
});

export const MultipleSort = meta.story({
  args: {
    cols: columns,
    modelValue: [],
    pagination: { limit: 10, page: 1, total: 50 },
    rows: data,
    sort: [
      { column: 'name', direction: 'asc' },
      { column: 'email', direction: 'asc' },
    ],
  },
});

export const LoadingWithData = meta.story({
  args: {
    cols: columns,
    loading: true,
    modelValue: [],
    outlined: true,
    pagination: { limit: 5, page: 1, total: 50 },
    rows: data,
    sort: [
      { column: 'name', direction: 'asc' },
      { column: 'email', direction: 'asc' },
    ],
  },
});

export const LoadingWithoutData = meta.story({
  args: {
    cols: columns,
    loading: true,
    modelValue: [],
    outlined: true,
    pagination: { limit: 5, page: 1, total: 0 },
    rows: [],
    sort: [
      { column: 'name', direction: 'asc' },
      { column: 'email', direction: 'asc' },
    ],
  },
});

export const EmptyState = meta.story({
  args: {
    cols: columns,
    empty: {
      description: 'Start by adding an account',
      label: 'No item found',
    },
    modelValue: [],
    outlined: true,
    pagination: { limit: 5, page: 1, total: 0 },
    rows: [],
    sort: [
      { column: 'name', direction: 'asc' },
      { column: 'email', direction: 'asc' },
    ],
  },
});

/** A full-width follow-up row under every row, always shown; an expanded panel opens below both. */
export const FollowUpRow = meta.story({
  args: {
    cols: columns,
    outlined: true,
    pagination: { limit: 5, page: 1, total: 50 },
    rows: data,
    singleExpand: true,
    striped: true,
  },
  render: args => ({
    components: { RuiDataTable },
    setup() {
      const expanded = ref<unknown[]>([]);
      return { args, expanded };
    },
    template: `
      <RuiDataTable v-bind="args" v-model:expanded="expanded">
        <template #row-append="{ row }">
          <p class="text-sm text-rui-text-secondary">Note for {{ row.name }}: longer text that would need a wide column.</p>
        </template>
        <template #expanded-item="{ row }">
          <p class="py-2">Details for {{ row.name }}</p>
        </template>
      </RuiDataTable>
    `,
  }),
  async play({ canvas, canvasElement, userEvent }) {
    await expect(canvas.getAllByText(/^Note for/).length).toBeGreaterThan(0);
    await userEvent.click(canvas.getAllByRole('button', { expanded: false })[0]);
    const ids = [...canvasElement.querySelectorAll('tbody > tr')].slice(0, 3).map(row => row.getAttribute('data-id'));
    await expect(ids).toEqual(['row', 'row-append', 'row-expanded']);
  },
});

/**
 * Controls in the `toolbar` slot and a full-width strip in the `status` slot share the table's
 * outline. The status row is hidden while the strip's `v-if` is false.
 */
export const WithToolbar = meta.story({
  args: {
    cols: columns,
    outlined: true,
    pagination: { limit: 5, page: 1, total: 50 },
    rows: data,
  },
  render: args => ({
    components: { RuiAlert, RuiButton, RuiDataTable, RuiTextField },
    setup() {
      const search = ref<string>('');
      const failed = ref<boolean>(false);
      return { args, failed, search };
    },
    template: `
      <RuiDataTable v-bind="args" :search="search">
        <template #toolbar>
          <RuiTextField
            v-model="search"
            class="w-full sm:w-72"
            color="primary"
            dense
            label="Search"
            label-placement="hidden"
            placeholder="Search…"
            prepend-icon="lu-search"
            details="hidden"
            name="search"
            autocomplete="off"
          />
          <RuiButton class="ml-auto" variant="outlined" @click="failed = !failed">
            Toggle Failure
          </RuiButton>
        </template>
        <template #status>
          <RuiAlert
            v-if="failed"
            type="error"
            description="Two accounts failed to refresh. Check their connections, then refresh again."
          />
        </template>
      </RuiDataTable>
    `,
  }),
  async play({ canvas, canvasElement, userEvent }) {
    const status = canvasElement.querySelector('[data-id=table-wrapper] > [data-id=table-status]');
    await expect(canvasElement.querySelector('[data-id=table-wrapper] > [data-id=table-toolbar]')).toBeVisible();
    await expect(status).toHaveAttribute('aria-live', 'polite');
    await expect(status).not.toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Toggle Failure' }));
    await expect(status).toBeVisible();
    await expect(canvas.getByText(/Two accounts failed to refresh/)).toBeVisible();
  },
});

export const ErrorState = meta.story({
  args: {
    cols: columns,
    error: 'The accounts could not be read: the request timed out.',
    errorTitle: 'Could not load the accounts',
    modelValue: [],
    outlined: true,
    pagination: { limit: 5, page: 1, total: 0 },
    rows: [],
    sort: [
      { column: 'name', direction: 'asc' },
      { column: 'email', direction: 'asc' },
    ],
  },
  async play({ canvas }) {
    await expect(canvas.getByText('Could not load the accounts')).toBeVisible();
  },
});

export const Expandable = meta.story({
  args: {
    cols: columns,
    expanded: [],
    modelValue: [],
    outlined: true,
    pagination: { limit: 5, page: 1, total: 50 },
    rows: data,
    sort: [
      { column: 'name', direction: 'asc' },
      { column: 'email', direction: 'asc' },
    ],
  },
});

export const SingleExpandable = meta.story({
  args: {
    cols: columns,
    expanded: [],
    modelValue: [],
    outlined: true,
    pagination: { limit: 5, page: 1, total: 50 },
    rows: data,
    singleExpand: true,
    sort: [
      { column: 'name', direction: 'asc' },
      { column: 'email', direction: 'asc' },
    ],
  },
});

/** A page of 25 rows in a 384px scroll container: the header stays pinned to the container top. */
export const StickyHeader = meta.story({
  args: {
    cols: columns,
    expanded: [],
    modelValue: [],
    outlined: true,
    pagination: { limit: 25, page: 1, total: 50 },
    rows: data,
    singleExpand: true,
    sort: [
      { column: 'name', direction: 'asc' },
      { column: 'email', direction: 'asc' },
    ],
    stickyHeader: true,
    stickyOffset: 0,
  },
  decorators: [
    () => ({
      template: '<div class="h-96 overflow-y-auto"><story /></div>',
    }),
  ],
});

/**
 * A page taller than the screen keeps its pagination bar pinned to the bottom of the viewport, so
 * the page controls stay in reach while the rows scroll. Nothing to switch on: the bar sticks
 * whenever the table runs past the bottom edge, and settles under the last row once it is in view.
 */
export const StickyPagination = meta.story({
  args: {
    cols: columns,
    outlined: true,
    pagination: { limit: 50, page: 1, total: 50 },
    rows: data,
    stickyHeader: true,
  },
  async play({ canvasElement }) {
    const bar = canvasElement.querySelector('[data-sticky]');
    await expect(bar).not.toBeNull();
  },
});

export const Grouped = meta.story({
  args: {
    collapsed: [],
    cols: columns,
    expanded: [],
    group: 'name',
    modelValue: [],
    outlined: true,
    pagination: { limit: 5, page: 1, total: 50 },
    rows: data,
    sort: [
      { column: 'name', direction: 'asc' },
      { column: 'email', direction: 'asc' },
    ],
  },
});

export const WithSearch = meta.story({
  args: {
    cols: columns,
    outlined: true,
    pagination: { limit: 10, page: 1, total: 50 },
    rows: data,
    search: '',
    sort: [{ column: 'name', direction: 'asc' }],
  },
});

export const RoundedSmall = meta.story({
  args: {
    cols: columns,
    outlined: true,
    rows: data,
    rounded: 'sm',
  },
});

export const RoundedLarge = meta.story({
  args: {
    cols: columns,
    outlined: true,
    rows: data,
    rounded: 'lg',
  },
});

export const DisabledRows = meta.story({
  args: {
    cols: columns,
    disabledRows: data.slice(0, 3),
    modelValue: [],
    outlined: true,
    pagination: { limit: 10, page: 1, total: 50 },
    rows: data,
  },
});

export const MultiPageSelect = meta.story({
  args: {
    cols: columns,
    modelValue: [],
    multiPageSelect: true,
    outlined: true,
    pagination: { limit: 5, page: 1, total: 50 },
    rows: data,
  },
});

export const CustomItemClass = meta.story({
  args: {
    cols: columns,
    itemClass: (item: User) => (item.name === 'Alice' ? 'bg-rui-success-soft' : ''),
    outlined: true,
    rows: data,
  },
});

export const HiddenPagination = meta.story({
  args: {
    cols: columns,
    hidePagination: true,
    outlined: true,
    rows: data,
  },
});

export const SinglePage = meta.story({
  args: {
    cols: columns,
    outlined: true,
    pagination: { limit: 10, page: 1, total: 5 },
    rows: data.slice(0, 5),
  },
});

export const GroupedWithExpandButtonEnd = meta.story({
  args: {
    collapsed: [],
    cols: columns,
    expanded: [],
    group: 'name',
    groupExpandButtonPosition: 'end',
    modelValue: [],
    outlined: true,
    pagination: { limit: 5, page: 1, total: 50 },
    rows: data,
    sort: [
      { column: 'name', direction: 'asc' },
      { column: 'email', direction: 'asc' },
    ],
  },
});

export const Mobile = meta.story({
  args: {
    cols: columns,
    mobile: true,
    modelValue: [],
    pagination: { limit: 5, page: 1, total: 50 },
    rows: data,
    sort: [{ column: 'name', direction: 'asc' }],
  },
  async play({ canvas }) {
    await expect(canvas.queryByRole('columnheader')).toBeNull(); // the stacked layout labels each cell inline instead
    await expect(canvas.getAllByText('Full name')[0]).toBeVisible();
  },
});

export default meta;
