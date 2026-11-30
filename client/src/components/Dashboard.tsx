import { useState, type CSSProperties } from 'react';
import type { Result } from '../api/types';
import { formatDate } from '../lib/sections';
import type { Theme } from '../lib/theme';
import { CategoryBars, SkillRadar, STREAM_SLICES, StreamDoughnut } from './Charts';
import { Icon, isIconName } from './Icon';

interface Props {
  result: Result;
  theme: Theme;
  /** Shown above the heading when opened from the reports list. */
  onBackToReports?: () => void;
  onRetake: () => void;
}

export function Dashboard({ result, theme, onBackToReports, onRetake }: Props) {
  const [pdfState, setPdfState] = useState<'idle' | 'busy' | 'error'>('idle');
  const top = result.careers[0];

  async function downloadPdf() {
    setPdfState('busy');
    try {
      const { generatePdf } = await import('../lib/pdf');
      await generatePdf(result);
      setPdfState('idle');
    } catch (e) {
      console.error(e);
      setPdfState('error');
    }
  }

  const metric = (accent: string) =>
    ({ '--m-accent': `var(--${accent})`, '--m-accent-soft': `var(--${accent}-soft)` }) as CSSProperties;

  return (
    <div className="screen" style={{ paddingTop: 36 }}>
      {onBackToReports && (
        <button type="button" className="btn btn-ghost" onClick={onBackToReports} style={{ marginBottom: 8, marginLeft: -8 }}>
          <Icon name="arrowLeft" /> All reports
        </button>
      )}
      <div className="dash-head">
        <div>
          <div className="eyebrow">Your results</div>
          <h2 style={{ fontSize: 30 }}>{result.student.name}'s career profile</h2>
          <div className="dash-meta">Assessed {formatDate(result.submittedAt, true)}</div>
        </div>
        <span className="stamp">
          <Icon name="seal" /> Assessed
        </span>
      </div>

      <div className="metric-grid">
        <div className="metric" style={metric('teal')}>
          <div className="label"><span className="metric-icon"><Icon name="target" /></span>Overall score</div>
          <div className="value">{result.overall}<small>/100</small></div>
        </div>
        <div className="metric" style={metric('subj-personality')}>
          <div className="label"><span className="metric-icon"><Icon name="personality" /></span>Personality</div>
          <div className="value" style={{ fontSize: 19 }}>{result.personalityType}</div>
        </div>
        <div className="metric" style={metric('subj-commerce')}>
          <div className="label"><span className="metric-icon"><Icon name="language" /></span>Best-fit stream</div>
          <div className="value" style={{ fontSize: 17 }}>{result.stream.label}</div>
        </div>
        <div className="metric" style={metric('coral')}>
          <div className="label"><span className="metric-icon"><Icon name="star" /></span>Top career match</div>
          <div className="value" style={{ fontSize: 19 }}>{top ? `${top.match}%` : '-'}</div>
        </div>
      </div>

      <div className="panel">
        <h3>
          <span className="panel-icon" style={{ background: 'var(--subj-commerce-soft)', color: 'var(--subj-commerce)' }}><Icon name="language" /></span>
          Recommended stream
        </h3>
        <div className="stream-box">
          <div className="stream-badge"><span>Best fit</span>{result.stream.label}</div>
          <p>{result.stream.reason}</p>
        </div>
      </div>

      <div className="two-col">
        <div className="panel">
          <h3>
            <span className="panel-icon" style={{ background: 'var(--teal-soft)', color: 'var(--teal)' }}><Icon name="target" /></span>
            Strengths & growth areas
          </h3>
          <p className="section-label">STRONGEST</p>
          <div className="chip-list" style={{ marginBottom: 18 }}>
            {result.strengths.map((s) => <span key={s.key} className="chip strength">{s.label} · {s.score}</span>)}
          </div>
          <p className="section-label">ROOM TO GROW</p>
          <div className="chip-list">
            {result.growthAreas.map((s) => <span key={s.key} className="chip weakness">{s.label} · {s.score}</span>)}
          </div>
        </div>
        <div className="panel">
          <h3>
            <span className="panel-icon" style={{ background: 'var(--subj-personality-soft)', color: 'var(--subj-personality)' }}><Icon name="star" /></span>
            Skill profile
          </h3>
          <div className="chart-wrap" style={{ height: 260 }}>
            <SkillRadar key={theme} result={result} theme={theme} />
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>
          <span className="panel-icon" style={{ background: 'var(--subj-math-soft)', color: 'var(--subj-math)' }}><Icon name="math" /></span>
          Category scores
        </h3>
        <div className="chart-wrap" style={{ height: 300 }}>
          <CategoryBars key={theme} result={result} theme={theme} />
        </div>
      </div>

      <div className="panel">
        <h3>
          <span className="panel-icon" style={{ background: 'var(--coral-soft)', color: 'var(--coral)' }}><Icon name="interest" /></span>
          Stream affinity
        </h3>
        <div className="chart-wrap" style={{ height: 220 }}>
          <StreamDoughnut key={theme} result={result} theme={theme} />
        </div>
        <div className="legend-row">
          {STREAM_SLICES.map((s) => (
            <span key={s.key}>
              <span className="legend-dot" style={{ background: `var(--subj-${s.subject})` }} />
              {s.label} {result.streamAffinity[s.key]}
            </span>
          ))}
        </div>
      </div>

      <div className="panel">
        <h3>
          <span className="panel-icon" style={{ background: 'var(--subj-technical-soft)', color: 'var(--subj-technical)' }}><Icon name="briefcase" /></span>
          Top {result.careers.length} suitable careers
        </h3>
        {result.careers.map((c, i) => {
          const cc = `var(--subj-${c.topSubject})`;
          const soft = `var(--subj-${c.topSubject}-soft)`;
          return (
            <article key={c.slug} className="career-card" style={{ borderLeft: `4px solid ${cc}` }}>
              <div className="career-card-head">
                <h4>
                  <span className="panel-icon" style={{ width: 26, height: 26, background: soft, color: cc }}>
                    <Icon name={isIconName(c.topSubject) ? c.topSubject : 'briefcase'} />
                  </span>
                  <span className="rank">#{i + 1}</span>
                  {c.name}
                </h4>
                <span className="match-badge" style={{ background: soft, color: `var(--subj-${c.topSubject}-ink)` }}>{c.match}% match</span>
              </div>
              <div className="match-bar"><div className="match-bar-fill" style={{ width: `${c.match}%`, background: cc }} /></div>
              <p className="career-why">{c.why}</p>
              <div className="career-meta">
                <div><div className="k">Required skills</div><div>{c.skills.join(', ')}</div></div>
                <div><div className="k">Recommended courses</div><div>{c.courses.join(', ')}</div></div>
                <div><div className="k">Future scope</div><div>{c.futureScope}</div></div>
                <div><div className="k">Average salary (India)</div><div>{c.salary}</div></div>
                <div className="full"><div className="k">Growth path</div><div>{c.growth}</div></div>
              </div>
            </article>
          );
        })}
      </div>

      {pdfState === 'error' && (
        <div className="alert alert-error" role="alert">
          <Icon name="alert" />
          <span>The PDF could not be created. Please try again.</span>
        </div>
      )}
      <div className="footer-actions">
        <button type="button" className="btn btn-primary" onClick={downloadPdf} disabled={pdfState === 'busy'}>
          {pdfState === 'busy' ? <span className="spinner spinner-sm" aria-hidden="true" /> : <Icon name="download" />}
          Download PDF report
        </button>
        <button type="button" className="btn" onClick={onRetake}>
          <Icon name="refresh" /> Retake assessment
        </button>
      </div>
    </div>
  );
}
