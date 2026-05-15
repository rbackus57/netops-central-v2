import { useEffect, useState } from 'react';
import api from '../api';

export default function ReportPatchCompliance() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const fetchReport = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/reports/patch-compliance');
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
      (filter === 'patches' && a.hasPatchesPending) ||
      (filter === 'reboot' && a.needsReboot) ||
      (filter === 'compliant' && !a.hasPatchesPending && !a.needsReboot);
    const matchesSearch =
      !search ||
      a.hostname?.toLowerCase().includes(search.toLowerCase()) ||
      a.tenant?.name?.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  }) || [];

  if (loading) return <div className="p-6 text-gray-400">Generating report...</div>;
  if (error) return <div className="p-6 text-red-400">{error}</div>;

  const { summary } = data;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Patch Compliance Report</h2>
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

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Total Agents</p>
          <p className="text-3xl font-bold mt-1 text-blue-400">{summary.total}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Fully Patched</p>
          <p className="text-3xl font-bold mt-1 text-green-400">{summary.fullyPatched}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Patches Pending</p>
          <p className={`text-3xl font-bold mt-1 ${summary.patchesPending > 0 ? 'text-orange-400' : 'text-green-400'}`}>
            {summary.patchesPending}
          </p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Needs Reboot</p>
          <p className={`text-3xl font-bold mt-1 ${summary.needsReboot > 0 ? 'text-yellow-400' : 'text-green-400'}`}>
            {summary.needsReboot}
          </p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Compliance Rate</p>
          <p className={`text-3xl font-bold mt-1 ${summary.complianceRate >= 90 ? 'text-green-400' : summary.complianceRate >= 70 ? 'text-yellow-400' : 'text-red-400'}`}>
            {summary.complianceRate}%
          </p>
        </div>
      </div>

      {/* Compliance Bar */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-gray-400">Overall Compliance</span>
          <span className={`text-sm font-semibold ${summary.complianceRate >= 90 ? 'text-green-400' : summary.complianceRate >= 70 ? 'text-yellow-400' : 'text-red-400'}`}>
            {summary.complianceRate}%
          </span>
        </div>
        <div className="w-full bg-gray-800 rounded-full h-3">
          <div
            className={`h-3 rounded-full transition-all ${summary.complianceRate >= 90 ? 'bg-green-500' : summary.complianceRate >= 70 ? 'bg-yellow-500' : 'bg-red-500'}`}
            style={{ width: `${summary.complianceRate}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-600 mt-1">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>

      {/* Agent Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-800 flex flex-wrap items-center gap-3">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search hostname or tenant..."
            className="bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2 text-sm w-56 focus:outline-none focus:border-blue-500"
          />
          <div className="flex gap-2">
            {[
              { key: 'all', label: `All (${data.agents.length})` },
              { key: 'patches', label: `Patches Pending (${summary.patchesPending})` },
              { key: 'reboot', label: `Needs Reboot (${summary.needsReboot})` },
              { key: 'compliant', label: `Compliant (${summary.fullyPatched})` },
            ].map(f => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`text-xs px-3 py-1.5 rounded transition-colors ${
                  filter === f.key ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'
                }`}
              >
                {f.label}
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
                <th className="text-left px-5 py-3 text-gray-500 font-medium">OS</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Patches</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Reboot</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Last Seen</th>
              </tr>
            </thead>
            <tbody>
              {filteredAgents.map(agent => (
                <tr key={agent.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="px-5 py-3 text-white font-medium">{agent.hostname}</td>
                  <td className="px-5 py-3 text-gray-400">{agent.tenant?.name || '—'}</td>
                  <td className="px-5 py-3 text-gray-400 text-xs">{agent.osVersion || '—'}</td>
                  <td className="px-5 py-3">
                    <span className={`flex items-center gap-1.5 text-xs ${agent.isOnline ? 'text-green-400' : 'text-gray-500'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${agent.isOnline ? 'bg-green-400' : 'bg-gray-500'}`} />
                      {agent.isOnline ? 'Online' : 'Offline'}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    {agent.hasPatchesPending ? (
                      <span className="text-xs bg-orange-900 text-orange-300 px-2 py-0.5 rounded">Pending</span>
                    ) : (
                      <span className="text-xs bg-green-900 text-green-300 px-2 py-0.5 rounded">Up to date</span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    {agent.needsReboot ? (
                      <span className="text-xs bg-yellow-900 text-yellow-300 px-2 py-0.5 rounded">Required</span>
                    ) : (
                      <span className="text-xs text-gray-600">—</span>
                    )}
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
