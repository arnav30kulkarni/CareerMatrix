import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { ApiError } from '../api/client';
import { useAuth } from '../lib/auth';
import { Icon } from './Icon';
import { ease } from './ui';

export type AuthMode = 'login' | 'register';

interface Props {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onClose: () => void;
  onSuccess: () => void;
  /** Optional line under the title, e.g. why the student is being asked to log in. */
  reason?: string;
}

type Fields = 'name' | 'email' | 'password' | 'studentClass' | 'age' | 'gender' | 'school';
type FieldErrors = Partial<Record<Fields, string>>;

const EMPTY_REGISTER = { name: '', email: '', password: '', studentClass: '10', age: '', gender: '', school: '' };

function validateRegister(f: typeof EMPTY_REGISTER): FieldErrors {
  const e: FieldErrors = {};
  if (f.name.trim().length < 2) e.name = 'Enter your full name.';
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'Enter a valid email address.';
  if (f.password.length < 8) e.password = 'Use at least 8 characters.';
  else if (!/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) e.password = 'Include at least one letter and one number.';
  else if (f.password.length > 72) e.password = 'Use 72 characters or fewer.';
  if (f.age) {
    const n = Number(f.age);
    if (!Number.isInteger(n) || n < 10 || n > 25) e.age = 'Age should be between 10 and 25.';
  }
  return e;
}

export function AuthModal({ mode, onModeChange, onClose, onSuccess, reason }: Props) {
  const { login, register } = useAuth();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState(EMPTY_REGISTER);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, []);

  useEffect(() => {
    setFieldErrors({});
    setFormError(null);
    const t = setTimeout(() => firstFieldRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [mode]);

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== 'Tab' || !dialogRef.current) return;
    const focusable = dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled])');
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function applyServerError(err: unknown) {
    if (!(err instanceof ApiError)) return setFormError('Something went wrong. Please try again.');
    if (err.code === 'VALIDATION_ERROR' && Array.isArray(err.details)) {
      const fe: FieldErrors = {};
      for (const d of err.details as { path: string; message: string }[]) {
        const key = d.path.split('.')[0] as Fields;
        if (key && !fe[key]) fe[key] = d.message;
      }
      setFieldErrors(fe);
      if (Object.keys(fe).length === 0) setFormError(err.message);
      return;
    }
    if (err.code === 'EMAIL_TAKEN') return setFieldErrors({ email: 'An account with this email already exists.' });
    setFormError(err.message);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const fe: FieldErrors =
      mode === 'login'
        ? {
            ...(loginForm.email.trim() ? {} : { email: 'Enter your email.' }),
            ...(loginForm.password ? {} : { password: 'Enter your password.' }),
          }
        : validateRegister(regForm);
    setFieldErrors(fe);
    if (Object.keys(fe).length) return;

    setSubmitting(true);
    try {
      if (mode === 'login') await login(loginForm.email.trim(), loginForm.password);
      else
        await register({
          name: regForm.name.trim(),
          email: regForm.email.trim(),
          password: regForm.password,
          studentClass: Number(regForm.studentClass),
          age: regForm.age ? Number(regForm.age) : undefined,
          gender: regForm.gender || undefined,
          school: regForm.school.trim() || undefined,
        });
      onSuccess();
    } catch (err) {
      applyServerError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const err = (f: Fields) =>
    fieldErrors[f] ? <div className="field-error" id={`${titleId}-${f}-err`}>{fieldErrors[f]}</div> : null;
  const aria = (f: Fields) => ({
    'aria-invalid': fieldErrors[f] ? true : undefined,
    'aria-describedby': fieldErrors[f] ? `${titleId}-${f}-err` : undefined,
  });
  const passwordInput = (value: string, onChange: (v: string) => void, autoComplete: string) => (
    <div className="pw-wrap">
      <input className="input" id={`${titleId}-password`} type={showPassword ? 'text' : 'password'} autoComplete={autoComplete} value={value} onChange={(e) => onChange(e.target.value)} {...aria('password')} />
      <button type="button" className="pw-toggle" onClick={() => setShowPassword((s) => !s)}>{showPassword ? 'Hide' : 'Show'}</button>
    </div>
  );

  return (
    <motion.div
      className="modal-scrim"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={dialogRef}
        onKeyDown={onKeyDown}
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      >
        <div className="modal-glow" />
        <button type="button" className="modal-close" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
        <div className="modal-body">
          <span className="brand-mark" style={{ width: 40, height: 40, borderRadius: 12 }}><Icon name="brand" /></span>
          <h2 id={titleId} style={{ fontSize: 26, letterSpacing: '-.03em', marginTop: 18 }}>
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="muted" style={{ fontSize: 14.5, marginTop: 6 }}>
            {reason ?? (mode === 'login' ? 'Log in to continue your assessment and see past reports.' : 'Your progress and reports are saved to your account.')}
          </p>

          <div className="segmented" role="tablist" aria-label="Log in or sign up">
            {(['login', 'register'] as const).map((m) => (
              <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => onModeChange(m)}>
                {mode === m && <motion.span layoutId="auth-thumb" className="thumb" transition={{ type: 'spring', stiffness: 450, damping: 34 }} />}
                <span style={{ position: 'relative' }}>{m === 'login' ? 'Log in' : 'Sign up'}</span>
              </button>
            ))}
          </div>

          <AnimatePresence>
            {formError && (
              <motion.div className="alert" role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <Icon name="alert" /><span>{formError}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={onSubmit} noValidate>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={mode}
                initial={{ opacity: 0, x: mode === 'login' ? -12 : 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: mode === 'login' ? 12 : -12 }}
                transition={{ duration: 0.22, ease }}
              >
                {mode === 'login' ? (
                  <>
                    <div className="field">
                      <label htmlFor={`${titleId}-email`}>Email</label>
                      <input ref={firstFieldRef} className="input" id={`${titleId}-email`} type="email" autoComplete="email" value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} {...aria('email')} />
                      {err('email')}
                    </div>
                    <div className="field">
                      <label htmlFor={`${titleId}-password`}>Password</label>
                      {passwordInput(loginForm.password, (v) => setLoginForm({ ...loginForm, password: v }), 'current-password')}
                      {err('password')}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="field">
                      <label htmlFor={`${titleId}-name`}>Full name</label>
                      <input ref={firstFieldRef} className="input" id={`${titleId}-name`} autoComplete="name" placeholder="e.g. Aarav Sharma" value={regForm.name} onChange={(e) => setRegForm({ ...regForm, name: e.target.value })} {...aria('name')} />
                      {err('name')}
                    </div>
                    <div className="field">
                      <label htmlFor={`${titleId}-email`}>Email</label>
                      <input className="input" id={`${titleId}-email`} type="email" autoComplete="email" value={regForm.email} onChange={(e) => setRegForm({ ...regForm, email: e.target.value })} {...aria('email')} />
                      {err('email')}
                    </div>
                    <div className="field">
                      <label htmlFor={`${titleId}-password`}>Password</label>
                      {passwordInput(regForm.password, (v) => setRegForm({ ...regForm, password: v }), 'new-password')}
                      {err('password') ?? <div className="field-hint">At least 8 characters, with a letter and a number.</div>}
                    </div>
                    <div className="field-row">
                      <div className="field">
                        <label htmlFor={`${titleId}-class`}>Class</label>
                        <select className="input" id={`${titleId}-class`} value={regForm.studentClass} onChange={(e) => setRegForm({ ...regForm, studentClass: e.target.value })}>
                          <option value="10">Class 10</option>
                          <option value="11">Class 11</option>
                          <option value="12">Class 12</option>
                        </select>
                      </div>
                      <div className="field">
                        <label htmlFor={`${titleId}-age`}>Age <span className="opt">(optional)</span></label>
                        <input className="input" id={`${titleId}-age`} type="number" inputMode="numeric" min={10} max={25} placeholder="15" value={regForm.age} onChange={(e) => setRegForm({ ...regForm, age: e.target.value })} {...aria('age')} />
                        {err('age')}
                      </div>
                    </div>
                    <div className="field-row">
                      <div className="field">
                        <label htmlFor={`${titleId}-gender`}>Gender <span className="opt">(optional)</span></label>
                        <select className="input" id={`${titleId}-gender`} value={regForm.gender} onChange={(e) => setRegForm({ ...regForm, gender: e.target.value })}>
                          <option value="">Select</option>
                          <option>Female</option>
                          <option>Male</option>
                          <option>Other</option>
                          <option>Prefer not to say</option>
                        </select>
                      </div>
                      <div className="field">
                        <label htmlFor={`${titleId}-school`}>School <span className="opt">(optional)</span></label>
                        <input className="input" id={`${titleId}-school`} autoComplete="organization" placeholder="e.g. Delhi Public School" value={regForm.school} onChange={(e) => setRegForm({ ...regForm, school: e.target.value })} {...aria('school')} />
                        {err('school')}
                      </div>
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>

            <motion.button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting} whileTap={{ scale: 0.98 }} style={{ marginTop: 8 }}>
              {submitting ? <span className="spinner" aria-hidden="true" /> : null}
              {mode === 'login' ? 'Log in' : 'Create account'}
              {!submitting && <span className="arrow"><Icon name="arrowRight" /></span>}
            </motion.button>
          </form>
        </div>
      </motion.div>
    </motion.div>
  );
}
