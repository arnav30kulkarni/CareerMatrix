import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { api, ApiError } from './api/client';
import type { Attempt, Result } from './api/types';
import { Assessment } from './components/Assessment';
import { AuthModal, type AuthMode } from './components/AuthModal';
import { Calculating } from './components/Calculating';
import { Dashboard } from './components/Dashboard';
import { Icon } from './components/Icon';
import { Instructions } from './components/Instructions';
import { Landing } from './components/Landing';
import { Reports } from './components/Reports';
import { Topbar } from './components/Topbar';
import { Backdrop, ease } from './components/ui';
import { useAuth } from './lib/auth';
import { useTheme } from './lib/theme';

type View =
  | { name: 'landing' }
  | { name: 'instructions' }
  | { name: 'assessment'; attempt: Attempt }
  | { name: 'calculating'; attemptId: string; error?: string }
  | { name: 'dashboard'; result: Result; fromReports: boolean }
  | { name: 'reports' };

interface AuthModalState {
  mode: AuthMode;
  reason?: string;
  /** What to do once the student has logged in or signed up. */
  then?: () => void;
}

const errorMessage = (e: unknown, fallback: string) => (e instanceof ApiError ? e.message : fallback);
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Cross-fade + lift between screens. */
function Page({ children }: { children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4, ease }}>
      {children}
    </motion.div>
  );
}

export function App() {
  const { user, loading, logout } = useAuth();
  const { theme, toggle } = useTheme();

  const [view, setView] = useState<View>({ name: 'landing' });
  const [authModal, setAuthModal] = useState<AuthModalState | null>(null);
  const [inProgress, setInProgress] = useState<Attempt | null>(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const go = useCallback((next: View) => {
    setView(next);
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    if (!user) {
      setInProgress(null);
      return;
    }
    if (view.name !== 'landing') return;
    let cancelled = false;
    api
      .currentAttempt()
      .then(({ attempt }) => !cancelled && setInProgress(attempt))
      .catch(() => !cancelled && setInProgress(null));
    return () => {
      cancelled = true;
    };
  }, [user, view.name]);

  function withAuth(action: () => void, reason?: string, mode: AuthMode = 'register') {
    if (user) action();
    else setAuthModal({ mode, reason, then: action });
  }

  async function startAssessment() {
    setStarting(true);
    setStartError(null);
    try {
      const { attempt } = await api.startAttempt();
      go({ name: 'assessment', attempt });
    } catch (e) {
      setStartError(errorMessage(e, 'Could not start the assessment. Please try again.'));
    } finally {
      setStarting(false);
    }
  }

  async function resume(attempt: Attempt) {
    try {
      const { attempt: fresh } = await api.getAttempt(attempt.id);
      go({ name: 'assessment', attempt: fresh });
    } catch {
      go({ name: 'instructions' });
    }
  }

  async function submit(attemptId: string) {
    go({ name: 'calculating', attemptId });
    try {
      const [{ result }] = await Promise.all([api.submit(attemptId), delay(2400)]);
      setInProgress(null);
      go({ name: 'dashboard', result, fromReports: false });
    } catch (e) {
      setView({ name: 'calculating', attemptId, error: errorMessage(e, 'We could not calculate your results.') });
    }
  }

  async function openReport(attemptId: string) {
    const { result } = await api.result(attemptId);
    go({ name: 'dashboard', result, fromReports: true });
  }

  async function handleLogout() {
    await logout();
    setInProgress(null);
    go({ name: 'landing' });
  }

  const needsAccount = !loading && !user && (view.name === 'instructions' || view.name === 'reports');
  const pageKey =
    view.name === 'assessment' ? `assessment-${view.attempt.id}` : view.name === 'dashboard' ? `dash-${view.result.attemptId}` : view.name;

  return (
    <MotionConfig reducedMotion="user">
      <Backdrop />
      <Topbar
        theme={theme}
        onToggleTheme={toggle}
        onHome={() => go({ name: 'landing' })}
        onReports={() => withAuth(() => go({ name: 'reports' }), 'Log in to see your previous reports.', 'login')}
        onLogin={() => setAuthModal({ mode: 'login' })}
        onLogout={handleLogout}
        active={view.name === 'landing' ? 'home' : view.name === 'reports' || (view.name === 'dashboard' && view.fromReports) ? 'reports' : 'other'}
      />

      <main className="shell">
        <AnimatePresence mode="wait">
          <Page key={needsAccount ? 'login-needed' : pageKey}>
            {needsAccount ? (
              <div className="card empty" style={{ marginTop: 64 }}>
                <div className="ico"><Icon name="lock" /></div>
                <h3>Please log in</h3>
                <p>You need an account to continue.</p>
                <button type="button" className="btn btn-primary" onClick={() => setAuthModal({ mode: 'login' })}>Log in</button>
              </div>
            ) : view.name === 'landing' ? (
              <Landing
                inProgress={inProgress}
                onBegin={() => withAuth(() => go({ name: 'instructions' }), 'Create a free account so your answers and report are saved.')}
                onResume={() => inProgress && resume(inProgress)}
              />
            ) : view.name === 'instructions' && user ? (
              <Instructions name={user.name} starting={starting} error={startError} onBack={() => go({ name: 'landing' })} onStart={startAssessment} />
            ) : view.name === 'assessment' ? (
              <Assessment
                attempt={view.attempt}
                onAttemptChange={(attempt) => setView({ name: 'assessment', attempt })}
                onFinished={() => submit(view.attempt.id)}
                onExit={() => go({ name: 'instructions' })}
              />
            ) : view.name === 'calculating' ? (
              <Calculating error={view.error} onRetry={() => submit(view.attemptId)} onHome={() => go({ name: 'landing' })} />
            ) : view.name === 'dashboard' ? (
              <Dashboard
                result={view.result}
                onBackToReports={view.fromReports ? () => go({ name: 'reports' }) : undefined}
                onRetake={() => go({ name: 'instructions' })}
              />
            ) : view.name === 'reports' && user ? (
              <Reports onOpen={openReport} onResume={resume} onStart={() => go({ name: 'instructions' })} />
            ) : null}
          </Page>
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {authModal && (
          <AuthModal
            key="auth"
            mode={authModal.mode}
            reason={authModal.reason}
            onModeChange={(mode) => setAuthModal({ ...authModal, mode })}
            onClose={() => setAuthModal(null)}
            onSuccess={() => {
              const then = authModal.then;
              setAuthModal(null);
              then?.();
            }}
          />
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
