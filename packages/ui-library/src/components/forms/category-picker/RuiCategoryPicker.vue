<script lang="ts" setup generic="TValue, TItem">
import type { KeyOfType } from '@/composables/dropdown-menu';
import type { VueClassValue } from '@/types/class-value';
import { breakpointsTailwind, useBreakpoints, useFocus } from '@vueuse/core';
import { get, set } from '@vueuse/shared';
import { computed, type HTMLAttributes, nextTick, ref, useId, useTemplateRef, watch } from 'vue';
import RuiButton from '@/components/buttons/button/RuiButton.vue';
import { categoryPickerActivatorStyles, categoryPickerStyles } from '@/components/forms/category-picker/category-picker-styles';
import RuiFieldLabel from '@/components/forms/field-label/RuiFieldLabel.vue';
import RuiTextField from '@/components/forms/text-field/RuiTextField.vue';
import RuiFormTextDetail from '@/components/helpers/RuiFormTextDetail.vue';
import RuiIcon from '@/components/icons/RuiIcon.vue';
import RuiDialog, { type DialogProps } from '@/components/overlays/dialog/RuiDialog.vue';
import { activatorHandlers } from '@/components/overlays/menu/activator-handlers';
import RuiMenu from '@/components/overlays/menu/RuiMenu.vue';
import RuiProgress from '@/components/progress/RuiProgress.vue';
import { type LabelPlacement, useLabelPlacement } from '@/composables/defaults/field';
import { Placement } from '@/composables/floating';
import { useCategoryPicker } from '@/composables/forms/category-picker/use-category-picker';
import { useRuiI18n } from '@/composables/use-rui-i18n';
import { type FormDetails, useFormDetails, useFormTextDetail } from '@/utils/form-text-detail';
import { cn } from '@/utils/tv';

export interface RuiCategoryPickerClassNames {
  root?: VueClassValue;
  rail?: VueClassValue;
  detail?: VueClassValue;
  search?: VueClassValue;
}

export type CategoryPickerBreakpoint = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

export interface RuiCategoryPickerProps<TValue, TItem> {
  /** The full catalogue of selectable items. */
  items: TItem[];
  /** Resolve an item's category label. Takes precedence over `categoryAttr`. */
  categoryOf?: (item: TItem) => string;
  /** Resolve an item's category from one of its own properties. */
  categoryAttr?: keyof TItem;
  /** Property whose value becomes the model value. Omit to use the item itself. */
  keyAttr?: KeyOfType<TItem, TValue extends (infer U)[] ? U : TValue>;
  /** Property that produces an item's display text. */
  textAttr?: keyof TItem;
  /** Field label, and the title of the mobile sheet. */
  label?: string;
  /** Placeholder shown in the field while it is empty or being searched. */
  placeholder?: string;
  /** Allow filtering: type in the field (desktop) or the sheet's search box (mobile). */
  searchable?: boolean;
  /**
   * Custom predicate. Receives the resolved category label as the third
   * argument, matching the `RuiAutoComplete` filter signature.
   */
  filter?: (item: TItem, query: string, category: string) => boolean;
  /** Show the synthetic "All" pseudo-category as the first rail entry. */
  showAll?: boolean;
  /** Label for the "All" pseudo-category. */
  allLabel?: string;
  /** Text shown when no item matches the current search. */
  emptyText?: string;
  disabled?: boolean;
  readOnly?: boolean;
  dense?: boolean;
  clearable?: boolean;
  loading?: boolean;
  /** Where the label shows; falls back to the nearest `RuiFieldDefaults`, then the app default, then `top`. */
  labelPlacement?: LabelPlacement;
  /** Marks the trigger field as required (renders the asterisk). */
  required?: boolean;
  /** Validation errors rendered under the trigger field. */
  errorMessages?: string | string[];
  /** Success messages rendered under the trigger field. */
  successMessages?: string | string[];
  /** Hint rendered under the trigger field. */
  hint?: string;
  /** The line under the trigger field for its hint and messages: `reserve`, `auto` or `hidden`; falls back to the nearest `RuiFieldDefaults`, then the app default, then `reserve`. */
  details?: FormDetails;
  /** @deprecated Use `details="hidden"`. Removed in 4.0. */
  hideDetails?: boolean;
  /** Below this breakpoint the picker collapses to a single-pane drill-in. */
  mobileBreakpoint?: CategoryPickerBreakpoint;
  /** Forwarded to the mobile bottom-sheet (`RuiDialog`). */
  dialogOptions?: DialogProps;
  classNames?: RuiCategoryPickerClassNames;
}

defineOptions({
  name: 'RuiCategoryPicker',
  inheritAttrs: false,
});

const modelValue = defineModel<TValue>();
const searchInput = defineModel<string>('search', { default: '' });

const {
  items,
  categoryOf = undefined,
  categoryAttr = undefined,
  keyAttr = undefined,
  textAttr = undefined,
  label = undefined,
  placeholder = undefined,
  searchable = true,
  filter = undefined,
  showAll = true,
  allLabel = undefined,
  emptyText = undefined,
  disabled = false,
  readOnly = false,
  dense = false,
  clearable = false,
  loading = false,
  labelPlacement = undefined,
  required = false,
  errorMessages = [],
  successMessages = [],
  hint = '',
  details = undefined,
  hideDetails = false,
  mobileBreakpoint = 'md',
  dialogOptions = undefined,
  classNames = undefined,
} = defineProps<RuiCategoryPickerProps<TValue, TItem> & /* @vue-ignore */ Omit<HTMLAttributes, keyof RuiCategoryPickerProps<TValue, TItem> | 'onSelect'>>();

const emit = defineEmits<{
  select: [item: TItem];
}>();

defineSlots<{
  'activator'?: (props: { attrs: { onClick?: () => void; onMouseover?: () => void; onMouseleave?: () => void }; isOpen: boolean; open: () => void; item: TItem | undefined; text: string | undefined }) => any;
  'selection'?: (props: { item: TItem }) => any;
  'selection.prepend'?: (props: { item: TItem }) => any;
  'category'?: (props: { category: string | null; label: string; active: boolean; count: number }) => any;
  'item'?: (props: { item: TItem; active: boolean; selected: boolean }) => any;
  'item.prepend'?: (props: { item: TItem; active: boolean; selected: boolean }) => any;
  'item.append'?: (props: { item: TItem; active: boolean; selected: boolean }) => any;
  'empty'?: () => any;
  'header'?: () => any;
  'footer'?: (props: { close: () => void }) => any;
}>();

const { t } = useRuiI18n();

const resolvedLabel = computed<string>(() => label ?? t('rui.select.label'));
const resolvedPlaceholder = computed<string>(() => placeholder ?? t('rui.category_picker.search'));
const resolvedAllLabel = computed<string>(() => allLabel ?? t('rui.category_picker.all'));
const resolvedEmptyText = computed<string>(() => emptyText ?? t('rui.category_picker.empty'));

const isOpen = ref<boolean>(false);
const focusedPane = ref<'rail' | 'detail'>('rail');
const highlightedItemIndex = ref<number>(0);
const drillStep = ref<'category' | 'detail'>('category');

const railRef = useTemplateRef<HTMLDivElement>('railRef');
const detailRef = useTemplateRef<HTMLDivElement>('detailRef');
const activatorRef = useTemplateRef<HTMLInputElement>('activatorRef');
const fieldRef = useTemplateRef<HTMLElement>('fieldRef');
const isHovered = ref<boolean>(false);

const { focused } = useFocus(activatorRef);
const { hasError, hasSuccess } = useFormTextDetail(() => errorMessages, () => successMessages);
const detailsMode = useFormDetails(() => details, () => hideDetails);

const baseId = useId();
const breakpoints = useBreakpoints(breakpointsTailwind);

function resolveCategory(item: TItem): string {
  if (categoryOf)
    return categoryOf(item);
  if (categoryAttr !== undefined)
    return String(item[categoryAttr] ?? '');
  return '';
}

const {
  activeCategory,
  detailItems,
  detailRows,
  getIdentifier,
  getText,
  isEmpty,
  isSelected,
  railEntries,
  setActiveCategory,
  syncActiveToSelection,
} = useCategoryPicker<TValue, TItem>({
  allLabel: () => get(resolvedAllLabel),
  categoryOf: resolveCategory,
  filter: () => filter,
  items: () => items,
  keyAttr,
  modelValue,
  search: searchInput,
  searchable: () => searchable,
  showAll: () => showAll,
  textAttr,
});

const isMobile = computed<boolean>(() => get(breakpoints.smaller(mobileBreakpoint)));

const mode = computed<'twoPane' | 'drill'>(() => (get(isMobile) ? 'drill' : 'twoPane'));

/**
 * Desktop anchors an outside-click popover under the field (RuiMenu); narrow
 * width shows a full-width bottom sheet (RuiDialog).
 */
const shell = computed<typeof RuiMenu | typeof RuiDialog>(() => (get(isMobile) ? RuiDialog : RuiMenu));

/**
 * The bottom sheet's props. Each shell is given only its own props, so the
 * other component's never leak through as attributes.
 */
function dialogShellProps(): Record<string, unknown> {
  return {
    ariaLabel: dialogOptions?.ariaLabel ?? get(resolvedLabel),
    bottomSheet: dialogOptions?.bottomSheet ?? true,
    maxWidth: dialogOptions?.maxWidth,
    persistent: dialogOptions?.persistent,
    width: dialogOptions?.width ?? '100%',
  };
}

/**
 * The popover's props. It anchors to the field box rather than the wrapper, so
 * it sits directly under the input instead of below the reserved details row,
 * and drops the menu's default vertical padding so the popover box equals the
 * panel: the size middleware caps the panel to the available height, and any
 * extra chrome padding would push the popover past the viewport edge. The
 * popover is a dialog, as the activator's `aria-haspopup` says: it holds a
 * tablist and a listbox, which a `menu` may not contain.
 */
function menuShellProps(): Record<string, unknown> {
  return {
    anchorEl: get(fieldRef) ?? undefined,
    classNames: { content: 'py-0' },
    closeOnContentClick: false,
    disableAutoFocus: true,
    fullWidth: true,
    menuLabel: get(resolvedLabel),
    options: { placement: Placement.bottomStart, size: true },
    persistent: dialogOptions?.persistent,
    persistOnActivatorClick: true,
    role: 'dialog',
  };
}

const shellProps = computed<Record<string, unknown>>(() =>
  get(isMobile) ? dialogShellProps() : menuShellProps());

const ui = computed<ReturnType<typeof categoryPickerStyles>>(() => categoryPickerStyles({
  dense,
  mode: get(mode),
}));

const selectedItem = computed<TItem | undefined>(() => {
  const value = get(modelValue);
  if (value === undefined)
    return undefined;
  return items.find(item => getIdentifier(item) === value);
});

const selectedText = computed<string | undefined>(() => {
  const selected = get(selectedItem);
  return selected ? getText(selected) : undefined;
});

const placement = useLabelPlacement(() => labelPlacement);

/**
 * Desktop lets the user type in the field itself (no separate search box);
 * narrow width keeps a read-only trigger that opens the sheet's own search.
 */
const canType = computed<boolean>(() => searchable && !get(isMobile) && !readOnly && !disabled);

const isTyping = computed<boolean>(() => get(isOpen) && get(canType));

/**
 * Drives both the clear button itself and the room the selection overlay has
 * to leave for it, so the two can never disagree.
 */
const showClear = computed<boolean>(() =>
  clearable && get(selectedItem) !== undefined && !disabled && !readOnly);

const activatorUi = computed<ReturnType<typeof categoryPickerActivatorStyles>>(() => categoryPickerActivatorStyles({
  dense,
  disabled,
  hasError: get(hasError),
  hasSuccess: get(hasSuccess) && !get(hasError),
  hovered: get(isHovered),
  opened: get(isOpen),
  readonly: readOnly,
  withClear: get(showClear),
}));

const activeRailIndex = computed<number>(() =>
  get(railEntries).findIndex(entry => entry.category === get(activeCategory)));

const showRail = computed<boolean>(() => get(mode) === 'twoPane' || get(drillStep) === 'category');
const showDetail = computed<boolean>(() => get(mode) === 'twoPane' || get(drillStep) === 'detail');

function clamp(value: number, max: number): number {
  if (value < 0)
    return 0;
  if (value > max)
    return max;
  return value;
}

function open(): void {
  if (disabled)
    return;
  set(isOpen, true);
}

function close(): void {
  set(isOpen, false);
}

function onInput(event: Event): void {
  const target = event.target;
  if (!(target instanceof HTMLInputElement))
    return;
  set(searchInput, target.value);
  if (!get(isOpen))
    open();
}

function selectItem(item: TItem): void {
  if (readOnly)
    return;
  set(modelValue, getIdentifier(item));
  emit('select', item);
  close();
}

function clearSelection(): void {
  set(modelValue, undefined);
}

function onCategoryClick(category: string | null): void {
  setActiveCategory(category);
  if (get(mode) === 'drill')
    set(drillStep, 'detail');
  else
    focusPane('detail');
}

/**
 * Moves focus to one of the panes. The focus call prevents scrolling because
 * the panes sit inside a teleported popover, and without it the browser
 * scrolls the page behind to reveal the pane.
 */
function focusPane(pane: 'rail' | 'detail'): void {
  set(focusedPane, pane);
  nextTick(() => {
    (pane === 'rail' ? get(railRef) : get(detailRef))?.focus({ preventScroll: true });
  });
}

function moveRail(direction: 1 | -1): void {
  const entries = get(railEntries);
  if (entries.length === 0)
    return;
  const next = clamp(get(activeRailIndex) + direction, entries.length - 1);
  setActiveCategory(entries[next]?.category ?? null);
}

function moveItem(direction: 1 | -1): void {
  const total = get(detailItems).length;
  if (total === 0)
    return;
  set(highlightedItemIndex, clamp(get(highlightedItemIndex) + direction, total - 1));
}

function enterDetail(): void {
  if (get(detailItems).length === 0)
    return;
  resetHighlightToSelection();
  if (get(mode) === 'drill')
    set(drillStep, 'detail');
  focusPane('detail');
}

function selectHighlighted(): void {
  const item = get(detailItems)[get(highlightedItemIndex)];
  if (item !== undefined)
    selectItem(item);
}

/**
 * Enter from the field commits the best match for the current query, so a
 * type-to-pick flow (type a few letters, press Enter) works without leaving
 * the input. Does nothing when the field is empty.
 */
function selectTopResult(): void {
  if (!get(searchInput).trim())
    return;
  const item = get(detailItems)[0];
  if (item !== undefined)
    selectItem(item);
}

/**
 * Keys in the search field: ArrowDown moves into the rail, Enter picks the top
 * match, Escape closes.
 *
 * An IME that is composing owns all three: the arrows walk its candidate list,
 * Enter confirms a candidate and Escape cancels it. While composing the field
 * leaves them alone, default action included, so neither a pick nor a close
 * lands mid-word.
 */
function onSearchKeydown(event: KeyboardEvent): void {
  if (event.isComposing)
    return;

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    focusPane('rail');
  }
  else if (event.key === 'Enter') {
    event.preventDefault();
    selectTopResult();
  }
  else if (event.key === 'Escape') {
    close();
  }
}

function resetHighlightToSelection(): void {
  const index = get(detailItems).findIndex(item => isSelected(item));
  set(highlightedItemIndex, index >= 0 ? index : 0);
}

function backToRail(): void {
  if (get(mode) === 'drill')
    set(drillStep, 'category');
  else
    focusPane('rail');
}

function scrollActiveDescendantIntoView(container: HTMLElement | null, id: string): void {
  if (!container)
    return;
  nextTick(() => {
    container.querySelector(`#${id}`)?.scrollIntoView({ block: 'nearest' });
  });
}

// Reset the item highlight whenever the active category changes.
watch(activeCategory, () => {
  resetHighlightToSelection();
});

watch(highlightedItemIndex, (index) => {
  scrollActiveDescendantIntoView(get(detailRef), `${baseId}-opt-${index}`);
});

watch(activeRailIndex, (index) => {
  if (index >= 0)
    scrollActiveDescendantIntoView(get(railRef), `${baseId}-cat-${index}`);
});

/**
 * Opening takes focus where the user types next: desktop is a combobox, so
 * focus stays in the field and ArrowDown moves into the panes, while the
 * mobile sheet has no typing field and focuses the rail instead. Closing
 * resets the query, so the field shows the selection again next time, and
 * returns focus to the trigger, which the APG dialog contract asks for.
 */
function onOpenChanged(value: boolean): void {
  if (value) {
    syncActiveToSelection();
    set(focusedPane, 'rail');
    set(drillStep, 'category');
    resetHighlightToSelection();
    nextTick(() => (get(canType) ? get(activatorRef) : get(railRef))?.focus({ preventScroll: true }));
  }
  else {
    set(searchInput, '');
    nextTick(() => get(activatorRef)?.focus({ preventScroll: true }));
  }
}

watch(isOpen, onOpenChanged);
</script>

<template>
  <component
    :is="shell"
    v-model="isOpen"
    v-bind="{ ...$attrs, ...shellProps }"
  >
    <template #activator="{ attrs }">
      <slot
        name="activator"
        v-bind="{ attrs, isOpen, item: selectedItem, open, text: selectedText }"
      >
        <div :class="activatorUi.wrapper()">
          <RuiFieldLabel
            v-if="resolvedLabel"
            :id="`${baseId}-label`"
            :text="resolvedLabel"
            :hidden="placement === 'hidden'"
            :required="required"
            :disabled="disabled"
          />
          <div
            ref="fieldRef"
            role="combobox"
            data-id="activator"
            :class="activatorUi.activator()"
            :aria-labelledby="resolvedLabel ? `${baseId}-label` : undefined"
            aria-haspopup="dialog"
            :aria-controls="isOpen ? `${baseId}-panel` : undefined"
            :aria-expanded="isOpen"
            :aria-disabled="disabled || undefined"
            :aria-readonly="(readOnly || !canType) || undefined"
            :aria-required="required || undefined"
            :aria-invalid="hasError || undefined"
            :aria-busy="loading || undefined"
            v-bind="readOnly ? {} : activatorHandlers(attrs)"
            @mouseenter="isHovered = true"
            @mouseleave="isHovered = false"
          >
            <span
              v-if="selectedItem && !isTyping && $slots.selection"
              data-id="selection"
              :class="activatorUi.selection()"
            >
              <slot
                name="selection.prepend"
                v-bind="{ item: selectedItem }"
              />
              <slot
                name="selection"
                v-bind="{ item: selectedItem }"
              />
            </span>
            <input
              ref="activatorRef"
              data-id="search-input"
              :value="isTyping ? searchInput : (($slots.selection && selectedItem) ? '' : (selectedText ?? ''))"
              :placeholder="isTyping ? resolvedPlaceholder : ''"
              :readonly="!canType"
              :disabled="disabled"
              :aria-invalid="hasError || undefined"
              :aria-labelledby="resolvedLabel ? `${baseId}-label` : undefined"
              class="bg-transparent outline-hidden"
              :class="[activatorUi.value(), !canType && 'cursor-pointer']"
              @input="onInput($event)"
              @keydown="onSearchKeydown($event)"
            />
            <span
              v-if="showClear"
              data-id="clear"
              :class="[activatorUi.clear(), focused && 'visible!', { 'mr-2': !dense }]"
              @click.stop.prevent="clearSelection()"
            >
              <RuiIcon
                name="lu-x"
                size="16"
              />
            </span>
            <span
              data-id="chevron"
              :class="activatorUi.iconWrapper()"
            >
              <RuiIcon
                :class="activatorUi.icon()"
                :size="dense ? 16 : 20"
                name="lu-chevron-down"
              />
            </span>
            <RuiProgress
              v-if="loading"
              :class="activatorUi.progress()"
              color="primary"
              thickness="3"
              variant="indeterminate"
            />
            <fieldset :class="activatorUi.fieldset()" />
          </div>
          <RuiFormTextDetail
            v-if="detailsMode !== 'hidden'"
            :details="detailsMode"
            :error-messages="errorMessages"
            :success-messages="successMessages"
            :hint="hint"
          />
        </div>
      </slot>
    </template>

    <div
      :id="`${baseId}-panel`"
      :class="ui.root({ class: cn(classNames?.root) })"
      data-id="panel"
    >
      <!-- On desktop the field itself is the search input, so the panel only
           needs its own search box in the mobile sheet. -->
      <div
        v-if="isMobile || $slots.header"
        :class="ui.header()"
      >
        <slot name="header">
          <div :class="ui.title()">
            {{ resolvedLabel }}
          </div>
        </slot>
        <RuiTextField
          v-if="searchable && isMobile"
          v-model="searchInput"
          :class="cn(classNames?.search)"
          :placeholder="resolvedPlaceholder"
          :dense="dense"
          prepend-icon="lu-search"
          details="hidden"
          clearable
          data-id="search"
        />
      </div>

      <div :class="ui.body()">
        <!-- Category rail (master) -->
        <div
          v-show="showRail"
          ref="railRef"
          :class="ui.rail({ class: cn(classNames?.rail) })"
          role="tablist"
          aria-orientation="vertical"
          :aria-label="resolvedLabel"
          :aria-activedescendant="focusedPane === 'rail' && activeRailIndex >= 0 ? `${baseId}-cat-${activeRailIndex}` : undefined"
          tabindex="0"
          data-id="rail"
          @focus="focusedPane = 'rail'"
          @keydown.down.prevent="moveRail(1)"
          @keydown.up.prevent="moveRail(-1)"
          @keydown.right.prevent="enterDetail()"
          @keydown.enter.prevent="enterDetail()"
          @keydown.home.prevent="setActiveCategory(railEntries[0]?.category ?? null)"
          @keydown.end.prevent="setActiveCategory(railEntries[railEntries.length - 1]?.category ?? null)"
        >
          <RuiButton
            v-for="(entry, index) in railEntries"
            :id="`${baseId}-cat-${index}`"
            :key="entry.category ?? '__all__'"
            role="tab"
            variant="list"
            :size="dense ? 'sm' : undefined"
            :active="entry.category === activeCategory"
            :aria-selected="entry.category === activeCategory"
            tabindex="-1"
            :data-highlighted="focusedPane === 'rail' && index === activeRailIndex"
            :data-category="entry.category ?? '__all__'"
            @click="onCategoryClick(entry.category)"
          >
            <slot
              name="category"
              v-bind="{ active: entry.category === activeCategory, category: entry.category, count: entry.count, label: entry.label }"
            >
              <span class="truncate">{{ entry.label }}</span>
              <span :class="ui.railCount()">{{ entry.count }}</span>
            </slot>
          </RuiButton>
        </div>

        <!-- Detail pane -->
        <div
          v-show="showDetail"
          ref="detailRef"
          :class="ui.detail({ class: cn(classNames?.detail) })"
          role="listbox"
          :aria-label="activeCategory ?? resolvedAllLabel"
          :aria-activedescendant="focusedPane === 'detail' && !isEmpty ? `${baseId}-opt-${highlightedItemIndex}` : undefined"
          tabindex="0"
          data-id="detail"
          @focus="focusedPane = 'detail'"
          @keydown.down.prevent="moveItem(1)"
          @keydown.up.prevent="moveItem(-1)"
          @keydown.left.prevent="backToRail()"
          @keydown.home.prevent="highlightedItemIndex = 0"
          @keydown.end.prevent="highlightedItemIndex = detailItems.length - 1"
          @keydown.enter.prevent="selectHighlighted()"
          @keydown.space.prevent="selectHighlighted()"
        >
          <template v-if="mode === 'drill' && showDetail">
            <button
              type="button"
              :class="ui.backButton()"
              data-id="back"
              @click="backToRail()"
            >
              <RuiIcon
                name="lu-chevron-left"
                size="18"
              />
              <span>{{ activeCategory ?? resolvedAllLabel }}</span>
            </button>
          </template>

          <slot
            v-if="isEmpty"
            name="empty"
          >
            <div :class="ui.empty()">
              {{ resolvedEmptyText }}
            </div>
          </slot>

          <template
            v-for="row in detailRows"
            v-else
            :key="row.type === 'header' ? `h-${row.category}` : `i-${row.index}`"
          >
            <div
              v-if="row.type === 'header'"
              :class="ui.subheader()"
              role="presentation"
            >
              {{ row.category }}
            </div>
            <RuiButton
              v-else
              :id="`${baseId}-opt-${row.index}`"
              role="option"
              variant="list"
              :size="dense ? 'sm' : undefined"
              :active="isSelected(row.item)"
              :aria-selected="isSelected(row.item)"
              tabindex="-1"
              :data-highlighted="focusedPane === 'detail' && row.index === highlightedItemIndex"
              :class="{ [ui.highlighted()]: focusedPane === 'detail' && row.index === highlightedItemIndex && !isSelected(row.item) }"
              @click="selectItem(row.item)"
            >
              <template
                v-if="$slots['item.prepend']"
                #prepend
              >
                <slot
                  name="item.prepend"
                  v-bind="{ active: row.index === highlightedItemIndex, item: row.item, selected: isSelected(row.item) }"
                />
              </template>
              <slot
                name="item"
                v-bind="{ active: row.index === highlightedItemIndex, item: row.item, selected: isSelected(row.item) }"
              >
                {{ getText(row.item) }}
              </slot>
              <template
                v-if="$slots['item.append']"
                #append
              >
                <slot
                  name="item.append"
                  v-bind="{ active: row.index === highlightedItemIndex, item: row.item, selected: isSelected(row.item) }"
                />
              </template>
            </RuiButton>
          </template>
        </div>
      </div>

      <div
        v-if="$slots.footer"
        :class="ui.footer()"
      >
        <slot
          name="footer"
          v-bind="{ close }"
        />
      </div>
    </div>
  </component>
</template>
