import {
  type CarouselItem,
  type FileUploadItem,
  type TreeNode,
  UiCarousel,
  UiFileUpload,
  UiSwitch,
  UiTree,
} from '@neoverse-ui/react';
import { useState } from 'react';

const treeItems: readonly TreeNode[] = [
  {
    id: 'packages',
    label: 'packages',
    children: [
      { id: 'tokens', label: 'tokens' },
      { id: 'react', label: 'react' },
    ],
  },
  { id: 'docs', label: 'docs', children: [{ id: 'arch', label: 'architecture.md' }] },
];

const carouselItems: readonly CarouselItem[] = [
  { id: 's1', label: 'Aurora Glass', caption: 'Adaptive translucency' },
  { id: 's2', label: 'Frosted', caption: 'Native backdrop blur' },
  { id: 's3', label: 'Solid', caption: 'Opaque semantic surface' },
  { id: 's4', label: 'Declarative Motion', caption: 'Scroll reveal and transitions' },
];

export default function PhaseCSection() {
  const [expandedIds, setExpandedIds] = useState<string[]>(['packages']);
  const [selectedIds, setSelectedIds] = useState<string[]>(['tokens']);
  const [slide, setSlide] = useState(0);
  const [multiple, setMultiple] = useState(true);
  const [files, setFiles] = useState<FileUploadItem[]>([
    { id: 'f1', name: 'release.md', size: 4096, status: 'success', progress: 100 },
    { id: 'f2', name: 'preview.png', size: 24576, status: 'uploading', progress: 58 },
  ]);

  return (
    <section className="grid gap-4" data-phase-c-fixture>
      <h2 className="text-title-md font-title text-primary">Phase C expansion adapters</h2>

      <div data-react-adapter="UiTree">
        <UiTree
          items={treeItems}
          expandedIds={expandedIds}
          selectedIds={selectedIds}
          showLines
          ariaLabel="React workspace tree"
          onExpandedIdsChange={setExpandedIds}
          onSelectedIdsChange={setSelectedIds}
        />
      </div>

      <div data-react-adapter="UiCarousel">
        <UiCarousel
          items={carouselItems}
          value={slide}
          loop
          ariaLabel="React material carousel"
          onValueChange={setSlide}
        />
      </div>

      <div data-specimen-control="multiple">
        <UiSwitch checked={multiple} onCheckedChange={setMultiple}>
          Multiple files
        </UiSwitch>
      </div>
      <div data-react-adapter="UiFileUpload">
        <UiFileUpload
          value={files}
          accept="image/*,.md"
          multiple={multiple}
          maxFiles={multiple ? 4 : 1}
          rejectBatchOnOverflow={!multiple}
          formatRejection={({ reason, message }, limits) =>
            reason === 'count' ? `File limit: ${limits.maxFiles}` : message
          }
          ariaLabel="React file upload"
          onValueChange={setFiles}
        />
      </div>
    </section>
  );
}
