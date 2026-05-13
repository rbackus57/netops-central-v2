import { useEffect, useState } from 'react';
import api from '../api';

const SEVERITY_COLORS = {
  CRITICAL: 'text-red-400',
  HIGH: 'text-orange-400',
  MEDIUM: 'text-yellow-400',
  LOW: 'text-blue-400',
  INFO: 'text-gray-400',
};

export default function ReportExecutiveSummary() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReport = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/reports/executive-summary');
      setData(res.data);
    } catch (err) {
      setError('Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchReport(); }, []);

  if (loading) return <div className="p-6 text-gray-400">Generating report...</div>;
  if (error) return <div className="p-6 text-red-400">{error}</div>;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Executive Summary</h2>
          <p className="text-gray-500 text-sm mt-1">
            Generated {new Date(data.generatedAt).toLocaleString()}
          </p>
        </div>
        <div className="flex gap-3">
          <button onClick={fetchReport} className="text-sm bg-gray-800 hover:bg-gray-700 text-gray-300 px-4 py-2 rounded-lg transition-colors">
            Refresh
          </button>
          <button onClick={() => window.print()} className="text-sm bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg transition-colors">
            Print / Save PDF
          </button>
        </div>
      </div>

      <div className="space-y-6">

        {/* Platform Overview */}
        <section>
          <h3 className="text-lg font-semibold text-white mb-4 pb-2 border-b border-gray-800">Platform Overview</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <SummaryCard label="MSPs" value={data.platform.msps} color="blue" />
            <SummaryCard label="Tenants" value={data.platform.tenants} color="purple" />
            <SummaryCard label="Connectors" value={`${data.platform.connectorsHealthy}/${data.platform.connectors}`} color="green" sub="healthy" />
            <SummaryCard label="Active Alerts" value={data.alerts.total} color={data.alerts.total > 0 ? 'red' : 'green'} />
          </div>
        </section>

        {/* Endpoint Health */}
        <section>
          <h3 className="text-lg font-semibold text-white mb-4 pb-2 border-b border-gray-800">Endpoint Health</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <SummaryCard label="Total Agents" value={data.endpoints.agents} color="blue" />
            <SummaryCard label="Agents Online" value={data.endpoints.agentsOnline} color="green" />
            <SummaryCard label="Agents Offline" value={data.endpoints.agentsOffline} color={data.endpoints.agentsOffline > 0 ? 'red' : 'green'} />
            <SummaryCard label="Devices Online" value={`${data.endpoints.devicesOnline}/${data.endpoints.devices}`} color="blue" />
          </div>
        </section>

        {/* Alert Summary */}
        <section>
          <h3 className="text-lg font-semibold text-white mb-4 pb-2 border-b border-gray-800">Alert Summary</h3>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <div className="grid grid-cols-5 gap-4">
              {Object.entries(data.alerts.bySeverity).map(([severity, count]) => (
                <div key={severity} className="text-center">
                  <p className={`text-2xl font-bold ${SEVERITY_COLORS[severity]}`}>{count}</p>
                  <p className="text-gray-500 text-xs mt-1">{severity}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Connector Status */}
        <section>
          <h3 className="text-lg font-semibold text-white mb-4 pb-2 border-b border-gray-800">Connector Status</h3>
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Connector</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Type</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Last Sync</th>
                </tr>
              </thead>
              <tbody>
                {data.connectors.map((c, i) => (
                  <tr key={i} className="border-b border-gray-800/50">
                    <td className="px-5 py-3 text-white">{c.label}</td>
                    <td className="px-5 py-3 text-gray-400">{c.type}</td>
                    <td className="px-5 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded ${
                        c.syncStatus === 'ok' ? 'bg-green-900 text-green-300' :
                        c.syncStatus?.startsWith('stubbed') ? 'bg-yellow-900 text-yellow-300' :
                        c.syncStatus ? 'bg-red-900 text-red-300' :
                        'bg-gray-800 text-gray-400'
                      }`}>
                        {c.syncStatus || 'never synced'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-500 text-xs">
                      {c.lastSyncAt ? new Date(c.lastSyncAt).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Tenant Summary */}
        <section>
          <h3 className="text-lg font-semibold text-white mb-4 pb-2 border-b border-gray-800">Tenant Summary</h3>
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Tenant</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">MSP</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Agents</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Online</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Devices</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Alerts</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Critical</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">High</th>
                </tr>
              </thead>
              <tbody>
                {data.tenants.map(tenant => (
                  <tr key={tenant.id} className="border-b border-gray-800/50">
                    <td className="px-5 py-3 text-white font-medium">{tenant.name}</td>
                    <td className="px-5 py-3 text-gray-400">{tenant.msp || '—'}</td>
                    <td className="px-5 py-3 text-gray-400">{tenant.agents}</td>
                    <td className="px-5 py-3">
                      <span className={tenant.agentsOnline === tenant.agents ? 'text-green-400' : 'text-yellow-400'}>
                        {tenant.agentsOnline}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-400">{tenant.devices}</td>
                    <td className="px-5 py-3 text-gray-400">{tenant.alerts}</td>
                    <td className="px-5 py-3">
                      <span className={tenant.criticalAlerts > 0 ? 'text-red-400 font-semibold' : 'text-gray-600'}>
                        {tenant.criticalAlerts}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={tenant.highAlerts > 0 ? 'text-orange-400 font-semibold' : 'text-gray-600'}>
                        {tenant.highAlerts}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

      </div>
    </div>
  );
}

function SummaryCard({ label, value, color, sub }) {
  const colors = {
    blue: 'text-blue-400',
    green: 'text-green-400',
    purple: 'text-purple-400',
    red: 'text-red-400',
  };
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
      <p className="text-gray-400 text-sm">{label}</p>
      <p className={`text-3xl font-bold mt-1 ${colors[color]}`}>{value}</p>
      {sub && <p className="text-gray-600 text-xs mt-1">{sub}</p>}
    </div>
  );
}
