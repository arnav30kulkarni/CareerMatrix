import { motion } from 'motion/react';
import { Icon, type IconName } from './Icon';
import { ease, staggerChild, staggerParent } from './ui';

interface Props {
  name: string;
  starting: boolean;
  error: string | null;
  onBack: () => void;
  onStart: () => void;
}

const RULES: { icon: IconName; title: string; text: string }[] = [
  { icon: 'target', title: '10 short sections', text: 'Aptitude, personality, interests and skills. About 15 minutes in total.' },
  { icon: 'check', title: 'Every question needs an answer', text: 'You can move on once the whole section is answered.' },
  { icon: 'save', title: 'Saved as you go', text: 'Answers save after each section, so you can stop and come back.' },
  { icon: 'shuffle', title: 'No right personality', text: 'Some questions have a correct answer. For the rest, just be honest.' },
];

export function Instructions({ name, starting, error, onBack, onStart }: Props) {
  return (
    <div className="narrow page-top">
      <motion.div className="page-head" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }}>
        <span className="eyebrow"><span className="dot" /> Before you begin</span>
        <h1>Hi {name.split(' ')[0]}, here's how it works</h1>
        <p>No pass or fail. This is about finding fit, not judging ability.</p>
      </motion.div>

      <motion.div className="rules" variants={staggerParent} initial="hidden" animate="show">
        {RULES.map((r) => (
          <motion.div key={r.title} className="rule" variants={staggerChild}>
            <span className="ico"><Icon name={r.icon} /></span>
            <div>
              <b>{r.title}</b>
              <span>{r.text}</span>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {error && (
        <div className="alert" role="alert"><Icon name="alert" /><span>{error}</span></div>
      )}

      <motion.div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          <Icon name="arrowLeft" /> Back
        </button>
        <motion.button type="button" className="btn btn-primary btn-lg" onClick={onStart} disabled={starting} whileTap={{ scale: 0.97 }}>
          {starting ? <span className="spinner" aria-hidden="true" /> : null}
          Start assessment {!starting && <span className="arrow"><Icon name="arrowRight" /></span>}
        </motion.button>
      </motion.div>
    </div>
  );
}
