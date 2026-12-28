import {
  type DistributionVariant,
  UiBadge,
  UiButton,
  UiDetailList,
  UiDistribution,
  UiProfileCard,
} from '@neoverse-ui/react';
import { useState } from 'react';
import { release, reviewer, reviews } from '../../catalogue/display/project-data';
import type { Locale } from '../../content/locale';

/** Exercise the same project data, actions and container boundary as the Vue stage */
export default function ProjectDataSection({ locale }: { locale: Locale }) {
  const [variant, setVariant] = useState<DistributionVariant>('ring');
  const [empty, setEmpty] = useState(false);
  const [follow, setFollow] = useState(false);
  const [mute, setMute] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const next = variant === 'ring' ? 'bars' : 'ring';
  const period = empty ? 'empty' : 'current';

  return (
    <div className="grid min-w-0 justify-items-center gap-grid">
      <div className="ui-layout-query-scope w-full" data-contract-profile-scope>
        <UiProfileCard
          data-react-adapter="UiProfileCard"
          data-contract-profile
          className="mx-auto max-w-container-sm"
          name={reviewer.name}
          subtitle={reviewer.subtitle[locale]}
          description={reviewer.description[locale]}
          layout="responsive"
          status={
            <UiBadge variant="success" size="sm">
              {reviewer.available[locale]}
            </UiBadge>
          }
          actions={
            <>
              <UiButton
                data-contract-profile-action="follow"
                size="sm"
                variant={follow ? 'primary' : 'secondary'}
                aria-pressed={follow}
                data-contract-state={follow ? 'active' : 'default'}
                onClick={() => setFollow(!follow)}
              >
                {reviewer.follow[locale]}
              </UiButton>
              <UiButton
                data-contract-profile-action="mute"
                size="sm"
                variant={mute ? 'primary' : 'secondary'}
                aria-pressed={mute}
                data-contract-state={mute ? 'active' : 'default'}
                onClick={() => setMute(!mute)}
              >
                {reviewer.mute[locale]}
              </UiButton>
            </>
          }
        />
      </div>
      <section className="grid w-full min-w-0 max-w-container-sm gap-3">
        <h2 className="ui-section-title ui-section-title--neutral text-title-md font-title text-primary">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          >
            <path d="M3 6h7l2 2h9v10H3V6Z" />
          </svg>
          {release.title[locale]}
        </h2>
        <UiDetailList
          data-react-adapter="UiDetailList"
          data-contract-release
          aria-label={release.title[locale]}
          align="center"
        >
          <div>
            <dt>{release.owner[locale]}</dt>
            <dd>{reviewer.name}</dd>
          </div>
          <div>
            <dt>{release.version[locale]}</dt>
            <dd>2.4.0</dd>
          </div>
          <div>
            <dt>{release.revision[locale]}</dt>
            <dd>
              <code>{expanded ? release.identifier : release.identifier.slice(0, 7)}</code>{' '}
              <UiButton
                size="sm"
                variant="ghost"
                aria-expanded={expanded}
                data-contract-state={expanded ? 'open' : 'default'}
                onClick={() => setExpanded(!expanded)}
              >
                {(expanded ? release.hide : release.show)[locale]}
              </UiButton>
            </dd>
          </div>
        </UiDetailList>
      </section>
      <div className="grid w-full min-w-0 max-w-container-sm gap-4">
        <UiDistribution
          data-react-adapter="UiDistribution"
          data-contract-reviews
          data-contract-state={period}
          label={reviews.label[locale]}
          variant={variant}
          items={reviews[locale][period]}
        />
        <div className="flex flex-wrap justify-center gap-2">
          <UiButton
            size="sm"
            variant="secondary"
            data-contract-review-view
            onClick={() => setVariant(next)}
          >
            {reviews[next][locale]}
          </UiButton>
          <UiButton
            size="sm"
            variant="ghost"
            data-contract-review-counts
            onClick={() => setEmpty(!empty)}
          >
            {(empty ? reviews.restore : reviews.clear)[locale]}
          </UiButton>
        </div>
      </div>
    </div>
  );
}
