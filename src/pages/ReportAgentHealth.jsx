import { useEffect, useState } from 'react';
import api from '../api';

export default function ReportAgentHealth() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const fetchReport = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/reports/agent-health');
      setData(res.data);
    } catch (err) {
      setError('Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchReport(); }, []);

  const filteredAgents = data?.agents.filter(a => {
    const matchesFilter =
      filter === 'all' ||
      (filter === 'online' && a.isOnline) ||
      (filter === 'offline' && !a.isOnline);
    const matchesSearch =
      !search ||
      a.hostname?.toLowerCase().includes(search.toLowerCase()) ||
      a.tenant?.name?.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  }) || [];

  if (loading) return <div className="p-6 text-gray-400">Generating report...</div>;
  if (error) return <div className="p-6 text-red-400">{error}</div>;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Agent Health Report</h2>
          <p className="text-gray-500 text-sm mt-1">
            Generated {new Date(data.generatedAt).toLocaleString()}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={fetchReport}
            className="text-sm bg-gray-800 hover:bg-gray-700 text-gray-300 px-4 py-2 rounded-lg transition-colors"
          >
            Refresh
          </button>
          <button
            onClick={() => window.print()}
            className="text-sm bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Total Agents</p>
          <p className="text-3xl font-bold mt-1 text-blue-400">{data.summary.total}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Online</p>
          <p className="text-3xl font-bold mt-1 text-green-400">{data.summary.online}</p>
          <p className="text-gray-600 text-xs mt-1">
            {Math.round(data.summary.online / data.summary.total * 100)}% availability
          </p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Offline</p>
          <p className={`text-3xl font-bold mt-1 ${data.summary.offline > 0 ? 'text-red-400' : 'text-green-400'}`}>
            {data.summary.offline}
          </p>
        </div>
      </div>

      {/* Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="font-semibold text-white mb-3">By Connector</h3>
          <div className="space-y-2">
            {Object.entries(data.byConnector).map(([type, count]) => (
              <div key={type} className="flex items-center justify-between text-sm">
                <span className="text-gray-400">{type.replace('_', ' ')}</span>
                <span className="text-white font-medium">{count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="font-semibold text-white mb-3">By Platform</h3>
          <div className="space-y-2">
            {Object.entries(data.byPlatform).map(([platform, count]) => (
              <div key={platform} className="flex items-center justify-between text-sm">
                <span className="text-gray-400 capitalize">{platform}</span>
                <span className="text-white font-medium">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Offline Agents Alert */}
      {data.offlineAgents.length > 0 && (
        <div className="bg-red-900/20 border border-red-800 rounded-xl p-5 mb-6">
          <h3 className="font-semibold text-red-300 mb-3">
            ⚠ Offline Agents ({data.offlineAgents.length})
          </h3>
          <div className="space-y-2">
            {data.offlineAgents.map(agent => (
              <div key={agent.id} className="flex items-center justify-between text-sm">
                <div>
                  <span className="text-white font-medium">{agent.hostname}</span>
                  <span className="text-gray-500 ml-2">{agent.tenant?.name}</span>
                </div>
                <span className="text-red-400 text-xs">
                  {agent.offlineSince !== null
                    ? `Offline ~${agent.offlineSince}h`
                    : 'Last seen unknown'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Full Agent Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-800 flex items-center gap-4">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search hostname or tenant..."
            className="bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2 text-sm flex-1 max-w-xs focus:outline-none focus:border-blue-500"
          />
          <div className="flex gap-2">
            {['all', 'online', 'offline'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`text-xs px-3 py-1.5 rounded capitalize transition-colors ${
                  filter === f
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-800 text-gray-400 hover:text-white'
                }`}
              >
                {f} {f === 'all' ? `(${data.agents.length})` :
                     f === 'online' ? `(${data.summary.online})` :
                     `(${data.summary.offline})`}
              </button>
            ))}
          </div>
          <span className="text-gray-500 text-sm ml-auto">{filteredAgents.length} agents</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Hostname</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Tenant</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">MSP</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Platform</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">OS</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Version</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Last Seen</th>
              </tr>
            </thead>
            <tbody>
              {filteredAgents.map(agent => (
                <tr key={agent.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="px-5 py-3 text-white font-medium">{agent.hostname}</td>
                  <td className="px-5 py-3 text-gray-400">{agent.tenant?.name || '—'}</td>
                  <td className="px-5 py-3 text-gray-400">{agent.tenant?.msp?.name || '—'}</td>
                  <td className="px-5 py-3 text-gray-400 capitalize">{agent.platform || '—'}</td>
                  <td className="px-5 py-3 text-gray-400 text-xs">{agent.osVersion || '—'}</td>
                  <td className="px-5 py-3 text-gray-400 text-xs">{agent.agentVersion || '—'}</td>
                  <td className="px-5 py-3">
                    <span className={`flex items-center gap-1.5 text-xs ${agent.isOnline ? 'text-green-400' : 'text-red-400'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${agent.isOnline ? 'bg-green-400' : 'bg-red-400'}`} />
                      {agent.isOnline ? 'Online' : 'Offline'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-500 text-xs">
                    {agent.lastSeenAt ? new Date(agent.lastSeenAt).toLocaleString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
