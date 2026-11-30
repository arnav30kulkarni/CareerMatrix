import { Icon } from './Icon';

interface Props {
  name: string;
  starting: boolean;
  error: string | null;
  onBack: () => void;
  onStart: () => void;
}

export function Instructions({ name, starting, error, onBack, onStart }: Props) {
  return (
    <div className="screen" style={{ paddingTop: 48, maxWidth: 600, margin: '0 auto' }}>
      <div className="eyebrow">Before you begin</div>
      <h2 style={{ fontSize: 30, marginBottom: 18 }}>Hi {name.split(' ')[0]}, here's how it works</h2>
      <div className="card">
        {error && (
          <div className="alert alert-error" role="alert">
            <Icon name="alert" />
            <span>{error}</span>
          </div>
        )}
        <div style={{ display: 'grid', gap: 14, marginBottom: 26 }}>
          <p>• There are 10 short sections covering aptitude, personality, interests and skills.</p>
          <p>• Some questions have a right answer. Others ask how much you agree. Answer honestly, not how you think you "should."</p>
          <p>• <strong>Every question needs an answer</strong> before you can move to the next section.</p>
          <p>• Your answers are saved after each section, so you can stop and come back later.</p>
          <p>• There's no pass or fail. This is about finding fit, not judging ability.</p>
        </div>
        <div className="nav-row">
          <button type="button" className="btn btn-ghost" onClick={onBack}>
            <Icon name="arrowLeft" /> Back
          </button>
          <button type="button" className="btn btn-primary" onClick={onStart} disabled={starting}>
            {starting ? <span className="spinner spinner-sm" aria-hidden="true" /> : null}
            Start assessment {!starting && <Icon name="arrowRight" />}
          </button>
        </div>
      </div>
    </div>
  );
}
