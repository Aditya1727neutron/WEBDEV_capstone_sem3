import { CalendarClock, CreditCard, RefreshCw, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { patientApi, publicApi } from '../../api/clinicApi';
import EmptyState from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import Modal from '../../components/common/Modal';
import PaymentCheckoutModal from '../../components/common/PaymentCheckoutModal';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import {
  formatDate,
  formatINR,
  getDateStr,
  getErrorMessage,
  getTodayDateStr,
  getTomorrowDateStr,
} from '../../utils/formatters';

export default function MyAppointmentsPage() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  // Payment modal state
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [orderData, setOrderData] = useState(null);
  const [activeAppt, setActiveAppt] = useState(null);

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [newDate, setNewDate] = useState(getTomorrowDateStr());
  const [newSlot, setNewSlot] = useState('');
  const [availSlots, setAvailSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);

  const fetchAppointments = useCallback(() => {
    setLoading(true);
    patientApi
      .getMyAppointments({ ...(statusFilter ? { status: statusFilter } : {}), limit: 50 })
      .then((res) => setAppointments(res.data.data.appointments || []))
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to fetch appointments')))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  useEffect(() => {
    if (!rescheduleTarget || !newDate) return;
    setSlotsLoading(true);
    publicApi
      .getDoctorSlots(rescheduleTarget.doctor._id, newDate)
      .then((res) => setAvailSlots(res.data.data.slots || []))
      .catch(() => setAvailSlots([]))
      .finally(() => setSlotsLoading(false));
  }, [rescheduleTarget, newDate]);

  const handlePayNow = async (appt) => {
    try {
      const res = await patientApi.createPaymentOrder(appt._id);
      setOrderData(res.data.data);
      setActiveAppt({
        doctorName: appt.doctor?.user?.name,
        date: getDateStr(appt.date),
        slotStart: appt.slotStart,
      });
      setPaymentModalOpen(true);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not initialize payment'));
    }
  };

  const handleCancel = async (appt) => {
    if (!window.confirm(`Cancel appointment with Dr. ${appt.doctor?.user?.name}?`)) return;
    try {
      await patientApi.cancelAppointment(appt._id, { cancelReason: 'Cancelled by patient' });
      toast.success('Appointment cancelled.');
      fetchAppointments();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to cancel appointment'));
    }
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!newSlot) {
      toast.error('Please select a new time slot.');
      return;
    }
    setRescheduling(true);
    try {
      await patientApi.rescheduleAppointment(rescheduleTarget._id, {
        date: newDate,
        slotStart: newSlot,
      });
      toast.success('Appointment rescheduled successfully!');
      setRescheduleTarget(null);
      fetchAppointments();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Reschedule failed'));
    } finally {
      setRescheduling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">My Appointments</h1>
          <p className="text-sm text-slate-600">
            View bookings, pay pending fees, reschedule, or cancel (&gt;2 hrs before slot).
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field w-auto"
          >
            <option value="">All Statuses</option>
            <option value="BOOKED">Booked</option>
            <option value="CHECKED_IN">Checked In</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <Link to="/patient/book" className="btn-primary">
            Book New
          </Link>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No appointments found"
          description="Book a slot with one of our specialists to get started."
          action={
            <Link to="/patient/book" className="btn-primary">
              Book Appointment
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {appointments.map((appt) => {
            const isPaid = appt.payment?.status === 'PAID';
            const canModify = appt.status === 'BOOKED';

            return (
              <div
                key={appt._id}
                className="card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      Dr. {appt.doctor?.user?.name}
                    </h3>
                    <span className="text-xs font-medium text-brand-700">
                      ({appt.doctor?.department?.name})
                    </span>
                    <StatusBadge value={appt.status} />
                    <StatusBadge value={appt.type} />
                  </div>
                  <p className="text-sm text-slate-600">
                    {formatDate(appt.date)} • {appt.slotStart} – {appt.slotEnd}
                    {appt.tokenNumber ? ` • Token #${appt.tokenNumber}` : ''}
                  </p>
                  {appt.reason && (
                    <p className="text-xs text-slate-500">Reason: {appt.reason}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="mr-2 text-right">
                    <p className="text-sm font-bold text-slate-900">
                      {formatINR(appt.payment?.amount ?? appt.doctor?.consultationFee)}
                    </p>
                    <StatusBadge value={appt.payment?.status || 'PENDING'} />
                  </div>

                  {canModify && !isPaid && (
                    <button
                      type="button"
                      onClick={() => handlePayNow(appt)}
                      className="btn-primary px-3 py-2 text-xs"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      Pay Now
                    </button>
                  )}

                  {canModify && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleTarget(appt);
                          setNewDate(getDateStr(appt.date));
                          setNewSlot('');
                        }}
                        className="btn-secondary px-3 py-2 text-xs"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancel(appt)}
                        className="btn-danger px-3 py-2 text-xs"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title={`Reschedule — Dr. ${rescheduleTarget?.doctor?.user?.name || ''}`}
      >
        <form onSubmit={handleRescheduleSubmit} className="space-y-4">
          <div>
            <label className="label-text">New Date</label>
            <input
              type="date"
              min={getTodayDateStr()}
              value={newDate}
              onChange={(e) => {
                setNewDate(e.target.value);
                setNewSlot('');
              }}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="label-text">Available Slots</label>
            {slotsLoading ? (
              <p className="text-sm text-slate-500">Loading slots...</p>
            ) : availSlots.length === 0 ? (
              <p className="text-sm text-amber-700">No open slots on this date.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {availSlots.map((slot) => (
                  <button
                    key={slot.slotStart}
                    type="button"
                    onClick={() => setNewSlot(slot.slotStart)}
                    className={`rounded-lg border py-2 text-xs font-semibold ${
                      newSlot === slot.slotStart
                        ? 'border-brand-700 bg-brand-700 text-white'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {slot.slotStart}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRescheduleTarget(null)}
              className="btn-secondary"
            >
              Close
            </button>
            <button type="submit" disabled={rescheduling || !newSlot} className="btn-primary">
              {rescheduling ? 'Saving...' : 'Confirm Reschedule'}
            </button>
          </div>
        </form>
      </Modal>

      <PaymentCheckoutModal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        orderData={orderData}
        appointmentSummary={activeAppt}
        user={user}
        onPaymentSuccess={() => {
          setPaymentModalOpen(false);
          fetchAppointments();
        }}
      />
    </div>
  );
}
