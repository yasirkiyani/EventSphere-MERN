import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useEffect } from 'react';
import { login } from '../../store/slices/authSlice';
import { Field, PasswordInput } from '../../components/ui';
import { CalendarDays } from 'lucide-react';

const schema = z.object({
  email: z.string().email('Valid email required'),
  password: z.string().min(1, 'Password required'),
});

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { loading, error, user } = useSelector((s) => s.auth);
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (user) navigate(`/${user.role === 'admin' ? 'admin' : user.role}`, { replace: true });
  }, [user, navigate]);

  const onSubmit = async (data) => {
    const res = await dispatch(login(data));
    if (res.type.endsWith('/fulfilled') && res.payload?.user) {
      const role = res.payload.user.role;
      navigate(location.state?.from?.pathname || `/${role === 'admin' ? 'admin' : role}`, { replace: true });
    }
  };

  return (
    <div className="auth-bg flex min-h-screen items-center justify-center bg-gradient-to-br from-navy via-navy-800 to-navy-900 p-4">
      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 text-center text-white">
          <CalendarDays className="mx-auto mb-3 h-12 w-12 text-brand" />
          <h1 className="text-2xl font-bold">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-300">Sign in to your EventSphere account</p>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="card p-8">
          {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          <Field label="Email" error={errors.email?.message}>
            <input className="input" type="email" {...register('email')} placeholder="you@example.com" />
          </Field>
          <Field label="Password" error={errors.password?.message}>
            <PasswordInput {...register('password')} placeholder="••••••••" />
          </Field>
          <button className="btn-primary w-full" disabled={loading}>{loading ? 'Signing in...' : 'Sign In'}</button>
          <div className="mt-4 flex justify-between text-sm">
            <Link to="/forgot-password" className="text-brand hover:underline">Forgot password?</Link>
            <Link to="/register" className="text-brand hover:underline">Create account</Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;
