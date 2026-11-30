import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { api, ApiError } from '../api/client';
import type { Answer, AnswerProblem, Attempt, AttemptQuestion, AttemptSection } from '../api/types';
import { subjectColors, subjectPattern } from '../lib/sections';
import { Icon, isIconName } from './Icon';

interface Props {
  attempt: Attempt;
  onAttemptChange: (attempt: Attempt) => void;
  /** Called after the last section is saved; the parent submits and shows results. */
  onFinished: () => void;
  onExit: () => void;
}

type Drafts = Record<string, Answer>;

function isAnswered(kind: AttemptSection['kind'], a: Answer | undefined): boolean {
  if (!a) return false;
  if (kind === 'LIKERT') return typeof a.value === 'number';
  return (a.optionIds?.length ?? 0) > 0;
}

function payloadFor(section: AttemptSection, drafts: Drafts) {
  return section.questions.map((q) => {
    const a = drafts[q.id];
    return section.kind === 'LIKERT' ? { questionId: q.id, value: a?.value ?? undefined } : { questionId: q.id, optionIds: a?.optionIds ?? [] };
  });
}

/** First section the student hasn't finished (or the last one). */
const resumeIndex = (a: Attempt) => Math.min(a.sectionsCompleted, a.sectionCount - 1);

export function Assessment({ attempt, onAttemptChange, onFinished, onExit }: Props) {
  const [index, setIndex] = useState(() => resumeIndex(attempt));
  const [drafts, setDrafts] = useState<Drafts>({});
  const [missing, setMissing] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const firstLoad = useRef(true);

  const section = attempt.sections[index]!;
  const colors = subjectColors(section.slug);

  // Saved answers from the server, overlaid with anything changed on this device.
  const answers = useMemo(() => {
    const merged: Drafts = {};
    for (const s of attempt.sections) for (const q of s.questions) if (q.answer) merged[q.id] = q.answer;
    return { ...merged, ...drafts };
  }, [attempt, drafts]);

  const answeredCount = section.questions.filter((q) => isAnswered(section.kind, answers[q.id])).length;
  const total = section.questions.length;
  const complete = total > 0 && answeredCount === total;
  const isLast = index === attempt.sectionCount - 1;

  useEffect(() => {
    if (firstLoad.current) {
      firstLoad.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [index]);

  function setAnswer(q: AttemptQuestion, a: Answer) {
    setDrafts((d) => ({ ...d, [q.id]: a }));
    setMissing((m) => {
      if (!m.has(q.id)) return m;
      const next = new Set(m);
      next.delete(q.id);
      return next;
    });
    setError(null);
  }

  function showMissing() {
    const ids = section.questions.filter((q) => !isAnswered(section.kind, answers[q.id])).map((q) => q.id);
    setMissing(new Set(ids));
    setError(`Please answer ${ids.length === 1 ? 'the highlighted question' : `all ${ids.length} highlighted questions`} to continue.`);
    if (ids[0]) document.getElementById(`q-${ids[0]}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function next() {
    if (!complete) {
      showMissing();
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.saveSection(attempt.id, index, payloadFor(section, answers));
      // Refetch so the next section's questions (hidden until now) arrive.
      const { attempt: fresh } = await api.getAttempt(attempt.id);
      setDrafts({});
      onAttemptChange(fresh);
      if (isLast) onFinished();
      else setIndex(index + 1);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'INCOMPLETE_SECTION') {
        const problems = ((err.details as { problems?: AnswerProblem[] })?.problems ?? []).map((p) => p.questionId);
        setMissing(new Set(problems));
        setError(err.message);
      } else if (err instanceof ApiError && err.code === 'SECTION_LOCKED') {
        const { attempt: fresh } = await api.getAttempt(attempt.id);
        onAttemptChange(fresh);
        setIndex(resumeIndex(fresh));
        setError(err.message);
      } else {
        setError(err instanceof ApiError ? err.message : 'Could not save your answers. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  }

  function back() {
    setMissing(new Set());
    setError(null);
    if (index === 0) onExit();
    else setIndex(index - 1);
  }

  const accentStyle = {
    '--cat-accent': colors.c,
    '--cat-accent-soft': colors.bg,
    '--cat-accent-ink': colors.ink,
  } as CSSProperties;
  const iconName = isIconName(section.slug) ? section.slug : 'target';

  return (
    <div className="screen" style={{ paddingTop: 32, ...accentStyle }} key={section.index}>
      <nav className="trail-bar" aria-label="Sections">
        {attempt.sections.map((s, i) => {
          const done = i < attempt.sectionsCompleted && i !== index;
          const current = i === index;
          const reachable = i <= attempt.sectionsCompleted;
          const c = subjectColors(s.slug);
          return (
            <div key={s.index} style={{ display: 'flex', alignItems: 'center' }}>
              {i > 0 && <div className={`trail-link ${i <= attempt.sectionsCompleted ? 'done' : ''}`} />}
              <button
                type="button"
                className={`trail-node ${done ? 'done' : ''} ${current ? 'current' : ''}`}
                style={current ? { borderColor: c.c, color: c.c } : undefined}
                title={`${s.label}${reachable ? '' : ' (locked)'}`}
                aria-label={`Section ${i + 1}: ${s.label}${done ? ', complete' : ''}${current ? ', current' : ''}`}
                aria-current={current ? 'step' : undefined}
                disabled={!reachable || current || saving}
                onClick={() => {
                  setMissing(new Set());
                  setError(null);
                  setIndex(i);
                }}
              >
                {done ? '✓' : <Icon name={isIconName(s.slug) ? s.slug : 'target'} />}
              </button>
            </div>
          );
        })}
      </nav>
      <div className="trail-label">
        Section {index + 1} of {attempt.sectionCount}
      </div>

      <div className="cat-head">
        <div className="cat-icon-badge" style={{ background: colors.bg, color: colors.ink }}>
          <Icon name={iconName} />
        </div>
        <div>
          <span className="tag" style={{ background: colors.bg, color: colors.ink }}>
            {section.group}
          </span>
          <h2>{section.label}</h2>
        </div>
        <div className="cat-watermark" style={{ color: colors.c }}>
          <Icon name={iconName} />
        </div>
      </div>
      <p className="cat-sub">{section.instruction}</p>

      <div className="card">
        <div className="card-pattern" style={subjectPattern(section.slug)} />
        <div className="ribbon" style={{ background: colors.c }} />

        {section.questions.map((q, qi) => {
          const a = answers[q.id];
          const isMissing = missing.has(q.id);
          const groupLabel = `q-${q.id}-label`;
          return (
            <div key={q.id} id={`q-${q.id}`} className={`q-block ${isMissing ? 'missing' : ''}`}>
              <div className="q-text" id={groupLabel}>
                <span className="q-num">{String(qi + 1).padStart(2, '0')}</span>
                <span>{q.text}</span>
              </div>

              {section.kind === 'APTITUDE' && (
                <div className="opt-grid" role="radiogroup" aria-labelledby={groupLabel}>
                  {q.options.map((o) => {
                    const on = a?.optionIds?.[0] === o.id;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        className="opt"
                        onClick={() => setAnswer(q, { optionIds: [o.id] })}
                      >
                        <span className="bullet" />
                        <span>{o.text}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {section.kind === 'LIKERT' && (
                <div className="likert-row" role="radiogroup" aria-labelledby={groupLabel}>
                  {attempt.likertScale.map((label, li) => {
                    const value = li + 1;
                    const on = a?.value === value;
                    return (
                      <button
                        key={label}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        aria-label={label}
                        className="likert-opt"
                        onClick={() => setAnswer(q, { value })}
                      >
                        <span className="likert-dot" />
                        <span className="likert-caption">{label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {section.kind === 'MULTISELECT' && (
                <div className="opt-grid" role="group" aria-labelledby={groupLabel}>
                  {q.options.map((o) => {
                    const selected = a?.optionIds ?? [];
                    const on = selected.includes(o.id);
                    return (
                      <button
                        key={o.id}
                        type="button"
                        role="checkbox"
                        aria-checked={on}
                        className="opt checkbox"
                        onClick={() =>
                          setAnswer(q, { optionIds: on ? selected.filter((id) => id !== o.id) : [...selected, o.id] })
                        }
                      >
                        <span className="bullet" />
                        <span>{o.text}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {isMissing && (
                <div className="q-missing">
                  {section.kind === 'MULTISELECT' ? 'Pick at least one option.' : 'This question needs an answer.'}
                </div>
              )}
            </div>
          );
        })}

        {error && (
          <div className="alert alert-error" role="alert">
            <Icon name="alert" />
            <span>{error}</span>
          </div>
        )}

        <div className="nav-row">
          <button type="button" className="btn btn-ghost" onClick={back} disabled={saving}>
            <Icon name="arrowLeft" /> Back
          </button>
          <span id="answered-count" className={`answered-count ${complete ? 'complete' : ''}`} aria-live="polite">
            {answeredCount}/{total} answered
          </span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={next}
            disabled={saving}
            aria-describedby="answered-count"
            style={!complete ? { opacity: 0.55 } : undefined}
          >
            {saving ? <span className="spinner spinner-sm" aria-hidden="true" /> : null}
            {isLast ? 'See my results' : 'Next section'}
            {!saving && <Icon name="arrowRight" />}
          </button>
        </div>
      </div>
    </div>
  );
}
