import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { AiReportState } from '../api/types';
import { formatDate } from '../lib/sections';
import { Icon } from './Icon';
import { ease, staggerChild, staggerParent } from './ui';

const WRITING = ['Reading your scores…', 'Weighing your strengths…', 'Thinking about your top careers…', 'Planning your next steps…', 'Polishing your report…'];

interface Props {
  attemptId: string;
  /** Lets the dashboard include the report in the PDF once it exists. */
  onReady: (state: AiReportState) => void;
}

export function AiReportPanel({ attemptId, onReady }: Props) {
  const [state, setState] = useState<AiReportState | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api
      .aiReport(attemptId)
      .then(({ aiReport }) => {
        if (cancelled) return;
        setState(aiReport);
        onReady(aiReport);
      })
      .catch(() => !cancelled && setState({ status: 'disabled' }));
    return () => {
      cancelled = true;
    };
  }, [attemptId, onReady]);

  useEffect(() => {
    if (!generating) return;
    const t = setInterval(() => setStep((s) => (s + 1) % WRITING.length), 2200);
    return () => clearInterval(t);
  }, [generating]);

  async function generate() {
    setGenerating(true);
    setError(null);
    setStep(0);
    try {
      const { aiReport } = await api.generateAiReport(attemptId);
      setState(aiReport);
      onReady(aiReport);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'AI_DISABLED') setState({ status: 'disabled' });
      setError(e instanceof ApiError ? e.message : 'Could not create the AI report. Please try again.');
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="card ai-card" style={{ marginBottom: 16 }}>
      <div className="card-head" style={{ marginBottom: 0 }}>
        <span className="ai-badge"><Icon name="sparkle" /> AI career report</span>
        {state?.status === 'ready' && state.generatedAt && <span className="faint" style={{ fontSize: 12.5 }}>Written {formatDate(state.generatedAt)}</span>}
      </div>

      <AnimatePresence mode="wait">
        {state === null && (
          <motion.div key="load" exit={{ opacity: 0 }} style={{ marginTop: 18 }}>
            <div className="skeleton" style={{ height: 18, width: '40%' }} />
          </motion.div>
        )}

        {state?.status === 'disabled' && (
          <motion.div key="off" className="ai-empty" style={{ marginTop: 16 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <p>AI reports aren't set up on this server yet. Once an API key is added, you'll be able to get a personal, written explanation of your results here.</p>
          </motion.div>
        )}

        {state?.status === 'none' && !generating && (
          <motion.div key="cta" className="ai-empty" style={{ marginTop: 16 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -8 }}>
            <p>Get a personal report that explains your results in plain words, with advice for your top careers and a step-by-step plan. It takes about a minute.</p>
            <motion.button type="button" className="btn btn-accent btn-lg" onClick={generate} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
              <Icon name="sparkle" /> Write my AI report
            </motion.button>
          </motion.div>
        )}

        {generating && (
          <motion.div key="gen" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ marginTop: 20 }} role="status" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.p key={step} className="muted" style={{ fontSize: 14, marginBottom: 16 }} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3, ease }}>
                {WRITING[step]}
              </motion.p>
            </AnimatePresence>
            <div className="skeleton" style={{ height: 30, width: '70%', marginBottom: 16 }} />
            <div className="skeleton" style={{ height: 14, width: '100%', marginBottom: 8 }} />
            <div className="skeleton" style={{ height: 14, width: '94%', marginBottom: 8 }} />
            <div className="skeleton" style={{ height: 14, width: '80%', marginBottom: 22 }} />
            <div className="ai-grid">
              <div className="skeleton" style={{ height: 120 }} />
              <div className="skeleton" style={{ height: 120 }} />
            </div>
          </motion.div>
        )}

        {state?.status === 'ready' && (
          <motion.div key="ready" variants={staggerParent} initial="hidden" animate="show">
            <motion.h3 className="ai-headline" variants={staggerChild}>{state.report.headline}</motion.h3>
            <motion.div className="ai-summary" variants={staggerChild}>
              {state.report.summary.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}
            </motion.div>

            <motion.div className="ai-grid" variants={staggerChild}>
              <div className="ai-block">
                <h4><Icon name="star" /> Your strengths</h4>
                {state.report.strengths.map((s) => (
                  <div className="ai-item" key={s.title}><b>{s.title}</b><span>{s.detail}</span></div>
                ))}
              </div>
              <div className="ai-block">
                <h4><Icon name="trend" /> Room to grow</h4>
                {state.report.growthAreas.map((g) => (
                  <div className="ai-item" key={g.title}>
                    <b>{g.title}</b><span>{g.detail}</span><span className="tip">Try: {g.tip}</span>
                  </div>
                ))}
              </div>
              <div className="ai-block">
                <h4><Icon name="personality" /> Your personality</h4>
                <p className="muted" style={{ fontSize: 14 }}>{state.report.personality}</p>
              </div>
              <div className="ai-block">
                <h4><Icon name="language" /> About your stream</h4>
                <p className="muted" style={{ fontSize: 14 }}>{state.report.streamAdvice}</p>
              </div>
            </motion.div>

            <motion.div variants={staggerChild} style={{ marginTop: 14 }}>
              <div className="ai-block">
                <h4><Icon name="briefcase" /> Your top careers</h4>
                {state.report.careers.map((c) => (
                  <div className="ai-item" key={c.name}>
                    <b>{c.name}</b>
                    <span>{c.whyItFits}</span>
                    <ul className="ai-list">{c.firstSteps.map((s) => <li key={s}>{s}</li>)}</ul>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div className="roadmap" variants={staggerChild}>
              {state.report.roadmap.map((r) => (
                <div className="ai-block" key={r.period}>
                  <div className="when">{r.period}</div>
                  <ul className="ai-list">{r.actions.map((a) => <li key={a}>{a}</li>)}</ul>
                </div>
              ))}
            </motion.div>

            <motion.p variants={staggerChild} style={{ marginTop: 18, fontSize: 15 }}>{state.report.encouragement}</motion.p>
            <motion.p variants={staggerChild} className="ai-foot">Written by AI from your scores. Use it as a starting point and talk it through with a parent, teacher or counsellor.</motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <div className="alert" role="alert" style={{ marginTop: 16, marginBottom: 0 }}>
          <Icon name="alert" />
          <span>{error}{' '}{state?.status === 'none' && <button type="button" className="link-btn" onClick={generate}>Try again</button>}</span>
        </div>
      )}
    </div>
  );
}
