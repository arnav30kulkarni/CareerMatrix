import type { CSSProperties } from 'react';
import type { Attempt } from '../api/types';
import { SYLLABUS, subjectColors } from '../lib/sections';
import { Icon } from './Icon';

interface Props {
  inProgress: Attempt | null;
  onBegin: () => void;
  onResume: () => void;
}

const FEATURES = [
  { icon: 'target', accent: 'teal', title: '10 dimensions', text: 'Aptitude, personality, interest and emotional intelligence, all in one flow.' },
  { icon: 'seal', accent: 'subj-commerce', title: '~15 minutes', text: 'Short enough to finish in one sitting, thorough enough to mean something.' },
  { icon: 'briefcase', accent: 'coral', title: 'Career matching', text: 'Fourteen career paths scored against your actual profile, not a quiz stereotype.' },
  { icon: 'download', accent: 'subj-personality', title: 'Saved reports', text: 'Every result is saved to your account and downloadable as a PDF.' },
] as const;

const DOTS: [number, number][] = [[10, 230], [60, 205], [110, 160], [160, 130], [210, 95], [260, 55], [310, 25]];
const DOT_COLORS = ['var(--teal)', 'var(--subj-commerce)', 'var(--coral)'];

export function Landing({ inProgress, onBegin, onResume }: Props) {
  return (
    <div className="screen">
      <section className="hero">
        <div>
          <div className="eyebrow">For students in Class 10–12</div>
          <h1>
            Find the path that actually <em>fits you.</em>
          </h1>
          <p className="lede">
            A guided assessment across aptitude, personality, interests and skills, ending in a clear map of streams and
            careers suited to who you are, not just your marksheet.
          </p>
          <div className="hero-cta">
            {inProgress ? (
              <button type="button" className="btn btn-primary" onClick={onResume}>
                Resume assessment <Icon name="arrowRight" />
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={onBegin}>
                Begin assessment <Icon name="arrowRight" />
              </button>
            )}
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <svg viewBox="0 0 320 260" fill="none">
            <path
              className="trail-path"
              d="M10 230 C 60 230, 70 160, 120 150 S 190 90, 220 90 S 280 40, 310 25"
              stroke="var(--teal)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {DOTS.map(([x, y], i) => (
              <circle
                key={i}
                className="trail-dot"
                style={{ animationDelay: `${0.3 + i * 0.18}s` }}
                cx={x}
                cy={y}
                r="6"
                fill={DOT_COLORS[i % 3]}
              />
            ))}
          </svg>
        </div>
      </section>

      {inProgress && (
        <div className="resume-banner" role="status">
          <span>
            <strong>You have an assessment in progress.</strong> {inProgress.sectionsCompleted} of {inProgress.sectionCount}{' '}
            sections done. Your answers are saved.
          </span>
          <button type="button" className="btn btn-sm" onClick={onResume}>
            Continue <Icon name="arrowRight" />
          </button>
        </div>
      )}

      <div className="feature-row">
        {FEATURES.map((f) => (
          <div
            key={f.title}
            className="feature"
            style={{ '--f-accent': `var(--${f.accent})`, '--f-accent-soft': `var(--${f.accent}-soft)` } as CSSProperties}
          >
            <div className="feature-icon">
              <Icon name={f.icon} />
            </div>
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </div>
        ))}
      </div>

      <div className="syllabus-head">
        <h2>What's on the syllabus</h2>
        <span className="mono" style={{ fontSize: 13, color: 'var(--ink-faint)' }}>
          10 sections · ~15 min
        </span>
      </div>
      <div className="syllabus-grid">
        {SYLLABUS.map((s) => {
          const c = subjectColors(s.slug);
          return (
            <div key={s.slug} className="syllabus-item">
              <div className="syllabus-icon" style={{ background: c.bg, color: c.ink }}>
                <Icon name={s.slug} />
              </div>
              <h4>{s.label}</h4>
            </div>
          );
        })}
      </div>
    </div>
  );
}
