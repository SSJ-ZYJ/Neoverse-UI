import type {
  CarouselOrientation,
  ControlRadius,
  FileUploadRejectionFormatter,
  FileUploadRejectionReason,
  FileUploadStatus,
  TreeSelectionMode,
} from '@neoverse-ui/tokens';
import type { SurfacePreset } from './controls';
import type { FormControlStateProps } from './forms';

export type { CarouselOrientation, FileUploadRejectionReason, FileUploadStatus, TreeSelectionMode };

export interface TreeNode {
  id: string;
  label: string;
  description?: string;
  disabled?: boolean;
  children?: readonly TreeNode[];
}

export interface TreeProps {
  items: readonly TreeNode[];
  selectionMode?: TreeSelectionMode;
  expandedIds?: readonly string[] | undefined;
  defaultExpandedIds?: readonly string[];
  selectedIds?: readonly string[] | undefined;
  defaultSelectedIds?: readonly string[];
  showLines?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
}

export interface CarouselItem {
  id: string;
  label?: string;
  caption?: string;
  src?: string;
  alt?: string;
}

export interface CarouselProps {
  radius?: ControlRadius;
  items: readonly CarouselItem[];
  modelValue?: number | undefined;
  defaultValue?: number;
  loop?: boolean;
  orientation?: CarouselOrientation;
  slidesPerView?: number;
  autoplay?: boolean;
  interval?: number;
  showControls?: boolean;
  showIndicators?: boolean;
  surface?: SurfacePreset;
  ariaLabel: string;
  previousLabel?: string;
  nextLabel?: string;
  slideLabel?: string;
}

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

export interface FileUploadProps extends FormControlStateProps {
  radius?: ControlRadius;
  modelValue?: readonly FileUploadItem[];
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
}
