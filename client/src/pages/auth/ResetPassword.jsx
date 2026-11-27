import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import api from '../../services/api';
import { Field, PasswordInput } from '../../components/ui';

const schema = z.object({
  password: z.string().min(8, 'At least 8 characters'),
  confirm: z.string(),
}).refine((d) => d.password === d.confirm, { message: 'Passwords do not match', path: ['confirm'] });

const ResetPassword = () => {
  const [params] = useSearchParams();
  const token = params.get('token');
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (data) => {
    setError('');
    try {
      await api.post('/auth/reset-password', { token, password: data.password });
      setDone(true);
      setTimeout(() => navigate('/login'), 2000);
    } catch (e) {
      setError(e.response?.data?.message || (e.request ? 'Cannot reach the server. Make sure the backend is running.' : 'Reset failed'));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy p-4">
      <div className="card w-full max-w-md p-8">
        <h1 className="text-xl font-bold text-navy">Set a new password</h1>
        {!token && <p className="mt-4 text-sm text-red-600">Invalid reset link. Request a new one.</p>}
        {done && <p className="mt-4 text-sm text-emerald-600">Password updated. Redirecting to login...</p>}
        {token && !done && (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-4">
            {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            <Field label="New password" error={errors.password?.message}>
              <PasswordInput {...register('password')} />
            </Field>
            <Field label="Confirm password" error={errors.confirm?.message}>
              <PasswordInput {...register('confirm')} />
            </Field>
            <button className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Updating...' : 'Update Password'}</button>
          </form>
        )}
        <p className="mt-4 text-sm"><Link to="/login" className="text-brand hover:underline">Back to login</Link></p>
      </div>
    </div>
  );
};

export default ResetPassword;
