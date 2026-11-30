import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useState } from 'react';
import type { AiReportState, Result } from '../api/types';
import { DIMENSION_HELP, formatDate } from '../lib/sections';
import { AiReportPanel } from './AiReportPanel';
import { Icon } from './Icon';
import { CountUp, ease, Meter, Reveal, ScoreRing, SpotlightCard, staggerChild, staggerParent } from './ui';

interface Props {
  result: Result;
  onBackToReports?: () => void;
  onRetake: () => void;
}

const STREAMS = [
  { key: 'science', label: 'Science' },
  { key: 'commerce', label: 'Commerce' },
  { key: 'arts', label: 'Arts / Humanities' },
  { key: 'vocational', label: 'Vocational' },
] as const;

export function Dashboard({ result, onBackToReports, onRetake }: Props) {
  const [pdfState, setPdfState] = useState<'idle' | 'busy' | 'error'>('idle');
  const [ai, setAi] = useState<AiReportState | null>(null);
  const [open, setOpen] = useState<string | null>(result.careers[0]?.slug ?? null);
  const onAiReady = useCallback((s: AiReportState) => setAi(s), []);

  const top = result.careers[0];
  const ranked = [...result.scores].sort((a, b) => b.score - a.score);
  const strengthKeys = new Set(result.strengths.map((s) => s.key));
  const bestStream = STREAMS.reduce((a, b) => (result.streamAffinity[b.key] > result.streamAffinity[a.key] ? b : a));

  async function downloadPdf() {
    setPdfState('busy');
    try {
      const { generatePdf } = await import('../lib/pdf');
      await generatePdf(result, ai?.status === 'ready' ? ai.report : null);
      setPdfState('idle');
    } catch (e) {
      console.error(e);
      setPdfState('error');
    }
  }

  return (
    <div style={{ paddingTop: 24 }}>
      {onBackToReports && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onBackToReports} style={{ marginTop: 16 }}>
          <Icon name="arrowLeft" /> All reports
        </button>
      )}

      <motion.div className="card dash-hero" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }}>
        <ScoreRing value={result.overall} />
        <div>
          <span className="eyebrow"><span className="dot" /> Your results</span>
          <h1>{result.student.name}'s career profile</h1>
          <p className="muted">Assessed {formatDate(result.submittedAt, true)}</p>
          <div className="dash-meta">
            <span className="tag">{result.personalityType}</span>
            <span className="tag">{result.stream.label}</span>
            {result.student.studentClass && <span className="tag">Class {result.student.studentClass}</span>}
          </div>
        </div>
      </motion.div>

      <motion.div className="kpis" variants={staggerParent} initial="hidden" animate="show">
        <motion.div variants={staggerChild}>
          <SpotlightCard className="kpi" style={{ height: '100%' }}>
            <div className="lbl"><Icon name="personality" /> Personality</div>
            <div className="v">{result.personalityType}</div>
            <div className="sub">Extroversion <CountUp value={result.extroversion} />/100</div>
          </SpotlightCard>
        </motion.div>
        <motion.div variants={staggerChild}>
          <SpotlightCard className="kpi" style={{ height: '100%' }}>
            <div className="lbl"><Icon name="route" /> Best-fit stream</div>
            <div className="v">{result.stream.label}</div>
            <div className="sub">Affinity <CountUp value={result.stream.value} />/100</div>
          </SpotlightCard>
        </motion.div>
        <motion.div variants={staggerChild}>
          <SpotlightCard className="kpi" style={{ height: '100%' }}>
            <div className="lbl"><Icon name="star" /> Top career match</div>
            <div className="v">{top?.name ?? '—'}</div>
            <div className="sub">{top ? <><CountUp value={top.match} />% match</> : null}</div>
          </SpotlightCard>
        </motion.div>
      </motion.div>

      <Reveal>
        <AiReportPanel attemptId={result.attemptId} onReady={onAiReady} />
      </Reveal>

      <div className="dash-grid">
        <Reveal>
          <div className="card card-pad" style={{ height: '100%' }}>
            <div className="card-head">
              <div className="card-title"><span className="ico"><Icon name="target" /></span>Skill profile</div>
              <span className="faint mono" style={{ fontSize: 12 }}>0–100</span>
            </div>
            <div className="meters" role="list" aria-label="Scores for ten dimensions, highest first">
              {ranked.map((s, i) => (
                <Meter key={s.key} name={s.label} value={s.score} help={DIMENSION_HELP[s.key]} dim={!strengthKeys.has(s.key)} delay={i * 0.05} />
              ))}
            </div>
            <div className="legend">
              <span><i style={{ background: 'var(--accent)' }} />Your top 3 strengths</span>
              <span><i style={{ background: 'color-mix(in srgb, var(--accent) 45%, var(--surface-3))' }} />Other dimensions</span>
            </div>
          </div>
        </Reveal>

        <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          <Reveal delay={0.05}>
            <div className="card card-pad">
              <div className="card-head">
                <div className="card-title"><span className="ico"><Icon name="route" /></span>Stream affinity</div>
              </div>
              <div className="meters" role="list" aria-label="Affinity for each stream">
                {STREAMS.map((s, i) => (
                  <Meter key={s.key} name={s.label} value={result.streamAffinity[s.key]} dim={s.key !== bestStream.key} delay={i * 0.06} />
                ))}
              </div>
              <p className="muted" style={{ fontSize: 13.5, marginTop: 16 }}>{result.stream.reason}</p>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="card card-pad">
              <p className="sub-label">Strongest</p>
              <div className="chips" style={{ marginBottom: 18 }}>
                {result.strengths.map((s) => <span key={s.key} className="pill">{s.label} <b>{s.score}</b></span>)}
              </div>
              <p className="sub-label">Room to grow</p>
              <div className="chips">
                {result.growthAreas.map((s) => <span key={s.key} className="pill">{s.label} <b>{s.score}</b></span>)}
              </div>
            </div>
          </Reveal>
        </div>
      </div>

      <Reveal>
        <div className="card card-pad">
          <div className="card-head">
            <div className="card-title"><span className="ico"><Icon name="briefcase" /></span>Top {result.careers.length} careers for you</div>
          </div>
          {result.careers.map((c, i) => {
            const isOpen = open === c.slug;
            return (
              <div className="career" key={c.slug} data-open={isOpen}>
                <button type="button" className="career-btn" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : c.slug)}>
                  <span className="career-rank">#{i + 1}</span>
                  <span>
                    <div className="career-name">{c.name}</div>
                    <div className="career-why">{c.why}</div>
                  </span>
                  <span className="career-match">
                    <span className="mini"><motion.i style={{ width: `${c.match}%`, transformOrigin: 'left' }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.9, ease, delay: 0.2 + i * 0.04 }} /></span>
                    {c.match}%
                  </span>
                  <span className="chev"><Icon name="chevronDown" /></span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease }} style={{ overflow: 'hidden' }}>
                      <div className="career-body">
                        <div><div className="k">Skills you'll use</div>{c.skills.join(', ')}</div>
                        <div><div className="k">Courses to look at</div>{c.courses.join(', ')}</div>
                        <div><div className="k">Future scope</div>{c.futureScope}</div>
                        <div><div className="k">Average salary (India)</div>{c.salary}</div>
                        <div className="full"><div className="k">Growth path</div>{c.growth}</div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </Reveal>

      {pdfState === 'error' && (
        <div className="alert" role="alert" style={{ marginTop: 16 }}><Icon name="alert" /><span>The PDF could not be created. Please try again.</span></div>
      )}
      <div className="dash-actions">
        <motion.button type="button" className="btn btn-primary btn-lg" onClick={downloadPdf} disabled={pdfState === 'busy'} whileTap={{ scale: 0.97 }}>
          {pdfState === 'busy' ? <span className="spinner" aria-hidden="true" /> : <Icon name="download" />}
          Download PDF report
        </motion.button>
        <button type="button" className="btn btn-lg" onClick={onRetake}>
          <Icon name="refresh" /> Retake assessment
        </button>
      </div>
    </div>
  );
}
