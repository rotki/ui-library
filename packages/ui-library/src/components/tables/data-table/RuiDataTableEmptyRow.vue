<script lang="ts" setup>
import { computed } from 'vue';
import { useDataTableStyling } from '@/components/tables/data-table/context';
import RuiTableEmptyState from '@/components/tables/RuiTableEmptyState.vue';
import { useRuiI18n } from '@/composables/use-rui-i18n';

interface EmptyContent {
  label?: string;
  description?: string;
}

const { empty } = defineProps<{
  empty?: EmptyContent;
}>();

defineSlots<{
  'no-data'?: () => any;
  'empty-description'?: () => any;
}>();

const { t } = useRuiI18n();

const { classes, colspan } = useDataTableStyling();

// the table's own text applies only when the caller passed no `empty` at all
const content = computed<EmptyContent>(() => empty ?? { label: t('rui.data_table.empty') });
</script>

<template>
  <tr
    :class="classes.trEmpty"
    data-id="row-empty"
  >
    <Transition
      appear
      enter-active-class="transition ease-out duration-200 delay-200"
      enter-from-class="opacity-0 translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition ease-in duration-150"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 translate-y-1"
    >
      <td
        :class="classes.td"
        :colspan="colspan"
      >
        <slot name="no-data">
          <RuiTableEmptyState
            :label="content.label"
            :description="content.description"
          >
            <template
              v-if="$slots['empty-description']"
              #description
            >
              <slot name="empty-description" />
            </template>
          </RuiTableEmptyState>
        </slot>
      </td>
    </Transition>
  </tr>
</template>
