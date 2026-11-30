import { Activity, UserPlus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../utils/formatters';

export default function RegisterPage() {
  const { register: registerPatient } = useAuth();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (values) => {
    try {
      const user = await registerPatient(values);
      toast.success(`Account created! Welcome, ${user.name}.`);
      navigate('/patient/dashboard', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Registration failed'));
    }
  };

  return (
    <div className="mx-auto flex min-h-[82vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="card p-7 sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-700 text-white shadow-sm">
            <Activity className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-slate-900">
            Patient Registration
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Book conflict-free slots, track your queue live, and download prescriptions.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="label-text">Full Name</label>
            <input
              type="text"
              placeholder="Aarav Sharma"
              className="input-field"
              {...register('name', {
                required: 'Full name is required',
                minLength: { value: 2, message: 'At least 2 characters' },
              })}
            />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
          </div>

          <div>
            <label className="label-text">Email Address</label>
            <input
              type="email"
              placeholder="aarav@example.com"
              className="input-field"
              {...register('email', { required: 'Email is required' })}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="label-text">Phone Number</label>
            <input
              type="tel"
              placeholder="9876543210"
              className="input-field"
              {...register('phone', {
                required: 'Phone number is required',
                pattern: {
                  value: /^[+]?[\d\s-]{8,15}$/,
                  message: 'Enter a valid 8-15 digit phone number',
                },
              })}
            />
            {errors.phone && (
              <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>
            )}
          </div>

          <div>
            <label className="label-text">Password</label>
            <input
              type="password"
              placeholder="Minimum 6 characters"
              className="input-field"
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 6, message: 'Minimum 6 characters' },
              })}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
            )}
          </div>

          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            <UserPlus className="h-4 w-4" />
            {isSubmitting ? 'Creating account...' : 'Create Patient Account'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-brand-700 hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
