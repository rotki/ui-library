<script lang="ts" setup>
import { get } from '@vueuse/shared';
import { computed, defineComponent, type HTMLAttributes, provide, type VNode } from 'vue';
import {
  avatarGroupInjectionKey,
  AvatarGroupSpacing,
  type AvatarSize,
  type AvatarVariant,
  resolveAvatarGroupSpacingPx,
  resolveAvatarSizePx,
} from '@/components/avatars/avatar-props';
import RuiAvatar from '@/components/avatars/RuiAvatar.vue';
import { useRuiI18n } from '@/composables/use-rui-i18n';
import { flattenVNodes } from '@/utils/vnodes';
import { groupStyles } from './avatar-group-styles';

export interface Props {
  size?: AvatarSize | number;
  variant?: AvatarVariant;
  max?: number;
  total?: number;
  /**
   * How much each avatar overlaps the previous one. The tokens name the
   * amount of overlap, so `lg` overlaps the most and `sm` the least; they
   * scale with the avatar size. A number is the inline margin in pixels and
   * should be negative to overlap.
   */
  spacing?: AvatarGroupSpacing | number;
}

defineOptions({
  name: 'RuiAvatarGroup',
});

const {
  size,
  variant = 'circular',
  max,
  total,
  spacing = AvatarGroupSpacing.md,
} = defineProps<Props & /* @vue-ignore */ Omit<HTMLAttributes, keyof Props>>();

const slots = defineSlots<{
  default?: () => VNode[];
  surplus?: (props: { count: number }) => any;
}>();

const { t } = useRuiI18n();

const resolvedSize = computed<AvatarSize | number>(() => size ?? 'md');

const VNodeRenderer = defineComponent<{ vnode: VNode }>({
  props: ['vnode'],
  setup(props) {
    return (): VNode => props.vnode;
  },
});

provide(avatarGroupInjectionKey, computed(() => ({ size: get(resolvedSize), variant })));

const children = computed<VNode[]>(() => flattenVNodes(slots.default?.()));

const visible = computed<VNode[]>(() => {
  if (max === undefined)
    return get(children);
  return get(children).slice(0, max);
});

const surplusCount = computed<number>(() => {
  const totalCount = total ?? get(children).length;
  const shown = get(visible).length;
  return Math.max(0, totalCount - shown);
});

const spacingPx = computed<number>(() => resolveAvatarGroupSpacingPx(spacing, get(resolvedSize)));

// The configured spacing, which is already negative, so the items overlap
const ringOffsetPx = computed<number>(() => get(spacingPx));

const itemStyle = computed<Record<string, string>>(() => ({
  marginInlineStart: `${get(ringOffsetPx)}px`,
}));

const firstItemStyle = computed<Record<string, string>>(() => ({
  marginInlineStart: '0',
}));

const avatarPx = computed<number>(() => resolveAvatarSizePx(get(resolvedSize)));

const ui = computed<ReturnType<typeof groupStyles>>(() => groupStyles({ variant }));
</script>

<template>
  <div
    :class="ui.root()"
    data-id="avatar-group"
    :data-size="typeof resolvedSize === 'string' ? resolvedSize : undefined"
    :data-variant="variant"
  >
    <span
      v-for="(child, index) in visible"
      :key="child.key ?? index"
      :class="ui.item()"
      :style="index === 0 ? firstItemStyle : itemStyle"
    >
      <VNodeRenderer :vnode="child" />
    </span>
    <span
      v-if="surplusCount > 0"
      :class="ui.item()"
      :style="visible.length === 0 ? firstItemStyle : itemStyle"
      data-id="avatar-group-surplus"
    >
      <slot
        name="surplus"
        :count="surplusCount"
      >
        <RuiAvatar
          :size="resolvedSize"
          :variant="variant"
          :alt="t('rui.avatar_group.more', { count: surplusCount })"
          :style="{ width: `${avatarPx}px`, height: `${avatarPx}px` }"
        >
          <span :class="ui.surplus()">+{{ surplusCount }}</span>
        </RuiAvatar>
      </slot>
    </span>
  </div>
</template>
