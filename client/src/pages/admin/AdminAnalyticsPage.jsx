import { BarChart3, Calendar, IndianRupee, Stethoscope, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminApi } from '../../api/clinicApi';
import { PageSkeleton } from '../../components/common/LoadingSkeleton';
import { formatINR, getErrorMessage } from '../../utils/formatters';

const PIE_COLORS = ['#0d9488', '#0284c7', '#f59e0b', '#8b5cf6', '#e11d48', '#64748b'];

export default function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .getAnalytics()
      .then((res) => setData(res.data.data))
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load analytics')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (!data) return null;

  const { summary, appointmentsByDay, revenueByMonth, topDoctors, statusBreakdown } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Clinic Analytics Dashboard
        </h1>
        <p className="text-sm text-slate-600">
          Real-time revenue, daily appointment volume, doctor performance, and status metrics.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>Total Revenue</span>
            <IndianRupee className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {formatINR(summary.totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.paidTransactions} paid transaction(s)
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>Total Appointments</span>
            <Calendar className="h-5 w-5 text-brand-700" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {summary.totalAppointments}
          </p>
          <p className="mt-1 text-xs text-slate-500">Online &amp; walk-in combined</p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>Active Doctors</span>
            <Stethoscope className="h-5 w-5 text-sky-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{summary.totalDoctors}</p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.totalReceptionists} receptionist(s)
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>Registered Patients</span>
            <Users className="h-5 w-5 text-violet-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{summary.totalPatients}</p>
          <p className="mt-1 text-xs text-slate-500">Active clinic accounts</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-brand-700" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Appointments Per Day
            </h2>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={appointmentsByDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" name="Total" fill="#0d9488" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#0284c7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-4 flex items-center gap-2">
            <IndianRupee className="h-5 w-5 text-emerald-600" />
            <h2 className="font-display text-lg font-bold text-slate-900">Revenue by Month</h2>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueByMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatINR(val)} />
                <Bar dataKey="revenue" name="Revenue (INR)" fill="#059669" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Status Breakdown Pie */}
        <div className="card p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-slate-900">
            Appointment Status Breakdown
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusBreakdown}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={95}
                  paddingAngle={3}
                >
                  {statusBreakdown.map((entry, idx) => (
                    <Cell key={entry.status} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Doctors Table */}
        <div className="card p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-slate-900">Top Doctors</h2>
          {topDoctors.length === 0 ? (
            <p className="text-sm text-slate-500">No active appointment data yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {topDoctors.map((doc) => (
                <div key={doc.doctorId} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-semibold text-slate-900">Dr. {doc.name}</p>
                    <p className="text-xs text-slate-500">
                      {doc.department} • {doc.specialization}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-brand-700">
                      {doc.appointments} visit{doc.appointments === 1 ? '' : 's'}
                    </p>
                    <p className="text-xs text-slate-500">{formatINR(doc.consultationFee)}/visit</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
