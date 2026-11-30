import {
  Calendar,
  CalendarClock,
  FileText,
  Radio,
  Upload,
  ArrowRight,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { patientApi } from '../../api/clinicApi';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatINR } from '../../utils/formatters';

export default function PatientDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState([]);
  const [positions, setPositions] = useState([]);
  const [rxCount, setRxCount] = useState(0);
  const [reportCount, setReportCount] = useState(0);

  useEffect(() => {
    Promise.all([
      patientApi.getMyAppointments({ limit: 5 }),
      patientApi.getMyQueuePosition(),
      patientApi.getMyPrescriptions({ limit: 1 }),
      patientApi.getMyReports({ limit: 1 }),
    ])
      .then(([apptRes, queueRes, rxRes, repRes]) => {
        setAppointments(apptRes.data.data.appointments || []);
        setPositions(queueRes.data.data.positions || []);
        setRxCount(rxRes.data.data.pagination?.total || 0);
        setReportCount(repRes.data.data.pagination?.total || 0);
      })
      .catch(() => null)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <CardSkeleton count={4} />;

  const activeQueue = positions.find((p) => ['CHECKED_IN', 'IN_PROGRESS'].includes(p.status));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Welcome, {user?.name}
          </h1>
          <p className="text-sm text-slate-600">
            Manage your clinic appointments, live queue status, prescriptions, and lab reports.
          </p>
        </div>
        <Link to="/patient/book" className="btn-primary">
          <Calendar className="h-4 w-4" />
          Book Appointment
        </Link>
      </div>

      {/* Live Queue Highlight */}
      {activeQueue && (
        <div className="rounded-2xl bg-gradient-to-r from-brand-800 to-brand-700 p-5 text-white shadow-md">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-white/15 p-2.5">
                <Radio className="h-6 w-6 text-emerald-300 animate-pulse" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-100">
                  Today&apos;s Live Queue • Dr. {activeQueue.doctorName}
                </p>
                {activeQueue.isYourTurn ? (
                  <p className="mt-1 text-xl font-extrabold">
                    It&apos;s your turn! Token #{activeQueue.yourToken} — Proceed to consultation room.
                  </p>
                ) : (
                  <p className="mt-1 text-xl font-extrabold">
                    You are #{activeQueue.positionInQueue} in line (Token #{activeQueue.yourToken})
                    • ~{activeQueue.estimatedWaitMins} min wait
                  </p>
                )}
              </div>
            </div>
            <Link
              to="/patient/queue"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-brand-900 hover:bg-brand-50"
            >
              Open Live Tracker
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/patient/appointments" className="card p-5 transition hover:border-brand-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Recent Appointments
            </span>
            <CalendarClock className="h-5 w-5 text-brand-700" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{appointments.length}</p>
        </Link>

        <Link to="/patient/queue" className="card p-5 transition hover:border-brand-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Today&apos;s Active Visits
            </span>
            <Radio className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{positions.length}</p>
        </Link>

        <Link to="/patient/prescriptions" className="card p-5 transition hover:border-brand-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Digital Prescriptions
            </span>
            <FileText className="h-5 w-5 text-sky-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{rxCount}</p>
        </Link>

        <Link to="/patient/reports" className="card p-5 transition hover:border-brand-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Uploaded Reports
            </span>
            <Upload className="h-5 w-5 text-violet-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{reportCount}</p>
        </Link>
      </div>

      {/* Recent Appointments Table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Recent Appointments</h2>
          <Link to="/patient/appointments" className="text-sm font-semibold text-brand-700 hover:underline">
            View All
          </Link>
        </div>
        {appointments.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            No appointments booked yet.{' '}
            <Link to="/patient/book" className="font-semibold text-brand-700 underline">
              Book your first visit
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Doctor</th>
                  <th className="px-6 py-3">Date & Time</th>
                  <th className="px-6 py-3">Fee</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.map((appt) => (
                  <tr key={appt._id}>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">
                        Dr. {appt.doctor?.user?.name}
                      </p>
                      <p className="text-xs text-slate-500">{appt.doctor?.department?.name}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {formatDate(appt.date)} • {appt.slotStart}
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      {formatINR(appt.payment?.amount ?? appt.doctor?.consultationFee)}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge value={appt.status} />
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge value={appt.payment?.status || 'PENDING'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
