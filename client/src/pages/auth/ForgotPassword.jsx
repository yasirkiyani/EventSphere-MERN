import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import api from '../../services/api';
import { Field } from '../../components/ui';

const schema = z.object({ email: z.string().email('Valid email required') });

const ForgotPassword = () => {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (data) => {
    setError('');
    try {
      await api.post('/auth/forgot-password', data);
      setSent(true);
    } catch (e) {
      setError(e.response?.data?.message || (e.request ? 'Cannot reach the server. Make sure the backend is running.' : 'Something went wrong'));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy p-4">
      <div className="card w-full max-w-md p-8">
        <h1 className="text-xl font-bold text-navy">Reset your password</h1>
        {sent ? (
          <p className="mt-4 text-sm text-slate-600">If an account exists for that email, a reset link has been sent. Check your inbox.</p>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-4">
            {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            <Field label="Email" error={errors.email?.message}>
              <input className="input" type="email" {...register('email')} />
            </Field>
            <button className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Sending...' : 'Send Reset Link'}</button>
          </form>
        )}
        <p className="mt-4 text-sm"><Link to="/login" className="text-brand hover:underline">Back to login</Link></p>
      </div>
    </div>
  );
};

export default ForgotPassword;
