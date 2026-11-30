import { ArrowLeft, Plus, Save, Trash2, ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { doctorApi } from '../../api/clinicApi';
import { PageSkeleton } from '../../components/common/LoadingSkeleton';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function DoctorConsultationPage() {
  const { appointmentId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [appointment, setAppointment] = useState(location.state?.appointment || null);
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);

  const {
    register,
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: {
      diagnosis: '',
      medicines: [{ name: '', dosage: '1 tablet', frequency: 'Twice daily', duration: '5 days', notes: '' }],
      advice: '',
      followUpDate: '',
      markCompleted: true,
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'medicines' });

  useEffect(() => {
    const loadContext = async () => {
      try {
        let appt = appointment;
        if (!appt) {
          const apptsRes = await doctorApi.getAppointments({ limit: 100 });
          appt = (apptsRes.data.data.appointments || []).find((a) => a._id === appointmentId);
          setAppointment(appt || null);
        }
        if (appt?.patient?._id) {
          const histRes = await doctorApi.getPatientHistory(appt.patient._id);
          setHistory(histRes.data.data);
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load consultation context'));
      } finally {
        setLoading(false);
      }
    };
    loadContext();
  }, [appointmentId, appointment]);

  const onSubmit = async (values) => {
    try {
      await doctorApi.createPrescription({
        appointmentId,
        diagnosis: values.diagnosis,
        medicines: values.medicines,
        advice: values.advice,
        followUpDate: values.followUpDate || null,
        markCompleted: values.markCompleted,
      });
      toast.success('Digital prescription issued!');
      navigate('/doctor/dashboard');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save prescription'));
    }
  };

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <Link
        to="/doctor/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Queue Console
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Prescription Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="card space-y-5 p-6 lg:col-span-2">
          <div className="border-b border-slate-100 pb-4">
            <h1 className="font-display text-xl font-extrabold text-slate-900">
              Consultation &amp; Digital Prescription
            </h1>
            {appointment && (
              <p className="mt-1 text-sm text-slate-600">
                Patient: <strong>{appointment.patient?.name}</strong> •{' '}
                {formatDate(appointment.date)} ({appointment.slotStart})
              </p>
            )}
          </div>

          <div>
            <label className="label-text">Diagnosis / Clinical Impression</label>
            <textarea
              rows={2}
              placeholder="e.g., Acute viral pharyngitis"
              className="input-field"
              {...register('diagnosis', { required: 'Diagnosis is required' })}
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="label-text mb-0">Prescribed Medicines</label>
              <button
                type="button"
                onClick={() =>
                  append({
                    name: '',
                    dosage: '1 tablet',
                    frequency: 'Once daily',
                    duration: '5 days',
                    notes: '',
                  })
                }
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Medicine
              </button>
            </div>

            {fields.map((field, index) => (
              <div
                key={field.id}
                className="grid gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-12"
              >
                <div className="sm:col-span-4">
                  <input
                    placeholder="Medicine name"
                    className="input-field"
                    {...register(`medicines.${index}.name`, { required: true })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    placeholder="Dosage"
                    className="input-field"
                    {...register(`medicines.${index}.dosage`, { required: true })}
                  />
                </div>
                <div className="sm:col-span-3">
                  <input
                    placeholder="Frequency"
                    className="input-field"
                    {...register(`medicines.${index}.frequency`, { required: true })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    placeholder="Duration"
                    className="input-field"
                    {...register(`medicines.${index}.duration`, { required: true })}
                  />
                </div>
                <div className="flex items-center justify-end sm:col-span-1">
                  {fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="sm:col-span-12">
                  <input
                    placeholder="Notes (e.g., Take after food)"
                    className="input-field"
                    {...register(`medicines.${index}.notes`)}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Clinical Advice</label>
              <textarea
                rows={2}
                placeholder="Rest, hydration, avoid cold drinks..."
                className="input-field"
                {...register('advice')}
              />
            </div>
            <div>
              <label className="label-text">Follow-Up Date (Optional)</label>
              <input type="date" className="input-field" {...register('followUpDate')} />
              <label className="mt-3 flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" {...register('markCompleted')} className="rounded" />
                Mark appointment as COMPLETED after issuing prescription
              </label>
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              <Save className="h-4 w-4" />
              {isSubmitting ? 'Issuing Prescription...' : 'Issue Digital Prescription'}
            </button>
          </div>
        </form>

        {/* Patient Medical History Sidebar */}
        <div className="card space-y-5 p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">Patient History</h2>
          {history ? (
            <>
              <div className="rounded-xl bg-slate-50 p-3.5 text-sm">
                <p className="font-bold text-slate-900">{history.patient?.name}</p>
                <p className="text-xs text-slate-500">
                  {history.patient?.phone} • {history.patient?.email}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Past Prescriptions ({history.prescriptions?.length || 0})
                </h3>
                <div className="mt-2 space-y-2">
                  {history.prescriptions?.length === 0 ? (
                    <p className="text-xs text-slate-500">No prior prescriptions with you.</p>
                  ) : (
                    history.prescriptions.slice(0, 4).map((rx) => (
                      <div key={rx._id} className="rounded-lg border border-slate-200 p-2.5 text-xs">
                        <p className="font-semibold text-slate-800">{rx.diagnosis}</p>
                        <p className="text-slate-500">{formatDate(rx.createdAt)}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Uploaded Lab Reports ({history.reports?.length || 0})
                </h3>
                <div className="mt-2 space-y-2">
                  {history.reports?.length === 0 ? (
                    <p className="text-xs text-slate-500">No uploaded medical reports.</p>
                  ) : (
                    history.reports.map((rep) => (
                      <a
                        key={rep._id}
                        href={rep.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5 text-xs font-medium text-brand-700 hover:bg-brand-50"
                      >
                        <span className="truncate">{rep.title}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    ))
                  )}
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">History unavailable.</p>
          )}
        </div>
      </div>
    </div>
  );
}
