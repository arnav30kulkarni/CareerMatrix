import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { ApiError } from '../api/client';
import { useAuth } from '../lib/auth';
import { Icon } from './Icon';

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

  // Lock page scroll and restore focus to whatever opened the modal.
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
    firstFieldRef.current?.focus();
  }, [mode]);

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== 'Tab' || !dialogRef.current) return;
    const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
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
    if (!(err instanceof ApiError)) {
      setFormError('Something went wrong. Please try again.');
      return;
    }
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
    if (err.code === 'EMAIL_TAKEN') {
      setFieldErrors({ email: 'An account with this email already exists.' });
      return;
    }
    setFormError(err.message);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (mode === 'login') {
      const fe: FieldErrors = {};
      if (!loginForm.email.trim()) fe.email = 'Enter your email.';
      if (!loginForm.password) fe.password = 'Enter your password.';
      setFieldErrors(fe);
      if (Object.keys(fe).length) return;
    } else {
      const fe = validateRegister(regForm);
      setFieldErrors(fe);
      if (Object.keys(fe).length) return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(loginForm.email.trim(), loginForm.password);
      } else {
        await register({
          name: regForm.name.trim(),
          email: regForm.email.trim(),
          password: regForm.password,
          studentClass: Number(regForm.studentClass),
          age: regForm.age ? Number(regForm.age) : undefined,
          gender: regForm.gender || undefined,
          school: regForm.school.trim() || undefined,
        });
      }
      onSuccess();
    } catch (err) {
      applyServerError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const err = (f: Fields) =>
    fieldErrors[f] ? (
      <div className="field-error" id={`${titleId}-${f}-err`}>
        {fieldErrors[f]}
      </div>
    ) : null;
  const aria = (f: Fields) => ({
    'aria-invalid': fieldErrors[f] ? true : undefined,
    'aria-describedby': fieldErrors[f] ? `${titleId}-${f}-err` : undefined,
  });

  const passwordInput = (value: string, onChange: (v: string) => void, autoComplete: string) => (
    <div className="pw-wrap">
      <input
        id={`${titleId}-password`}
        type={showPassword ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...aria('password')}
      />
      <button type="button" className="pw-toggle" onClick={() => setShowPassword((s) => !s)}>
        {showPassword ? 'Hide' : 'Show'}
      </button>
    </div>
  );

  return (
    <div className="modal-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={dialogRef} onKeyDown={onKeyDown}>
        <div className="modal-ribbon" />
        <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </button>
        <div className="modal-body">
          <div className="eyebrow">Career Matrix</div>
          <h2 id={titleId}>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
          <p className="sub">
            {reason ??
              (mode === 'login'
                ? 'Log in to continue your assessment and see past reports.'
                : 'Your progress and reports are saved to your account.')}
          </p>

          <div className="tabs" role="tablist" aria-label="Log in or sign up">
            <button type="button" role="tab" className="tab" aria-selected={mode === 'login'} onClick={() => onModeChange('login')}>
              Log in
            </button>
            <button type="button" role="tab" className="tab" aria-selected={mode === 'register'} onClick={() => onModeChange('register')}>
              Sign up
            </button>
          </div>

          {formError && (
            <div className="alert alert-error" role="alert">
              <Icon name="alert" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={onSubmit} noValidate>
            {mode === 'login' ? (
              <>
                <div className="field">
                  <label htmlFor={`${titleId}-email`}>Email</label>
                  <input
                    ref={firstFieldRef}
                    id={`${titleId}-email`}
                    type="email"
                    autoComplete="email"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                    {...aria('email')}
                  />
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
                  <input
                    ref={firstFieldRef}
                    id={`${titleId}-name`}
                    autoComplete="name"
                    placeholder="e.g. Aarav Sharma"
                    value={regForm.name}
                    onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                    {...aria('name')}
                  />
                  {err('name')}
                </div>
                <div className="field">
                  <label htmlFor={`${titleId}-email`}>Email</label>
                  <input
                    id={`${titleId}-email`}
                    type="email"
                    autoComplete="email"
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    {...aria('email')}
                  />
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
                    <select
                      id={`${titleId}-class`}
                      value={regForm.studentClass}
                      onChange={(e) => setRegForm({ ...regForm, studentClass: e.target.value })}
                      {...aria('studentClass')}
                    >
                      <option value="10">Class 10</option>
                      <option value="11">Class 11</option>
                      <option value="12">Class 12</option>
                    </select>
                    {err('studentClass')}
                  </div>
                  <div className="field">
                    <label htmlFor={`${titleId}-age`}>
                      Age <span className="optional">(optional)</span>
                    </label>
                    <input
                      id={`${titleId}-age`}
                      type="number"
                      inputMode="numeric"
                      min={10}
                      max={25}
                      placeholder="15"
                      value={regForm.age}
                      onChange={(e) => setRegForm({ ...regForm, age: e.target.value })}
                      {...aria('age')}
                    />
                    {err('age')}
                  </div>
                </div>
                <div className="field-row">
                  <div className="field">
                    <label htmlFor={`${titleId}-gender`}>
                      Gender <span className="optional">(optional)</span>
                    </label>
                    <select
                      id={`${titleId}-gender`}
                      value={regForm.gender}
                      onChange={(e) => setRegForm({ ...regForm, gender: e.target.value })}
                    >
                      <option value="">Select</option>
                      <option>Female</option>
                      <option>Male</option>
                      <option>Other</option>
                      <option>Prefer not to say</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor={`${titleId}-school`}>
                      School <span className="optional">(optional)</span>
                    </label>
                    <input
                      id={`${titleId}-school`}
                      autoComplete="organization"
                      placeholder="e.g. Delhi Public School"
                      value={regForm.school}
                      onChange={(e) => setRegForm({ ...regForm, school: e.target.value })}
                      {...aria('school')}
                    />
                    {err('school')}
                  </div>
                </div>
              </>
            )}

            <button type="submit" className="btn btn-primary btn-block" disabled={submitting} style={{ marginTop: 6 }}>
              {submitting ? <span className="spinner spinner-sm" aria-hidden="true" /> : null}
              {mode === 'login' ? 'Log in' : 'Create account'}
              {!submitting && <Icon name="arrowRight" />}
            </button>
          </form>

          <p className="modal-foot">
            {mode === 'login' ? 'New to Career Matrix? ' : 'Already have an account? '}
            <button type="button" className="link-btn" onClick={() => onModeChange(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'Create an account' : 'Log in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
