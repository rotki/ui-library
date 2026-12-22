import { expect } from 'storybook/test';
import RuiTablePagination from '@/components/tables/RuiTablePagination.vue';
import preview from '~/.storybook/preview';

const meta = preview.meta({
  args: {
    dense: false,
    disablePerPage: false,
    loading: false,
    mobile: false,
    modelValue: { limit: 10, page: 1, total: 50 },
  },
  argTypes: {
    'onUpdate:modelValue': { action: 'update:modelValue' },
    'perPageLabel': { control: 'text' },
  },
  component: RuiTablePagination,
  tags: ['autodocs'],
  title: 'Data Display/Table Pagination',
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Rows per page:')).toBeVisible();
  },
});

/** A pager under something other than table rows, such as a card grid, can name what it pages. */
export const CustomPerPageLabel = meta.story({
  args: { perPageLabel: 'Items per page:' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Items per page:')).toBeVisible();
    await expect(canvas.queryByText('Rows per page:')).toBeNull();
  },
});

export default meta;
