<script lang="ts" setup generic="T extends object">
import type { SortColumn, TableColumn, TableRowKey } from '@/components/tables/RuiTableHead.vue';
import type { SortDirection } from '@/components/tables/table-props';
import RuiDataTableMobileSort from '@/components/tables/data-table/RuiDataTableMobileSort.vue';
import { hasVNodeContent } from '@/utils/vnodes';

/**
 * The rows above a data table's scroller, as direct children of its wrapper so the wrapper's
 * dividers fall between them: the consumer's toolbar row, left out while its slot renders nothing,
 * the status row and the mobile sort row. The status row stays in the DOM as a polite live region,
 * so a strip appearing in it is announced; while empty it is `hidden`, which `between:` skips, so it
 * adds no divider.
 */
defineProps<{
  toolbarClass: string;
  showMobileSort: boolean;
  stickyMobileSort: boolean;
  stickyOffset: number | undefined;
  columns: TableColumn<T>[];
  columnAttr?: string;
  sortedMap: Partial<Record<TableRowKey<T>, SortColumn<T>>>;
  dense?: boolean;
}>();

const emit = defineEmits<{
  sort: [value: { key: TableRowKey<T>; direction?: SortDirection }];
}>();

const slots = defineSlots<{
  toolbar?: () => any;
  status?: () => any;
}>();
</script>

<template>
  <div
    v-if="hasVNodeContent(slots.toolbar?.())"
    :class="toolbarClass"
    data-id="table-toolbar"
  >
    <slot name="toolbar" />
  </div>
  <div
    v-if="slots.status"
    :hidden="!hasVNodeContent(slots.status())"
    aria-live="polite"
    data-id="table-status"
  >
    <slot name="status" />
  </div>
  <div
    v-if="showMobileSort"
    :class="stickyMobileSort ? 'sticky z-rui-raised bg-rui-background pt-2' : 'contents'"
    :style="stickyMobileSort ? { top: `${stickyOffset ?? 0}px` } : undefined"
    data-id="table-mobile-toolbar-sticky"
  >
    <div
      class="flex justify-end p-2"
      data-id="table-mobile-toolbar"
    >
      <RuiDataTableMobileSort
        :columns="columns"
        :column-attr="columnAttr"
        :sorted-map="sortedMap"
        :dense="dense"
        @sort="emit('sort', $event)"
      />
    </div>
  </div>
</template>
