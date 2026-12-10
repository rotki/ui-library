<script lang="ts" setup generic="T extends object">
import type { TableColumn } from '@/components/tables/RuiTableHead.vue';
import { computed } from 'vue';
import { useDataTableColumns, useDataTableRowIdentity, useDataTableStyling } from '@/components/tables/data-table/context';
import RuiDataTableEmptyRow from '@/components/tables/data-table/RuiDataTableEmptyRow.vue';
import RuiDataTableErrorRow from '@/components/tables/data-table/RuiDataTableErrorRow.vue';
import RuiDataTableGroupRow from '@/components/tables/data-table/RuiDataTableGroupRow.vue';
import RuiDataTableLoadingRow from '@/components/tables/data-table/RuiDataTableLoadingRow.vue';
import RuiDataTableRow from '@/components/tables/data-table/RuiDataTableRow.vue';
import { type GroupHeader, isRow } from '@/composables/tables/data-table/types';

const { error, loading, noData } = defineProps<{
  filtered: (T | GroupHeader<T>)[];
  loading: boolean;
  noData: boolean;
  empty?: { label?: string; description?: string } | null;
  error: string;
  errorTitle: string;
  retryText: string;
}>();

const emit = defineEmits<{
  retry: [];
}>();

defineSlots<Partial<
  Record<`item.${string}`, (props: { column: TableColumn<T>; row: T; index: number }) => any> & {
    'body.prepend'?: (props: { colspan: number }) => any;
    'body.append'?: (props: { colspan: number }) => any;
    'group.header'?: (props: {
      colspan: number;
      header: GroupHeader<T>;
      isOpen: boolean;
      toggle: () => void;
    }) => any;
    'group.header.content'?: (props: { header: GroupHeader<T>; groupKey: string }) => any;
    'expanded-item'?: (props: { row: T; index: number }) => any;
    'row-append'?: (props: { row: T; index: number }) => any;
    'no-data'?: () => any;
    'empty-description'?: () => any;
    'error'?: () => any;
  }
>>();

const { classes, colspan } = useDataTableStyling();
const { itemSlotKeys } = useDataTableColumns<T>();
const { getRowId } = useDataTableRowIdentity<T>();

/**
 * Loading outranks a failure, which outranks the empty state: rows that did
 * not arrive are not rows that are not there. Rows kept from an earlier read
 * stay below the error.
 */
const showError = computed<boolean>(() => !!error && !loading);

/**
 * Rows shown while a read is in flight are the previous result. They stay at
 * full strength and usable, since a refresh can run for minutes; the header
 * bar marks the read, and `data-stale` lets a consumer style them.
 */
const stale = computed<boolean>(() => loading && !noData);

/**
 * Keys each entry of the row loop, so a row keeps its DOM and component state while the rows
 * around it change. Without it the loop patches entries by position, and a list that shifts by one
 * row (a virtual window, a row added on top) rebuilds every row below the change.
 */
function getEntryKey(row: T | GroupHeader<T>): string {
  return isRow(row) ? `row-${getRowId(row)}` : `group-${row.identifier}`;
}
</script>

<template>
  <tbody
    :class="classes.tbody"
    :data-stale="stale || undefined"
  >
    <!-- eslint-disable-next-line vue/require-explicit-slots -- defined via Partial<Record<...>> in defineSlots -->
    <slot
      v-if="$slots['body.prepend']"
      :colspan="colspan"
      name="body.prepend"
    />
    <RuiDataTableErrorRow
      v-if="showError"
      :message="error"
      :title="errorTitle"
      :retry-text="retryText"
      @retry="emit('retry')"
    >
      <template
        v-if="$slots.error"
        #error
      >
        <!-- eslint-disable-next-line vue/require-explicit-slots -- defined via Partial<Record<...>> in defineSlots -->
        <slot name="error" />
      </template>
    </RuiDataTableErrorRow>
    <template
      v-for="(row, index) in filtered"
      :key="getEntryKey(row)"
    >
      <RuiDataTableGroupRow
        v-if="!isRow(row)"
        :row="row"
      >
        <template
          v-if="$slots['group.header']"
          #group.header="slotData"
        >
          <!-- eslint-disable-next-line vue/require-explicit-slots -- defined via Partial<Record<...>> in defineSlots -->
          <slot
            name="group.header"
            v-bind="slotData"
          />
        </template>
        <template
          v-if="$slots['group.header.content']"
          #group.header.content="slotData"
        >
          <!-- eslint-disable-next-line vue/require-explicit-slots -- defined via Partial<Record<...>> in defineSlots -->
          <slot
            name="group.header.content"
            v-bind="slotData"
          />
        </template>
      </RuiDataTableGroupRow>
      <RuiDataTableRow
        v-else
        :row="row"
        :index="index"
      >
        <template
          v-for="key in itemSlotKeys"
          #[`item.${key}`]="slotData"
        >
          <!-- eslint-disable-next-line vue/require-explicit-slots -- defined via Partial<Record<...>> in defineSlots -->
          <slot
            :name="`item.${key}`"
            v-bind="slotData"
          />
        </template>
        <template
          v-if="$slots['expanded-item']"
          #expanded-item="slotData"
        >
          <!-- eslint-disable-next-line vue/require-explicit-slots -- defined via Partial<Record<...>> in defineSlots -->
          <slot
            name="expanded-item"
            v-bind="slotData"
          />
        </template>
        <template
          v-if="$slots['row-append']"
          #row-append="slotData"
        >
          <!-- eslint-disable-next-line vue/require-explicit-slots -- defined via Partial<Record<...>> in defineSlots -->
          <slot
            name="row-append"
            v-bind="slotData"
          />
        </template>
      </RuiDataTableRow>
    </template>
    <RuiDataTableLoadingRow v-if="loading && noData" />
    <RuiDataTableEmptyRow
      v-if="noData && empty !== null && !loading && !showError"
      :empty="empty ?? undefined"
    >
      <template
        v-if="$slots['no-data']"
        #no-data
      >
        <!-- eslint-disable-next-line vue/require-explicit-slots -- defined via Partial<Record<...>> in defineSlots -->
        <slot name="no-data" />
      </template>
      <template
        v-if="$slots['empty-description']"
        #empty-description
      >
        <!-- eslint-disable-next-line vue/require-explicit-slots -- defined via Partial<Record<...>> in defineSlots -->
        <slot name="empty-description" />
      </template>
    </RuiDataTableEmptyRow>
    <!-- eslint-disable-next-line vue/require-explicit-slots -- defined via Partial<Record<...>> in defineSlots -->
    <slot
      v-if="$slots['body.append']"
      :colspan="colspan"
      name="body.append"
    />
  </tbody>
</template>
