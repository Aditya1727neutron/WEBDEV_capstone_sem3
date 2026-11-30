import { ArrowLeft, Download, ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom';
import { doctorApi } from '../../api/clinicApi';
import { PageSkeleton } from '../../components/common/LoadingSkeleton';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function DoctorPatientHistoryPage() {
  const { id } = useParams();
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    doctorApi
      .getPatientHistory(id)
      .then((res) => setHistory(res.data.data))
      .catch((err) => toast.error(getErrorMessage(err, 'Unable to load patient history')))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownloadPdf = async (rxId) => {
    try {
      const res = await doctorApi.downloadPrescriptionPdf(rxId);
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `prescription-${rxId}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to download PDF'));
    }
  };

  if (loading) return <PageSkeleton />;

  if (!history) {
    return (
      <div className="card p-8 text-center">
        <p className="text-slate-600">Patient history is restricted or unavailable.</p>
        <Link to="/doctor/appointments" className="btn-primary mt-4">
          Back to Appointments
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/doctor/appointments"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Appointments
      </Link>

      <div className="card p-6">
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          {history.patient?.name}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Phone: {history.patient?.phone} • Email: {history.patient?.email}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Appointments with You ({history.appointments?.length || 0})
          </h2>
          <div className="mt-4 space-y-3">
            {history.appointments.map((appt) => (
              <div
                key={appt._id}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    {formatDate(appt.date)} • {appt.slotStart}
                  </p>
                  <p className="text-xs text-slate-500">{appt.reason || 'General visit'}</p>
                </div>
                <StatusBadge value={appt.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Prescriptions Issued ({history.prescriptions?.length || 0})
          </h2>
          <div className="mt-4 space-y-3">
            {history.prescriptions.length === 0 ? (
              <p className="text-sm text-slate-500">No prescriptions issued yet.</p>
            ) : (
              history.prescriptions.map((rx) => (
                <div
                  key={rx._id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{rx.diagnosis}</p>
                    <p className="text-xs text-slate-500">
                      {formatDate(rx.createdAt)} • {rx.medicines?.length || 0} medicine(s)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadPdf(rx._id)}
                    className="btn-secondary px-2.5 py-1.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PDF
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Patient Uploaded Reports ({history.reports?.length || 0})
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {history.reports.length === 0 ? (
            <p className="text-sm text-slate-500">No reports uploaded.</p>
          ) : (
            history.reports.map((rep) => (
              <a
                key={rep._id}
                href={rep.fileUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-xl border border-slate-200 p-4 text-sm font-semibold text-brand-700 hover:bg-brand-50"
              >
                <span className="truncate">{rep.title}</span>
                <ExternalLink className="h-4 w-4 shrink-0" />
              </a>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
