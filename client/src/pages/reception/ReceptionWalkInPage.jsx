import { UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { publicApi, receptionApi } from '../../api/clinicApi';
import { formatINR, getErrorMessage, getTodayDateStr } from '../../utils/formatters';

export default function ReceptionWalkInPage() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: {
      date: getTodayDateStr(),
      markPaidCash: true,
    },
  });

  useEffect(() => {
    publicApi
      .getDoctors({ limit: 50 })
      .then((res) => setDoctors(res.data.data.doctors || []))
      .catch(() => null);
  }, []);

  const onSubmit = async (values) => {
    try {
      const payload = {
        ...values,
        ...(values.slotStart ? {} : { slotStart: undefined }),
      };
      const res = await receptionApi.registerWalkIn(payload);
      toast.success(res.data.message);
      navigate('/reception/queue');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to register walk-in'));
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Walk-In Patient Registration
        </h1>
        <p className="text-sm text-slate-600">
          Register an in-clinic patient and assign an immediate live queue token.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6 sm:p-8">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">Patient Full Name</label>
            <input
              type="text"
              placeholder="e.g., Vikram Rao"
              className="input-field"
              {...register('name', { required: true })}
            />
          </div>
          <div>
            <label className="label-text">Phone Number</label>
            <input
              type="tel"
              placeholder="9876543210"
              className="input-field"
              {...register('phone', { required: true })}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">Email (Optional)</label>
            <input
              type="email"
              placeholder="patient@example.com"
              className="input-field"
              {...register('email')}
            />
          </div>
          <div>
            <label className="label-text">Assign Doctor</label>
            <select
              className="input-field"
              {...register('doctorId', { required: true })}
            >
              <option value="">-- Select Doctor --</option>
              {doctors.map((d) => (
                <option key={d._id} value={d._id}>
                  Dr. {d.user?.name} ({d.department?.name}) — {formatINR(d.consultationFee)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">Date</label>
            <input type="date" className="input-field" {...register('date')} />
          </div>
          <div>
            <label className="label-text">Time Slot (Leave blank to auto-assign)</label>
            <input type="time" className="input-field" {...register('slotStart')} />
          </div>
        </div>

        <div>
          <label className="label-text">Visit Reason / Notes</label>
          <textarea
            rows={2}
            placeholder="Fever, BP check, walk-in consultation..."
            className="input-field"
            {...register('reason')}
          />
        </div>

        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <input type="checkbox" {...register('markPaidCash')} className="rounded" />
          Mark consultation fee as Paid in Cash immediately
        </label>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/reception/queue')}
            className="btn-secondary"
          >
            Cancel
          </button>
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            <UserPlus className="h-4 w-4" />
            {isSubmitting ? 'Registering...' : 'Register & Issue Token'}
          </button>
        </div>
      </form>
    </div>
  );
}
