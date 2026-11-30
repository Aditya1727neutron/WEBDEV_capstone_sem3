import { ArrowLeft, Calendar, Clock, Stethoscope } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { publicApi } from '../../api/clinicApi';
import { PageSkeleton } from '../../components/common/LoadingSkeleton';
import { useAuth } from '../../context/AuthContext';
import { formatINR, getErrorMessage, getTodayDateStr, getTomorrowDateStr } from '../../utils/formatters';

export default function DoctorDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(getTomorrowDateStr());
  const [slotInfo, setSlotInfo] = useState({ slots: [], isOnLeave: false, weekday: '' });
  const [slotsLoading, setSlotsLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    publicApi
      .getDoctorById(id)
      .then((res) => setDoctor(res.data.data.doctor))
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load doctor details')))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!id || !selectedDate) return;
    setSlotsLoading(true);
    publicApi
      .getDoctorSlots(id, selectedDate)
      .then((res) => setSlotInfo(res.data.data))
      .catch(() => setSlotInfo({ slots: [], isOnLeave: false, weekday: '' }))
      .finally(() => setSlotsLoading(false));
  }, [id, selectedDate]);

  const handleSelectSlot = (slotStart) => {
    if (!isAuthenticated) {
      toast('Please sign in as a patient to complete booking.');
      navigate('/login', {
        state: {
          from: { pathname: `/patient/book`, search: `?doctorId=${id}&date=${selectedDate}&slot=${slotStart}` },
        },
      });
      return;
    }

    if (user.role !== 'patient') {
      toast.error('Only patient accounts can book appointments online.');
      return;
    }

    navigate(`/patient/book?doctorId=${id}&date=${selectedDate}&slot=${slotStart}`);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <PageSkeleton />
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">
        <p className="text-lg font-semibold text-slate-700">Doctor not found.</p>
        <Link to="/doctors" className="btn-primary mt-4">
          Back to Doctors
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/doctors"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to All Doctors
      </Link>

      <div className="card mt-4 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
              <Stethoscope className="h-8 w-8" />
            </div>
            <div>
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                {doctor.department?.name}
              </span>
              <h1 className="mt-2 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Dr. {doctor.user?.name}
              </h1>
              <p className="text-sm font-medium text-brand-700">{doctor.specialization}</p>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">{doctor.bio}</p>
              <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-slate-500">
                <span>{doctor.experienceYears} years experience</span>
                <span>•</span>
                <span>{doctor.slotDurationMins} min consultation slot</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 p-4 text-left sm:text-right border border-slate-200/80">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Consultation Fee
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {formatINR(doctor.consultationFee)}
            </p>
          </div>
        </div>

        {/* Weekly Hours */}
        {doctor.weeklyAvailability?.length > 0 && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Weekly Consultation Hours
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {doctor.weeklyAvailability.map((block, idx) => (
                <span
                  key={`${block.day}-${idx}`}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  <strong>{block.day.slice(0, 3)}:</strong> {block.startTime}–{block.endTime}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Interactive Slot Grid */}
      <div className="card mt-6 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Select Date & Available Slot
            </h2>
            <p className="text-sm text-slate-500">
              Click any open slot below to proceed with conflict-free booking.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-500" />
            <input
              type="date"
              min={getTodayDateStr()}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="input-field w-auto"
            />
          </div>
        </div>

        <div className="mt-6">
          {slotsLoading ? (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="h-10 animate-pulse rounded-xl bg-slate-200" />
              ))}
            </div>
          ) : slotInfo.isOnLeave ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              Dr. {doctor.user?.name} is on leave on <strong>{selectedDate}</strong>. Please choose
              another date.
            </div>
          ) : slotInfo.slots?.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
              No open slots available on {selectedDate} ({slotInfo.weekday}). Try another date.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
              {slotInfo.slots.map((slot) => (
                <button
                  key={slot.slotStart}
                  type="button"
                  onClick={() => handleSelectSlot(slot.slotStart)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50/50 px-3 py-2.5 text-sm font-semibold text-brand-800 transition hover:bg-brand-700 hover:text-white"
                >
                  <Clock className="h-3.5 w-3.5" />
                  {slot.slotStart}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
