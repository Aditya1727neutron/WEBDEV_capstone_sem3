import { Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { authApi } from '../../api/clinicApi';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../utils/formatters';

export default function PatientProfilePage() {
  const { user, refreshUser } = useAuth();
  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: {
      name: user?.name || '',
      phone: user?.phone || '',
      password: '',
    },
  });

  const onSubmit = async (values) => {
    const payload = {
      name: values.name,
      phone: values.phone,
      ...(values.password ? { password: values.password } : {}),
    };
    try {
      await authApi.updateProfile(payload);
      await refreshUser();
      reset({ name: values.name, phone: values.phone, password: '' });
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update profile'));
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">Account Profile</h1>
        <p className="text-sm text-slate-600">Update your personal contact details or password.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6 sm:p-8">
        <div>
          <label className="label-text">Email Address (Read-only)</label>
          <input type="email" value={user?.email || ''} disabled className="input-field bg-slate-100" />
        </div>

        <div>
          <label className="label-text">Full Name</label>
          <input
            type="text"
            className="input-field"
            {...register('name', { required: true, minLength: 2 })}
          />
        </div>

        <div>
          <label className="label-text">Phone Number</label>
          <input type="tel" className="input-field" {...register('phone', { required: true })} />
        </div>

        <div>
          <label className="label-text">New Password (Leave blank to keep current)</label>
          <input
            type="password"
            placeholder="••••••••"
            className="input-field"
            {...register('password')}
          />
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            <Save className="h-4 w-4" />
            {isSubmitting ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
