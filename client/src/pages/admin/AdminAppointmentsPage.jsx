import { useCallback, useEffect, useState } from 'react';
import { adminApi, publicApi } from '../../api/clinicApi';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate, formatINR } from '../../utils/formatters';

export default function AdminAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [date, setDate] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    publicApi
      .getDoctors({ limit: 50 })
      .then((res) => setDoctors(res.data.data.doctors || []))
      .catch(() => null);
  }, []);

  const loadAppointments = useCallback(() => {
    setLoading(true);
    adminApi
      .getAppointments({
        ...(date ? { date } : {}),
        ...(doctorId ? { doctorId } : {}),
        ...(status ? { status } : {}),
        limit: 50,
      })
      .then((res) => setAppointments(res.data.data.appointments || []))
      .catch(() => null)
      .finally(() => setLoading(false));
  }, [date, doctorId, status]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">All Appointments</h1>
        <p className="text-sm text-slate-600">
          Clinic-wide appointment audit log across all doctors and visit types.
        </p>
      </div>

      <div className="card grid gap-3 p-4 sm:grid-cols-4">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="input-field"
        />
        <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className="input-field">
          <option value="">All Doctors</option>
          {doctors.map((d) => (
            <option key={d._id} value={d._id}>
              Dr. {d.user?.name}
            </option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field">
          <option value="">All Statuses</option>
          <option value="BOOKED">Booked</option>
          <option value="CHECKED_IN">Checked In</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="NO_SHOW">No Show</option>
        </select>
        <button
          type="button"
          onClick={() => {
            setDate('');
            setDoctorId('');
            setStatus('');
          }}
          className="btn-secondary"
        >
          Reset Filters
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Date & Slot</th>
                <th className="px-5 py-3">Patient</th>
                <th className="px-5 py-3">Doctor</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {appointments.map((appt) => (
                <tr key={appt._id}>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">{formatDate(appt.date)}</p>
                    <p className="text-xs text-slate-500">
                      {appt.slotStart} – {appt.slotEnd}
                      {appt.tokenNumber ? ` (#${appt.tokenNumber})` : ''}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-900">{appt.patient?.name}</p>
                    <p className="text-xs text-slate-500">{appt.patient?.phone}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-900">Dr. {appt.doctor?.user?.name}</p>
                    <p className="text-xs text-slate-500">{appt.doctor?.department?.name}</p>
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge value={appt.type} />
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge value={appt.status} />
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">
                        {formatINR(appt.payment?.amount ?? appt.doctor?.consultationFee)}
                      </span>
                      <StatusBadge value={appt.payment?.status || 'PENDING'} />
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
