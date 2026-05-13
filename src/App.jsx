import { BrowserRouter, Routes, Route, Navigate, NavLink } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Connectors from './pages/Connectors';
import Users from './pages/Users';
import PSA from './pages/PSA';
import MSPs from './pages/MSPs';
import Tenants from './pages/Tenants';

const Nav = () => {
  const { user, logout } = useAuth();
  return (
    <nav className="bg-gray-900 border-b border-gray-800 px-6 py-4 flex items-center justify-between">
      <div className="flex items-center gap-6">
        <span className="font-bold text-lg text-white">NetOps Central <span className="text-gray-500 text-sm">v2.0</span></span>
        <div className="flex gap-4">
          <NavLink to="/" end className={({ isActive }) => `text-sm ${isActive ? 'text-white' : 'text-gray-400 hover:text-white'}`}>Dashboard</NavLink>
          <NavLink to="/connectors" className={({ isActive }) => `text-sm ${isActive ? 'text-white' : 'text-gray-400 hover:text-white'}`}>Connectors</NavLink>
          <NavLink to="/users" className={({ isActive }) => `text-sm ${isActive ? 'text-white' : 'text-gray-400 hover:text-white'}`}>Users</NavLink>
	  <NavLink to="/psa" className={({ isActive }) => `text-sm ${isActive ? 'text-white' : 'text-gray-400 hover:text-white'}`}>PSA</NavLink>
	  <NavLink to="/msps" className={({ isActive }) => `text-sm ${isActive ? 'text-white' : 'text-gray-400 hover:text-white'}`}>MSPs</NavLink>
	  <NavLink to="/tenants" className={({ isActive }) => `text-sm ${isActive ? 'text-white' : 'text-gray-400 hover:text-white'}`}>Tenants</NavLink> 
	</div>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-sm text-gray-400">{user?.email}</span>
        <span className="text-xs bg-blue-900 text-blue-300 px-2 py-1 rounded">{user?.role}</span>
        <button onClick={logout} className="text-sm text-gray-400 hover:text-white transition-colors">Sign out</button>
      </div>
    </nav>
  );
};

const Layout = ({ children }) => (
  <div className="min-h-screen bg-gray-950 text-white">
    <Nav />
    {children}
  </div>
);

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-gray-950 flex items-center justify-center text-white">Loading...</div>;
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
	 </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
