export type FileUploadStatus = 'idle' | 'uploading' | 'success' | 'error';

export type FileUploadRejectionReason = 'type' | 'size' | 'count';

export interface FileDescriptor {
  name: string;
  size: number;
  type: string;
}

export interface FileUploadValidationOptions {
  accept?: string | undefined;
  maxSize?: number | undefined;
  maxFiles?: number | undefined;
  existingCount?: number | undefined;
  rejectBatchOnOverflow?: boolean | undefined;
}

export interface FileUploadValidationRejection<T extends FileDescriptor = FileDescriptor> {
  file: T;
  reason: FileUploadRejectionReason;
  message: string;
}

/** Format a rejected file against the limits in effect when it was selected. */
export type FileUploadRejectionFormatter<T extends FileDescriptor = FileDescriptor> = (
  rejection: FileUploadValidationRejection<T>,
  limits: Readonly<FileUploadValidationOptions>,
) => string;

export interface FileUploadValidationResult<T extends FileDescriptor = FileDescriptor> {
  accepted: T[];
  rejections: FileUploadValidationRejection<T>[];
}

export const fileUploadCssVariables = {
  radius: '--neoverse-file-upload-radius',
  paddingBlock: '--neoverse-file-upload-padding-block',
  paddingInline: '--neoverse-file-upload-padding-inline',
  gap: '--neoverse-file-upload-gap',
  borderColor: '--neoverse-file-upload-border-color',
  activeBorderColor: '--neoverse-file-upload-active-border-color',
  activeBackground: '--neoverse-file-upload-active-background',
  itemRadius: '--neoverse-file-upload-item-radius',
  itemPaddingBlock: '--neoverse-file-upload-item-padding-block',
  itemPaddingInline: '--neoverse-file-upload-item-padding-inline',
  disabledOpacity: '--neoverse-file-upload-disabled-opacity',
} as const;

export type FileUploadToken = keyof typeof fileUploadCssVariables;

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'] as const;
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  const precision = unitIndex === 0 || value >= 100 ? 0 : value >= 10 ? 1 : 2;
  const formatted = Number(value.toFixed(precision)).toString();
  return `${formatted} ${units[unitIndex] ?? 'B'}`;
}

export function matchesFileAccept(file: FileDescriptor, accept?: string): boolean {
  if (!accept || accept.trim().length === 0) return true;
  const tokens = accept
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0);
  if (tokens.length === 0) return true;

  const fileName = file.name.toLowerCase();
  const mime = file.type.toLowerCase();

  return tokens.some((token) => {
    if (token === '*/*') return true;
    if (token.startsWith('.')) return fileName.endsWith(token);
    if (token.endsWith('/*')) {
      const prefix = token.slice(0, -1);
      return mime.startsWith(prefix);
    }
    return mime === token;
  });
}

function fileCountLimit(value?: number): number | undefined {
  if (value === undefined || !Number.isFinite(value)) return undefined;
  return Math.max(0, Math.floor(value));
}

/** Single selections replace the current item; multiple selections consume remaining capacity. */
export function resolveFileUploadLimits(
  {
    accept,
    maxSize,
    maxFiles,
    rejectBatchOnOverflow,
    multiple,
  }: FileUploadValidationOptions & {
    multiple?: boolean | undefined;
  },
  existingCount: number,
): FileUploadValidationOptions {
  const count = fileCountLimit(maxFiles ?? (multiple ? undefined : 1));
  return {
    accept,
    maxSize,
    maxFiles: !multiple && rejectBatchOnOverflow ? Math.min(count ?? 1, 1) : count,
    existingCount: multiple ? existingCount : 0,
    rejectBatchOnOverflow,
  };
}

/** Display each distinct message once without collapsing the structured rejections. */
export function formatUploadRejections<T extends FileDescriptor>(
  rejections: readonly FileUploadValidationRejection<T>[],
  limits: FileUploadValidationOptions,
  format?: FileUploadRejectionFormatter<T>,
): string[] {
  const messages = new Set<string>();
  for (const rejection of rejections) {
    const message = format ? format(rejection, limits) : rejection.message;
    if (message) messages.add(message);
  }
  return [...messages];
}

export function validateUploadFiles<T extends FileDescriptor>(
  incoming: Iterable<T> & { readonly length: number },
  options: FileUploadValidationOptions = {},
): FileUploadValidationResult<T> {
  const accepted: T[] = [];
  const rejections: FileUploadValidationRejection<T>[] = [];
  const existing = Math.max(0, Math.floor(options.existingCount ?? 0));
  const maxFiles = fileCountLimit(options.maxFiles);
  const maxSize =
    typeof options.maxSize === 'number' && Number.isFinite(options.maxSize) && options.maxSize > 0
      ? options.maxSize
      : undefined;

  const countMessage =
    maxFiles !== undefined && existing + incoming.length > maxFiles
      ? `At most ${maxFiles} file${maxFiles === 1 ? '' : 's'} can be selected.`
      : undefined;
  if (countMessage && options.rejectBatchOnOverflow) {
    for (const file of incoming) {
      rejections.push({ file, reason: 'count', message: countMessage });
    }
    return { accepted, rejections };
  }

  for (const file of incoming) {
    if (!matchesFileAccept(file, options.accept)) {
      rejections.push({
        file,
        reason: 'type',
        message: `${file.name} does not match the accepted file types (${options.accept}).`,
      });
      continue;
    }

    if (maxSize !== undefined && file.size > maxSize) {
      rejections.push({
        file,
        reason: 'size',
        message: `${file.name} exceeds the maximum size of ${formatFileSize(maxSize)}.`,
      });
      continue;
    }

    if (countMessage && maxFiles !== undefined && existing + accepted.length >= maxFiles) {
      rejections.push({ file, reason: 'count', message: countMessage });
      continue;
    }

    accepted.push(file);
  }

  return { accepted, rejections };
}
