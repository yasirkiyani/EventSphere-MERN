import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { register as registerThunk } from '../../store/slices/authSlice';
import { Field, PasswordInput } from '../../components/ui';
import { CalendarDays } from 'lucide-react';

const schema = z.object({
  name: z.string().min(2, 'Name required').max(120),
  email: z.string().email('Valid email required'),
  password: z.string().min(8, 'At least 8 characters'),
  role: z.enum(['attendee', 'exhibitor']),
  phone: z.string().optional(),
});

const Register = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { loading, error } = useSelector((s) => s.auth);
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { role: params.get('role') === 'exhibitor' ? 'exhibitor' : 'attendee' },
  });
  const role = watch('role');

  const onSubmit = async (data) => {
    const res = await dispatch(registerThunk(data));
    if (res.type.endsWith('/fulfilled')) navigate(`/${res.payload.user.role === 'admin' ? 'admin' : res.payload.user.role}`);
  };

  return (
    <div className="auth-bg flex min-h-screen items-center justify-center bg-gradient-to-br from-navy via-navy-800 to-navy-900 p-4">
      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 text-center text-white">
          <CalendarDays className="mx-auto mb-3 h-12 w-12 text-brand" />
          <h1 className="text-2xl font-bold">Create your account</h1>
          <p className="mt-1 text-sm text-slate-300">Join EventSphere as attendee or exhibitor</p>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="card p-8">
          {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

          <div className="mb-4 grid grid-cols-2 gap-2">
            {['attendee', 'exhibitor'].map((r) => (
              <button type="button" key={r} onClick={() => setValue('role', r)}
                className={`rounded-lg border px-3 py-2 text-sm font-medium capitalize ${role === r ? 'border-brand bg-brand/5 text-brand' : 'border-slate-300 text-slate-600'}`}>
                {r}
              </button>
            ))}
          </div>

          <Field label="Full Name" error={errors.name?.message}>
            <input className="input" {...register('name')} placeholder="Jane Doe" />
          </Field>
          <Field label="Email" error={errors.email?.message}>
            <input className="input" type="email" {...register('email')} placeholder="you@example.com" />
          </Field>
          <Field label="Phone (optional)" error={errors.phone?.message}>
            <input className="input" {...register('phone')} placeholder="+1 555 000 0000" />
          </Field>
          <Field label="Password" error={errors.password?.message}>
            <PasswordInput {...register('password')} placeholder="Min 8 characters" />
          </Field>
          <button className="btn-primary w-full" disabled={loading}>{loading ? 'Creating...' : 'Create Account'}</button>
          <p className="mt-4 text-center text-sm text-slate-500">
            Already have an account? <Link to="/login" className="text-brand hover:underline">Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Register;
