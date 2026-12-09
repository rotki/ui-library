<script lang="ts" setup generic="T extends object">
import type { TableColumn } from '@/components/tables/RuiTableHead.vue';
import { usePreferredReducedMotion, useTimeoutFn } from '@vueuse/core';
import { get, set } from '@vueuse/shared';
import { computed, ref, watch } from 'vue';
import RuiCheckbox from '@/components/forms/checkbox/RuiCheckbox.vue';
import { useDataTableColumns, useDataTableExpansion, useDataTableRowIdentity, useDataTableSelection, useDataTableStyling } from '@/components/tables/data-table/context';
import RuiDataTableAppendRow from '@/components/tables/data-table/RuiDataTableAppendRow.vue';
import RuiDataTableCell from '@/components/tables/data-table/RuiDataTableCell.vue';
import RuiDataTableExpandedRow from '@/components/tables/data-table/RuiDataTableExpandedRow.vue';
import RuiExpandButton from '@/components/tables/RuiExpandButton.vue';
import { useRuiI18n } from '@/composables/use-rui-i18n';

const {
  row,
  index,
} = defineProps<{
  row: T;
  index: number;
}>();

const slots = defineSlots<Partial<
  Record<`item.${string}`, (props: { column: TableColumn<T>; row: T; index: number }) => any> & {
    'expanded-item'?: (props: { row: T; index: number }) => any;
    'row-append'?: (props: { row: T; index: number }) => any;
  }
>>();

const { t } = useRuiI18n();

const { classes, dense, isMobile } = useDataTableStyling();
const { cellValue, columns, itemSlotKeys } = useDataTableColumns<T>();
const { isDisabledRow, isSelected, onCheckboxClick, onSelect, selectedData } = useDataTableSelection<T>();
const { expandable, isExpanded, onToggleExpand } = useDataTableExpansion<T>();
const { getRowId, itemClass } = useDataTableRowIdentity<T>();

const rowId = computed<T[keyof T]>(() => getRowId(row));
const selected = computed<boolean>(() => isSelected(get(rowId)));
const disabled = computed<boolean>(() => isDisabledRow(get(rowId)));
const expanded = computed<boolean>(() => get(expandable) && !!slots['expanded-item'] && isExpanded(get(rowId)));

/** How long a closing panel stays to fade out; matches its `duration-100`. */
const PANEL_LEAVE_MS = 100;

const reducedMotion = usePreferredReducedMotion();

/**
 * Whether the panel is in the DOM, which outlasts `expanded` by its fade-out.
 *
 * @remarks
 * Not a `<Transition>`: test utilities stub that with an element, which lands inside the consumer's
 * `<tbody>` and shifts every `tr:nth-child` its specs count. The fade-in is CSS `@starting-style`.
 */
const panelShown = ref<boolean>(get(expanded));
const panelClosing = ref<boolean>(false);

const { start: finishClosing, stop: cancelClosing } = useTimeoutFn(() => {
  set(panelShown, false);
  set(panelClosing, false);
}, PANEL_LEAVE_MS, { immediate: false });

watch(expanded, (open) => {
  if (open) {
    cancelClosing();
    set(panelClosing, false);
    set(panelShown, true);
    return;
  }
  if (!get(panelShown))
    return;
  if (get(reducedMotion) === 'reduce') {
    set(panelShown, false);
    return;
  }
  set(panelClosing, true);
  finishClosing();
});

const rowClass = computed<string>(() => typeof itemClass === 'string' ? itemClass : itemClass(row));

/** Selection wins over the open-panel shade, so a selected row still reads as selected. */
const stateClass = computed<string>(() => {
  if (get(selected))
    return get(classes).trSelected;
  if (get(expanded))
    return get(classes).trExpandedParent;
  return get(classes).tr;
});

/** Whether the row has a follow-up row, which reads as the second half of the same item. */
const appended = computed<boolean>(() => !!slots['row-append']);

/**
 * The stripe follows the item, not the `<tr>`: counting rows would shade an item and its follow-up
 * differently, and an open panel would flip every stripe below it. The table's `striped` variant
 * shades the marked rows.
 */
const stripe = computed<'' | undefined>(() => (index % 2 === 1 ? '' : undefined));

/**
 * The two rows of an item highlight together, whichever one the pointer is over. An open row keeps
 * its band rather than taking the hover, as it does without a follow-up.
 */
const pairHoverClass = computed<string>(() => {
  if (!get(appended) || get(expanded) || get(isMobile))
    return '';
  return 'has-[+[data-id=row-append]:hover]:bg-rui-neutral-950/[0.03] dark:has-[+[data-id=row-append]:hover]:bg-white/[0.04]';
});
const appendHoverClass = computed<string>(() => {
  if (get(expanded) || get(isMobile))
    return '';
  return '[[data-id=row]:hover+&]:bg-rui-neutral-950/[0.03] dark:[[data-id=row]:hover+&]:bg-white/[0.04]';
});

/**
 * On mobile the follow-up is the bottom of the item's card: square on top, against the card, and
 * rounded below unless an open panel follows it.
 */
const mobileAppendClass = computed<string>(() => {
  const shared = 'block border-x border-b! border-rui-divider overflow-hidden';
  return get(expanded) ? shared : `${shared} rounded-b-rui-card mb-3`;
});

/**
 * A column is pinned to the mobile card header when it is flagged
 * `mobileHeader`, typically an action column, or when it is the
 * auto-generated expand column.
 */
function isMobileHeaderColumn(column: TableColumn<T>): boolean {
  return !!column.mobileHeader || column.key === 'expand';
}

/**
 * A pinned column only earns a spot in the header if it renders something: the
 * expand toggle, a provided item slot, or a non-empty cell value. Without this,
 * a pinned column with no content, such as an action column whose
 * `#item.action` slot a nested table does not provide, leaves an empty header
 * bar with just its divider line.
 */
function mobileHeaderColumnHasContent(column: TableColumn<T>): boolean {
  if (column.key === 'expand')
    return true;
  if (itemSlotKeys.has(column.key.toString()))
    return true;
  const value = cellValue(row, column.key);
  return value !== undefined && value !== null && value !== '';
}

/**
 * In the stacked mobile layout, header columns render in the card header row
 * instead of as a label/value pair. Everything else stacks below in the body.
 */
const mobileHeaderColumns = computed<TableColumn<T>[]>(() =>
  get(isMobile) ? get(columns).filter(column => isMobileHeaderColumn(column) && mobileHeaderColumnHasContent(column)) : [],
);
const bodyColumns = computed<TableColumn<T>[]>(() =>
  get(isMobile) ? get(columns).filter(column => !isMobileHeaderColumn(column)) : get(columns),
);
const showMobileHeader = computed<boolean>(() =>
  get(isMobile) && (!!get(selectedData) || get(mobileHeaderColumns).length > 0),
);

/**
 * Without a selection checkbox the header bar would hold only the pinned
 * actions, so they float in the card's top-right corner instead and the first
 * field row makes room for them.
 */
const compactMobileHeader = computed<boolean>(() =>
  get(showMobileHeader) && !get(selectedData) && get(bodyColumns).length > 0,
);

/** Room for each floating action, about one small icon button wide. */
const firstRowInset = computed<Record<string, string> | undefined>(() =>
  get(compactMobileHeader) ? { paddingRight: `${get(mobileHeaderColumns).length * 2 + 1}rem` } : undefined,
);

/**
 * `border-y!` defeats the `divide-y-0` on the mobile tbody, which otherwise
 * zeroes the top and bottom border on every card except the first. An expanded
 * card flattens its bottom edge so the expanded panel attaches flush beneath
 * it. A card with a follow-up row drops its bottom border too, so the
 * follow-up continues it with no line between them, as on desktop.
 *
 * These bindings do not run through the class merger, so each state picks its
 * own utilities rather than emitting conflicting ones.
 */
const mobileCardClass = computed<string>(() => {
  if (get(appended))
    return 'relative flex flex-col border-x border-t! border-rui-divider overflow-hidden rounded-t-rui-card mb-0';
  const shared = 'relative flex flex-col border border-y! border-rui-divider overflow-hidden';
  return get(expanded)
    ? `${shared} rounded-t-rui-card mb-0`
    : `${shared} rounded-rui-card mb-3 last:mb-0`;
});
</script>

<template>
  <tr
    :class="[stateClass, rowClass, pairHoverClass, isMobile ? mobileCardClass : '']"
    :aria-selected="selectedData ? selected : undefined"
    :data-stripe="stripe"
    data-id="row"
  >
    <!-- Mobile card header: checkbox on the left, pinned action columns on the right -->
    <td
      v-if="showMobileHeader"
      :class="compactMobileHeader
        ? 'absolute top-0 right-0 z-1 flex items-center gap-1 px-2 py-1'
        : 'flex items-center justify-between gap-2 px-4 py-2 border-b border-rui-divider'"
      data-id="mobile-card-header"
    >
      <RuiCheckbox
        v-if="selectedData"
        data-id="table-toggle-check"
        :data-index="index"
        :aria-label="t('rui.data_table.select_row')"
        :model-value="selected"
        :disabled="disabled"
        :size="dense ? 'sm' : undefined"
        color="primary"
        class="select-none"
        details="hidden"
        @update:model-value="onSelect($event, rowId, true)"
        @click="onCheckboxClick($event, rowId, index)"
      />
      <span v-else-if="!compactMobileHeader" />

      <div
        v-if="mobileHeaderColumns.length > 0"
        class="flex items-center gap-1 min-w-0"
      >
        <template
          v-for="(column, headerIndex) in mobileHeaderColumns"
          :key="`header-${headerIndex}`"
        >
          <slot
            v-if="itemSlotKeys.has(column.key.toString())"
            :name="`item.${column.key.toString()}`"
            :column="column"
            :row="row"
            :index="index"
          />
          <RuiExpandButton
            v-else-if="column.key === 'expand'"
            :expanded="isExpanded(rowId)"
            @click="onToggleExpand(row)"
          />
          <template v-else>
            {{ cellValue(row, column.key) }}
          </template>
        </template>
      </div>
    </td>

    <!-- Desktop checkbox cell -->
    <td
      v-else-if="selectedData && !isMobile"
      :class="classes.checkbox"
      colspan="1"
      rowspan="1"
    >
      <RuiCheckbox
        data-id="table-toggle-check"
        :data-index="index"
        :aria-label="t('rui.data_table.select_row')"
        :model-value="selected"
        :disabled="disabled"
        :size="dense ? 'sm' : undefined"
        color="primary"
        class="select-none"
        details="hidden"
        @update:model-value="onSelect($event, rowId, true)"
        @click="onCheckboxClick($event, rowId, index)"
      />
    </td>

    <RuiDataTableCell
      v-for="(column, subIndex) in bodyColumns"
      :key="subIndex"
      :column="column"
      :row="row"
      :index="index"
      :row-id="rowId"
      :style="subIndex === 0 ? firstRowInset : undefined"
    >
      <template
        v-if="itemSlotKeys.has(column.key.toString())"
        #default="slotData"
      >
        <slot
          :name="`item.${column.key.toString()}`"
          v-bind="slotData"
        />
      </template>
    </RuiDataTableCell>
  </tr>

  <!-- no divider above: with its row it is one item, sharing the row's state, stripe and hover -->
  <RuiDataTableAppendRow
    v-if="slots['row-append']"
    class="border-t-0!"
    :class="[stateClass, rowClass, appendHoverClass, isMobile ? mobileAppendClass : '']"
    :data-stripe="stripe"
    :row="row"
    :index="index"
  >
    <template #row-append="slotData">
      <!-- eslint-disable-next-line vue/require-explicit-slots -- defined via Partial<Record<...>> in defineSlots -->
      <slot
        name="row-append"
        v-bind="slotData"
      />
    </template>
  </RuiDataTableAppendRow>

  <!-- opacity only: the rows below move once, at once, rather than sliding with a growing height -->
  <RuiDataTableExpandedRow
    v-if="panelShown"
    class="transition-opacity starting:opacity-0 motion-reduce:transition-none"
    :class="panelClosing ? 'opacity-0 duration-100 ease-in' : 'duration-150 ease-out'"
    :row="row"
    :index="index"
  >
    <template
      v-if="slots['expanded-item']"
      #expanded-item="slotData"
    >
      <!-- eslint-disable-next-line vue/require-explicit-slots -- defined via Partial<Record<...>> in defineSlots -->
      <slot
        name="expanded-item"
        v-bind="slotData"
      />
    </template>
  </RuiDataTableExpandedRow>
</template>
