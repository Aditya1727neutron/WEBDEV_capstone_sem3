import { Download, FileText } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { patientApi } from '../../api/clinicApi';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function PatientPrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    patientApi
      .getMyPrescriptions({ limit: 50 })
      .then((res) => setPrescriptions(res.data.data.prescriptions || []))
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load prescriptions')))
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadPdf = async (rxId) => {
    setDownloadingId(rxId);
    try {
      const res = await patientApi.downloadPrescriptionPdf(rxId);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `clinicq-prescription-${rxId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Prescription PDF downloaded!');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to download PDF'));
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Digital Prescriptions
        </h1>
        <p className="text-sm text-slate-600">
          View diagnoses, prescribed medicines, and download clinic-verified PDFs anytime.
        </p>
      </div>

      {loading ? (
        <CardSkeleton count={3} />
      ) : prescriptions.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No prescriptions yet"
          description="Digital prescriptions issued after your doctor consultations will appear here."
        />
      ) : (
        <div className="space-y-5">
          {prescriptions.map((rx) => (
            <div key={rx._id} className="card p-6">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Dr. {rx.doctor?.user?.name}{' '}
                    <span className="text-sm font-medium text-brand-700">
                      ({rx.doctor?.department?.name})
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    Visit Date: {formatDate(rx.appointment?.date || rx.createdAt)} • Diagnosis:{' '}
                    <strong className="text-slate-700">{rx.diagnosis}</strong>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDownloadPdf(rx._id)}
                  disabled={downloadingId === rx._id}
                  className="btn-primary"
                >
                  <Download className="h-4 w-4" />
                  {downloadingId === rx._id ? 'Generating PDF...' : 'Download PDF'}
                </button>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Medicine</th>
                      <th className="px-4 py-2.5">Dosage</th>
                      <th className="px-4 py-2.5">Frequency</th>
                      <th className="px-4 py-2.5">Duration</th>
                      <th className="px-4 py-2.5">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rx.medicines.map((med, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-2.5 font-semibold text-slate-900">{med.name}</td>
                        <td className="px-4 py-2.5 text-slate-700">{med.dosage}</td>
                        <td className="px-4 py-2.5 text-slate-700">{med.frequency}</td>
                        <td className="px-4 py-2.5 text-slate-700">{med.duration}</td>
                        <td className="px-4 py-2.5 text-slate-500">{med.notes || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {(rx.advice || rx.followUpDate) && (
                <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-700 space-y-1">
                  {rx.advice && (
                    <p>
                      <strong>Clinical Advice:</strong> {rx.advice}
                    </p>
                  )}
                  {rx.followUpDate && (
                    <p>
                      <strong>Recommended Follow-up:</strong> {formatDate(rx.followUpDate)}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
