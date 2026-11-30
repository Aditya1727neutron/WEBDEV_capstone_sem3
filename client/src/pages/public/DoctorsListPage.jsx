import { Search, Stethoscope, Clock, ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { publicApi } from '../../api/clinicApi';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';
import { formatINR } from '../../utils/formatters';

export default function DoctorsListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [department, setDepartment] = useState(searchParams.get('department') || '');
  const [maxFee, setMaxFee] = useState(searchParams.get('maxFee') || '');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  useEffect(() => {
    publicApi
      .getDepartments()
      .then((res) => setDepartments(res.data.data.departments || []))
      .catch(() => null);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = {
      ...(search ? { search } : {}),
      ...(department ? { department } : {}),
      ...(maxFee ? { maxFee } : {}),
      page,
      limit: 9,
    };

    publicApi
      .getDoctors(params)
      .then((res) => {
        if (!active) return;
        setDoctors(res.data.data.doctors || []);
        setPagination(res.data.data.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .catch(() => {
        if (active) setDoctors([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, department, maxFee, page]);

  const applyFilters = (e) => {
    e.preventDefault();
    setPage(1);
    const next = {};
    if (search) next.search = search;
    if (department) next.department = department;
    if (maxFee) next.maxFee = maxFee;
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearch('');
    setDepartment('');
    setMaxFee('');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-slate-900">Find a Specialist</h1>
        <p className="mt-1 text-sm text-slate-600">
          Filter by department, doctor name, or consultation fee and book a verified slot.
        </p>
      </div>

      {/* Filters */}
      <form
        onSubmit={applyFilters}
        className="card mt-6 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search doctor or specialty..."
            className="input-field pl-10"
          />
        </div>

        <select
          value={department}
          onChange={(e) => {
            setDepartment(e.target.value);
            setPage(1);
          }}
          className="input-field"
        >
          <option value="">All Departments</option>
          {departments.map((dept) => (
            <option key={dept._id} value={dept._id}>
              {dept.name}
            </option>
          ))}
        </select>

        <select
          value={maxFee}
          onChange={(e) => {
            setMaxFee(e.target.value);
            setPage(1);
          }}
          className="input-field"
        >
          <option value="">Any Consultation Fee</option>
          <option value="500">Up to ₹500</option>
          <option value="700">Up to ₹700</option>
          <option value="1000">Up to ₹1,000</option>
        </select>

        <div className="flex gap-2">
          <button type="submit" className="btn-primary flex-1">
            Apply
          </button>
          <button type="button" onClick={resetFilters} className="btn-secondary">
            Reset
          </button>
        </div>
      </form>

      {/* Results */}
      <div className="mt-8">
        {loading ? (
          <CardSkeleton count={6} />
        ) : doctors.length === 0 ? (
          <EmptyState
            icon={Stethoscope}
            title="No doctors match your filters"
            description="Try clearing your search term or selecting a different department."
            action={
              <button type="button" onClick={resetFilters} className="btn-primary">
                Show All Doctors
              </button>
            }
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {doctors.map((doc) => (
                <div key={doc._id} className="card flex flex-col justify-between p-6">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                        <Stethoscope className="h-6 w-6" />
                      </div>
                      <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                        {doc.department?.name}
                      </span>
                    </div>

                    <h2 className="mt-4 text-lg font-bold text-slate-900">
                      Dr. {doc.user?.name}
                    </h2>
                    <p className="text-sm font-medium text-brand-700">{doc.specialization}</p>
                    <p className="mt-2 text-sm text-slate-600 line-clamp-2">
                      {doc.bio || 'Experienced clinic consultant available for in-person visits.'}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span>{doc.experienceYears} yrs exp</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {doc.slotDurationMins} mins/slot
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Consultation Fee
                      </p>
                      <p className="text-lg font-extrabold text-slate-900">
                        {formatINR(doc.consultationFee)}
                      </p>
                    </div>
                    <Link to={`/doctors/${doc._id}`} className="btn-primary">
                      Book Slot
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="btn-secondary"
                >
                  Previous
                </button>
                <span className="text-sm font-medium text-slate-600">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn-secondary"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
