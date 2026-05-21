import { useEffect, useState } from 'react';
import api from '../api';

const STATUS_COLORS = {
  Completed: 'bg-green-900 text-green-300',
  Failed: 'bg-red-900 text-red-300',
  InProgress: 'bg-blue-900 text-blue-300',
  Warning: 'bg-yellow-900 text-yellow-300',
};

export default function ReportBackupStatus() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const fetchReport = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/reports/backup-status');
      setData(res.data);
    } catch (err) {
      setError('Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchReport(); }, []);

  const filteredJobs = data?.recentJobs.filter(j =>
    filter === 'all' || j.status === filter
  ) || [];

  if (loading) return <div className="p-6 text-gray-400">Generating report...</div>;
  if (error) return <div className="p-6 text-red-400">{error}</div>;

  const { summary } = data;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Backup Status Report</h2>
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
          <p className="text-gray-400 text-sm">Total Jobs</p>
          <p className="text-3xl font-bold mt-1 text-blue-400">{summary.total}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Succeeded</p>
          <p className="text-3xl font-bold mt-1 text-green-400">{summary.succeeded}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Failed</p>
          <p className={`text-3xl font-bold mt-1 ${summary.failed > 0 ? 'text-red-400' : 'text-green-400'}`}>
            {summary.failed}
          </p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">In Progress</p>
          <p className="text-3xl font-bold mt-1 text-blue-400">{summary.inProgress}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Success Rate</p>
          <p className={`text-3xl font-bold mt-1 ${summary.successRate >= 90 ? 'text-green-400' : summary.successRate >= 70 ? 'text-yellow-400' : 'text-red-400'}`}>
            {summary.successRate}%
          </p>
        </div>
      </div>

      {/* Success Rate Bar */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-gray-400">Overall Success Rate</span>
          <span className={`text-sm font-semibold ${summary.successRate >= 90 ? 'text-green-400' : summary.successRate >= 70 ? 'text-yellow-400' : 'text-red-400'}`}>
            {summary.successRate}%
          </span>
        </div>
        <div className="w-full bg-gray-800 rounded-full h-3">
          <div
            className={`h-3 rounded-full transition-all ${summary.successRate >= 90 ? 'bg-green-500' : summary.successRate >= 70 ? 'bg-yellow-500' : 'bg-red-500'}`}
            style={{ width: `${summary.successRate}%` }}
          />
        </div>
      </div>

      {/* Protected Items Summary */}
      {data.byEntity.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden mb-6">
          <div className="px-5 py-4 border-b border-gray-800">
            <h3 className="font-semibold text-white">Protected Items</h3>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Entity</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Total Jobs</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Succeeded</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Failed</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Last Run</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Last Status</th>
              </tr>
            </thead>
            <tbody>
              {data.byEntity.map((entity, i) => (
                <tr key={i} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="px-5 py-3 text-white font-medium">{entity.name}</td>
                  <td className="px-5 py-3 text-gray-400">{entity.total}</td>
                  <td className="px-5 py-3 text-green-400">{entity.succeeded}</td>
                  <td className="px-5 py-3">
                    <span className={entity.failed > 0 ? 'text-red-400 font-semibold' : 'text-gray-600'}>
                      {entity.failed}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-500 text-xs">
                    {entity.lastRun ? new Date(entity.lastRun).toLocaleString() : '—'}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded ${STATUS_COLORS[entity.lastStatus] || 'bg-gray-800 text-gray-400'}`}>
                      {entity.lastStatus || '—'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Job History */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-800 flex items-center gap-3">
          <h3 className="font-semibold text-white">Job History</h3>
          <div className="flex gap-2 ml-4">
            {['all', 'Completed', 'Failed', 'InProgress'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`text-xs px-3 py-1 rounded transition-colors ${filter === f ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'}`}
              >
                {f}
              </button>
            ))}
          </div>
          <span className="text-gray-500 text-sm ml-auto">{filteredJobs.length} jobs</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Entity</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Tenant</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Type</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Start Time</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Duration</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Error</th>
              </tr>
            </thead>
            <tbody>
              {filteredJobs.map(job => (
                <tr key={job.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="px-5 py-3 text-white font-medium">{job.entityName || '—'}</td>
                  <td className="px-5 py-3 text-gray-400">{job.tenant?.name || '—'}</td>
                  <td className="px-5 py-3 text-gray-400 text-xs">{job.backupType || '—'}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded ${STATUS_COLORS[job.status] || 'bg-gray-800 text-gray-400'}`}>
                      {job.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-500 text-xs">
                    {job.startTime ? new Date(job.startTime).toLocaleString() : '—'}
                  </td>
                  <td className="px-5 py-3 text-gray-400">
                    {job.durationMinutes !== null ? `${job.durationMinutes}m` : '—'}
                  </td>
                  <td className="px-5 py-3 text-red-400 text-xs">
                    {job.errorMessage || '—'}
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
