import { Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/clinicApi';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function AdminReceptionistsPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm();

  const loadReceptionists = () => {
    setLoading(true);
    adminApi
      .getUsers({ role: 'receptionist', limit: 50 })
      .then((res) => setUsers(res.data.data.users || []))
      .catch(() => null)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReceptionists();
  }, []);

  const onSubmit = async (values) => {
    try {
      await adminApi.createReceptionist(values);
      toast.success('Receptionist account created!');
      setModalOpen(false);
      reset();
      loadReceptionists();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to create receptionist'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Manage Receptionists
          </h1>
          <p className="text-sm text-slate-600">
            Front-desk staff managing check-ins, walk-ins, and cash payments.
          </p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Receptionist
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Phone</th>
                <th className="px-5 py-3">Joined</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="px-5 py-4 font-semibold text-slate-900">{u.name}</td>
                  <td className="px-5 py-4 text-slate-600">{u.email}</td>
                  <td className="px-5 py-4 text-slate-600">{u.phone}</td>
                  <td className="px-5 py-4 text-slate-500">{formatDate(u.createdAt)}</td>
                  <td className="px-5 py-4">
                    <StatusBadge value={u.isActive ? 'ACTIVE' : 'BLOCKED'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Receptionist">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label-text">Full Name</label>
            <input className="input-field" {...register('name', { required: true })} />
          </div>
          <div>
            <label className="label-text">Email</label>
            <input type="email" className="input-field" {...register('email', { required: true })} />
          </div>
          <div>
            <label className="label-text">Phone</label>
            <input className="input-field" {...register('phone', { required: true })} />
          </div>
          <div>
            <label className="label-text">Password</label>
            <input
              type="password"
              className="input-field"
              {...register('password', { required: true, minLength: 6 })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Saving...' : 'Create Receptionist'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
