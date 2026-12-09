<script setup lang="ts">
import { useClipboard } from '@vueuse/core';
import RuiTooltip from '@/components/overlays/tooltip/RuiTooltip.vue';
import { useRuiI18n } from '@/composables/use-rui-i18n';

defineOptions({
  name: 'RuiColorDisplay',
  inheritAttrs: false,
});

const { color } = defineProps<{
  color: string;
}>();

const { t } = useRuiI18n();

const { copy, copied } = useClipboard({ source: () => color });
</script>

<template>
  <RuiTooltip
    :options="{ placement: 'top' }"
    :close-delay="400"
    :class-names="{ tooltip: 'text-center' }"
    v-bind="$attrs"
  >
    <template #activator>
      <div
        class="w-8 h-8 min-w-8 min-h-8 rounded-full cursor-pointer"
        data-id="color-display"
        :style="{ background: color }"
        @click="copy()"
      />
    </template>
    <div :class="{ 'h-0 overflow-hidden': copied }">
      {{ t('rui.color_picker.click_to_copy') }}
    </div>
    <div
      v-if="copied"
      class="text-rui-success"
    >
      {{ t('rui.color_picker.copied') }}
    </div>
  </RuiTooltip>
</template>
