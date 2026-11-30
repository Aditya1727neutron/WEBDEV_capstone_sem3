import {
  CheckCircle2,
  ClipboardPlus,
  History,
  Play,
  Radio,
  UserCheck,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { doctorApi } from '../../api/clinicApi';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { getErrorMessage, getTodayDateStr } from '../../utils/formatters';

export default function DoctorDashboard() {
  const { doctorProfile } = useAuth();
  const { joinDoctorQueue, leaveDoctorQueue, subscribeQueueUpdates } = useSocket();
  const [queue, setQueue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [callingNext, setCallingNext] = useState(false);

  const todayStr = getTodayDateStr();

  const fetchQueue = useCallback(() => {
    doctorApi
      .getLiveQueue('me', todayStr)
      .then((res) => setQueue(res.data.data))
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load queue')))
      .finally(() => setLoading(false));
  }, [todayStr]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  useEffect(() => {
    const docId = queue?.doctorId || doctorProfile?._id;
    if (!docId) return undefined;

    joinDoctorQueue(docId, todayStr);
    const unsub = subscribeQueueUpdates((snapshot) => {
      if (snapshot?.doctorId === docId) {
        setQueue(snapshot);
      }
    });

    return () => {
      unsub();
      leaveDoctorQueue(docId, todayStr);
    };
  }, [
    queue?.doctorId,
    doctorProfile?._id,
    todayStr,
    joinDoctorQueue,
    leaveDoctorQueue,
    subscribeQueueUpdates,
  ]);

  const handleCallNext = async (completeCurrent = false) => {
    setCallingNext(true);
    try {
      const res = await doctorApi.callNextPatient(completeCurrent);
      if (res.data.data?.snapshot) setQueue(res.data.data.snapshot);
      toast.success(
        res.data.data?.currentAppointment
          ? `Called Token #${res.data.data.currentAppointment.tokenNumber}`
          : 'Consultation completed. Queue is empty.'
      );
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not call next patient'));
    } finally {
      setCallingNext(false);
    }
  };

  const handleMarkStatus = async (appointmentId, status) => {
    try {
      await doctorApi.updateAppointmentStatus(appointmentId, { status });
      toast.success(`Appointment marked ${status}`);
      fetchQueue();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status'));
    }
  };

  if (loading) return <CardSkeleton count={3} />;

  const current = queue?.currentServing;
  const waiting = queue?.waitingQueue || [];
  const upcoming = queue?.upcomingBooked || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Today&apos;s Consultation Queue
          </h1>
          <p className="text-sm text-slate-600">
            Dr. {queue?.doctorName} • {queue?.departmentName} • {queue?.date}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleCallNext(Boolean(current))}
          disabled={callingNext || (waiting.length === 0 && !current)}
          className="btn-primary"
        >
          <Play className="h-4 w-4" />
          {callingNext
            ? 'Updating...'
            : current
              ? 'Complete Current & Call Next'
              : 'Call Next Patient'}
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Now Serving</p>
          <p className="mt-1 text-2xl font-extrabold text-brand-700">
            {current ? `Token #${current.tokenNumber}` : 'Idle'}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Checked-In Waiting</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-600">
            {queue?.stats?.waitingCount || 0}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Upcoming Booked</p>
          <p className="mt-1 text-2xl font-extrabold text-sky-600">
            {queue?.stats?.bookedCount || 0}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Completed Today</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600">
            {queue?.stats?.completedCount || 0}
          </p>
        </div>
      </div>

      {/* Current Patient Card */}
      <div className="card border-brand-200 p-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-700">
          <Radio className="h-4 w-4 animate-pulse" />
          Current Consultation
        </div>

        {current ? (
          <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-brand-700 px-3 py-1 text-sm font-extrabold text-white">
                  Token #{current.tokenNumber}
                </span>
                <h2 className="text-xl font-bold text-slate-900">{current.patient?.name}</h2>
                <StatusBadge value={current.payment?.status || 'PENDING'} />
              </div>
              <p className="mt-2 text-sm text-slate-600">
                Phone: {current.patient?.phone} • Slot: {current.slotStart} – {current.slotEnd}
              </p>
              {current.reason && (
                <p className="mt-1 text-sm text-slate-700">
                  <strong>Reason:</strong> {current.reason}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link
                to={`/doctor/patients/${current.patient?._id}/history`}
                className="btn-secondary text-xs"
              >
                <History className="h-4 w-4" />
                Patient History
              </Link>
              <Link
                to={`/doctor/consult/${current._id}`}
                state={{ appointment: current }}
                className="btn-primary text-xs"
              >
                <ClipboardPlus className="h-4 w-4" />
                Write Prescription
              </Link>
              <button
                type="button"
                onClick={() => handleMarkStatus(current._id, 'COMPLETED')}
                className="btn-secondary text-xs text-emerald-700 border-emerald-200 hover:bg-emerald-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                Mark Completed
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">
            No patient is currently inside consultation. Click &ldquo;Call Next Patient&rdquo; when
            ready.
          </p>
        )}
      </div>

      {/* Waiting Queue & Upcoming */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h3 className="font-display text-lg font-bold text-slate-900">
            Waiting Queue ({waiting.length})
          </h3>
          {waiting.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No checked-in patients waiting.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {waiting.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-800">
                        #{item.tokenNumber}
                      </span>
                      <span className="font-semibold text-slate-900">{item.patient?.name}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Slot {item.slotStart} • Est. wait {item.estimatedWaitMins} min
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/doctor/patients/${item.patient?._id}/history`}
                      className="btn-secondary px-2.5 py-1.5 text-xs"
                    >
                      History
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleMarkStatus(item._id, 'NO_SHOW')}
                      className="btn-secondary px-2.5 py-1.5 text-xs text-rose-600"
                    >
                      No Show
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-6">
          <h3 className="font-display text-lg font-bold text-slate-900">
            Booked (Not Yet Checked In) ({upcoming.length})
          </h3>
          {upcoming.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No pending check-ins for today.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {upcoming.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{item.patient?.name}</p>
                    <p className="text-xs text-slate-500">
                      {item.slotStart} – {item.slotEnd} • {item.patient?.phone}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                    <UserCheck className="h-3.5 w-3.5" />
                    Awaiting Reception
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
