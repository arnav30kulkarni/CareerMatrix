import { motion } from 'motion/react';
import type { CSSProperties } from 'react';
import type { Attempt } from '../api/types';
import { groupColor, SYLLABUS } from '../lib/sections';
import { Icon, type IconName } from './Icon';
import { CountUp, ease, Meter, Reveal, ScoreRing, SpotlightCard, staggerChild, staggerParent, TiltCard } from './ui';

interface Props {
  inProgress: Attempt | null;
  onBegin: () => void;
  onResume: () => void;
}

const CAREERS = [
  'Software engineer', 'Doctor', 'Data scientist', 'Biotechnologist', 'Lawyer', 'Civil services',
  'Chartered accountant', 'Entrepreneur', 'Psychologist', 'UI/UX designer', 'Architect',
  'Digital marketer', 'Journalist', 'Teacher',
];

const FEATURES: { icon: IconName; title: string; text: string; wide?: boolean; stat?: number; suffix?: string }[] = [
  { icon: 'sparkle', title: 'AI-written report', text: 'A personal report that explains your results, your best-fit careers and a month-by-month plan.', wide: true },
  { icon: 'target', title: 'Ten dimensions', text: 'Aptitude, personality, interests and emotional intelligence.', stat: 10 },
  { icon: 'shuffle', title: 'Fresh every time', text: 'Questions are drawn at random from a bank, so retakes feel new.' },
  { icon: 'briefcase', title: 'Career matching', text: 'Fourteen careers scored against your own profile, with courses, salaries and growth paths.', wide: true },
];

const STEPS = [
  { n: '01', title: 'Answer honestly', text: 'Ten short sections, about 15 minutes. Progress saves after each one.' },
  { n: '02', title: 'See your profile', text: 'Strengths, growth areas, best-fit stream and your top careers.' },
  { n: '03', title: 'Plan your next move', text: 'Get an AI report and a PDF you can share with parents or a counsellor.' },
];

const HEADLINE = ['Find', 'the', 'path', 'that'];

export function Landing({ inProgress, onBegin, onResume }: Props) {
  const primary = inProgress ? (
    <button type="button" className="btn btn-primary btn-lg" onClick={onResume}>
      Resume assessment <span className="arrow"><Icon name="arrowRight" /></span>
    </button>
  ) : (
    <button type="button" className="btn btn-primary btn-lg" onClick={onBegin}>
      Start free assessment <span className="arrow"><Icon name="arrowRight" /></span>
    </button>
  );

  return (
    <div>
      <section className="hero">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }}>
          <span className="announce"><b>New</b> AI-written career reports</span>
        </motion.div>

        <h1>
          {HEADLINE.map((w, i) => (
            <motion.span
              key={w}
              style={{ display: 'inline-block', marginRight: '0.24em' }}
              initial={{ opacity: 0, y: 28, filter: 'blur(10px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.8, ease, delay: 0.1 + i * 0.07 }}
            >
              {w}
            </motion.span>
          ))}
          <motion.span
            className="serif gradient-text"
            style={{ display: 'inline-block' }}
            initial={{ opacity: 0, y: 28, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.9, ease, delay: 0.45 }}
          >
            fits you.
          </motion.span>
        </h1>

        <motion.p className="lede" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease, delay: 0.6 }}>
          A 15-minute assessment for Class 10–12 students across aptitude, personality and interests, ending in a clear
          map of the streams and careers that suit you, not just your marksheet.
        </motion.p>

        <motion.div className="hero-cta" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease, delay: 0.72 }}>
          {primary}
        </motion.div>

        {inProgress && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} style={{ marginTop: 22 }}>
            <div className="resume-banner" role="status">
              <span>
                You're <b>{inProgress.sectionsCompleted} of {inProgress.sectionCount}</b> sections in. Your answers are saved.
              </span>
            </div>
          </motion.div>
        )}

        <motion.div className="trust" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.95, duration: 0.8 }}>
          <span><Icon name="clock" /> About 15 minutes</span>
          <span><Icon name="shield" /> Free, private to your account</span>
          <span><Icon name="download" /> PDF you can share</span>
        </motion.div>
      </section>

      <motion.div className="preview" initial={{ opacity: 0, y: 40, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 1, ease, delay: 0.5 }}>
        <TiltCard className="preview-inner">
          <div className="preview-grid">
            <div className="card card-pad" style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
              <ScoreRing value={78} size={124} stroke={10} label="EXAMPLE" />
              <div style={{ textAlign: 'left' }}>
                <div className="sub-label">Best-fit stream</div>
                <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-.03em' }}>Science (PCM)</div>
                <div className="muted" style={{ fontSize: 13.5, marginTop: 4 }}>Top match: Data scientist · 84%</div>
              </div>
            </div>
            <div className="card card-pad" style={{ textAlign: 'left' }}>
              <div className="sub-label">Skill profile</div>
              <div className="meters" role="list">
                <Meter name="Logical reasoning" value={88} delay={0.6} />
                <Meter name="Mathematics" value={82} delay={0.68} />
                <Meter name="Technical" value={74} delay={0.76} />
                <Meter name="Creativity" value={58} dim delay={0.84} />
              </div>
            </div>
          </div>
        </TiltCard>
      </motion.div>

      <div className="marquee" aria-label="Careers we match">
        <div className="marquee-track">
          {[...CAREERS, ...CAREERS].map((c, i) => (
            <span className="chip" key={`${c}-${i}`} aria-hidden={i >= CAREERS.length}>
              <Icon name="briefcase" /> {c}
            </span>
          ))}
        </div>
      </div>

      <section className="section">
        <Reveal className="section-head">
          <span className="eyebrow"><span className="dot" /> Why Career Matrix</span>
          <h2>More than a quiz. A map.</h2>
          <p>Built for the choice after Class 10, when streams and careers start to matter.</p>
        </Reveal>
        <motion.div className="bento" variants={staggerParent} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }}>
          {FEATURES.map((f) => (
            <motion.div key={f.title} variants={staggerChild} className={f.wide ? 'wide' : undefined}>
              <SpotlightCard className="bento-card" style={{ height: '100%' }}>
                <div className="bento-ico"><Icon name={f.icon} /></div>
                {f.stat !== undefined ? (
                  <div className="big-stat gradient-text"><CountUp value={f.stat} /></div>
                ) : null}
                <h3 style={f.stat !== undefined ? { marginTop: 10 } : undefined}>{f.title}</h3>
                <p>{f.text}</p>
              </SpotlightCard>
            </motion.div>
          ))}
        </motion.div>
      </section>

      <section className="section">
        <Reveal className="section-head">
          <span className="eyebrow"><span className="dot" /> How it works</span>
          <h2>Three steps to clarity</h2>
        </Reveal>
        <motion.div className="steps" variants={staggerParent} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }}>
          {STEPS.map((s) => (
            <motion.div key={s.n} variants={staggerChild}>
              <SpotlightCard className="step" style={{ height: '100%' }}>
                <div className="n">{s.n}</div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </SpotlightCard>
            </motion.div>
          ))}
        </motion.div>
      </section>

      <section className="section">
        <Reveal className="section-head">
          <span className="eyebrow"><span className="dot" /> The sections</span>
          <h2>What we'll ask about</h2>
          <p>Analytical, people and self: ten areas that together point to where you'll thrive.</p>
        </Reveal>
        <motion.div className="syllabus" variants={staggerParent} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }}>
          {SYLLABUS.map((s) => (
            <motion.div key={s.slug} variants={staggerChild} whileHover={{ y: -3 }} className="syl" style={{ '--grp': groupColor(s.group) } as CSSProperties}>
              <span className="syl-ico"><Icon name={s.slug} /></span>
              {s.label}
            </motion.div>
          ))}
        </motion.div>
      </section>

      <Reveal>
        <div className="cta-band">
          <h2>Ready to find your fit?</h2>
          <p className="muted" style={{ marginBottom: 26 }}>It's free and takes about 15 minutes.</p>
          {primary}
        </div>
      </Reveal>

      <footer className="footer">
        <span>© {new Date().getFullYear()} Career Matrix</span>
        <span>Results are guidance, not a verdict. Talk them through with someone you trust.</span>
      </footer>
    </div>
  );
}
