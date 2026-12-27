import { attachLayoutReflow } from '@neoverse-ui/motion';
import {
  UiButton,
  UiCollapse,
  UiDivider,
  UiInput,
  UiInputGroup,
  UiNumberInput,
  UiOTPInput,
  UiProgress,
  UiReveal,
  UiSlider,
  UiSpinner,
  UiStagger,
  UiTag,
} from '@neoverse-ui/react';
import { useEffect, useRef, useState } from 'react';

export default function ExpansionSection() {
  const [range, setRange] = useState<[number, number]>([24, 72]);
  const [number, setNumber] = useState<number | null>(3);
  const [draft, setDraft] = useState('3');
  const [code, setCode] = useState('');
  const [tags, setTags] = useState(['Design', 'Motion']);
  const [collapseOpen, setCollapseOpen] = useState(false);
  const tagList = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = tagList.current;
    if (list) return attachLayoutReflow(list, list, '.ui-tag');
  }, []);

  return (
    <section className="grid gap-4" data-expansion-fixture>
      <h2 className="text-title-md font-title text-primary">Expansion adapters</h2>

      <div data-react-adapter="UiSlider">
        <UiSlider
          value={range}
          min={0}
          max={100}
          step={4}
          showTicks
          showValue
          label="Visible range"
          ariaLabel="Visible range"
          rangeStartLabel="Start"
          rangeEndLabel="End"
          onValueChange={(value) => setRange(value as [number, number])}
        />
      </div>

      <div data-react-adapter="UiNumberInput" data-contract-number className="grid gap-3">
        <UiNumberInput
          value={number}
          draft={draft}
          validateDraft={(raw) => /^\d+(?:\.0+)?$/.test(raw)}
          min={0}
          max={24}
          precision={0}
          ariaLabel="Seat count"
          onDraftChange={setDraft}
          onValueChange={setNumber}
        />
        <div className="flex items-center justify-between gap-3">
          <output>{number ?? 'Enter 0–24 whole seats'}</output>
          <UiButton
            size="sm"
            variant="secondary"
            data-contract-number-reset
            onClick={() => {
              setDraft('3');
              setNumber(3);
            }}
          >
            Reset
          </UiButton>
        </div>
      </div>

      <div data-react-adapter="UiInputGroup">
        <UiInputGroup prefix="https://" suffix=".dev" ariaLabel="Project address">
          <UiInput defaultValue="neoverse" aria-label="Project name" />
        </UiInputGroup>
      </div>

      <div data-react-adapter="UiOTPInput">
        <UiOTPInput
          value={code}
          length={6}
          separator="-"
          groupSize={3}
          ariaLabel="Access code"
          onValueChange={setCode}
        />
      </div>

      <div data-react-adapter="UiProgress" className="grid gap-3">
        <UiProgress value={64} label="Build progress" showValue ariaLabel="Build progress" />
        <UiProgress variant="circular" value={42} showValue ariaLabel="Circular progress" />
        <UiProgress indeterminate ariaLabel="Preparing" />
      </div>

      <div data-react-adapter="UiSpinner" className="flex flex-wrap items-center gap-4">
        <UiSpinner label="Loading adapters" />
        <UiSpinner variant="dots" ariaLabel="Loading projects" />
        <UiSpinner variant="bars" ariaLabel="Loading activity" />
        <UiSpinner variant="ripple" ariaLabel="Loading updates" />
        <UiSpinner variant="orbit" ariaLabel="Loading members" />
      </div>

      <div data-react-adapter="UiDivider">
        <UiDivider label="Adapter boundary" />
      </div>

      <UiStagger
        ref={tagList}
        variant="fade"
        data-react-adapter="UiTag"
        className="flex flex-wrap gap-2"
      >
        {tags.map((tag) => (
          <UiTag
            key={tag}
            variant="info"
            removable
            removeLabel={`Remove ${tag}`}
            onRemove={() => setTags((current) => current.filter((entry) => entry !== tag))}
          >
            {tag}
          </UiTag>
        ))}
      </UiStagger>

      <div data-react-adapter="UiReveal" data-contract-declarative-reveal>
        <UiReveal variant="rise" once>
          <p className="text-body-sm text-secondary">Scroll reveal runtime fixture</p>
        </UiReveal>
      </div>

      <div data-react-adapter="UiStagger" data-contract-declarative-stagger>
        <UiStagger as="ul" variant="rise" step={35} className="flex gap-2">
          <li>Alpha</li>
          <li>Beta</li>
        </UiStagger>
      </div>

      <div data-react-adapter="UiCollapse" data-contract-declarative-collapse>
        <button
          type="button"
          data-declarative-collapse-toggle
          aria-expanded={collapseOpen}
          onClick={() => setCollapseOpen((value) => !value)}
        >
          Toggle collapse
        </button>
        <UiCollapse open={collapseOpen} data-declarative-collapse-panel>
          <p className="text-body-sm text-secondary">Collapsible region content</p>
        </UiCollapse>
      </div>
    </section>
  );
}
