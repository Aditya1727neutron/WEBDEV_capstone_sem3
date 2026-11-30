import { Plus, Stethoscope } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { adminApi, publicApi } from '../../api/clinicApi';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import { formatINR, getErrorMessage } from '../../utils/formatters';

const DEFAULT_SCHEDULE = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(
  (day) => ({ day, startTime: '09:00', endTime: '17:00' })
);

export default function AdminDoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: {
      experienceYears: 5,
      consultationFee: 600,
      slotDurationMins: 15,
    },
  });

  const loadData = () => {
    setLoading(true);
    Promise.all([publicApi.getDoctors({ limit: 50 }), publicApi.getDepartments()])
      .then(([docRes, deptRes]) => {
        setDoctors(docRes.data.data.doctors || []);
        setDepartments(deptRes.data.data.departments || []);
      })
      .catch(() => null)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const onSubmit = async (values) => {
    try {
      await adminApi.createDoctor({
        ...values,
        experienceYears: Number(values.experienceYears),
        consultationFee: Number(values.consultationFee),
        slotDurationMins: Number(values.slotDurationMins),
        weeklyAvailability: DEFAULT_SCHEDULE,
      });
      toast.success('Doctor profile created with Mon–Sat default schedule!');
      setModalOpen(false);
      reset();
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to create doctor'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">Manage Doctors</h1>
          <p className="text-sm text-slate-600">
            Add clinic specialists, assign departments, and configure consultation fees.
          </p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Doctor
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Doctor</th>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3">Experience</th>
                <th className="px-5 py-3">Fee</th>
                <th className="px-5 py-3">Slot</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {doctors.map((doc) => (
                <tr key={doc._id}>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                        <Stethoscope className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">Dr. {doc.user?.name}</p>
                        <p className="text-xs text-slate-500">{doc.user?.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-800">{doc.department?.name}</p>
                    <p className="text-xs text-slate-500">{doc.specialization}</p>
                  </td>
                  <td className="px-5 py-4">{doc.experienceYears} yrs</td>
                  <td className="px-5 py-4 font-semibold">{formatINR(doc.consultationFee)}</td>
                  <td className="px-5 py-4">{doc.slotDurationMins} min</td>
                  <td className="px-5 py-4">
                    <StatusBadge value={doc.user?.isActive ? 'ACTIVE' : 'BLOCKED'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Onboard New Doctor">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label-text">Full Name</label>
              <input className="input-field" {...register('name', { required: true })} />
            </div>
            <div>
              <label className="label-text">Email</label>
              <input type="email" className="input-field" {...register('email', { required: true })} />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label-text">Password</label>
              <input
                type="password"
                className="input-field"
                {...register('password', { required: true, minLength: 6 })}
              />
            </div>
            <div>
              <label className="label-text">Phone</label>
              <input className="input-field" {...register('phone', { required: true })} />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label-text">Department</label>
              <select className="input-field" {...register('department', { required: true })}>
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Specialization</label>
              <input
                placeholder="e.g., Cardiologist"
                className="input-field"
                {...register('specialization', { required: true })}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label-text">Experience (yrs)</label>
              <input
                type="number"
                className="input-field"
                {...register('experienceYears', { required: true })}
              />
            </div>
            <div>
              <label className="label-text">Fee (INR)</label>
              <input
                type="number"
                className="input-field"
                {...register('consultationFee', { required: true })}
              />
            </div>
            <div>
              <label className="label-text">Slot (mins)</label>
              <input
                type="number"
                className="input-field"
                {...register('slotDurationMins', { required: true })}
              />
            </div>
          </div>

          <div>
            <label className="label-text">Short Bio</label>
            <textarea rows={2} className="input-field" {...register('bio')} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Creating...' : 'Create Doctor'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
