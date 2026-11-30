import {
  ArrowRight,
  CalendarCheck,
  Clock,
  CreditCard,
  FileText,
  Radio,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { publicApi } from '../../api/clinicApi';
import { formatINR } from '../../utils/formatters';

const FEATURES = [
  {
    icon: CalendarCheck,
    title: 'Zero Double-Booking Slots',
    description:
      'Live slots generated directly from doctor schedules and leave dates, backed by MongoDB partial unique index guarantees.',
  },
  {
    icon: Radio,
    title: 'Real-Time Socket.io Queue',
    description:
      'Patients see live token status ("You are #3, ~30 min wait") as reception checks in walk-ins and doctors call the next patient.',
  },
  {
    icon: CreditCard,
    title: 'Razorpay & Cash Support',
    description:
      'Verified online payments with HMAC-SHA256 signatures, 10-minute unpaid slot release, plus desk cash collection.',
  },
  {
    icon: FileText,
    title: 'Instant Digital Prescriptions',
    description:
      'Doctors issue structured diagnoses and medication tables downloadable anytime as clinic-branded PDFs.',
  },
];

export default function LandingPage() {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    Promise.all([publicApi.getDoctors({ limit: 4 }), publicApi.getDepartments()])
      .then(([docRes, deptRes]) => {
        setDoctors(docRes.data.data.doctors || []);
        setDepartments(deptRes.data.data.departments || []);
      })
      .catch(() => null);
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-slate-900 py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-brand-100 ring-1 ring-white/20">
                <Radio className="h-3.5 w-3.5 text-emerald-300" />
                Live Queue • Conflict-Free Slots • Digital Rx PDF
              </span>
              <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
                Modern clinic care without crowded waiting rooms.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-brand-100/90 sm:text-lg">
                ClinicQ replaces paper registers and chaotic phone bookings with real-time slot
                scheduling, live token tracking, verified payments, and instant digital prescriptions.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/doctors"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-brand-900 shadow-lg transition hover:bg-brand-50"
                >
                  Browse Doctors & Slots
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                >
                  Portal Sign In
                </Link>
              </div>
            </div>

            {/* Live Queue Preview Card */}
            <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-md shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-200">
                    Live Waiting Room Preview
                  </p>
                  <p className="mt-0.5 text-lg font-bold">Cardiology • Dr. Meera Nair</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-semibold text-emerald-200">
                  <span className="h-2 w-2 rounded-full bg-emerald-300 animate-pulse" />
                  Live
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white/10 p-4">
                  <p className="text-xs text-brand-200">Now Consulting</p>
                  <p className="mt-1 text-3xl font-extrabold text-white">Token #01</p>
                </div>
                <div className="rounded-2xl bg-emerald-500/20 p-4 ring-1 ring-emerald-300/30">
                  <p className="text-xs text-emerald-100">Your Queue Position</p>
                  <p className="mt-1 text-3xl font-extrabold text-white">#2 • ~15 min</p>
                </div>
              </div>

              <div className="mt-5 space-y-2.5 text-sm text-brand-100">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-300" />
                  <span>Role-based workspaces for Patient, Doctor, Reception & Admin</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-emerald-300" />
                  <span>Unpaid online slots automatically release after 10 minutes</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="font-display text-3xl font-extrabold text-slate-900">
            Built for every role inside a real clinic
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
            From patient self-booking to front-desk walk-in triage, doctor consultations, and
            clinic-wide revenue analytics.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="card p-6 transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="inline-flex rounded-xl bg-brand-50 p-3 text-brand-700">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{feat.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Departments & Featured Doctors */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {departments.length > 0 && (
            <div className="mb-12">
              <h2 className="font-display text-2xl font-extrabold text-slate-900">
                Clinical Departments
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                {departments.map((dept) => (
                  <Link
                    key={dept._id}
                    to={`/doctors?department=${dept._id}`}
                    className="rounded-2xl border border-slate-200 p-5 transition hover:border-brand-300 hover:bg-brand-50/40"
                  >
                    <h3 className="text-base font-bold text-slate-900">{dept.name}</h3>
                    <p className="mt-1 text-sm text-slate-600 line-clamp-2">{dept.description}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900">
                Featured Specialists
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Check real-time availability and book your slot online.
              </p>
            </div>
            <Link to="/doctors" className="btn-secondary">
              View All Doctors
            </Link>
          </div>

          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {doctors.map((doc) => (
              <div key={doc._id} className="card flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <Stethoscope className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                      {doc.department?.name}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    Dr. {doc.user?.name}
                  </h3>
                  <p className="text-xs font-medium text-brand-700">{doc.specialization}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {doc.experienceYears} yrs experience • {doc.slotDurationMins} min slot
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-base font-extrabold text-slate-900">
                    {formatINR(doc.consultationFee)}
                  </span>
                  <Link to={`/doctors/${doc._id}`} className="btn-primary px-3 py-1.5 text-xs">
                    Check Slots
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
