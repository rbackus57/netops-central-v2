import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState({ msps: 0, tenants: 0, agents: 0, agentsOnline: 0, alerts: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [msps, tenants, connectors] = await Promise.all([
          api.get('/msps'),
          api.get('/tenants'),
          api.get('/connectors'),
        ]);
        setStats({
          msps: msps.data.length,
          tenants: tenants.data.length,
          connectors: connectors.data.length,
        });
      } catch (err) {
        console.error('Failed to fetch stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <nav className="bg-gray-900 border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div>
          <span className="font-bold text-lg">NetOps Central</span>
          <span className="text-gray-500 text-sm ml-2">v2.0</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-400">{user?.email}</span>
          <span className="text-xs bg-blue-900 text-blue-300 px-2 py-1 rounded">{user?.role}</span>
          <button onClick={logout} className="text-sm text-gray-400 hover:text-white transition-colors">
            Sign out
          </button>
        </div>
      </nav>

      <main className="p-6">
        <h2 className="text-xl font-semibold mb-6">Dashboard</h2>

        {loading ? (
          <p className="text-gray-400">Loading...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <StatCard label="MSPs" value={stats.msps} color="blue" />
            <StatCard label="Tenants" value={stats.tenants} color="green" />
            <StatCard label="Connectors" value={stats.connectors} color="purple" />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AgentSummary />
          <AlertSummary />
        </div>
      </main>
    </div>
  );
}

function StatCard({ label, value, color }) {
  const colors = {
    blue: 'text-blue-400',
    green: 'text-green-400',
    purple: 'text-purple-400',
  };
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
      <p className="text-gray-400 text-sm">{label}</p>
      <p className={`text-3xl font-bold mt-1 ${colors[color]}`}>{value}</p>
    </div>
  );
}

function AgentSummary() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/agents')
      .then(res => setAgents(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const online = agents.filter(a => a.isOnline).length;

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold">Agents</h3>
        <span className="text-sm text-gray-400">{online}/{agents.length} online</span>
      </div>
      {loading ? <p className="text-gray-400 text-sm">Loading...</p> : (
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {agents.map(agent => (
            <div key={agent.id} className="flex items-center justify-between text-sm">
              <span className="text-gray-300">{agent.hostname}</span>
              <span className={`text-xs px-2 py-0.5 rounded ${agent.isOnline ? 'bg-green-900 text-green-300' : 'bg-gray-800 text-gray-500'}`}>
                {agent.isOnline ? 'online' : 'offline'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AlertSummary() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/alerts')
      .then(res => setAlerts(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold">Active Alerts</h3>
        <span className="text-sm text-gray-400">{alerts.length} open</span>
      </div>
      {loading ? <p className="text-gray-400 text-sm">Loading...</p> : (
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {alerts.length === 0 ? (
            <p className="text-gray-500 text-sm">No active alerts</p>
          ) : alerts.map(alert => (
            <div key={alert.id} className="flex items-center justify-between text-sm">
              <span className="text-gray-300 truncate mr-2">{alert.title}</span>
              <span className={`text-xs px-2 py-0.5 rounded flex-shrink-0 ${
                alert.severity === 'CRITICAL' ? 'bg-red-900 text-red-300' :
                alert.severity === 'HIGH' ? 'bg-orange-900 text-orange-300' :
                alert.severity === 'MEDIUM' ? 'bg-yellow-900 text-yellow-300' :
                'bg-gray-800 text-gray-400'
              }`}>
                {alert.severity}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
