import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import api from '../../services/api';
import { Field, PasswordInput } from '../../components/ui';

const OTP_TTL = 120; // 2 minutes (fallback when no expiry is provided)

const schema = z.object({
  email: z.string().email('Valid email required'),
  otp: z.string().regex(/^\d{6}$/, 'Enter the 6-digit OTP'),
  password: z.string().min(8, 'At least 8 characters'),
  confirm: z.string(),
}).refine((d) => d.password === d.confirm, { message: 'Passwords do not match', path: ['confirm'] });

const secondsLeft = (expiresAtMs) => {
  if (!expiresAtMs) return OTP_TTL;
  return Math.max(0, Math.ceil((expiresAtMs - Date.now()) / 1000));
};

const ResetPassword = () => {
  const [params] = useSearchParams();
  const emailParam = params.get('email') || '';
  const expParam = params.get('exp');
  const expiresAtMs = expParam ? Number(expParam) : null;
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState('');
  const [timeLeft, setTimeLeft] = useState(() => secondsLeft(expiresAtMs));
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: emailParam },
  });

  // Re-sync the countdown whenever the expiry timestamp changes (initial load,
  // resend, or page refresh — the expiry travels in the URL so it survives refresh).
  useEffect(() => {
    setTimeLeft(secondsLeft(expiresAtMs));
  }, [expiresAtMs]);

  useEffect(() => {
    if (!emailParam || done) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [emailParam, done]);

  const resendOtp = async () => {
    setError('');
    setResendMsg('');
    setResending(true);
    try {
      const res = await api.post('/auth/forgot-password', { email: emailParam });
      const newExpiresAt = res.data?.data?.expiresAt;
      if (newExpiresAt) {
        navigate(`/reset-password?email=${encodeURIComponent(emailParam)}&exp=${newExpiresAt}`, { replace: true });
      } else {
        setTimeLeft(OTP_TTL);
      }
      setResendMsg('A new OTP has been sent to your email.');
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to resend OTP');
    } finally {
      setResending(false);
    }
  };

  const formatTime = (s) =>
    s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s}s`;

  const onSubmit = async (data) => {
    setError('');
    try {
      await api.post('/auth/reset-password', { email: data.email, otp: data.otp, password: data.password });
      setDone(true);
      setTimeout(() => navigate('/login'), 2000);
    } catch (e) {
      setError(e.response?.data?.message || (e.request ? 'Cannot reach the server. Make sure the backend is running.' : 'Reset failed'));
    }
  };

  if (!emailParam) {
    return (
      <div className="auth-bg flex min-h-screen items-center justify-center bg-gradient-to-br from-navy via-navy-800 to-navy-900 p-4">
        <div className="card relative z-10 w-full max-w-md p-8">
          <h1 className="text-xl font-bold text-navy">Reset your password</h1>
          <p className="mt-4 text-sm text-red-600">Please request a password reset first.</p>
          <p className="mt-4 text-sm"><Link to="/forgot-password" className="text-brand hover:underline">Request OTP</Link></p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-bg flex min-h-screen items-center justify-center bg-gradient-to-br from-navy via-navy-800 to-navy-900 p-4">
      <div className="card relative z-10 w-full max-w-md p-8">
        <h1 className="text-xl font-bold text-navy">Enter OTP and new password</h1>
        {done && <p className="mt-4 text-sm text-emerald-600">Password updated. Redirecting to login...</p>}
        {!done && (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-4">
            {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            {resendMsg && <div className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{resendMsg}</div>}
            <Field label="Email" error={errors.email?.message}>
              <input className="input bg-slate-50" type="email" readOnly {...register('email')} />
            </Field>
            <Field label="OTP (6 digits)" error={errors.otp?.message}>
              <input className="input" type="text" inputMode="numeric" maxLength={6} {...register('otp')} />
            </Field>
            <div className="mb-4 text-sm">
              {timeLeft > 0 ? (
                <span className="text-slate-500">OTP valid for <strong>{formatTime(timeLeft)}</strong></span>
              ) : (
                <span className="text-red-600">OTP expired. Please request a new one.</span>
              )}
            </div>
            <Field label="New password" error={errors.password?.message}>
              <PasswordInput {...register('password')} />
            </Field>
            <Field label="Confirm password" error={errors.confirm?.message}>
              <PasswordInput {...register('confirm')} />
            </Field>
            <button className="btn-primary w-full" disabled={isSubmitting || timeLeft === 0}>
              {isSubmitting ? 'Updating...' : 'Update Password'}
            </button>
            <button
              type="button"
              onClick={resendOtp}
              disabled={resending}
              className="mt-3 w-full text-sm text-brand hover:underline disabled:opacity-50"
            >
              {resending ? 'Resending...' : 'Resend OTP'}
            </button>
          </form>
        )}
        <p className="mt-4 text-sm"><Link to="/login" className="text-brand hover:underline">Back to login</Link></p>
      </div>
    </div>
  );
};

export default ResetPassword;
