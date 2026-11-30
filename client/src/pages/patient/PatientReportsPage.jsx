import { ExternalLink, FileUp, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { patientApi } from '../../api/clinicApi';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function PatientReportsPage() {
  const [reports, setReports] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [appointmentId, setAppointmentId] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      patientApi.getMyReports({ limit: 50 }),
      patientApi.getMyAppointments({ limit: 30 }),
    ])
      .then(([repRes, apptRes]) => {
        setReports(repRes.data.data.reports || []);
        setAppointments(apptRes.data.data.appointments || []);
      })
      .catch(() => null)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!title.trim() || !file) {
      toast.error('Please enter a report title and select a PDF/image file.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    if (appointmentId) formData.append('appointmentId', appointmentId);
    formData.append('file', file);

    setUploading(true);
    try {
      await patientApi.uploadReport(formData);
      toast.success('Medical report uploaded!');
      setTitle('');
      setAppointmentId('');
      setFile(null);
      e.target.reset();
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to upload report'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">Medical Reports</h1>
        <p className="text-sm text-slate-600">
          Upload lab tests, ECGs, or scans (PDF, JPG, PNG up to 5MB) for your doctors to review.
        </p>
      </div>

      {/* Upload Form */}
      <form onSubmit={handleUpload} className="card p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Upload New Report</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label-text">Report Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Complete Blood Count (CBC)"
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="label-text">Link to Appointment (Optional)</label>
            <select
              value={appointmentId}
              onChange={(e) => setAppointmentId(e.target.value)}
              className="input-field"
            >
              <option value="">General Medical Record</option>
              {appointments.map((a) => (
                <option key={a._id} value={a._id}>
                  Dr. {a.doctor?.user?.name} ({formatDate(a.date)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text">File (PDF / JPG / PNG)</label>
            <input
              type="file"
              accept=".pdf,image/png,image/jpeg,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="input-field py-2"
              required
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={uploading} className="btn-primary">
            <Upload className="h-4 w-4" />
            {uploading ? 'Uploading...' : 'Upload Report'}
          </button>
        </div>
      </form>

      {/* Reports List */}
      {loading ? (
        <CardSkeleton count={3} />
      ) : reports.length === 0 ? (
        <EmptyState
          icon={FileUp}
          title="No reports uploaded yet"
          description="Uploaded lab reports and imaging PDFs are securely attached to your patient profile."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {reports.map((rep) => (
            <div key={rep._id} className="card flex flex-col justify-between p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                  {rep.mimeType?.includes('pdf') ? 'PDF Document' : 'Medical Image'}
                </p>
                <h3 className="mt-1 text-base font-bold text-slate-900">{rep.title}</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Uploaded on {formatDate(rep.createdAt)}
                </p>
              </div>
              <a
                href={rep.fileUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary mt-4 w-full text-xs"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View Report
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
