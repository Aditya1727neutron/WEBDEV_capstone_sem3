import { Calendar, ClipboardPlus, History } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { doctorApi } from '../../api/clinicApi';
import EmptyState from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate, getErrorMessage, getTodayDateStr } from '../../utils/formatters';

export default function DoctorAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [date, setDate] = useState(getTodayDateStr());
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAppointments = useCallback(() => {
    setLoading(true);
    doctorApi
      .getAppointments({
        ...(date ? { date } : {}),
        ...(status ? { status } : {}),
      })
      .then((res) => setAppointments(res.data.data.appointments || []))
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load appointments')))
      .finally(() => setLoading(false));
  }, [date, status]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const handleStatusChange = async (id, nextStatus) => {
    try {
      await doctorApi.updateAppointmentStatus(id, { status: nextStatus });
      toast.success(`Marked as ${nextStatus}`);
      loadAppointments();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">My Appointments</h1>
          <p className="text-sm text-slate-600">
            Filter appointments by date or status, open patient history, or issue prescriptions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="input-field w-auto"
          />
          <button
            type="button"
            onClick={() => setDate('')}
            className="btn-secondary px-3 py-2 text-xs"
          >
            All Dates
          </button>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="input-field w-auto"
          >
            <option value="">All Statuses</option>
            <option value="BOOKED">Booked</option>
            <option value="CHECKED_IN">Checked In</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="NO_SHOW">No Show</option>
          </select>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No appointments found"
          description="Try selecting a different date or clearing the status filter."
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Token</th>
                <th className="px-5 py-3">Patient</th>
                <th className="px-5 py-3">Date & Slot</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Payment</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {appointments.map((appt) => (
                <tr key={appt._id}>
                  <td className="px-5 py-4 font-bold text-slate-900">
                    {appt.tokenNumber ? `#${appt.tokenNumber}` : '-'}
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">{appt.patient?.name}</p>
                    <p className="text-xs text-slate-500">{appt.patient?.phone}</p>
                  </td>
                  <td className="px-5 py-4 text-slate-700">
                    {formatDate(appt.date)} • {appt.slotStart}
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge value={appt.status} />
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge value={appt.payment?.status || 'PENDING'} />
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <Link
                        to={`/doctor/patients/${appt.patient?._id}/history`}
                        className="btn-secondary px-2.5 py-1.5 text-xs"
                      >
                        <History className="h-3.5 w-3.5" />
                        History
                      </Link>
                      {!['CANCELLED', 'NO_SHOW', 'COMPLETED'].includes(appt.status) && (
                        <>
                          <Link
                            to={`/doctor/consult/${appt._id}`}
                            state={{ appointment: appt }}
                            className="btn-primary px-2.5 py-1.5 text-xs"
                          >
                            <ClipboardPlus className="h-3.5 w-3.5" />
                            Prescribe
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(appt._id, 'COMPLETED')}
                            className="btn-secondary px-2.5 py-1.5 text-xs"
                          >
                            Complete
                          </button>
                        </>
                      )}
                    </div>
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
