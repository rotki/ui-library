<script lang="ts" setup>
import type { ButtonHTMLAttributes } from 'vue';
import type { RuiIcons } from '@/icons';
import RuiButton from '@/components/buttons/button/RuiButton.vue';
import RuiIcon from '@/components/icons/RuiIcon.vue';
import { useRuiI18n } from '@/composables/use-rui-i18n';

export interface Props {
  expanded: boolean;
  icon?: RuiIcons;
}

// the button has a fixed name with aria-expanded carrying the state; a caller's aria-label in $attrs wins
defineOptions({
  inheritAttrs: false,
});

const { expanded, icon = 'lu-chevron-down' } = defineProps<Props & /* @vue-ignore */ Omit<ButtonHTMLAttributes, keyof Props>>();

defineSlots<{
  default?: () => any;
}>();

const { t } = useRuiI18n();
</script>

<template>
  <RuiButton
    class="relative"
    :aria-label="t('rui.data_table.expand_row')"
    :aria-expanded="expanded"
    data-id="expand-button"
    icon
    size="sm"
    variant="text"
    v-bind="$attrs"
  >
    <slot>
      <RuiIcon
        class="transition"
        :class="{ 'rotate-180': expanded }"
        :name="icon"
      />
    </slot>
  </RuiButton>
</template>
