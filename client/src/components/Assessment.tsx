import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState, type CSSProperties } from 'react';
import { api, ApiError } from '../api/client';
import type { Answer, AnswerProblem, Attempt, AttemptQuestion, AttemptSection } from '../api/types';
import { groupColor } from '../lib/sections';
import { Icon, isIconName } from './Icon';
import { ease } from './ui';

interface Props {
  attempt: Attempt;
  onAttemptChange: (attempt: Attempt) => void;
  /** Called after the last section is saved; the parent submits and shows results. */
  onFinished: () => void;
  onExit: () => void;
}

type Drafts = Record<string, Answer>;

const KEYS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];
const BUBBLE = [26, 21, 16, 21, 26];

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

const resumeIndex = (a: Attempt) => Math.min(a.sectionsCompleted, a.sectionCount - 1);

export function Assessment({ attempt, onAttemptChange, onFinished, onExit }: Props) {
  const [index, setIndex] = useState(() => resumeIndex(attempt));
  const [direction, setDirection] = useState(1);
  const [drafts, setDrafts] = useState<Drafts>({});
  const [missing, setMissing] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const section = attempt.sections[index]!;
  const grp = groupColor(section.group);

  const answers = useMemo(() => {
    const merged: Drafts = {};
    for (const s of attempt.sections) for (const q of s.questions) if (q.answer) merged[q.id] = q.answer;
    return { ...merged, ...drafts };
  }, [attempt, drafts]);

  const answeredCount = section.questions.filter((q) => isAnswered(section.kind, answers[q.id])).length;
  const total = section.questions.length;
  const complete = total > 0 && answeredCount === total;
  const isLast = index === attempt.sectionCount - 1;
  const doneSections = Math.min(attempt.sectionsCompleted, index);
  const progress = (doneSections + (total ? answeredCount / total : 0)) / attempt.sectionCount;

  function go(next: number) {
    setDirection(next > index ? 1 : -1);
    setMissing(new Set());
    setError(null);
    setIndex(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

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
    setError(`Answer ${ids.length === 1 ? 'the highlighted question' : `the ${ids.length} highlighted questions`} to continue.`);
    if (ids[0]) document.getElementById(`q-${ids[0]}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function next() {
    if (!complete) return showMissing();
    setSaving(true);
    setError(null);
    try {
      await api.saveSection(attempt.id, index, payloadFor(section, answers));
      const { attempt: fresh } = await api.getAttempt(attempt.id);
      setDrafts({});
      onAttemptChange(fresh);
      if (isLast) onFinished();
      else go(index + 1);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'INCOMPLETE_SECTION') {
        setMissing(new Set(((err.details as { problems?: AnswerProblem[] })?.problems ?? []).map((p) => p.questionId)));
        setError(err.message);
      } else if (err instanceof ApiError && err.code === 'SECTION_LOCKED') {
        const { attempt: fresh } = await api.getAttempt(attempt.id);
        onAttemptChange(fresh);
        go(resumeIndex(fresh));
        setError(err.message);
      } else {
        setError(err instanceof ApiError ? err.message : 'Could not save your answers. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="narrow" style={{ maxWidth: 760 }}>
      <div className="progress-rail">
        <div className="progress-meta">
          <span>Section {index + 1} of {attempt.sectionCount}</span>
          <span className="mono">{Math.round(progress * 100)}%</span>
        </div>
        <div className="progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label="Assessment progress">
          <motion.div className="progress-fill" animate={{ scaleX: progress }} initial={false} transition={{ type: 'spring', stiffness: 120, damping: 22 }} />
        </div>
        <nav className="dots" aria-label="Sections">
          {attempt.sections.map((s, i) => {
            const done = i < attempt.sectionsCompleted && i !== index;
            const current = i === index;
            const reachable = i <= attempt.sectionsCompleted;
            return (
              <button
                key={s.index}
                type="button"
                className={`dot-btn ${done ? 'done' : ''} ${current ? 'current' : ''}`}
                style={{ '--grp': groupColor(s.group) } as CSSProperties}
                title={`${s.label}${reachable ? '' : ' (locked)'}`}
                aria-label={`Section ${i + 1}: ${s.label}${done ? ', complete' : ''}${current ? ', current' : ''}${reachable ? '' : ', locked'}`}
                aria-current={current ? 'step' : undefined}
                disabled={!reachable || current || saving}
                onClick={() => go(i)}
              >
                {done ? <Icon name="check" /> : reachable ? <Icon name={isIconName(s.slug) ? s.slug : 'target'} /> : <Icon name="lock" />}
              </button>
            );
          })}
        </nav>
      </div>

      <AnimatePresence mode="wait" custom={direction} initial={false}>
        <motion.div
          key={section.index}
          custom={direction}
          initial={{ opacity: 0, x: direction * 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: direction * -40 }}
          transition={{ duration: 0.35, ease }}
          style={{ '--grp': grp } as CSSProperties}
        >
          <div className="section-hero">
            <span className="section-ico"><Icon name={isIconName(section.slug) ? section.slug : 'target'} /></span>
            <div>
              <span className="tag"><span className="swatch" style={{ background: grp }} />{section.group}</span>
              <h2 style={{ marginTop: 8 }}>{section.label}</h2>
            </div>
          </div>
          <p className="section-sub">{section.instruction}</p>

          {section.questions.map((q, qi) => {
            const a = answers[q.id];
            const answered = isAnswered(section.kind, a);
            const isMissing = missing.has(q.id);
            const labelId = `q-${q.id}-label`;
            return (
              <motion.div
                key={q.id}
                id={`q-${q.id}`}
                className={`card q-card ${isMissing ? 'missing' : answered ? 'answered' : ''}`}
                initial={{ opacity: 0, y: 16 }}
                animate={isMissing ? { opacity: 1, y: 0, x: [0, -6, 6, -4, 4, 0] } : { opacity: 1, y: 0 }}
                transition={{ duration: isMissing ? 0.4 : 0.45, ease, delay: isMissing ? 0 : qi * 0.05 }}
              >
                <div className="q-text" id={labelId}>
                  <span className="q-num">{String(qi + 1).padStart(2, '0')}</span>
                  <span>{q.text}</span>
                  <AnimatePresence>
                    {answered && (
                      <motion.span className="q-check" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 25 }}>
                        <Icon name="check" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>

                {section.kind === 'APTITUDE' && (
                  <div className="options" role="radiogroup" aria-labelledby={labelId}>
                    {q.options.map((o, oi) => {
                      const on = a?.optionIds?.[0] === o.id;
                      return (
                        <motion.button key={o.id} type="button" role="radio" aria-checked={on} className="option" whileTap={{ scale: 0.98 }} onClick={() => setAnswer(q, { optionIds: [o.id] })}>
                          {on && <motion.span layoutId={`fill-${q.id}`} className="fill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                          <span className="key">{KEYS[oi]}</span>
                          <span>{o.text}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {section.kind === 'LIKERT' && (
                  <div className="likert" role="radiogroup" aria-labelledby={labelId}>
                    {attempt.likertScale.map((label, li) => {
                      const value = li + 1;
                      const on = a?.value === value;
                      return (
                        <motion.button key={label} type="button" role="radio" aria-checked={on} aria-label={label} whileTap={{ scale: 0.96 }} onClick={() => setAnswer(q, { value })}>
                          {on && <motion.span layoutId={`sel-${q.id}`} className="sel" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                          <span className="bubble" style={{ '--s': `${BUBBLE[li]}px` } as CSSProperties} />
                          <span className="cap">{label}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {section.kind === 'MULTISELECT' && (
                  <div className="options" role="group" aria-labelledby={labelId}>
                    {q.options.map((o) => {
                      const selected = a?.optionIds ?? [];
                      const on = selected.includes(o.id);
                      return (
                        <motion.button
                          key={o.id}
                          type="button"
                          role="checkbox"
                          aria-checked={on}
                          className="option check"
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setAnswer(q, { optionIds: on ? selected.filter((id) => id !== o.id) : [...selected, o.id] })}
                        >
                          <AnimatePresence>
                            {on && <motion.span className="fill" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />}
                          </AnimatePresence>
                          <span className="key">{on ? <Icon name="check" /> : null}</span>
                          <span>{o.text}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {isMissing && (
                  <div className="q-missing">{section.kind === 'MULTISELECT' ? 'Pick at least one option.' : 'This question needs an answer.'}</div>
                )}
              </motion.div>
            );
          })}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {error && (
          <motion.div className="alert" role="alert" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Icon name="alert" /><span>{error}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="assess-nav">
        <button type="button" className="btn btn-ghost" onClick={() => (index === 0 ? onExit() : go(index - 1))} disabled={saving}>
          <Icon name="arrowLeft" /> Back
        </button>
        <span id="answered-count" className={`counter ${complete ? 'complete' : ''}`} aria-live="polite">
          {answeredCount}/{total} answered
        </span>
        <motion.button
          type="button"
          className={`btn ${complete ? 'btn-primary' : ''}`}
          onClick={next}
          disabled={saving}
          aria-describedby="answered-count"
          whileTap={{ scale: 0.97 }}
          animate={{ opacity: complete ? 1 : 0.6 }}
        >
          {saving ? <span className="spinner" aria-hidden="true" /> : null}
          {isLast ? 'See my results' : 'Next section'}
          {!saving && <span className="arrow"><Icon name="arrowRight" /></span>}
        </motion.button>
      </div>
    </div>
  );
}
