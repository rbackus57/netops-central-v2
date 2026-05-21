import { BrowserRouter, Routes, Route, Navigate, NavLink, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useState, useRef, useEffect } from 'react';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Connectors from './pages/Connectors';
import Alerts from './pages/Alerts';
import Users from './pages/Users';
import PSA from './pages/PSA';
import MSPs from './pages/MSPs';
import Tenants from './pages/Tenants';
import Reports from './pages/Reports';
import ReportExecutiveSummary from './pages/ReportExecutiveSummary';
import ReportAgentHealth from './pages/ReportAgentHealth';
import ReportPatchCompliance from './pages/ReportPatchCompliance';
import BillingDashboard from './pages/BillingDashboard';
import BillingSettings from './pages/BillingSettings';
import MSPBillingProfile from './pages/MSPBillingProfile';
import Onboarding from './pages/Onboarding';
import ReportBackupStatus from './pages/ReportBackupStatus';
import ReportTickets from './pages/ReportTickets';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/', end: true },
  {
    label: 'Monitoring',
    children: [
      { label: 'Connectors', to: '/connectors' },
      { label: 'Alerts', to: '/alerts' },
    ]
  },
  {
    label: 'Operations',
    children: [
      { label: 'PSA / Tickets', to: '/psa' },
      { label: 'Reports', to: '/reports' },
      { label: 'Billing', to: '/billing' }, 
      { label: 'Onboarding', to: '/onboarding' },
   ]
  },
  {
    label: 'Administration',
    children: [
      { label: 'MSPs', to: '/msps' },
      { label: 'Tenants', to: '/tenants' },
      { label: 'Users', to: '/users' },
      { label: 'Billing Settings', to: '/billing/settings' },
    ]
  },
];

function Dropdown({ item }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1 text-sm text-gray-400 hover:text-white px-3 py-2 rounded-lg hover:bg-gray-800 transition-colors"
      >
        {item.label}
        <svg className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 bg-gray-900 border border-gray-700 rounded-xl shadow-xl z-50 min-w-40 py-1">
          {item.children.map(child => (
            <NavLink
              key={child.to}
              to={child.to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block px-4 py-2.5 text-sm transition-colors ${
                  isActive ? 'text-white bg-blue-600' : 'text-gray-400 hover:text-white hover:bg-gray-800'
                }`
              }
            >
              {child.label}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

function MobileMenu({ open, onClose }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  if (!open) return null;

  const handleNav = (to) => {
    navigate(to);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70" onClick={onClose}>
      <div className="absolute top-0 left-0 right-0 bg-gray-900 border-b border-gray-800 p-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <span className="font-bold text-white">NetOps Central</span>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl">✕</button>
        </div>
        <div className="space-y-1">
          <button onClick={() => handleNav('/')} className="block w-full text-left px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg">Dashboard</button>
          <p className="px-3 pt-2 pb-1 text-xs text-gray-600 font-semibold uppercase tracking-wider">Monitoring</p>
          <button onClick={() => handleNav('/connectors')} className="block w-full text-left px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg">Connectors</button>
          <button onClick={() => handleNav('/alerts')} className="block w-full text-left px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg">Alerts</button>
          <p className="px-3 pt-2 pb-1 text-xs text-gray-600 font-semibold uppercase tracking-wider">Operations</p>
          <button onClick={() => handleNav('/psa')} className="block w-full text-left px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg">PSA / Tickets</button>
          <button onClick={() => handleNav('/reports')} className="block w-full text-left px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg">Reports</button>
          <p className="px-3 pt-2 pb-1 text-xs text-gray-600 font-semibold uppercase tracking-wider">Administration</p>
          <button onClick={() => handleNav('/msps')} className="block w-full text-left px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg">MSPs</button>
          <button onClick={() => handleNav('/tenants')} className="block w-full text-left px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg">Tenants</button>
          <button onClick={() => handleNav('/users')} className="block w-full text-left px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg">Users</button>
          <div className="pt-2 border-t border-gray-800 mt-2">
            <button onClick={logout} className="block w-full text-left px-3 py-2 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg">Sign out</button>
          </div>
        </div>
      </div>
    </div>
  );
}

const TopNav = () => {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <nav className="bg-gray-900 border-b border-gray-800 px-4 py-3 flex items-center justify-between sticky top-0 z-40">
        {/* Logo */}
        <div className="flex items-center gap-6">
          <div>
            <span className="font-bold text-white">NetOps Central</span>
            <span className="text-gray-500 text-xs ml-1.5">v2.0</span>
          </div>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map(item =>
              item.to ? (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `text-sm px-3 py-2 rounded-lg transition-colors ${
                      isActive ? 'text-white bg-blue-600' : 'text-gray-400 hover:text-white hover:bg-gray-800'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ) : (
                <Dropdown key={item.label} item={item} />
              )
            )}
          </div>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-3">
            <span className="text-sm text-gray-400">{user?.email}</span>
            <span className="text-xs bg-blue-900 text-blue-300 px-2 py-0.5 rounded">{user?.role}</span>
            <button onClick={logout} className="text-sm text-gray-400 hover:text-white transition-colors">
              Sign out
            </button>
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen(true)}
            className="md:hidden text-gray-400 hover:text-white p-1"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </nav>

      <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </>
  );
};

const Layout = ({ children }) => (
  <div className="min-h-screen bg-gray-950 text-white">
    <TopNav />
    <main className="p-0">
      {children}
    </main>
  </div>
);

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center text-white">
      Loading...
    </div>
  );
  return user ? children : <Navigate to="/login" />;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>} />
          <Route path="/connectors" element={<ProtectedRoute><Layout><Connectors /></Layout></ProtectedRoute>} />
          <Route path="/alerts" element={<ProtectedRoute><Layout><Alerts /></Layout></ProtectedRoute>} />
          <Route path="/users" element={<ProtectedRoute><Layout><Users /></Layout></ProtectedRoute>} />
          <Route path="/psa" element={<ProtectedRoute><Layout><PSA /></Layout></ProtectedRoute>} />
          <Route path="/msps" element={<ProtectedRoute><Layout><MSPs /></Layout></ProtectedRoute>} />
          <Route path="/tenants" element={<ProtectedRoute><Layout><Tenants /></Layout></ProtectedRoute>} />
          <Route path="/reports" element={<ProtectedRoute><Layout><Reports /></Layout></ProtectedRoute>} />
          <Route path="/reports/executive-summary" element={<ProtectedRoute><Layout><ReportExecutiveSummary /></Layout></ProtectedRoute>} />
          <Route path="/reports/agent-health" element={<ProtectedRoute><Layout><ReportAgentHealth /></Layout></ProtectedRoute>} />
         <Route path="/reports/patch-compliance" element={<ProtectedRoute><Layout><ReportPatchCompliance /></Layout></ProtectedRoute>} />
	 <Route path="/billing" element={<ProtectedRoute><Layout><BillingDashboard /></Layout></ProtectedRoute>} />
	 <Route path="/billing/settings" element={<ProtectedRoute><Layout><BillingSettings /></Layout></ProtectedRoute>} />
	 <Route path="/billing/profile/:mspId" element={<ProtectedRoute><Layout><MSPBillingProfile /></Layout></ProtectedRoute>} />
	 <Route path="/onboarding" element={<ProtectedRoute><Layout><Onboarding /></Layout></ProtectedRoute>} />
	 <Route path="/reports/backup-status" element={<ProtectedRoute><Layout><ReportBackupStatus /></Layout></ProtectedRoute>} />
 	 <Route path="/reports/tickets" element={<ProtectedRoute><Layout><ReportTickets /></Layout></ProtectedRoute>} />
       </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
