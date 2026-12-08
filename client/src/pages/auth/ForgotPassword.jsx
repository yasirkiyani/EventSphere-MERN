import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import api from '../../services/api';
import { Field } from '../../components/ui';

const schema = z.object({ email: z.string().email('Valid email required') });

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (data) => {
    setError('');
    try {
      const res = await api.post('/auth/forgot-password', data);
      const expiresAt = res.data?.data?.expiresAt;
      setEmail(data.email);
      setSent(true);
      setTimeout(
        () => navigate(`/reset-password?email=${encodeURIComponent(data.email)}&exp=${expiresAt || ''}`),
        1200
      );
    } catch (e) {
      setError(e.response?.data?.message || (e.request ? 'Cannot reach the server. Make sure the backend is running.' : 'Something went wrong'));
    }
  };

  return (
    <div className="auth-bg flex min-h-screen items-center justify-center bg-gradient-to-br from-navy via-navy-800 to-navy-900 p-4">
      <div className="card relative z-10 w-full max-w-md p-8">
        <h1 className="text-xl font-bold text-navy">Reset your password</h1>
        {sent ? (
          <p className="mt-4 text-sm text-slate-600">
            If an account exists for <strong>{email}</strong>, a 6-digit OTP has been sent to your email (valid for 2 minutes). Redirecting...
          </p>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-4">
            {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            <Field label="Email" error={errors.email?.message}>
              <input className="input" type="email" {...register('email')} />
            </Field>
            <button className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Sending...' : 'Send OTP'}</button>
          </form>
        )}
        <p className="mt-4 text-sm"><Link to="/login" className="text-brand hover:underline">Back to login</Link></p>
      </div>
    </div>
  );
};

export default ForgotPassword;
