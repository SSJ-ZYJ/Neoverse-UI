import { markPointerModality } from '@neoverse-ui/overlay-runtime';
import {
  type ControlRadius,
  type FileUploadRejectionFormatter,
  type FileUploadRejectionReason,
  type FileUploadStatus,
  type FileUploadValidationOptions,
  formatFileSize,
  formatUploadRejections,
  resolveFileUploadLimits,
  validateUploadFiles,
} from '@neoverse-ui/tokens';
import {
  type ChangeEvent,
  type ComponentPropsWithRef,
  type DragEvent,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
  useId,
  useRef,
  useState,
} from 'react';
import { mergeClassNames } from '../../internal.js';
import { UiProgress } from '../display/progress.js';
import { RetainedFeedback } from '../motion/retained-feedback.js';
import { type FormControlValidation, resolveAriaInvalid } from './form-control.js';
import { UploadList } from './upload-list.js';

export type { FileUploadRejectionReason, FileUploadStatus };

export interface FileUploadItem {
  id: string;
  name: string;
  size: number;
  type?: string;
  status?: FileUploadStatus;
  progress?: number;
  error?: string;
  file?: File;
}

export interface FileUploadRejection {
  file: File;
  reason: FileUploadRejectionReason;
  message: string;
}

export interface UiFileUploadProps
  extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'onSelect' | 'defaultValue'> {
  value?: readonly FileUploadItem[];
  accept?: string;
  multiple?: boolean;
  maxSize?: number;
  maxFiles?: number;
  rejectBatchOnOverflow?: boolean;
  formatRejection?: FileUploadRejectionFormatter<File>;
  label?: string;
  description?: string;
  buttonLabel?: string;
  removeLabel?: string;
  retryLabel?: string;
  ariaLabel?: string;
  name?: string;
  radius?: ControlRadius;
  validation?: FormControlValidation;
  disabled?: boolean;
  readOnly?: boolean;
  onValueChange?: (items: FileUploadItem[]) => void;
  onSelect?: (files: File[]) => void;
  onReject?: (rejections: FileUploadRejection[]) => void;
  onRemove?: (id: string) => void;
  onRetry?: (id: string) => void;
  renderItem?: (
    item: FileUploadItem,
    actions: { remove: () => void; retry: () => void },
  ) => ReactNode;
}

function markPointerFocus(event: PointerEvent<HTMLElement>): void {
  event.currentTarget.dataset.neoverseFocusOrigin = 'pointer';
  markPointerModality(event.currentTarget.ownerDocument);
}

function clearPointerFocus(event: FocusEvent<HTMLElement>): void {
  delete event.currentTarget.dataset.neoverseFocusOrigin;
}

function trackRowFocus(row: HTMLLIElement | null) {
  if (!row) return;
  return () => {
    if (!row.contains(row.ownerDocument.activeElement)) return;
    row
      .closest('.ui-file-upload')
      ?.querySelector<HTMLButtonElement>(':scope > .ui-file-upload__dropzone')
      ?.focus({ preventScroll: true });
  };
}

interface UploadFeedback {
  rejections: FileUploadRejection[];
  limits: FileUploadValidationOptions;
}

const noMessages: string[] = [];

export function UiFileUpload({
  value = [],
  accept,
  multiple = false,
  maxSize,
  maxFiles,
  rejectBatchOnOverflow,
  formatRejection,
  label = 'Drop files here or browse',
  description = 'Files are validated locally before upload.',
  buttonLabel = 'Select files',
  removeLabel = 'Remove',
  retryLabel = 'Retry',
  ariaLabel,
  name,
  radius,
  validation = 'none',
  disabled = false,
  readOnly = false,
  onValueChange,
  onSelect,
  onReject,
  onRemove,
  onRetry,
  renderItem,
  className,
  'aria-invalid': explicitAriaInvalid,
  ...rest
}: UiFileUploadProps) {
  const inputId = `${useId()}-file-input`;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const sequenceRef = useRef(0);
  const [dragDepth, setDragDepth] = useState(0);
  const [feedback, setFeedback] = useState<UploadFeedback>();
  const messages = feedback
    ? formatUploadRejections(feedback.rejections, feedback.limits, formatRejection)
    : noMessages;

  const blocked = disabled || readOnly;
  const dragging = dragDepth > 0 && !blocked;
  const ariaInvalid = resolveAriaInvalid(explicitAriaInvalid, validation);

  const createUploadItem = (file: File): FileUploadItem => {
    sequenceRef.current += 1;
    return {
      id: `${inputId}-${sequenceRef.current}-${file.name}`,
      name: file.name,
      size: file.size,
      type: file.type,
      status: 'idle',
      progress: 0,
      file,
    };
  };

  const handleIncoming = (fileList: FileList | readonly File[] | null | undefined): void => {
    if (blocked || !fileList || fileList.length === 0) return;
    const limits = resolveFileUploadLimits(
      { accept, maxSize, maxFiles, multiple, rejectBatchOnOverflow },
      value.length,
    );
    const result = validateUploadFiles(fileList, limits);

    setFeedback(result.rejections.length ? { rejections: result.rejections, limits } : undefined);
    if (result.rejections.length > 0) {
      onReject?.(result.rejections);
    }
    if (result.accepted.length > 0) {
      const created = result.accepted.map(createUploadItem);
      const next = multiple ? [...value, ...created] : created.slice(0, 1);
      onSelect?.(result.accepted);
      onValueChange?.(next);
    }
  };

  const openPicker = (): void => {
    if (blocked) return;
    inputRef.current?.click();
  };

  const onInputChange = (event: ChangeEvent<HTMLInputElement>): void => {
    handleIncoming(event.currentTarget.files);
    event.currentTarget.value = '';
  };

  const onDragEnter = (event: DragEvent<HTMLButtonElement>): void => {
    if (blocked) return;
    event.preventDefault();
    setDragDepth((depth) => depth + 1);
  };

  const onDragOver = (event: DragEvent<HTMLButtonElement>): void => {
    if (blocked) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  const onDragLeave = (event: DragEvent<HTMLButtonElement>): void => {
    if (blocked) return;
    event.preventDefault();
    setDragDepth((depth) => Math.max(0, depth - 1));
  };

  const onDrop = (event: DragEvent<HTMLButtonElement>): void => {
    if (blocked) return;
    event.preventDefault();
    setDragDepth(0);
    handleIncoming(event.dataTransfer.files);
  };

  const removeItem = (id: string): void => {
    if (blocked) return;
    onRemove?.(id);
    onValueChange?.(value.filter((item) => item.id !== id));
  };

  const retryItem = (id: string): void => {
    if (blocked) return;
    onRetry?.(id);
  };

  return (
    <div
      {...rest}
      className={mergeClassNames('ui-file-upload', className)}
      data-validation={validation}
      data-disabled={disabled ? '' : undefined}
      data-readonly={readOnly ? '' : undefined}
    >
      <input
        id={inputId}
        ref={inputRef}
        className="ui-file-upload__input"
        type="file"
        tabIndex={-1}
        name={name}
        accept={accept}
        multiple={multiple}
        disabled={blocked}
        aria-hidden="true"
        onChange={onInputChange}
      />

      <button
        type="button"
        className="ui-file-upload__dropzone"
        data-ui-radius={radius}
        disabled={disabled}
        aria-label={ariaLabel ?? label}
        aria-disabled={blocked ? true : undefined}
        aria-invalid={ariaInvalid}
        data-dragging={dragging ? 'true' : undefined}
        onClick={openPicker}
        onDragEnter={onDragEnter}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onPointerDown={markPointerFocus}
        onBlur={clearPointerFocus}
      >
        <svg className="ui-file-upload__icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
        </svg>
        <span className="ui-file-upload__title">{label}</span>
        {description ? <span className="ui-file-upload__description">{description}</span> : null}
        <span className="ui-button ui-button--secondary ui-button--sm">{buttonLabel}</span>
      </button>

      <RetainedFeedback
        className="ui-file-upload__feedback"
        show={messages.length > 0}
        value={messages}
      >
        {(errors, visible) => (
          <ul className="ui-file-upload__errors" role={visible ? 'alert' : undefined}>
            {errors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        )}
      </RetainedFeedback>

      <UploadList>
        {value.map((item) => (
          <li
            key={item.id}
            ref={trackRowFocus}
            className="ui-file-upload__item nv-appear"
            data-neoverse-motion-content=""
            data-status={item.status ?? 'idle'}
          >
            {renderItem ? (
              renderItem(item, {
                remove: () => removeItem(item.id),
                retry: () => retryItem(item.id),
              })
            ) : (
              <>
                <div className="ui-file-upload__item-header" data-neoverse-content-reveal="">
                  <div className="ui-file-upload__meta">
                    <span className="ui-file-upload__name">{item.name}</span>
                    <span className="ui-file-upload__details">
                      <span>{formatFileSize(item.size)}</span>
                      {item.status ? <span>{item.status}</span> : null}
                    </span>
                  </div>

                  <div className="ui-file-upload__actions">
                    {item.status === 'error' ? (
                      <button
                        type="button"
                        className="ui-file-upload__action"
                        disabled={blocked}
                        aria-label={`${retryLabel} ${item.name}`}
                        onPointerDown={markPointerFocus}
                        onBlur={clearPointerFocus}
                        onClick={() => retryItem(item.id)}
                      >
                        {retryLabel}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="ui-file-upload__action"
                      disabled={blocked}
                      aria-label={`${removeLabel} ${item.name}`}
                      onPointerDown={markPointerFocus}
                      onBlur={clearPointerFocus}
                      onClick={() => removeItem(item.id)}
                    >
                      {removeLabel}
                    </button>
                  </div>
                </div>

                {item.status === 'uploading' ? (
                  <UiProgress
                    size="sm"
                    value={item.progress ?? 0}
                    ariaLabel={`Uploading ${item.name}`}
                  />
                ) : null}

                <RetainedFeedback
                  className="ui-file-upload__feedback"
                  show={Boolean(item.error)}
                  value={item.error}
                >
                  {(error, visible) => (
                    <p
                      key={error}
                      className="ui-file-upload__item-error"
                      role={visible ? 'alert' : undefined}
                    >
                      {error}
                    </p>
                  )}
                </RetainedFeedback>
              </>
            )}
          </li>
        ))}
      </UploadList>
    </div>
  );
}
