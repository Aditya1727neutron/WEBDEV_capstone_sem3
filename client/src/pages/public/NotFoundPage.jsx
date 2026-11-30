import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-bold uppercase tracking-widest text-brand-700">404 Error</p>
      <h1 className="mt-2 font-display text-4xl font-extrabold text-slate-900">Page Not Found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        The ClinicQ page you requested does not exist or has been moved.
      </p>
      <Link to="/" className="btn-primary mt-6">
        Return to Home
      </Link>
    </div>
  );
}
