import { useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { Attempt, ResultSummary } from '../api/types';
import { formatDate } from '../lib/sections';
import { Icon } from './Icon';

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
    <div className="screen">
      <div className="page-head">
        <div>
          <div className="eyebrow">Your history</div>
          <h2>Previous reports</h2>
          <p>Every assessment you finish is saved here. Open one to see the full dashboard or download its PDF.</p>
        </div>
        {load.state === 'ready' && load.results.length > 0 && !load.current && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onStart}>
            <Icon name="refresh" /> New assessment
          </button>
        )}
      </div>

      {load.state === 'loading' && (
        <div className="calc-wrap" style={{ padding: '60px 0' }}>
          <div className="spinner" aria-label="Loading reports" />
        </div>
      )}

      {load.state === 'error' && (
        <div className="alert alert-error" role="alert">
          <Icon name="alert" />
          <span>
            {load.message}{' '}
            <button type="button" className="link-btn" onClick={fetchAll}>Try again</button>
          </span>
        </div>
      )}

      {load.state === 'ready' && (
        <div className="report-list">
          {load.current && (
            <div className="report-card in-progress" style={{ cursor: 'default' }}>
              <div className="report-score">
                <b>{load.current.sectionsCompleted}</b>
                <span>OF {load.current.sectionCount}</span>
              </div>
              <div>
                <div className="report-title">Assessment in progress</div>
                <div className="report-sub">
                  <span>Started {formatDate(load.current.startedAt)}</span>
                  <span className="dot">{load.current.sectionsCompleted} of {load.current.sectionCount} sections done</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => load.current && discard(load.current)} disabled={discarding}>
                  Discard
                </button>
                <button type="button" className="btn btn-sm btn-primary" onClick={() => load.current && onResume(load.current)}>
                  Resume <Icon name="arrowRight" />
                </button>
              </div>
            </div>
          )}

          {load.results.map((r, i) => (
            <button
              key={r.attemptId}
              type="button"
              className="report-card"
              disabled={opening !== null}
              onClick={() => {
                setOpening(r.attemptId);
                onOpen(r.attemptId).catch((e) => {
                  setOpening(null);
                  window.alert(e instanceof ApiError ? e.message : 'Could not open this report.');
                });
              }}
            >
              <div className="report-score">
                <b>{r.overall ?? '-'}</b>
                <span>/100</span>
              </div>
              <div>
                <div className="report-title">
                  {r.topCareer ?? 'Career report'}
                  {i === 0 && <span className="report-latest">Latest</span>}
                </div>
                <div className="report-sub">
                  <span>{formatDate(r.submittedAt, true)}</span>
                  {r.stream && <span className="dot">{r.stream}</span>}
                </div>
              </div>
              <span className="report-go">
                {opening === r.attemptId ? <span className="spinner spinner-sm" /> : <Icon name="chevronRight" />}
              </span>
            </button>
          ))}

          {load.results.length === 0 && !load.current && (
            <div className="panel empty">
              <div className="empty-icon"><Icon name="reports" /></div>
              <h3>No reports yet</h3>
              <p>Finish your first assessment and your report will show up here.</p>
              <button type="button" className="btn btn-primary" onClick={onStart}>
                Begin assessment <Icon name="arrowRight" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
