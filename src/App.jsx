import { BrowserRouter, Routes, Route, Navigate, NavLink } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Connectors from './pages/Connectors';
import Users from './pages/Users';
import PSA from './pages/PSA';
import MSPs from './pages/MSPs';
import Tenants from './pages/Tenants';
import Reports from './pages/Reports';
import ReportAgentHealth from './pages/ReportAgentHealth';
import ReportExecutiveSummary from './pages/ReportExecutiveSummary';

const NAV_SECTIONS = [
  {
    label: null,
    items: [
      { to: '/', label: 'Dashboard', icon: '⊞', end: true },
    ]
  },
  {
    label: 'Monitoring',
    items: [
      { to: '/connectors', label: 'Connectors', icon: '⚡' },
    ]
  },
  {
    label: 'Operations',
    items: [
      { to: '/psa', label: 'PSA / Tickets', icon: '🎫' },
      { to: '/reports', label: 'Reports', icon: '📊' },
    ]
  },
  {
    label: 'Administration',
    items: [
      { to: '/msps', label: 'MSPs', icon: '🏢' },
      { to: '/tenants', label: 'Tenants', icon: '👥' },
      { to: '/users', label: 'Users', icon: '👤' },
    ]
  },
];

const Sidebar = () => {
  const { user, logout } = useAuth();

  return (
    <aside className="w-56 bg-gray-900 border-r border-gray-800 flex flex-col min-h-screen fixed left-0 top-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-gray-800">
        <div className="text-white font-bold text-base">NetOps Central</div>
        <div className="text-gray-500 text-xs mt-0.5">v2.0 — MSP Platform</div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {NAV_SECTIONS.map((section, si) => (
          <div key={si}>
            {section.label && (
              <p className="text-gray-600 text-xs font-semibold uppercase tracking-wider px-2 mb-2">
                {section.label}
              </p>
            )}
            <div className="space-y-0.5">
              {section.items.map(item => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-400 hover:text-white hover:bg-gray-800'
                    }`
                  }
                >
                  <span className="text-base leading-none">{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div className="px-4 py-4 border-t border-gray-800">
        <div className="text-white text-sm font-medium truncate">{user?.email}</div>
        <div className="flex items-center justify-between mt-1">
          <span className="text-xs bg-blue-900 text-blue-300 px-2 py-0.5 rounded">{user?.role}</span>
          <button
            onClick={logout}
            className="text-xs text-gray-500 hover:text-white transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
};

const Layout = ({ children }) => (
  <div className="flex min-h-screen bg-gray-950 text-white">
    <Sidebar />
    <main className="ml-56 flex-1 overflow-auto">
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
          <Route path="/users" element={<ProtectedRoute><Layout><Users /></Layout></ProtectedRoute>} />
          <Route path="/psa" element={<ProtectedRoute><Layout><PSA /></Layout></ProtectedRoute>} />
          <Route path="/msps" element={<ProtectedRoute><Layout><MSPs /></Layout></ProtectedRoute>} />
          <Route path="/tenants" element={<ProtectedRoute><Layout><Tenants /></Layout></ProtectedRoute>} />
          <Route path="/reports" element={<ProtectedRoute><Layout><Reports /></Layout></ProtectedRoute>} />
    	  <Route path="/reports/agent-health" element={<ProtectedRoute><Layout><ReportAgentHealth /></Layout></ProtectedRoute>} /> 
      	  <Route path="/reports/executive-summary" element={<ProtectedRoute><Layout><ReportExecutiveSummary /></Layout></ProtectedRoute>} />
	 </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
