<script lang="ts" setup>
import type { HTMLAttributes } from 'vue';
import { get, set } from '@vueuse/shared';
import RuiButton from '@/components/buttons/button/RuiButton.vue';
import RuiIcon from '@/components/icons/RuiIcon.vue';
import RuiProgress from '@/components/progress/RuiProgress.vue';
import { FooterStepperVariant } from '@/components/steppers/footer-stepper-variant';
import { useRuiI18n } from '@/composables/use-rui-i18n';
import { footerStepperStyles } from './footer-stepper-styles';

export interface Props {
  pages: number;
  variant?: FooterStepperVariant;
  arrowButtons?: boolean;
  hideButtons?: boolean;
}

defineOptions({
  name: 'RuiFooterStepper',
});

const modelValue = defineModel<number>({ default: 1 });

const {
  pages,
  variant: variantProp = FooterStepperVariant.numeric,
  arrowButtons = false,
  hideButtons = false,
} = defineProps<Props & /* @vue-ignore */ Omit<HTMLAttributes, keyof Props>>();

const { t } = useRuiI18n();

function onChange(delta: number): void {
  set(modelValue, get(modelValue) + delta);
}

function onPrev(): void {
  if (get(modelValue) > 1)
    onChange(-1);
}

function onNext(): void {
  if (get(modelValue) < pages)
    onChange(1);
}

function onClick(index: number): void {
  onChange(index - get(modelValue));
}
</script>

<template>
  <div
    role="navigation"
    :aria-label="t('rui.footer_stepper.label')"
    class="flex items-center justify-between gap-x-4 transition-all duration-150"
    :data-variant="variantProp"
  >
    <template v-if="variantProp === FooterStepperVariant.pill">
      <div
        data-id="pills"
        class="flex w-full gap-x-3"
      >
        <span
          v-for="i in pages"
          :key="i"
          :aria-current="modelValue === i ? 'step' : undefined"
          :class="footerStepperStyles.pill({ active: modelValue === i })"
        />
      </div>
    </template>
    <template v-else>
      <RuiButton
        v-if="!hideButtons"
        data-id="prev"
        :aria-label="arrowButtons ? t('rui.footer_stepper.previous') : undefined"
        :disabled="modelValue <= 1"
        :icon="arrowButtons"
        :size="arrowButtons ? 'sm' : undefined"
        :variant="arrowButtons ? 'outlined' : 'text'"
        :color="arrowButtons ? undefined : 'primary'"
        @click="onPrev()"
      >
        <template
          v-if="!arrowButtons"
          #prepend
        >
          <RuiIcon name="lu-chevron-left" />
        </template>
        <span v-if="!arrowButtons">{{ t('rui.footer_stepper.back') }}</span>
        <RuiIcon
          v-else
          name="lu-chevron-left"
        />
      </RuiButton>
      <span
        v-if="variantProp === FooterStepperVariant.numeric"
        data-id="numeric"
        class="text-sm tabular-nums text-rui-text-secondary"
      >
        {{ modelValue }}/{{ pages }}
      </span>
      <div
        v-else-if="variantProp === FooterStepperVariant.bullet"
        data-id="bullets"
        class="flex items-center gap-x-1.5"
      >
        <button
          v-for="i in pages"
          :key="i"
          type="button"
          :aria-label="t('rui.footer_stepper.step', { step: i })"
          :aria-current="modelValue === i ? 'step' : undefined"
          :class="footerStepperStyles.bullet({ active: modelValue === i })"
          @click="onClick(i)"
        />
      </div>
      <RuiProgress
        v-else-if="variantProp === FooterStepperVariant.progress"
        class="max-w-[60%]"
        color="primary"
        :value="(modelValue / pages) * 100"
      />
      <RuiButton
        v-if="!hideButtons"
        data-id="next"
        :aria-label="arrowButtons ? t('rui.footer_stepper.next') : undefined"
        :disabled="modelValue >= pages"
        :icon="arrowButtons"
        :size="arrowButtons ? 'sm' : undefined"
        :variant="arrowButtons ? 'outlined' : 'text'"
        :color="arrowButtons ? undefined : 'primary'"
        @click="onNext()"
      >
        <span v-if="!arrowButtons">{{ t('rui.footer_stepper.next') }}</span>
        <RuiIcon
          v-else
          name="lu-chevron-right"
        />
        <template
          v-if="!arrowButtons"
          #append
        >
          <RuiIcon name="lu-chevron-right" />
        </template>
      </RuiButton>
    </template>
  </div>
</template>
