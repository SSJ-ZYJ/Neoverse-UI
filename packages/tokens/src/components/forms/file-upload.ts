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
}

export interface FileUploadValidationRejection<T extends FileDescriptor = FileDescriptor> {
  file: T;
  reason: FileUploadRejectionReason;
  message: string;
}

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

export function validateUploadFiles<T extends FileDescriptor>(
  incoming: readonly T[],
  options: FileUploadValidationOptions = {},
): FileUploadValidationResult<T> {
  const accepted: T[] = [];
  const rejections: FileUploadValidationRejection<T>[] = [];
  const existing = Math.max(0, Math.floor(options.existingCount ?? 0));
  const maxFiles =
    typeof options.maxFiles === 'number' && Number.isFinite(options.maxFiles)
      ? Math.max(0, Math.floor(options.maxFiles))
      : undefined;
  const maxSize =
    typeof options.maxSize === 'number' && Number.isFinite(options.maxSize) && options.maxSize > 0
      ? options.maxSize
      : undefined;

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

    if (maxFiles !== undefined && existing + accepted.length >= maxFiles) {
      rejections.push({
        file,
        reason: 'count',
        message: `At most ${maxFiles} file${maxFiles === 1 ? '' : 's'} can be selected.`,
      });
      continue;
    }

    accepted.push(file);
  }

  return { accepted, rejections };
}
