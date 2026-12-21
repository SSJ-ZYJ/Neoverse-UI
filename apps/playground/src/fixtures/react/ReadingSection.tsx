import {
  UiButton,
  UiCodeBlock,
  UiHoverCard,
  UiImagePreview,
  UiProse,
  UiTableOfContents,
} from '@neoverse-ui/react';
import { useState } from 'react';
import sampleImage from '../../assets/image-preview-sample.svg';

const code = [
  'export function Article() {',
  '  return (',
  '    <UiProse measure="reading">',
  '      <h2>Shared contracts</h2>',
  '    </UiProse>',
  '  );',
  '}',
  '',
  'export function Guide() {',
  '  return (',
  '    <main>',
  '      <Article />',
  '      <footer>Neoverse UI</footer>',
  '    </main>',
  '  );',
  '}',
].join('\n');

const sections = [
  { id: 'fixture-toc-overview', label: 'Overview', level: 1 },
  { id: 'fixture-toc-contracts', label: 'Contracts', level: 1 },
  { id: 'fixture-toc-tokens', label: 'Tokens', level: 2 },
];

export default function ReadingSection() {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [thumbnail, setThumbnail] = useState<HTMLImageElement | null>(null);

  return (
    <section className="grid gap-4" data-reading-fixture>
      <h2 className="text-title-md font-title text-primary">Reading adapters</h2>

      <div data-react-adapter="UiProse">
        <UiProse measure="reading">
          <h3>Shared contracts</h3>
          <p>Typography, spacing and optics come from one vocabulary.</p>
        </UiProse>
      </div>

      <div data-react-adapter="UiCodeBlock">
        <UiCodeBlock
          variants={[
            { language: 'tsx', label: 'React', code },
            {
              language: 'html',
              label: 'HTML',
              code: '<article>\n  <h2>Shared contracts</h2>\n</article>',
            },
          ]}
          title="Shared contracts"
          showLineNumbers
          highlight={[4]}
          collapsible
        />
      </div>

      <div data-react-adapter="UiTableOfContents">
        <UiTableOfContents items={sections} ariaLabel="Reading sections" />
      </div>

      <div data-react-adapter="UiHoverCard">
        <UiHoverCard ariaLabel="Contributor profile" trigger={<span>@ada</span>}>
          <strong>Ada Lovelace</strong>
          <p>Systems and notation.</p>
        </UiHoverCard>
      </div>

      <div data-react-adapter="UiImagePreview" className="grid justify-items-start gap-3">
        <UiButton
          type="button"
          surface="none"
          variant="ghost"
          className="relative block h-auto min-h-0 w-full max-w-64 cursor-zoom-in overflow-hidden rounded-control p-0"
          aria-label="Open image preview"
          data-contract-image-preview-trigger
          onClick={(event) => {
            // Keep the native focus return aligned with the thumbnail in WebKit.
            event.currentTarget.focus({ preventScroll: true });
            setPreviewOpen(true);
          }}
        >
          <img
            ref={setThumbnail}
            src={sampleImage}
            alt=""
            className="block aspect-video w-full object-cover"
          />
        </UiButton>
        <UiImagePreview
          src={sampleImage}
          origin={thumbnail}
          alt="Aurora over a calm mountain lake"
          caption="Aurora over a calm mountain lake"
          open={previewOpen}
          onOpenChange={setPreviewOpen}
        />
      </div>
    </section>
  );
}
