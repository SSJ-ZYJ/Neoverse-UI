import { markPointerModality } from '@neoverse-ui/overlay-runtime';
import {
  type FileUploadRejectionReason,
  type FileUploadStatus,
  formatFileSize,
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
import { type FormControlValidation, resolveAriaInvalid } from './form-control.js';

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
  label?: string;
  description?: string;
  buttonLabel?: string;
  removeLabel?: string;
  retryLabel?: string;
  ariaLabel?: string;
  name?: string;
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

export function UiFileUpload({
  value = [],
  accept,
  multiple = false,
  maxSize,
  maxFiles,
  label = 'Drop files here or browse',
  description = 'Files are validated locally before upload.',
  buttonLabel = 'Select files',
  removeLabel = 'Remove',
  retryLabel = 'Retry',
  ariaLabel,
  name,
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
  const [rejections, setRejections] = useState<FileUploadRejection[]>([]);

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
    const incoming = Array.from(fileList);
    const result = validateUploadFiles(incoming, {
      accept,
      maxSize,
      maxFiles: maxFiles ?? (multiple ? undefined : 1),
      existingCount: multiple ? value.length : 0,
    });

    setRejections(result.rejections);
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

      {rejections.length > 0 ? (
        <ul className="ui-file-upload__errors" role="alert">
          {rejections.map((entry) => (
            <li key={`${entry.file.name}-${entry.file.size}-${entry.reason}`}>{entry.message}</li>
          ))}
        </ul>
      ) : null}

      {value.length > 0 ? (
        <ul className="ui-file-upload__list">
          {value.map((item) => (
            <li key={item.id} className="ui-file-upload__item" data-status={item.status ?? 'idle'}>
              {renderItem ? (
                renderItem(item, {
                  remove: () => removeItem(item.id),
                  retry: () => retryItem(item.id),
                })
              ) : (
                <>
                  <div className="ui-file-upload__item-header">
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

                  {item.error ? (
                    <p className="ui-file-upload__item-error" role="alert">
                      {item.error}
                    </p>
                  ) : null}
                </>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
