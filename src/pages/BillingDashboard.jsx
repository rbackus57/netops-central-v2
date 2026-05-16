import { useEffect, useState } from 'react';
import api from '../api';

export default function BillingDashboard() {
  const [msps, setMsps] = useState([]);
  const [snapshots, setSnapshots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState({});
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  const fetchData = async () => {
    try {
      const [mspsRes, snapshotsRes] = await Promise.all([
        api.get('/msps'),
        api.get('/billing/snapshots'),
      ]);
      setMsps(mspsRes.data);
      setSnapshots(snapshotsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleGenerateSnapshot = async (mspId) => {
    setGenerating(g => ({ ...g, [mspId]: true }));
    try {
      await api.post(`/billing/snapshot/${mspId}`, { month: selectedMonth });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to generate snapshot');
    } finally {
      setGenerating(g => ({ ...g, [mspId]: false }));
    }
  };

  const handleExportCSV = async () => {
    try {
      const res = await api.get(`/billing/export/csv?month=${selectedMonth}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `billing-${selectedMonth}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      fetchData();
    } catch (err) {
      alert('Failed to export CSV');
    }
  };

  const monthSnapshots = snapshots.filter(s => s.snapshotMonth === selectedMonth);
  const totalRevenue = monthSnapshots.reduce((sum, s) => sum + parseFloat(s.totalAmount), 0);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Billing Dashboard</h2>
          <p className="text-gray-500 text-sm mt-1">Generate monthly snapshots and export to QuickBooks</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="month"
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
            className="bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2 text-sm"
          />
          <button
            onClick={handleExportCSV}
            disabled={monthSnapshots.length === 0}
            className="bg-green-700 hover:bg-green-600 disabled:opacity-50 text-white text-sm px-4 py-2 rounded-lg transition-colors"
          >
            Export CSV
          </button>
        </div>
      </div>

      {/* Month Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Total Revenue ({selectedMonth})</p>
          <p className="text-3xl font-bold mt-1 text-green-400">${totalRevenue.toFixed(2)}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">MSPs Billed</p>
          <p className="text-3xl font-bold mt-1 text-blue-400">{monthSnapshots.length}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Exported</p>
          <p className="text-3xl font-bold mt-1 text-purple-400">
            {monthSnapshots.filter(s => s.exportedAt).length}/{monthSnapshots.length}
          </p>
        </div>
      </div>

      {/* MSP Billing Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-800">
          <h3 className="font-semibold text-white">MSP Billing — {selectedMonth}</h3>
        </div>
        {loading ? (
          <div className="p-5 text-gray-400">Loading...</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-5 py-3 text-gray-500 font-medium">MSP</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Tier</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Tenants</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Agents</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Platform</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Add-ons</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Total</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Exported</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {msps.map(msp => {
                const snap = monthSnapshots.find(s => s.billingProfile?.msp?.name === msp.name);
                return (
                  <tr key={msp.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                    <td className="px-5 py-3 text-white font-medium">{msp.name}</td>
                    <td className="px-5 py-3 text-gray-400">{snap?.tierName || '—'}</td>
                    <td className="px-5 py-3 text-gray-400">{snap?.tenantCount ?? '—'}</td>
                    <td className="px-5 py-3 text-gray-400">{snap?.agentCount ?? '—'}</td>
                    <td className="px-5 py-3 text-gray-400">
                      {snap ? `$${parseFloat(snap.platformFee).toFixed(2)}` : '—'}
                    </td>
                    <td className="px-5 py-3 text-gray-400">
                      {snap ? `$${(parseFloat(snap.rmmFee) + parseFloat(snap.psaFee) + parseFloat(snap.connectorFee)).toFixed(2)}` : '—'}
                    </td>
                    <td className="px-5 py-3 text-green-400 font-semibold">
                      {snap ? `$${parseFloat(snap.totalAmount).toFixed(2)}` : '—'}
                    </td>
                    <td className="px-5 py-3">
                      {snap?.exportedAt ? (
                        <span className="text-xs text-green-400">✓ {new Date(snap.exportedAt).toLocaleDateString()}</span>
                      ) : snap ? (
                        <span className="text-xs text-yellow-400">Pending</span>
                      ) : '—'}
                    </td>
                    <td className="px-5 py-3">
                      <button
                        onClick={() => handleGenerateSnapshot(msp.id)}
                        disabled={generating[msp.id]}
                        className="text-xs bg-blue-900/50 hover:bg-blue-800 text-blue-300 px-3 py-1.5 rounded transition-colors disabled:opacity-50"
                      >
                        {generating[msp.id] ? 'Generating...' : snap ? 'Regenerate' : 'Generate'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Snapshot History */}
      {snapshots.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden mt-6">
          <div className="px-5 py-4 border-b border-gray-800">
            <h3 className="font-semibold text-white">Snapshot History</h3>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-5 py-3 text-gray-500 font-medium">MSP</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Month</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Tier</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Tenants</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Total</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Exported</th>
              </tr>
            </thead>
            <tbody>
              {snapshots.map(snap => (
                <tr key={snap.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="px-5 py-3 text-white">{snap.billingProfile?.msp?.name}</td>
                  <td className="px-5 py-3 text-gray-400">{snap.snapshotMonth}</td>
                  <td className="px-5 py-3 text-gray-400">{snap.tierName}</td>
                  <td className="px-5 py-3 text-gray-400">{snap.tenantCount}</td>
                  <td className="px-5 py-3 text-green-400 font-semibold">${parseFloat(snap.totalAmount).toFixed(2)}</td>
                  <td className="px-5 py-3 text-xs">
                    {snap.exportedAt
                      ? <span className="text-green-400">✓ {new Date(snap.exportedAt).toLocaleDateString()}</span>
                      : <span className="text-gray-600">Not exported</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
