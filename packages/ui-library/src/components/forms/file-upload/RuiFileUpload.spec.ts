import { type ComponentMountingOptions, mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import RuiFileUpload from '@/components/forms/file-upload/RuiFileUpload.vue';
import { RUI_I18N_INJECTION_KEY, type RuiI18nProvider } from '@/composables/use-rui-i18n';
import { createMounter, type MountedWrapper } from '~/tests/helpers/mount-component';

const createWrapper = createMounter(RuiFileUpload, {
  global: { stubs: ['rui-icon', 'rui-progress'] },
});

function makeFile(name: string, options: { type?: string; size?: number } = {}) {
  const { type = 'text/plain', size = 10 } = options;
  const file = new File(['x'.repeat(size)], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

function emitChange(wrapper: MountedWrapper<typeof RuiFileUpload>, files: File[]): Promise<void> {
  const input = wrapper.find<HTMLInputElement>('input[type=file]');
  Object.defineProperty(input.element, 'files', {
    value: files,
    configurable: true,
  });
  return input.trigger('change');
}

describe('components/forms/file-upload/RuiFileUpload.vue', () => {
  let wrapper: MountedWrapper<typeof RuiFileUpload>;

  it('renders the dropzone with default copy and no file', () => {
    wrapper = createWrapper({ props: { modelValue: undefined } });
    expect(wrapper.text()).toContain('Drag and drop or');
    expect(wrapper.text()).toContain('click to upload');
    expect(wrapper.find('[data-id=file-list]').exists()).toBeFalsy();
  });

  it('drops the drag and drop copy when noDrop is set', () => {
    wrapper = createWrapper({ props: { modelValue: undefined, noDrop: true } });
    expect(wrapper.text()).not.toContain('Drag and drop');
    expect(wrapper.text()).toContain('click to upload');
  });

  it('tints the icon well with the error color on error', () => {
    wrapper = createWrapper({ props: { modelValue: undefined, errorMessages: ['Bad file'] } });
    expect(wrapper.find('[data-id=icon-well]').classes()).toContain('bg-rui-error-soft');
  });

  it('emits the selected file via v-model', async () => {
    wrapper = createWrapper({ props: { modelValue: undefined } });
    const file = makeFile('a.txt');
    await emitChange(wrapper, [file]);
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([file]);
  });

  it('clears the input after a pick so the same file can be picked again', async () => {
    wrapper = createWrapper({ props: { modelValue: undefined } });
    const input = wrapper.find<HTMLInputElement>('input[type=file]');
    let value = 'C:\\fakepath\\a.txt';
    Object.defineProperty(input.element, 'value', {
      get: () => value,
      set: (next: string) => {
        value = next;
      },
      configurable: true,
    });
    const file = makeFile('a.txt');
    await emitChange(wrapper, [file]);
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([file]);
    expect(value).toBe('');
  });

  it('emits an array when multiple is true', async () => {
    wrapper = createWrapper({ props: { modelValue: undefined, multiple: true } });
    const files = [makeFile('a.txt'), makeFile('b.txt')];
    await emitChange(wrapper, files);
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([files]);
  });

  it('rejects multiple files when multiple is false and emits error', async () => {
    wrapper = createWrapper({ props: { modelValue: undefined } });
    await emitChange(wrapper, [makeFile('a.txt'), makeFile('b.txt')]);
    expect(wrapper.emitted('update:modelValue')).toBeFalsy();
    const firstError = wrapper.emitted('error')?.[0]?.[0];
    expect(firstError).toMatch(/one file/i);
    expect(wrapper.text()).toMatch(/one file/i);
  });

  it('rejects files that do not match accept', async () => {
    wrapper = createWrapper({ props: { modelValue: undefined, accept: '.csv' } });
    await emitChange(wrapper, [makeFile('a.txt', { type: 'text/plain' })]);
    expect(wrapper.emitted('update:modelValue')).toBeFalsy();
    expect(wrapper.emitted('error')?.[0]?.[0]).toMatch(/\.csv/);
  });

  it('accepts image/* wildcard', async () => {
    wrapper = createWrapper({ props: { modelValue: undefined, accept: 'image/*' } });
    const file = makeFile('a.png', { type: 'image/png' });
    await emitChange(wrapper, [file]);
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([file]);
  });

  it('rejects files exceeding maxSize', async () => {
    wrapper = createWrapper({ props: { modelValue: undefined, maxSize: 5 } });
    await emitChange(wrapper, [makeFile('big.txt', { size: 100 })]);
    expect(wrapper.emitted('update:modelValue')).toBeFalsy();
    expect(wrapper.emitted('error')?.[0]?.[0]).toMatch(/maximum size/i);
  });

  describe('error-detail', () => {
    it('carries the code and parameters of each rejection beside its message', async () => {
      wrapper = createWrapper({ props: { modelValue: undefined, accept: '.csv', maxSize: 5, multiple: false } });

      await emitChange(wrapper, [makeFile('a.csv'), makeFile('b.csv')]);
      await emitChange(wrapper, [makeFile('a.txt')]);
      await emitChange(wrapper, [makeFile('big.csv', { size: 100 })]);

      expect(wrapper.emitted('error-detail')?.map(([detail]) => detail)).toEqual([
        { code: 'too_many', message: 'Only one file can be uploaded', params: {} },
        { code: 'wrong_type', message: 'Only .csv files are allowed', params: { accept: '.csv' } },
        { code: 'too_large', message: 'big.csv exceeds the maximum size of 5 B', params: { name: 'big.csv', size: '5 B' } },
      ]);
      expect(wrapper.emitted('error')?.map(([message]) => message)).toEqual([
        'Only one file can be uploaded',
        'Only .csv files are allowed',
        'big.csv exceeds the maximum size of 5 B',
      ]);
    });
  });

  it('renders external errorMessages without internal validation', () => {
    wrapper = createWrapper({
      props: { modelValue: undefined, errorMessages: ['external problem'] },
    });
    expect(wrapper.find('[data-error]').exists()).toBeTruthy();
    expect(wrapper.text()).toContain('external problem');
  });

  it('shows uploaded state via data attribute', () => {
    wrapper = createWrapper({ props: { modelValue: undefined, uploaded: true } });
    expect(wrapper.find('[data-uploaded]').exists()).toBeTruthy();
  });

  it('shows loading overlay', () => {
    wrapper = createWrapper({ props: { modelValue: undefined, loading: true } });
    expect(wrapper.find('[data-id=loading]').exists()).toBeTruthy();
    expect(wrapper.find('[data-id=progress-label]').exists()).toBeFalsy();
  });

  it('shows percentage label when progress is provided', () => {
    wrapper = createWrapper({ props: { modelValue: undefined, loading: true, progress: 42.6 } });
    expect(wrapper.find('[data-id=progress-label]').text()).toBe('43%');
  });

  it('disables the input when disabled', () => {
    wrapper = createWrapper({ props: { modelValue: undefined, disabled: true } });
    expect(wrapper.find('input[type=file]').attributes('disabled')).toBeDefined();
    expect(wrapper.find('[data-disabled]').exists()).toBeTruthy();
  });

  it('removeFile expose clears the v-model', async () => {
    const file = makeFile('a.txt');
    wrapper = createWrapper({ props: { modelValue: file } });
    wrapper.vm.removeFile();
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([undefined]);
  });

  it('renders a file list when files are selected', () => {
    const file = makeFile('readme.md', { size: 2048 });
    wrapper = createWrapper({ props: { modelValue: file } });
    expect(wrapper.find('[data-id=file-list]').exists()).toBeTruthy();
    expect(wrapper.text()).toContain('readme.md');
    expect(wrapper.text()).toContain('2.0 KB');
  });

  it('renders the preview slot when provided', () => {
    const file = makeFile('photo.png', { type: 'image/png' });
    wrapper = createWrapper({
      props: { modelValue: file },
      slots: {
        preview: '<div data-id="custom-preview">custom</div>',
      },
    });
    expect(wrapper.find('[data-id=custom-preview]').exists()).toBeTruthy();
    expect(wrapper.find('[data-id=file-list]').exists()).toBeFalsy();
  });

  it('removes a single file from a multiple selection', async () => {
    const files = [makeFile('a.txt'), makeFile('b.txt')];
    wrapper = createWrapper({ props: { modelValue: files, multiple: true } });
    const removeButtons = wrapper.findAll('[data-id=remove-file]');
    expect(removeButtons.length).toBeGreaterThan(0);
    await removeButtons[0]?.trigger('click');
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([[files[1]]]);
  });

  describe('with an app translator', () => {
    const messages: Record<string, string> = {
      'rui.file_upload.click_to_upload': 'datei wählen',
      'rui.file_upload.drop_prefix': 'Ziehen oder',
      'rui.file_upload.wrong_type': 'Nur {accept}',
    };

    const translator: RuiI18nProvider = {
      t: (key: string, params?: Record<string, any>): string =>
        (messages[key] ?? key).replace(/\{(\w+)\}/g, (_, name: string) => String(params?.[name] ?? '')),
      te: (key: string): boolean => key in messages,
    };

    function createTranslatedWrapper(options?: ComponentMountingOptions<typeof RuiFileUpload>) {
      return mount(RuiFileUpload, {
        ...options,
        global: { provide: { [RUI_I18N_INJECTION_KEY]: translator }, stubs: ['rui-icon', 'rui-progress'] },
      });
    }

    it('takes its default texts from the translator', () => {
      wrapper = createTranslatedWrapper({ props: { modelValue: undefined } });
      expect(wrapper.text()).toContain('Ziehen oder');
      expect(wrapper.text()).toContain('datei wählen');
    });

    it('translates a validation error with its parameters', async () => {
      wrapper = createTranslatedWrapper({ props: { modelValue: undefined, accept: '.csv' } });
      await emitChange(wrapper, [makeFile('a.txt', { type: 'text/plain' })]);
      expect(wrapper.emitted('error')?.[0]?.[0]).toBe('Nur .csv');
      expect(wrapper.emitted('error-detail')?.[0]?.[0]).toEqual({ code: 'wrong_type', message: 'Nur .csv', params: { accept: '.csv' } });
    });

    it('keeps an explicit text prop over the translation', () => {
      wrapper = createTranslatedWrapper({ props: { modelValue: undefined, clickToUploadText: 'pick one' } });
      expect(wrapper.text()).toContain('pick one');
      expect(wrapper.text()).not.toContain('datei wählen');
    });
  });
});
