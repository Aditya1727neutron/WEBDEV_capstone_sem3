import { CalendarOff, Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { doctorApi } from '../../api/clinicApi';
import { PageSkeleton } from '../../components/common/LoadingSkeleton';
import { getDateStr, getErrorMessage, getTodayDateStr } from '../../utils/formatters';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function DoctorAvailabilityPage() {
  const [slotDurationMins, setSlotDurationMins] = useState(15);
  const [blocks, setBlocks] = useState([]);
  const [leaveDates, setLeaveDates] = useState([]);
  const [newLeaveDate, setNewLeaveDate] = useState(getTodayDateStr());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    doctorApi
      .getProfile()
      .then((res) => {
        const doc = res.data.data.doctor;
        setSlotDurationMins(doc.slotDurationMins || 15);
        setBlocks(doc.weeklyAvailability || []);
        setLeaveDates((doc.leaveDates || []).map((d) => getDateStr(d)));
      })
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load schedule')))
      .finally(() => setLoading(false));
  }, []);

  const addBlock = () => {
    setBlocks((prev) => [...prev, { day: 'Monday', startTime: '09:00', endTime: '17:00' }]);
  };

  const updateBlock = (index, field, value) => {
    setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, [field]: value } : b)));
  };

  const removeBlock = (index) => {
    setBlocks((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await doctorApi.updateAvailability({
        slotDurationMins: Number(slotDurationMins),
        weeklyAvailability: blocks,
      });
      toast.success('Weekly availability updated!');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update schedule'));
    } finally {
      setSaving(false);
    }
  };

  const handleLeaveAction = async (date, action) => {
    try {
      const res = await doctorApi.manageLeave({ date, action });
      setLeaveDates((res.data.data.doctor.leaveDates || []).map((d) => getDateStr(d)));
      toast.success(action === 'add' ? `Leave added for ${date}` : `Leave removed for ${date}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update leave'));
    }
  };

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Availability &amp; Leave Settings
        </h1>
        <p className="text-sm text-slate-600">
          Slots shown to patients are automatically generated from these weekly windows minus leave
          dates.
        </p>
      </div>

      <form onSubmit={handleSaveSchedule} className="card space-y-5 p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <label className="label-text">Slot Duration (Minutes)</label>
            <select
              value={slotDurationMins}
              onChange={(e) => setSlotDurationMins(Number(e.target.value))}
              className="input-field w-48"
            >
              <option value={10}>10 minutes</option>
              <option value={15}>15 minutes</option>
              <option value={20}>20 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
            </select>
          </div>

          <button type="button" onClick={addBlock} className="btn-secondary">
            <Plus className="h-4 w-4" />
            Add Availability Window
          </button>
        </div>

        <div className="space-y-3">
          {blocks.length === 0 ? (
            <p className="text-sm text-slate-500">
              No weekly windows configured. Add at least one block to open slots.
            </p>
          ) : (
            blocks.map((block, idx) => (
              <div
                key={idx}
                className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-10 sm:items-center"
              >
                <div className="sm:col-span-4">
                  <select
                    value={block.day}
                    onChange={(e) => updateBlock(idx, 'day', e.target.value)}
                    className="input-field"
                  >
                    {WEEKDAYS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="time"
                    value={block.startTime}
                    onChange={(e) => updateBlock(idx, 'startTime', e.target.value)}
                    className="input-field"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="time"
                    value={block.endTime}
                    onChange={(e) => updateBlock(idx, 'endTime', e.target.value)}
                    className="input-field"
                    required
                  />
                </div>
                <div className="flex justify-end sm:col-span-2">
                  <button
                    type="button"
                    onClick={() => removeBlock(idx)}
                    className="btn-secondary px-3 py-2 text-xs text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Weekly Schedule'}
          </button>
        </div>
      </form>

      {/* Leave Dates */}
      <div className="card space-y-4 p-6">
        <h2 className="font-display text-lg font-bold text-slate-900">Planned Leave Dates</h2>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            min={getTodayDateStr()}
            value={newLeaveDate}
            onChange={(e) => setNewLeaveDate(e.target.value)}
            className="input-field w-auto"
          />
          <button
            type="button"
            onClick={() => handleLeaveAction(newLeaveDate, 'add')}
            className="btn-primary"
          >
            <CalendarOff className="h-4 w-4" />
            Mark Date as Leave
          </button>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          {leaveDates.length === 0 ? (
            <p className="text-sm text-slate-500">No upcoming leave dates marked.</p>
          ) : (
            leaveDates.map((d) => (
              <span
                key={d}
                className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800"
              >
                {d}
                <button
                  type="button"
                  onClick={() => handleLeaveAction(d, 'remove')}
                  className="text-amber-700 hover:text-rose-700"
                >
                  ×
                </button>
              </span>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
