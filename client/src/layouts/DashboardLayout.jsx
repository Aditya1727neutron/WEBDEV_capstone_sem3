import {
  Activity,
  BarChart3,
  Building2,
  Calendar,
  CalendarClock,
  Clock,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Radio,
  ShieldCheck,
  Stethoscope,
  Upload,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const ROLE_MENUS = {
  patient: [
    { label: 'Overview', to: '/patient/dashboard', icon: LayoutDashboard },
    { label: 'Book Appointment', to: '/patient/book', icon: Calendar },
    { label: 'My Appointments', to: '/patient/appointments', icon: CalendarClock },
    { label: 'Live Queue', to: '/patient/queue', icon: Radio },
    { label: 'Prescriptions', to: '/patient/prescriptions', icon: FileText },
    { label: 'Medical Reports', to: '/patient/reports', icon: Upload },
    { label: 'Profile', to: '/patient/profile', icon: UserCog },
  ],
  doctor: [
    { label: 'Live Queue Console', to: '/doctor/dashboard', icon: Radio },
    { label: 'Appointments', to: '/doctor/appointments', icon: Calendar },
    { label: 'Availability & Leaves', to: '/doctor/availability', icon: Clock },
  ],
  receptionist: [
    { label: 'Live Queue Board', to: '/reception/queue', icon: Radio },
    { label: 'Walk-In Registration', to: '/reception/walk-in', icon: UserPlus },
  ],
  admin: [
    { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
    { label: 'Doctors', to: '/admin/doctors', icon: Stethoscope },
    { label: 'Receptionists', to: '/admin/receptionists', icon: UserCheck },
    { label: 'Departments', to: '/admin/departments', icon: Building2 },
    { label: 'Appointments', to: '/admin/appointments', icon: Calendar },
    { label: 'Users & Access', to: '/admin/users', icon: Users },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { connected } = useSocket();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = ROLE_MENUS[user?.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? 'bg-brand-700 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5">
      <div>
        <Link to="/" className="mb-6 flex items-center gap-2.5 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <span className="font-display text-lg font-extrabold text-slate-900">
              Clinic<span className="text-brand-700">Q</span>
            </span>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">
              {user?.role} Portal
            </p>
          </div>
        </Link>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={linkClass}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
          <span className="font-medium text-slate-600">Real-Time Socket</span>
          <span
            className={`inline-flex items-center gap-1.5 font-semibold ${
              connected ? 'text-emerald-600' : 'text-amber-600'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
              }`}
            />
            {connected ? 'Live' : 'Connecting'}
          </span>
        </div>

        <div className="rounded-xl border border-slate-200/80 p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-800">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw] border-r border-slate-200 bg-white">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <ShieldCheck className="h-4 w-4 text-brand-700" />
              <span>{user?.role} workspace</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/doctors" className="text-sm font-medium text-slate-600 hover:text-brand-700">
              Browse Doctors
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
