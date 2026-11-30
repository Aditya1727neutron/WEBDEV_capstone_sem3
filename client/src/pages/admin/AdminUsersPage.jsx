import { Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/clinicApi';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(() => {
    setLoading(true);
    adminApi
      .getUsers({
        ...(role ? { role } : {}),
        ...(search ? { search } : {}),
        limit: 50,
      })
      .then((res) => setUsers(res.data.data.users || []))
      .catch(() => null)
      .finally(() => setLoading(false));
  }, [role, search]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const toggleStatus = async (targetUser) => {
    try {
      await adminApi.updateUserStatus(targetUser._id, !targetUser.isActive);
      toast.success(
        targetUser.isActive
          ? `${targetUser.name} blocked`
          : `${targetUser.name} unblocked`
      );
      loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update user status'));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          User &amp; Access Management
        </h1>
        <p className="text-sm text-slate-600">
          Filter users by role or search, and block or activate clinic accounts.
        </p>
      </div>

      <div className="card flex flex-col gap-3 p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="input-field pl-10"
          />
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value)} className="input-field sm:w-48">
          <option value="">All Roles</option>
          <option value="patient">Patient</option>
          <option value="doctor">Doctor</option>
          <option value="receptionist">Receptionist</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Phone</th>
                <th className="px-5 py-3">Created</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-5 py-4 capitalize font-medium text-slate-700">{u.role}</td>
                  <td className="px-5 py-4 text-slate-600">{u.phone}</td>
                  <td className="px-5 py-4 text-slate-500">{formatDate(u.createdAt)}</td>
                  <td className="px-5 py-4">
                    <StatusBadge value={u.isActive ? 'ACTIVE' : 'BLOCKED'} />
                  </td>
                  <td className="px-5 py-4 text-right">
                    {u._id !== currentUser?._id && (
                      <button
                        type="button"
                        onClick={() => toggleStatus(u)}
                        className={
                          u.isActive
                            ? 'btn-danger px-3 py-1.5 text-xs'
                            : 'btn-primary px-3 py-1.5 text-xs'
                        }
                      >
                        {u.isActive ? (
                          <>
                            <ShieldAlert className="h-3.5 w-3.5" />
                            Block
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Unblock
                          </>
                        )}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
