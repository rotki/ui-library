<script setup lang="ts" generic="T extends File | File[] | undefined">
import type { RuiI18nKeyParams } from '@/i18n/messages';
import type { RuiIcons } from '@/icons';
import type { InputAttributes } from '@/types/attributes';
import { useDropZone } from '@vueuse/core';
import { get, set } from '@vueuse/shared';
import { computed, type Ref, ref, useTemplateRef, watch } from 'vue';
import RuiFormTextDetail from '@/components/helpers/RuiFormTextDetail.vue';
import RuiIcon from '@/components/icons/RuiIcon.vue';
import RuiProgress from '@/components/progress/RuiProgress.vue';
import { useRuiI18n } from '@/composables/use-rui-i18n';
import { type FormDetails, useFormDetails, useFormTextDetail } from '@/utils/form-text-detail';
import { formatFileSize, getNonRootAttrs, getRootAttrs } from '@/utils/helpers';

export type FileUploadErrorCode = 'too_many' | 'wrong_type' | 'too_large';

/**
 * Why a selection was rejected. `code` and `params` let an app word or handle each case itself;
 * `message` is the text the component shows, from the `rui.file_upload.<code>` translation key.
 */
export type FileUploadError = {
  [Code in FileUploadErrorCode]: {
    code: Code;
    params: RuiI18nKeyParams<`rui.file_upload.${Code}`>;
    message: string;
  };
}[FileUploadErrorCode];

export interface FileUploadProps {
  /** File type filter (HTML accept attribute syntax). e.g. '.csv', 'image/*', '.png,.jpg' */
  accept?: string;
  /** Allow multiple file selection. */
  multiple?: boolean;
  disabled?: boolean;
  /** Shows a loading overlay (consumer-driven, e.g. while uploading). */
  loading?: boolean;
  /** Upload progress 0-100. When provided alongside `loading`, the overlay shows a determinate progress bar with percentage. */
  progress?: number;
  /** Renders the success state border/icon. Consumer toggles back to false. */
  uploaded?: boolean;
  /** Optional max size per file in bytes; failures emit `error` and set internal error state. */
  maxSize?: number;
  /** External error messages (e.g. from Vuelidate). Shown via the standard form detail block. */
  errorMessages?: string | string[];
  /** Hint text below the dropzone. */
  hint?: string;
  /** Disable drag-and-drop; the dropzone becomes click-only (matches rotki.com use case). */
  noDrop?: boolean;
  /**
   * Replace the default "Drag and drop or \{button\}" copy. With `noDrop` the default is empty, so only the button shows.
   * The defaults of this and the other texts, error messages included, come from the `rui.file_upload.*` translation keys.
   */
  uploadText?: string;
  /** Label shown on the inline button when no file is selected. */
  clickToUploadText?: string;
  /** Label shown on the inline button when one or more files are already selected. */
  replaceText?: string;
  /** The line under the dropzone for its hint and errors: `reserve`, `auto` or `hidden`; falls back to the nearest `RuiFieldDefaults`, then the app default, then `reserve`. */
  details?: FormDetails;
  /** @deprecated Use `details="hidden"`. Removed in 4.0. */
  hideDetails?: boolean;
}

defineOptions({
  name: 'RuiFileUpload',
  inheritAttrs: false,
});

/**
 * The picked file, or `undefined`; with `multiple`, the picked files in an array. `T` is the bound
 * value's type, so a `Ref<File[]>` takes the update as is. The component writes through the wider
 * ref, in the shape `multiple` asks for.
 */
const modelValue: Ref<File | File[] | undefined> = defineModel<T>({ required: true });

const {
  accept = '*',
  multiple = false,
  disabled = false,
  loading = false,
  progress = undefined,
  uploaded = false,
  maxSize = undefined,
  errorMessages = [],
  hint = '',
  noDrop = false,
  uploadText = undefined,
  clickToUploadText = undefined,
  replaceText = undefined,
  details = undefined,
  hideDetails = false,
} = defineProps<FileUploadProps & /* @vue-ignore */ Omit<InputAttributes, keyof FileUploadProps | 'onError'>>();

const emit = defineEmits<{
  /** The rejection's text. `error-detail` carries the same rejection with its code and parameters. */
  'error': [message: string];
  'error-detail': [error: FileUploadError];
}>();

defineSlots<{
  preview?: (props: { files: File[]; remove: () => void }) => any;
  icon?: () => any;
  description?: () => any;
}>();

const { t } = useRuiI18n();

const wrapper = useTemplateRef<HTMLDivElement>('wrapper');
const input = useTemplateRef<HTMLInputElement>('input');
const internalError = ref<string>('');

const files = computed<File[]>(() => {
  const value = get(modelValue);
  if (!value)
    return [];
  return Array.isArray(value) ? value : [value];
});

const hasFiles = computed<boolean>(() => get(files).length > 0);

const progressLabel = computed<string | undefined>(() => {
  const value = progress;
  return value === undefined ? undefined : `${Math.round(value)}%`;
});

const combinedErrorMessages = computed<string[]>(() => {
  const external = Array.isArray(errorMessages) ? errorMessages : [errorMessages];
  const internal = get(internalError);
  return [...external.filter(Boolean), ...(internal ? [internal] : [])];
});

const { hasError } = useFormTextDetail(combinedErrorMessages, () => []);
const detailsMode = useFormDetails(() => details, () => hideDetails);

// a click-only dropzone does not offer dragging
const resolvedUploadText = computed<string>(() => uploadText ?? (noDrop ? '' : t('rui.file_upload.drop_prefix')));
const resolvedClickToUploadText = computed<string>(() => clickToUploadText ?? t('rui.file_upload.click_to_upload'));
const resolvedReplaceText = computed<string>(() => replaceText ?? t('rui.file_upload.replace'));

type WellTone = 'primary' | 'error' | 'success';

// the icon well follows the dropzone's state, like its border
const wellTone = computed<WellTone>(() => {
  if (get(hasError))
    return 'error';
  if (uploaded)
    return 'success';
  return 'primary';
});

const wellIcon = computed<RuiIcons>(() => {
  const tone = get(wellTone);
  if (tone === 'error')
    return 'lu-circle-alert';
  if (tone === 'success')
    return 'lu-circle-check';
  return 'lu-file-up';
});

// the 10% tint vanishes on a dark page, so dark doubles it
const wellClasses: Record<WellTone, string> = {
  primary: 'bg-rui-primary-soft dark:bg-rui-primary/20',
  error: 'bg-rui-error-soft dark:bg-rui-error/20',
  success: 'bg-rui-success-soft dark:bg-rui-success/20',
};

function matchesAccept(file: File, acceptString: string): boolean {
  if (!acceptString || acceptString === '*' || acceptString === '*/*')
    return true;

  const fileName = file.name.toLowerCase();
  const fileExtension = fileName.includes('.') ? fileName.slice(fileName.lastIndexOf('.')) : '';
  const fileType = file.type.toLowerCase();
  const acceptTypes = acceptString.split(',').map(value => value.trim().toLowerCase()).filter(Boolean);

  return acceptTypes.some((type) => {
    if (type.startsWith('.'))
      return type === fileExtension;
    if (type.endsWith('/*'))
      return fileType.startsWith(type.slice(0, -1));
    return type === fileType;
  });
}

function reportError(error: FileUploadError): void {
  set(internalError, error.message);
  emit('error', error.message);
  emit('error-detail', error);
}

function clearInternalError(): void {
  set(internalError, '');
}

function validate(candidates: File[]): File[] | undefined {
  if (candidates.length === 0)
    return undefined;

  if (!multiple && candidates.length > 1) {
    reportError({ code: 'too_many', message: t('rui.file_upload.too_many'), params: {} });
    return undefined;
  }

  for (const file of candidates) {
    if (accept && !matchesAccept(file, accept)) {
      const params = { accept };
      reportError({ code: 'wrong_type', message: t('rui.file_upload.wrong_type', params), params });
      return undefined;
    }
    if (maxSize !== undefined && file.size > maxSize) {
      const params = { name: file.name, size: formatFileSize(maxSize) };
      reportError({ code: 'too_large', message: t('rui.file_upload.too_large', params), params });
      return undefined;
    }
  }

  return candidates;
}

function setFiles(candidates: File[]): void {
  const validated = validate(candidates);
  if (!validated)
    return;
  clearInternalError();
  set(modelValue, multiple ? validated : validated[0]);
}

function removeFile(target?: File): void {
  clearInternalError();
  const inputEl = get(input);
  if (inputEl)
    inputEl.value = '';

  if (!target || !multiple) {
    set(modelValue, multiple ? [] : undefined);
    return;
  }

  const remaining = get(files).filter(file => file !== target);
  set(modelValue, remaining);
}

function onSelect(event: Event): void {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || !target.files)
    return;
  const picked = Array.from(target.files);
  // the model owns the selection; a cleared input fires `change` for the same file again
  target.value = '';
  setFiles(picked);
}

function onDrop(dropped: File[] | null): void {
  if (disabled || noDrop || !dropped || dropped.length === 0)
    return;
  setFiles(dropped);
}

const { isOverDropZone } = useDropZone(wrapper, {
  onDrop,
});

function openPicker(): void {
  if (disabled)
    return;
  get(input)?.click();
}

watch(() => errorMessages, () => clearInternalError());

defineExpose({
  removeFile: () => removeFile(),
  openPicker,
});
</script>

<template>
  <div v-bind="getRootAttrs($attrs)">
    <div
      ref="wrapper"
      class="p-4 border border-rui-outline dark:border-rui-neutral-400 rounded-rui-panel w-full relative border-dashed transition"
      :class="{
        'border-rui-primary! bg-rui-primary-subtle': isOverDropZone && !disabled && !noDrop,
        'border-rui-error! border-solid! bg-rui-error-subtle': hasError,
        'border-rui-success! border-solid! bg-rui-success-subtle': uploaded,
        'opacity-60 pointer-events-none': disabled,
      }"
      :data-disabled="disabled || undefined"
      :data-uploaded="uploaded || undefined"
      :data-error="hasError ? '' : undefined"
      :data-drop-active="isOverDropZone || undefined"
    >
      <div
        class="flex flex-col items-center justify-center gap-3"
        :class="{ 'opacity-0': loading }"
      >
        <slot
          name="preview"
          :files="files"
          :remove="() => removeFile()"
        >
          <div
            v-if="hasFiles"
            class="flex flex-col gap-1 w-full"
            data-id="file-list"
          >
            <div
              v-for="file in files"
              :key="`${file.name}-${file.lastModified}`"
              class="flex items-center gap-2 bg-rui-primary-soft dark:bg-rui-primary/20 rounded-full pl-3 pr-1 py-1"
              data-id="file-item"
            >
              <RuiIcon
                name="lu-file"
                color="primary"
                size="20"
              />
              <div class="flex-1 overflow-hidden min-w-0">
                <div
                  class="text-sm leading-5 truncate"
                  :title="file.name"
                >
                  {{ file.name }}
                </div>
                <div class="text-rui-text-secondary text-xs leading-3">
                  {{ formatFileSize(file.size) }}
                </div>
              </div>
              <button
                type="button"
                class="p-1 rounded-full hover:bg-rui-hover transition focus-visible:focus-ring outline-hidden"
                :disabled="disabled"
                :aria-label="t('rui.file_upload.remove', { name: file.name })"
                data-id="remove-file"
                @click="removeFile(file)"
              >
                <RuiIcon
                  name="lu-x"
                  size="16"
                />
              </button>
            </div>
          </div>
          <div
            v-else
            class="h-10 w-10 rounded-full flex items-center justify-center"
            :class="wellClasses[wellTone]"
            data-id="icon-well"
          >
            <slot name="icon">
              <RuiIcon
                :name="wellIcon"
                :color="wellTone"
                :class="{ 'dark:text-rui-primary-lighter': wellTone === 'primary' }"
              />
            </slot>
          </div>
        </slot>

        <div class="text-center text-sm">
          <slot name="description">
            <div class="flex items-center justify-center gap-1 flex-wrap">
              <span v-if="resolvedUploadText">{{ resolvedUploadText }}</span>
              <button
                type="button"
                class="text-rui-primary dark:text-rui-primary-lighter underline disabled:no-underline disabled:text-rui-text-disabled"
                :class="{ 'first-letter:uppercase': !resolvedUploadText }"
                :disabled="disabled"
                data-id="open-picker"
                @click="openPicker()"
              >
                {{ hasFiles ? resolvedReplaceText : resolvedClickToUploadText }}
              </button>
            </div>
          </slot>
        </div>

        <input
          ref="input"
          type="file"
          :accept="accept"
          :multiple="multiple"
          :disabled="disabled"
          hidden
          data-id="file-input"
          v-bind="getNonRootAttrs($attrs, ['class', 'onChange'])"
          @change="onSelect($event)"
        />
      </div>

      <div
        v-if="loading"
        class="flex flex-col items-center justify-center absolute h-full w-full top-0 left-0 gap-2"
        data-id="loading"
      >
        <RuiProgress
          circular
          :variant="progress === undefined ? 'indeterminate' : 'determinate'"
          :value="progress"
          color="primary"
          size="40"
        />
        <div
          v-if="progressLabel"
          class="text-xs text-rui-text-secondary"
          data-id="progress-label"
          v-text="progressLabel"
        />
      </div>
    </div>
    <RuiFormTextDetail
      v-if="detailsMode !== 'hidden'"
      :details="detailsMode"
      :error-messages="combinedErrorMessages"
      :hint="hint"
    />
  </div>
</template>
