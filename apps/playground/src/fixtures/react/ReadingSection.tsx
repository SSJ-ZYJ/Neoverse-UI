import {
  UiButton,
  UiCodeBlock,
  UiHoverCard,
  UiImagePreview,
  UiProse,
  UiSurface,
  UiTableOfContents,
} from '@neoverse-ui/react';
import { useState } from 'react';
import sampleImage from '../../assets/image-preview-sample.svg';
import fullImage from '../../assets/image-preview-sample.svg?no-inline';
import { syntaxLines } from '../../features/usage/syntax';

const cold = new URLSearchParams(location.search).has('preview-fixture');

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
  const [source, setSource] = useState<string | undefined>(cold ? undefined : sampleImage);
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
          renderVariant={({ code, language }) =>
            syntaxLines(code, language).map(({ number, parts }) => (
              <span key={number} className={number === 4 ? 'line highlighted' : 'line'}>
                {parts.length
                  ? parts.map(({ role, text, column }) => (
                      <span key={column} data-token={role}>
                        {text}
                      </span>
                    ))
                  : '\u00a0'}
              </span>
            ))
          }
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
        {cold && (
          <UiSurface
            surface="glass-elevated"
            className="fixed inset-x-4 top-4 flex justify-center gap-2"
            data-contract-image-preview-header
          >
            <UiButton
              type="button"
              data-contract-image-preview-switch
              onClick={() => setSource(sampleImage)}
            >
              Use thumbnail
            </UiButton>
            <UiButton
              type="button"
              data-contract-image-preview-remove
              onClick={() => {
                setSource(undefined);
                setPreviewOpen(false);
              }}
            >
              Remove preview
            </UiButton>
          </UiSurface>
        )}
        <div className="grid w-full max-w-64 rounded-card" data-contract-image-preview-card>
          <UiButton
            type="button"
            surface="none"
            variant="ghost"
            className="h-auto min-h-0 w-full cursor-zoom-in rounded-card border-0 p-0"
            aria-label="Open image preview"
            data-contract-image-preview-trigger
            onClick={() => {
              setSource(cold ? `${fullImage}?preview-full` : sampleImage);
              setPreviewOpen(true);
            }}
          >
            <img
              ref={setThumbnail}
              src={sampleImage}
              alt=""
              className="block aspect-video w-full rounded-card object-cover"
            />
          </UiButton>
        </div>
        {source && (
          <UiImagePreview
            src={source}
            origin={thumbnail}
            alt="Aurora over a calm mountain lake"
            caption="Aurora over a calm mountain lake"
            open={previewOpen}
            onOpenChange={setPreviewOpen}
          />
        )}
      </div>
    </section>
  );
}
