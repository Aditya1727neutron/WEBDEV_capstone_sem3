import { Clock, Radio, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { patientApi } from '../../api/clinicApi';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';
import StatusBadge from '../../components/common/StatusBadge';
import { useSocket } from '../../context/SocketContext';

export default function PatientLiveQueuePage() {
  const { connected, joinDoctorQueue, leaveDoctorQueue, subscribeQueueUpdates } = useSocket();
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchPosition = useCallback(() => {
    patientApi
      .getMyQueuePosition()
      .then((res) => setPositions(res.data.data.positions || []))
      .catch(() => setPositions([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchPosition();
  }, [fetchPosition]);

  const roomKey = positions.map((p) => `${p.doctorId}:${p.date}`).join(',');

  useEffect(() => {
    if (!roomKey) return undefined;

    const joined = roomKey.split(',').map((entry) => {
      const [doctorId, date] = entry.split(':');
      return { doctorId, date };
    });
    joined.forEach(({ doctorId, date }) => joinDoctorQueue(doctorId, date));

    const unsubscribe = subscribeQueueUpdates(() => {
      fetchPosition();
    });

    return () => {
      unsubscribe();
      joined.forEach(({ doctorId, date }) => leaveDoctorQueue(doctorId, date));
    };
  }, [roomKey, joinDoctorQueue, leaveDoctorQueue, subscribeQueueUpdates, fetchPosition]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Live Queue Tracker
          </h1>
          <p className="text-sm text-slate-600">
            Real-time token status &amp; wait estimate updated automatically via Socket.io.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
              connected ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
              }`}
            />
            {connected ? 'Socket Connected' : 'Reconnecting...'}
          </span>
          <button type="button" onClick={fetchPosition} className="btn-secondary px-3 py-1.5 text-xs">
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <CardSkeleton count={2} />
      ) : positions.length === 0 ? (
        <EmptyState
          icon={Radio}
          title="No active appointments today"
          description="When you have a confirmed appointment for today and check in at reception, your live queue token and wait estimate appear right here."
          action={
            <Link to="/patient/book" className="btn-primary">
              Book an Appointment
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {positions.map((pos) => (
            <div key={pos.appointment._id} className="card overflow-hidden">
              <div className="border-b border-slate-100 bg-slate-50/70 px-6 py-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Dr. {pos.doctorName}</h2>
                  <p className="text-xs font-medium text-brand-700">
                    {pos.departmentName} • Slot {pos.appointment.slotStart}
                  </p>
                </div>
                <StatusBadge value={pos.status} />
              </div>

              <div className="p-6 space-y-5">
                {pos.status === 'BOOKED' ? (
                  <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-800">
                    You are booked for today! Please check in at the clinic reception desk to
                    receive your live queue token.
                  </div>
                ) : pos.isYourTurn ? (
                  <div className="rounded-2xl bg-emerald-600 p-5 text-white text-center shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
                      Now Serving
                    </p>
                    <p className="mt-1 text-3xl font-extrabold">
                      Token #{pos.yourToken} — It&apos;s Your Turn!
                    </p>
                    <p className="mt-1 text-sm text-emerald-100">
                      Please proceed directly to Dr. {pos.doctorName}&apos;s room.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-brand-700 p-5 text-white text-center shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-brand-100">
                      Live Queue Estimate
                    </p>
                    <p className="mt-1 text-2xl font-extrabold">
                      You are #{pos.positionInQueue}, about {pos.estimatedWaitMins} min wait
                    </p>
                    <p className="mt-1 text-sm text-brand-100">
                      {pos.patientsAhead} patient(s) ahead of you
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] font-semibold uppercase text-slate-500">Your Token</p>
                    <p className="mt-1 text-xl font-extrabold text-slate-900">
                      {pos.yourToken ? `#${pos.yourToken}` : '-'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] font-semibold uppercase text-slate-500">Now Serving</p>
                    <p className="mt-1 text-xl font-extrabold text-brand-700">
                      {pos.currentServingToken ? `#${pos.currentServingToken}` : '-'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] font-semibold uppercase text-slate-500">Waiting</p>
                    <p className="mt-1 text-xl font-extrabold text-slate-900">
                      {pos.totalWaiting}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Wait estimate automatically recalculates on every check-in and call-next.</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
