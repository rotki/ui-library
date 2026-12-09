<script lang="ts" setup>
// Inspired by https://github.com/aesoper101/vue3-colorpicker/
import { whenever } from '@vueuse/core';
import { get, set } from '@vueuse/shared';
import { type HTMLAttributes, reactive, watch } from 'vue';
import RuiColorBoard from '@/components/color-picker/RuiColorBoard.vue';
import RuiColorDisplay from '@/components/color-picker/RuiColorDisplay.vue';
import RuiColorHue from '@/components/color-picker/RuiColorHue.vue';
import RuiColorInput from '@/components/color-picker/RuiColorInput.vue';
import { useRuiI18n } from '@/composables/use-rui-i18n';
import { cn } from '@/utils/tv';
import { colorPickerStyles } from './color-picker-styles';
import { Color } from './utils';

defineOptions({
  name: 'RuiColorPicker',
  inheritAttrs: false,
});

const modelValue = defineModel<string>({ default: '' });

// eslint-disable-next-line @stylistic/type-generic-spacing -- its fix deletes the comment, which keeps the attributes out of the runtime props
defineProps</* @vue-ignore */ HTMLAttributes>();

const { t } = useRuiI18n();

const state = reactive({
  color: new Color(get(modelValue)),
});

function onBoardChange({
  saturation,
  brightness,
}: {
  saturation: number;
  brightness: number;
}): void {
  state.color.saturation = saturation;
  state.color.brightness = brightness;
}

whenever(
  modelValue,
  (value: string) => {
    if (state.color.hex !== value)
      state.color = new Color(value);
  },
);

watch(
  () => state.color.hex,
  (hex: string) => {
    set(modelValue, hex);
  },
  { immediate: true },
);
</script>

<template>
  <div
    role="application"
    :aria-label="t('rui.color_picker.label')"
    data-id="color-picker"
    :class="colorPickerStyles({ class: cn($attrs.class) })"
    v-bind="{ ...$attrs, class: undefined }"
  >
    <RuiColorBoard
      :color="state.color"
      @update:board="onBoardChange($event)"
    />
    <div class="flex flex-col gap-5 p-4">
      <div class="flex items-center gap-4">
        <RuiColorDisplay :color="state.color.hexString" />
        <RuiColorHue
          v-model="state.color.hue"
          class="flex-1"
        />
      </div>

      <RuiColorInput v-model="state.color" />
    </div>
  </div>
</template>
