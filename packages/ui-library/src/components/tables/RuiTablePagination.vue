<script lang="ts" setup>
import { get, set } from '@vueuse/shared';
import { computed, type HTMLAttributes, ref, useId, watch } from 'vue';
import RuiButton from '@/components/buttons/button/RuiButton.vue';
import RuiMenuSelect from '@/components/forms/select/RuiMenuSelect.vue';
import RuiTextField from '@/components/forms/text-field/RuiTextField.vue';
import RuiIcon from '@/components/icons/RuiIcon.vue';
import { type TablePaginationData, usePaginationNavigation } from '@/components/tables/use-pagination-navigation';
import { useTable } from '@/composables/defaults/table';
import { useRuiI18n } from '@/composables/use-rui-i18n';
import { paginationStyles } from './table-pagination-styles';

export type { TablePaginationData };

export interface Props {
  dense?: boolean;
  disablePerPage?: boolean;
  loading?: boolean;
  /**
   * Render a compact, touch-friendly layout: the sections spread across the
   * full width and the first/last jump buttons are dropped to save space.
   */
  mobile?: boolean;
  /**
   * Label beside the page-size select. Defaults to the
   * `rui.table_pagination.rows_per_page` translation ("Rows per page:"); set it
   * when the pager controls something other than rows, such as a card grid.
   */
  perPageLabel?: string;
  /**
   * Maximum number of pages before the jump-to-page dropdown is replaced
   * with a numeric input. Set to `1` to use the input whenever there is more
   * than one page, or `0` to always use the dropdown. Defaults to `500`, since
   * past that materialising the full range list stalls the main thread.
   */
  rangesThreshold?: number;
}

const modelValue = defineModel<TablePaginationData>({ required: true });

const {
  dense = false,
  loading = false,
  disablePerPage = false,
  rangesThreshold = 500,
  mobile = false,
  perPageLabel,
} = defineProps<Props & /* @vue-ignore */ Omit<HTMLAttributes, keyof Props>>();

const ui = computed<ReturnType<typeof paginationStyles>>(() => paginationStyles({ dense, mobile }));

const { t } = useRuiI18n();

const tableDefaults = useTable();

const resolvedPerPageLabel = computed<string>(() => perPageLabel ?? t('rui.table_pagination.rows_per_page'));

const {
  limits,
  currentLimit,
  pages,
  ranges,
  indicatorText,
  currentRange,
  useInputJump,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onFirst,
  onLast,
} = usePaginationNavigation(modelValue, tableDefaults, () => rangesThreshold);

/**
 * With every row on one page the bar stays in place, as a summary, but the
 * page jump has nowhere to go, so it disables like the arrows beside it.
 */
const singlePage = computed<boolean>(() => get(pages) <= 1);

/**
 * The rows-per-page select disables only once every option would fit all the
 * rows. Until then it stays live even on a single page: it is how a user
 * lowers a limit they raised past the row count.
 */
const everyLimitFits = computed<boolean>(() => {
  const { total } = get(modelValue);
  return get(singlePage) && get(limits).every(({ limit }) => limit >= total);
});

const pageDraft = ref<string>(String(get(currentRange)));

watch(currentRange, (value) => {
  set(pageDraft, String(value));
});

function commitPageInput(): void {
  const parsed = Number.parseInt(get(pageDraft), 10);
  const maxPage = get(pages);
  if (!Number.isFinite(parsed) || maxPage === 0) {
    set(pageDraft, String(get(currentRange)));
    return;
  }
  const clamped = Math.min(Math.max(parsed, 1), maxPage);
  if (clamped !== get(currentRange))
    set(currentRange, clamped);
  set(pageDraft, String(clamped));
}

const limitId = useId();
const rangesId = useId();
</script>

<template>
  <div :class="ui.wrapper()">
    <div
      :class="ui.limit()"
      data-id="table-pagination-limit-section"
    >
      <label
        :for="limitId"
        :class="ui.sectionLabel()"
      >
        {{ resolvedPerPageLabel }}
      </label>
      <RuiMenuSelect
        :id="limitId"
        v-model="currentLimit"
        :options="limits"
        :disabled="loading || disablePerPage || everyLimitFits"
        :class-names="{ label: ui.select() }"
        label=""
        name="limit"
        key-attr="limit"
        text-attr="limit"
        details="hidden"
        dense
        data-id="table-pagination-limit"
      />
    </div>
    <div
      :class="ui.ranges()"
      data-id="table-pagination-ranges-section"
    >
      <label
        :for="rangesId"
        :class="ui.sectionLabel({ class: useInputJump ? undefined : 'sr-only' })"
      >
        {{ t('rui.table_pagination.page') }}
      </label>
      <RuiTextField
        v-if="useInputJump"
        :id="rangesId"
        v-model="pageDraft"
        :disabled="loading || singlePage"
        :class="[ui.pageInput()]"
        type="number"
        min="1"
        :max="pages"
        inputmode="numeric"
        details="hidden"
        dense
        data-id="table-pagination-ranges-input"
        @blur="commitPageInput()"
        @keydown.enter="commitPageInput()"
      />
      <RuiMenuSelect
        v-else-if="ranges.length > 0"
        :id="rangesId"
        v-model="currentRange"
        :options="ranges"
        :disabled="loading || singlePage"
        :class-names="{ label: ui.select() }"
        label=""
        name="ranges"
        key-attr="page"
        text-attr="text"
        details="hidden"
        dense
        data-id="table-pagination-ranges"
      />
      <span :class="ui.indicator()">
        {{ indicatorText }}
      </span>
    </div>
    <div
      :class="ui.navigation()"
      data-id="table-pagination-navigation"
    >
      <RuiButton
        v-if="!mobile"
        :size="dense ? 'sm' : undefined"
        :disabled="!hasPrev || loading"
        variant="text"
        icon
        :aria-label="t('rui.table_pagination.first_page')"
        data-id="table-pagination-first"
        @click="onFirst()"
      >
        <RuiIcon name="lu-chevrons-left" />
      </RuiButton>
      <RuiButton
        :size="dense ? 'sm' : undefined"
        :disabled="!hasPrev || loading"
        variant="text"
        icon
        :aria-label="t('rui.table_pagination.previous_page')"
        data-id="table-pagination-prev"
        @click="onPrev()"
      >
        <RuiIcon name="lu-chevron-left" />
      </RuiButton>
      <RuiButton
        :size="dense ? 'sm' : undefined"
        :disabled="!hasNext || loading"
        variant="text"
        icon
        :aria-label="t('rui.table_pagination.next_page')"
        data-id="table-pagination-next"
        @click="onNext()"
      >
        <RuiIcon name="lu-chevron-right" />
      </RuiButton>
      <RuiButton
        v-if="!mobile"
        :size="dense ? 'sm' : undefined"
        :disabled="!hasNext || loading"
        variant="text"
        icon
        :aria-label="t('rui.table_pagination.last_page')"
        data-id="table-pagination-last"
        @click="onLast()"
      >
        <RuiIcon name="lu-chevrons-right" />
      </RuiButton>
    </div>
  </div>
</template>
