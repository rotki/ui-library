import { describe, expect, it } from 'vitest';
import RuiAvatar from '@/components/avatars/RuiAvatar.vue';
import RuiAvatarGroup from '@/components/avatars/RuiAvatarGroup.vue';
import { RUI_I18N_INJECTION_KEY, type RuiI18nProvider } from '@/composables/use-rui-i18n';
import { createMounter, type MountedWrapper } from '~/tests/helpers/mount-component';

const createWrapper = createMounter(RuiAvatarGroup, {
  global: {
    components: { RuiAvatar },
  },
});

describe('components/avatars/RuiAvatarGroup.vue', () => {
  let wrapper: MountedWrapper<typeof RuiAvatarGroup>;

  it('renders all children when max is not set', () => {
    wrapper = createWrapper({
      slots: {
        default: `
          <RuiAvatar text="AB" />
          <RuiAvatar text="CD" />
          <RuiAvatar text="EF" />
        `,
      },
    });

    const items = wrapper.findAllComponents(RuiAvatar);
    expect(items).toHaveLength(3);
    expect(wrapper.find('[data-id="avatar-group-surplus"]').exists()).toBeFalsy();
  });

  it('slices children to max and renders +N surplus', () => {
    wrapper = createWrapper({
      props: { max: 2 },
      slots: {
        default: `
          <RuiAvatar text="AB" />
          <RuiAvatar text="CD" />
          <RuiAvatar text="EF" />
          <RuiAvatar text="GH" />
        `,
      },
    });

    const surplus = wrapper.find('[data-id="avatar-group-surplus"]');
    expect(surplus.exists()).toBeTruthy();
    expect(surplus.text()).toBe('+2');
    expect(surplus.findComponent(RuiAvatar).attributes('aria-label')).toBe('+2 more');
  });

  it('takes the surplus name from the app translations', () => {
    const translator: RuiI18nProvider = {
      t: (key: string, params?: Record<string, unknown>): string => `${String(params?.count)} weitere`,
      te: (key: string): boolean => key === 'rui.avatar_group.more',
    };

    wrapper = createWrapper({
      props: { max: 1 },
      slots: { default: '<RuiAvatar text="AB" /><RuiAvatar text="CD" />' },
      global: { provide: { [RUI_I18N_INJECTION_KEY]: translator } },
    });

    expect(wrapper.find('[data-id="avatar-group-surplus"]').findComponent(RuiAvatar).attributes('aria-label')).toBe('1 weitere');
  });

  it('uses total prop to override surplus count', () => {
    wrapper = createWrapper({
      props: { max: 2, total: 42 },
      slots: {
        default: `
          <RuiAvatar text="AB" />
          <RuiAvatar text="CD" />
          <RuiAvatar text="EF" />
        `,
      },
    });

    expect(wrapper.find('[data-id="avatar-group-surplus"]').text()).toBe('+40');
  });

  it('uses surplus slot override', () => {
    wrapper = createWrapper({
      props: { max: 1 },
      slots: {
        default: `
          <RuiAvatar text="AB" />
          <RuiAvatar text="CD" />
          <RuiAvatar text="EF" />
        `,
        surplus: '<span data-test="surplus">custom {{ params.count }}</span>',
      },
    });

    const surplus = wrapper.find('[data-test="surplus"]');
    expect(surplus.exists()).toBeTruthy();
  });

  it('injects size into children without explicit size', () => {
    wrapper = createWrapper({
      props: { size: 'lg' },
      slots: {
        default: '<RuiAvatar text="AB" />',
      },
    });

    const child = wrapper.find('[data-id="avatar-root"]');
    expect(child.attributes('data-size')).toBe('lg');
  });

  it('child explicit size wins over injected', () => {
    wrapper = createWrapper({
      props: { size: 'lg' },
      slots: {
        default: '<RuiAvatar text="AB" size="sm" />',
      },
    });

    const child = wrapper.find('[data-id="avatar-root"]');
    expect(child.attributes('data-size')).toBe('sm');
  });

  it('injects variant into children', () => {
    wrapper = createWrapper({
      props: { variant: 'square' },
      slots: {
        default: '<RuiAvatar text="AB" />',
      },
    });

    expect(wrapper.find('[data-id="avatar-root"]').attributes('data-variant')).toBe('square');
  });

  it('exposes data-id on group root', () => {
    wrapper = createWrapper({
      slots: { default: '<RuiAvatar text="AB" />' },
    });
    expect(wrapper.find('[data-id="avatar-group"]').exists()).toBeTruthy();
  });

  it('shapes the item ring after the variant', async () => {
    wrapper = createWrapper({
      props: { variant: 'circular' },
      slots: { default: '<RuiAvatar text="AB" />' },
    });
    const item = (): string[] => wrapper.find('[data-id="avatar-group"] > span').classes();
    expect(item()).toContain('rounded-full');

    await wrapper.setProps({ variant: 'rounded' });
    expect(item()).toContain('rounded-rui-control');

    await wrapper.setProps({ variant: 'square' });
    expect(item()).toContain('rounded-none');
  });

  it('scales the overlap with the avatar size and keeps numeric spacing as is', async () => {
    wrapper = createWrapper({
      props: { size: 'md', spacing: 'md' },
      slots: { default: '<RuiAvatar text="AB" /><RuiAvatar text="CD" />' },
    });
    const second = (): string => wrapper.findAll('[data-id="avatar-group"] > span')[1]?.attributes('style') ?? '';
    expect(second()).toContain('margin-inline-start: -2px');

    await wrapper.setProps({ size: '2xl' });
    expect(second()).toContain('margin-inline-start: -4px');

    await wrapper.setProps({ spacing: -10 });
    expect(second()).toContain('margin-inline-start: -10px');
  });
});
