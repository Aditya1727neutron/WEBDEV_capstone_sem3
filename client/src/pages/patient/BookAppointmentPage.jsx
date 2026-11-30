import { Calendar, CheckCircle2, Clock, CreditCard } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { patientApi, publicApi } from '../../api/clinicApi';
import PaymentCheckoutModal from '../../components/common/PaymentCheckoutModal';
import { useAuth } from '../../context/AuthContext';
import {
  formatINR,
  getErrorMessage,
  getTodayDateStr,
  getTomorrowDateStr,
} from '../../utils/formatters';

export default function BookAppointmentPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState(searchParams.get('doctorId') || '');
  const [date, setDate] = useState(searchParams.get('date') || getTomorrowDateStr());
  const [selectedSlot, setSelectedSlot] = useState(searchParams.get('slot') || '');
  const [reason, setReason] = useState('');
  const [slotInfo, setSlotInfo] = useState({ slots: [], isOnLeave: false, weekday: '' });
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [orderData, setOrderData] = useState(null);
  const [bookedSummary, setBookedSummary] = useState(null);

  useEffect(() => {
    publicApi
      .getDoctors({ limit: 50 })
      .then((res) => {
        const list = res.data.data.doctors || [];
        setDoctors(list);
        if (!selectedDoctorId && list.length > 0) {
          setSelectedDoctorId(list[0]._id);
        }
      })
      .catch(() => toast.error('Failed to load doctors list'));
  }, [selectedDoctorId]);

  useEffect(() => {
    if (!selectedDoctorId || !date) return;
    setSlotsLoading(true);
    publicApi
      .getDoctorSlots(selectedDoctorId, date)
      .then((res) => {
        const data = res.data.data;
        setSlotInfo(data);
        setSelectedSlot((prev) =>
          prev && !data.slots?.some((s) => s.slotStart === prev) ? '' : prev
        );
      })
      .catch(() => setSlotInfo({ slots: [], isOnLeave: false, weekday: '' }))
      .finally(() => setSlotsLoading(false));
  }, [selectedDoctorId, date]);

  const activeDoctor = doctors.find((d) => d._id === selectedDoctorId);

  const handleBookAndPay = async (e) => {
    e.preventDefault();
    if (!selectedDoctorId || !date || !selectedSlot) {
      toast.error('Please select a doctor, date, and available time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const bookRes = await patientApi.bookAppointment({
        doctorId: selectedDoctorId,
        date,
        slotStart: selectedSlot,
        reason,
      });
      const appt = bookRes.data.data.appointment;

      const orderRes = await patientApi.createPaymentOrder(appt._id);
      setOrderData(orderRes.data.data);
      setBookedSummary({
        doctorName: activeDoctor?.user?.name || 'Doctor',
        date,
        slotStart: selectedSlot,
      });
      setPaymentModalOpen(true);
      toast.success('Slot reserved! Complete payment within 10 minutes.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to book slot'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Book Doctor Appointment
        </h1>
        <p className="text-sm text-slate-600">
          Choose a specialist, pick an open slot, and verify payment online.
        </p>
      </div>

      <form onSubmit={handleBookAndPay} className="card space-y-6 p-6 sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label-text">Select Doctor</label>
            <select
              value={selectedDoctorId}
              onChange={(e) => {
                setSelectedDoctorId(e.target.value);
                setSelectedSlot('');
              }}
              className="input-field"
              required
            >
              <option value="">-- Choose Specialist --</option>
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  Dr. {doc.user?.name} ({doc.department?.name}) — {formatINR(doc.consultationFee)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text">Appointment Date</label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="date"
                min={getTodayDateStr()}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setSelectedSlot('');
                }}
                className="input-field pl-10"
                required
              />
            </div>
          </div>
        </div>

        {/* Slot Grid */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="label-text mb-0">Available Time Slots ({slotInfo.weekday || 'Pick Date'})</label>
            {activeDoctor && (
              <span className="text-xs font-medium text-slate-500">
                {activeDoctor.slotDurationMins} min consultation •{' '}
                <strong className="text-slate-900">{formatINR(activeDoctor.consultationFee)}</strong>
              </span>
            )}
          </div>

          {slotsLoading ? (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="h-10 animate-pulse rounded-xl bg-slate-200" />
              ))}
            </div>
          ) : slotInfo.isOnLeave ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              Selected doctor is on leave on {date}. Please choose another date.
            </div>
          ) : slotInfo.slots?.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center text-sm text-slate-600">
              No available slots for this date. Try selecting tomorrow or another date.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
              {slotInfo.slots.map((slot) => {
                const isSelected = selectedSlot === slot.slotStart;
                return (
                  <button
                    key={slot.slotStart}
                    type="button"
                    onClick={() => setSelectedSlot(slot.slotStart)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                      isSelected
                        ? 'border-brand-700 bg-brand-700 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:bg-brand-50'
                    }`}
                  >
                    {isSelected ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                    )}
                    {slot.slotStart}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <label className="label-text">Reason for Visit / Symptoms (Optional)</label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g., Persistent fever for 2 days, blood pressure follow-up..."
            className="input-field"
          />
        </div>

        <div className="flex flex-col justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
          <div className="text-sm text-slate-600">
            {selectedSlot ? (
              <span>
                Selected: <strong>{date}</strong> at <strong>{selectedSlot}</strong>
              </span>
            ) : (
              <span>Select a time slot above to continue</span>
            )}
          </div>
          <button
            type="submit"
            disabled={submitting || !selectedSlot}
            className="btn-primary"
          >
            <CreditCard className="h-4 w-4" />
            {submitting
              ? 'Reserving Slot...'
              : `Book & Pay ${activeDoctor ? formatINR(activeDoctor.consultationFee) : ''}`}
          </button>
        </div>
      </form>

      <PaymentCheckoutModal
        open={paymentModalOpen}
        onClose={() => {
          setPaymentModalOpen(false);
          navigate('/patient/appointments');
        }}
        orderData={orderData}
        appointmentSummary={bookedSummary}
        user={user}
        onPaymentSuccess={() => {
          setPaymentModalOpen(false);
          navigate('/patient/appointments');
        }}
      />
    </div>
  );
}
