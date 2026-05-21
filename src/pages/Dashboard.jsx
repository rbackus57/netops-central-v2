import { useEffect, useState } from 'react';
import api from '../api';

const CONNECTOR_COLORS = {
  TACTICAL_RMM: 'bg-blue-900 text-blue-300',
  UNTANGLE_ETM: 'bg-orange-900 text-orange-300',
  AZURE_BACKUP: 'bg-cyan-900 text-cyan-300',
  WEBROOT_MSP: 'bg-green-900 text-green-300',
  ITFLOW: 'bg-purple-900 text-purple-300',
  DEFAULT: 'bg-gray-800 text-gray-400',
};

const SEVERITY_COLORS = {
  CRITICAL: 'bg-red-900 text-red-300',
  HIGH: 'bg-orange-900 text-orange-300',
  MEDIUM: 'bg-yellow-900 text-yellow-300',
  LOW: 'bg-blue-900 text-blue-300',
  INFO: 'bg-gray-800 text-gray-400',
};

function ConnectorBadge({ type }) {
  const color = CONNECTOR_COLORS[type] || CONNECTOR_COLORS.DEFAULT;
  return (
    <span className={`text-xs px-2 py-0.5 rounded ${color}`}>
      {type.replace('_', ' ')}
    </span>
  );
}

function StatusDot({ online }) {
  return (
    <span className={`inline-block w-2 h-2 rounded-full mr-2 ${online ? 'bg-green-400' : 'bg-gray-600'}`} />
  );
}

export default function Dashboard() {
  const [agents, setAgents] = useState([]);
  const [devices, setDevices] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [connectors, setConnectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [psa, setPsa] = useState(null);
  const [patches, setPatches] = useState(null);

  useEffect(() => {
    const fetchAll = async () => {
      try {
    const [agentsRes, devicesRes, alertsRes, connectorsRes, psaRes, patchRes] = await Promise.all([
      api.get('/agents'),
      api.get('/devices'),
      api.get('/alerts'),
      api.get('/connectors'),
      api.get('/psa/summary').catch(() => ({ data: null })),
      api.get('/reports/patch-summary').catch(() => ({ data: null })),
    ]);
setAgents(agentsRes.data);
setDevices(devicesRes.data);
setAlerts(alertsRes.data);
setConnectors(connectorsRes.data);
setPsa(psaRes.data);
setPatches(patchRes.data);		
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const agentsOnline = agents.filter(a => a.isOnline).length;
  const devicesOnline = devices.filter(d => d.isOnline).length;
  const connectorsHealthy = connectors.filter(c => c.syncStatus === 'ok').length;
  const criticalAlerts = alerts.filter(a => a.severity === 'CRITICAL').length;
  const highAlerts = alerts.filter(a => a.severity === 'HIGH').length;

  const allEndpoints = [
    ...agents.map(a => ({ ...a, _kind: 'agent' })),
    ...devices.map(d => ({ ...d, _kind: 'device' })),
  ].sort((a, b) => (b.isOnline ? 1 : 0) - (a.isOnline ? 1 : 0));

  const handleResolveAlert = async (id) => {
    try {
      await api.patch(`/alerts/${id}/resolve`);
      setAlerts(a => a.filter(alert => alert.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleResolveAllAlerts = async () => {
    if (!confirm('Resolve all active alerts?')) return;
    try {
      await api.patch('/alerts/resolve-all');
      setAlerts([]);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="p-6 text-gray-400">Loading...</div>;

  return (
    <div className="p-6 space-y-6">

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <SummaryCard
          label="Agents Online"
          value={`${agentsOnline}/${agents.length}`}
          color="green"
          sub={`${agents.length - agentsOnline} offline`}
        />
        <SummaryCard
          label="Devices Online"
          value={`${devicesOnline}/${devices.length}`}
          color="blue"
          sub="firewalls & network"
        />
        <SummaryCard
          label="Active Alerts"
          value={alerts.length}
          color={alerts.length > 0 ? "red" : "green"}
          sub={`${criticalAlerts} critical, ${highAlerts} high`}
        />
        <SummaryCard
          label="Connectors"
          value={`${connectorsHealthy}/${connectors.length}`}
          color="purple"
          sub="healthy"
        />
	<SummaryCard
	  label="Open Tickets"
	  value={psa ? psa.open : '—'}
	  color={psa?.open > 0 ? 'orange' : 'green'}
	  sub={psa ? `${psa.tickets} total tickets` : 'PSA not synced'}
	  link="/psa"
	/>
        <a href="/reports/patch-compliance" className="block hover:scale-[1.02] transition-transform">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 h-full">
            <p className="text-gray-400 text-sm">Patch Compliance</p>
            <p className={`text-3xl font-bold mt-1 ${
              !patches ? 'text-gray-600' :
              patches.complianceRate >= 90 ? 'text-green-400' :
              patches.complianceRate >= 70 ? 'text-yellow-400' :
              'text-red-400'
            }`}>
              {patches ? `${patches.complianceRate}%` : '—'}
            </p>
            {patches && (
              <div className="mt-2">
                <div className="w-full bg-gray-800 rounded-full h-1.5">
                  <div
                    className={`h-1.5 rounded-full ${
                      patches.complianceRate >= 90 ? 'bg-green-500' :
                      patches.complianceRate >= 70 ? 'bg-yellow-500' :
                      'bg-red-500'
                    }`}
                    style={{ width: `${patches.complianceRate}%` }}
                  />
                </div>
                <p className="text-gray-600 text-xs mt-1">{patches.patchesPending} agents need patches</p>
              </div>
            )}
          </div>
        </a>
      </div>

      {/* Unified Endpoint Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-800 flex items-center justify-between">
          <h3 className="font-semibold text-white">All Endpoints</h3>
          <span className="text-sm text-gray-400">{allEndpoints.length} total</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Hostname / Name</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Type</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Connector</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">OS / Platform</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Last Seen</th>
              </tr>
            </thead>
            <tbody>
              {allEndpoints.map(ep => (
                <tr key={ep.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="px-5 py-3 text-white font-medium">
                    {ep.hostname || ep.name || '—'}
                  </td>
                  <td className="px-5 py-3 text-gray-400">
                    {ep._kind === 'agent' ? 'Agent' : ep.type || 'Device'}
                  </td>
                  <td className="px-5 py-3">
                    <ConnectorBadge type={ep.connectorType} />
                  </td>
                  <td className="px-5 py-3 text-gray-400">
                    {ep.platform || ep.osVersion || '—'}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`flex items-center ${ep.isOnline ? 'text-green-400' : 'text-gray-500'}`}>
                      <StatusDot online={ep.isOnline} />
                      {ep.isOnline ? 'Online' : 'Offline'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-500">
                    {ep.lastSeenAt ? new Date(ep.lastSeenAt).toLocaleString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Alert Feed */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-800 flex items-center justify-between">
          <h3 className="font-semibold text-white">Active Alerts</h3>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-400">{alerts.length} open</span>
            {alerts.length > 0 && (
              <button
                onClick={handleResolveAllAlerts}
                className="text-xs bg-red-900/40 hover:bg-red-900 text-red-300 px-3 py-1 rounded transition-colors"
              >
                Resolve All
              </button>
            )}
          </div>
        </div>
        {alerts.length === 0 ? (
          <div className="px-5 py-8 text-center text-gray-500">
            ✓ No active alerts
          </div>
        ) : (
          <div className="divide-y divide-gray-800">
            {alerts.map(alert => (
              <div key={alert.id} className="px-5 py-4 flex items-start justify-between hover:bg-gray-800/30">
                <div className="flex-1 mr-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs px-2 py-0.5 rounded ${SEVERITY_COLORS[alert.severity] || SEVERITY_COLORS.INFO}`}>
                      {alert.severity}
                    </span>
                    <ConnectorBadge type={alert.connectorType} />
                  </div>
                  <p className="text-white text-sm">{alert.title}</p>
                  {alert.message && <p className="text-gray-500 text-xs mt-0.5">{alert.message}</p>}
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="text-gray-600 text-xs">
                    {new Date(alert.createdAt).toLocaleString()}
                  </span>
                  <button
                    onClick={() => handleResolveAlert(alert.id)}
                    className="text-xs bg-gray-800 hover:bg-green-900 hover:text-green-300 text-gray-400 px-3 py-1.5 rounded transition-colors"
                  >
                    Resolve
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Connector Health */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-800">
          <h3 className="font-semibold text-white">Connector Health</h3>
        </div>
        <div className="divide-y divide-gray-800">
          {connectors.map(c => (
            <div key={c.id} className="px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ConnectorBadge type={c.type} />
                <span className="text-white text-sm">{c.label}</span>
              </div>
              <div className="flex items-center gap-4 text-xs text-gray-500">
                {c.lastSyncAt && <span>Last sync: {new Date(c.lastSyncAt).toLocaleString()}</span>}
                <span className={
                  c.syncStatus === 'ok' ? 'text-green-400' :
                  c.syncStatus?.startsWith('stubbed') ? 'text-yellow-400' :
                  c.syncStatus ? 'text-red-400' : 'text-gray-600'
                }>
                  {c.syncStatus || 'never synced'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

function SummaryCard({ label, value, color, sub, link }) {
  const colors = {
    green: 'text-green-400',
    blue: 'text-blue-400',
    purple: 'text-purple-400',
    red: 'text-red-400',
    orange: 'text-orange-400',
  };

  const content = (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 h-full">
      <p className="text-gray-400 text-sm">{label}</p>
      <p className={`text-3xl font-bold mt-1 ${colors[color]}`}>{value}</p>
      {sub && <p className="text-gray-600 text-xs mt-1">{sub}</p>}
    </div>
  );

  if (link) {
    return (
      <a href={link} className="block hover:scale-[1.02] transition-transform">
        {content}
      </a>
    );
  }

  return content;
}
