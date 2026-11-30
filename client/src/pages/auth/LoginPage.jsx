import { Activity, LogIn } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage, getRoleHomePath } from '../../utils/formatters';

const DEMO_ACCOUNTS = [
  { label: 'Patient (Aarav)', email: 'aarav@patient.in', password: 'Patient@123' },
  { label: 'Doctor (Dr. Meera)', email: 'meera.nair@clinicq.in', password: 'Doctor@123' },
  { label: 'Receptionist', email: 'reception@clinicq.in', password: 'Reception@123' },
  { label: 'Admin', email: 'admin@clinicq.in', password: 'Admin@123' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (values) => {
    try {
      const loggedUser = await login(values);
      toast.success(`Welcome back, ${loggedUser.name}!`);
      const from = location.state?.from;
      if (from?.pathname) {
        navigate(`${from.pathname}${from.search || ''}`, { replace: true });
      } else {
        navigate(getRoleHomePath(loggedUser.role), { replace: true });
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Invalid credentials'));
    }
  };

  const fillDemo = (acc) => {
    setValue('email', acc.email);
    setValue('password', acc.password);
  };

  return (
    <div className="mx-auto flex min-h-[82vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="card p-7 sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-700 text-white shadow-sm">
            <Activity className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-slate-900">
            Sign in to ClinicQ
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Access your Patient, Doctor, Reception, or Admin workspace.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="label-text">Email Address</label>
            <input
              type="email"
              placeholder="you@example.com"
              className="input-field"
              {...register('email', { required: 'Email is required' })}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="label-text">Password</label>
            <input
              type="password"
              placeholder="••••••••"
              className="input-field"
              {...register('password', { required: 'Password is required' })}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
            )}
          </div>

          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            <LogIn className="h-4 w-4" />
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Quick Demo Credentials */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Quick Fill Demo Accounts
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillDemo(acc)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-700"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-slate-600">
          New patient?{' '}
          <Link to="/register" className="font-semibold text-brand-700 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
