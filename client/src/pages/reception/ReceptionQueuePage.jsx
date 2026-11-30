import { Banknote, CheckCircle2, Radio, UserPlus, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { receptionApi } from '../../api/clinicApi';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';
import StatusBadge from '../../components/common/StatusBadge';
import { useSocket } from '../../context/SocketContext';
import { formatINR, getErrorMessage, getTodayDateStr } from '../../utils/formatters';

export default function ReceptionQueuePage() {
  const { joinDoctorQueue, leaveDoctorQueue, subscribeQueueUpdates } = useSocket();
  const [date, setDate] = useState(getTodayDateStr());
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadQueues = useCallback(() => {
    setLoading(true);
    receptionApi
      .getQueue({ date })
      .then((res) => setQueues(res.data.data.queues || []))
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to fetch queues')))
      .finally(() => setLoading(false));
  }, [date]);

  useEffect(() => {
    loadQueues();
  }, [loadQueues]);

  const doctorIdsKey = queues.map((q) => q.doctorId).join(',');

  useEffect(() => {
    if (!doctorIdsKey) return undefined;
    const doctorIds = doctorIdsKey.split(',');
    doctorIds.forEach((docId) => joinDoctorQueue(docId, date));

    const unsub = subscribeQueueUpdates((snapshot) => {
      if (!snapshot?.doctorId) return;
      setQueues((prev) =>
        prev.map((q) => (q.doctorId === snapshot.doctorId ? snapshot : q))
      );
    });

    return () => {
      unsub();
      doctorIds.forEach((docId) => leaveDoctorQueue(docId, date));
    };
  }, [doctorIdsKey, date, joinDoctorQueue, leaveDoctorQueue, subscribeQueueUpdates]);

  const handleCheckIn = async (appointmentId) => {
    try {
      const res = await receptionApi.checkInAppointment(appointmentId);
      toast.success(res.data.message);
      loadQueues();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Check-in failed'));
    }
  };

  const handleCashPaid = async (appointmentId) => {
    try {
      await receptionApi.collectCashPayment(appointmentId);
      toast.success('Cash payment recorded!');
      loadQueues();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to mark cash paid'));
    }
  };

  const handleCancel = async (appointmentId) => {
    if (!window.confirm('Cancel this appointment?')) return;
    try {
      await receptionApi.cancelAppointment(appointmentId, {
        cancelReason: 'Cancelled at reception desk',
      });
      toast.success('Appointment cancelled');
      loadQueues();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to cancel'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Reception Live Queue Desk
          </h1>
          <p className="text-sm text-slate-600">
            Check in online bookings, assign sequential tokens, and collect cash fees.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="input-field w-auto"
          />
          <Link to="/reception/walk-in" className="btn-primary">
            <UserPlus className="h-4 w-4" />
            New Walk-In
          </Link>
        </div>
      </div>

      {loading ? (
        <CardSkeleton count={3} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {queues.map((q) => {
            const allRows = [
              ...(q.currentServing ? [q.currentServing] : []),
              ...(q.waitingQueue || []),
              ...(q.upcomingBooked || []),
            ];

            return (
              <div key={q.doctorId} className="card overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Dr. {q.doctorName}</h2>
                    <p className="text-xs font-medium text-brand-700">{q.departmentName}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-brand-700">
                      <Radio className="h-3.5 w-3.5" />
                      Serving: {q.currentServing ? `#${q.currentServing.tokenNumber}` : 'None'}
                    </span>
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">
                      Waiting: {q.stats?.waitingCount || 0}
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 p-4">
                  {allRows.length === 0 ? (
                    <p className="py-6 text-center text-sm text-slate-500">
                      No appointments scheduled for {date}.
                    </p>
                  ) : (
                    allRows.map((appt) => {
                      const isPaid = appt.payment?.status === 'PAID';
                      return (
                        <div
                          key={appt._id}
                          className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              {appt.tokenNumber && (
                                <span className="rounded-lg bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                                  #{appt.tokenNumber}
                                </span>
                              )}
                              <span className="font-semibold text-slate-900">
                                {appt.patient?.name}
                              </span>
                              <StatusBadge value={appt.status} />
                              <StatusBadge value={appt.payment?.status || 'PENDING'} />
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                              Slot {appt.slotStart} • {appt.patient?.phone} •{' '}
                              {formatINR(appt.payment?.amount)}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {appt.status === 'BOOKED' && (
                              <button
                                type="button"
                                onClick={() => handleCheckIn(appt._id)}
                                className="btn-primary px-2.5 py-1.5 text-xs"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Check In
                              </button>
                            )}
                            {!isPaid && appt.status !== 'CANCELLED' && (
                              <button
                                type="button"
                                onClick={() => handleCashPaid(appt._id)}
                                className="btn-secondary px-2.5 py-1.5 text-xs text-emerald-700"
                              >
                                <Banknote className="h-3.5 w-3.5" />
                                Mark Cash Paid
                              </button>
                            )}
                            {['BOOKED', 'CHECKED_IN'].includes(appt.status) && (
                              <button
                                type="button"
                                onClick={() => handleCancel(appt._id)}
                                className="btn-secondary px-2.5 py-1.5 text-xs text-rose-600"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Cancel
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
