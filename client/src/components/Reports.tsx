import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { Attempt, ResultSummary } from '../api/types';
import { formatDate } from '../lib/sections';
import { Icon } from './Icon';
import { ease, staggerChild, staggerParent } from './ui';

interface Props {
  onOpen: (attemptId: string) => Promise<void>;
  onResume: (attempt: Attempt) => void;
  onStart: () => void;
}

type Load =
  | { state: 'loading' }
  | { state: 'error'; message: string }
  | { state: 'ready'; results: ResultSummary[]; current: Attempt | null };

export function Reports({ onOpen, onResume, onStart }: Props) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [opening, setOpening] = useState<string | null>(null);
  const [discarding, setDiscarding] = useState(false);

  async function fetchAll() {
    setLoad({ state: 'loading' });
    try {
      const [{ results }, { attempt }] = await Promise.all([api.results(), api.currentAttempt()]);
      setLoad({ state: 'ready', results, current: attempt });
    } catch (e) {
      setLoad({ state: 'error', message: e instanceof ApiError ? e.message : 'Could not load your reports.' });
    }
  }

  useEffect(() => {
    void fetchAll();
  }, []);

  async function discard(attempt: Attempt) {
    if (!window.confirm('Discard this unfinished assessment? Your answers so far will be deleted.')) return;
    setDiscarding(true);
    try {
      await api.abandon(attempt.id);
      await fetchAll();
    } finally {
      setDiscarding(false);
    }
  }

  return (
    <div className="narrow page-top" style={{ maxWidth: 760 }}>
      <motion.div className="page-head" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }}
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <span className="eyebrow"><span className="dot" /> Your history</span>
          <h2>Previous reports</h2>
          <p>Every finished assessment is saved here. Open one to see its dashboard, AI report and PDF.</p>
        </div>
        {load.state === 'ready' && load.results.length > 0 && !load.current && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onStart}><Icon name="refresh" /> New assessment</button>
        )}
      </motion.div>

      {load.state === 'loading' && (
        <div className="report-list">
          {[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 86, borderRadius: 18 }} />)}
        </div>
      )}

      {load.state === 'error' && (
        <div className="alert" role="alert" style={{ marginTop: 24 }}>
          <Icon name="alert" />
          <span>{load.message} <button type="button" className="link-btn" onClick={fetchAll}>Try again</button></span>
        </div>
      )}

      {load.state === 'ready' && (
        <motion.div className="report-list" variants={staggerParent} initial="hidden" animate="show">
          {load.current && (
            <motion.div variants={staggerChild} className="report" style={{ borderColor: 'color-mix(in srgb, var(--accent) 35%, var(--line))' }}>
              <div className="report-score wip">{load.current.sectionsCompleted}/{load.current.sectionCount}</div>
              <div>
                <div className="report-title">Assessment in progress</div>
                <div className="report-sub">
                  <span>Started {formatDate(load.current.startedAt)}</span>
                  <span>{load.current.sectionsCompleted} of {load.current.sectionCount} sections done</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => load.current && discard(load.current)} disabled={discarding}>Discard</button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => load.current && onResume(load.current)}>
                  Resume <span className="arrow"><Icon name="arrowRight" /></span>
                </button>
              </div>
            </motion.div>
          )}

          {load.results.map((r, i) => (
            <motion.button
              key={r.attemptId}
              type="button"
              className="report"
              variants={staggerChild}
              whileHover={{ y: -2 }}
              disabled={opening !== null}
              onClick={() => {
                setOpening(r.attemptId);
                onOpen(r.attemptId).catch((e) => {
                  setOpening(null);
                  window.alert(e instanceof ApiError ? e.message : 'Could not open this report.');
                });
              }}
            >
              <div className="report-score">{r.overall ?? '–'}</div>
              <div>
                <div className="report-title">
                  {r.topCareer ?? 'Career report'}
                  {i === 0 && <span className="latest">Latest</span>}
                </div>
                <div className="report-sub">
                  <span>{formatDate(r.submittedAt, true)}</span>
                  {r.stream && <span>{r.stream}</span>}
                </div>
              </div>
              <span className="report-go">{opening === r.attemptId ? <span className="spinner" /> : <Icon name="chevronRight" />}</span>
            </motion.button>
          ))}

          {load.results.length === 0 && !load.current && (
            <motion.div variants={staggerChild} className="card empty">
              <div className="ico"><Icon name="reports" /></div>
              <h3>No reports yet</h3>
              <p>Finish your first assessment and your report will show up here.</p>
              <button type="button" className="btn btn-primary" onClick={onStart}>
                Start assessment <span className="arrow"><Icon name="arrowRight" /></span>
              </button>
            </motion.div>
          )}
        </motion.div>
      )}
    </div>
  );
}
