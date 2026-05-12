import { useEffect, useState } from 'react';
import api from '../api';

const CONNECTOR_TYPES = [
  'TACTICAL_RMM',
  'UNTANGLE_ETM',
  'WEBROOT_MSP',
  'AZURE_BACKUP',
  'VEEAM',
  'MICROSOFT_365',
  'CONNECTWISE_MANAGE',
  'AUTOTASK',
  'CROWDSTRIKE',
  'SENTINELONE',
  'DATTO',
  'ACRONIS',
  'ITFLOW',
];

const STATUS_COLORS = {
  ok: 'text-green-400',
  stubbed: 'text-yellow-400',
  error: 'text-red-400',
  null: 'text-gray-500',
};

function getStatusColor(status) {
  if (!status) return STATUS_COLORS.null;
  if (status === 'ok') return STATUS_COLORS.ok;
  if (status.startsWith('stubbed')) return STATUS_COLORS.stubbed;
  return STATUS_COLORS.error;
}

export default function Connectors() {
  const [connectors, setConnectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [testResults, setTestResults] = useState({});
  const [syncResults, setSyncResults] = useState({});
  const [working, setWorking] = useState({});

  const fetchConnectors = async () => {
    try {
      const res = await api.get('/connectors');
      setConnectors(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchConnectors(); }, []);

  const handleTest = async (id) => {
    setWorking(w => ({ ...w, [id]: 'testing' }));
    try {
      const res = await api.post(`/connectors/${id}/test`);
      setTestResults(r => ({ ...r, [id]: res.data }));
    } catch (err) {
      setTestResults(r => ({ ...r, [id]: { success: false, error: err.message } }));
    } finally {
      setWorking(w => ({ ...w, [id]: null }));
    }
  };

  const handleSync = async (id) => {
    setWorking(w => ({ ...w, [id]: 'syncing' }));
    try {
      const res = await api.post(`/connectors/${id}/sync`);
      setSyncResults(r => ({ ...r, [id]: res.data }));
      fetchConnectors();
    } catch (err) {
      setSyncResults(r => ({ ...r, [id]: { success: false, error: err.message } }));
    } finally {
      setWorking(w => ({ ...w, [id]: null }));
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-white">Connectors</h2>
        <button
          onClick={() => setShowForm(true)}
          className="bg-blue-600 hover:bg-blue-500 text-white text-sm px-4 py-2 rounded-lg transition-colors"
        >
          + Add Connector
        </button>
      </div>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : (
        <div className="space-y-3">
          {connectors.map(connector => (
            <div key={connector.id} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="font-semibold text-white">{connector.label}</h3>
                    <span className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded">{connector.type}</span>
                  </div>
                  <div className="mt-1 text-sm text-gray-500">
                    {connector.baseUrl && <span>{connector.baseUrl} · </span>}
                    <span className={getStatusColor(connector.syncStatus)}>
                      {connector.syncStatus || 'never synced'}
                    </span>
                    {connector.lastSyncAt && (
                      <span className="text-gray-600 ml-2">
                        · {new Date(connector.lastSyncAt).toLocaleString()}
                      </span>
                    )}
                  </div>

                  {testResults[connector.id] && (
                    <div className={`mt-2 text-xs px-3 py-1.5 rounded ${testResults[connector.id].success ? 'bg-green-900/40 text-green-300' : 'bg-red-900/40 text-red-300'}`}>
                      {testResults[connector.id].success
                        ? `✓ Connected — ${JSON.stringify(testResults[connector.id]).replace(/[{}"]/g, '').replace('success:true,', '')}`
                        : `✗ ${testResults[connector.id].error}`}
                    </div>
                  )}

                  {syncResults[connector.id] && (
                    <div className={`mt-2 text-xs px-3 py-1.5 rounded ${syncResults[connector.id].success ? 'bg-blue-900/40 text-blue-300' : 'bg-red-900/40 text-red-300'}`}>
                      {syncResults[connector.id].success
                        ? `✓ Synced — ${JSON.stringify(syncResults[connector.id]).replace(/[{}"]/g, '').replace('success:true,', '')}`
                        : `✗ ${syncResults[connector.id].error}`}
                    </div>
                  )}
                </div>

                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => handleTest(connector.id)}
                    disabled={!!working[connector.id]}
                    className="text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded transition-colors disabled:opacity-50"
                  >
                    {working[connector.id] === 'testing' ? 'Testing...' : 'Test'}
                  </button>
                  <button
                    onClick={() => handleSync(connector.id)}
                    disabled={!!working[connector.id]}
                    className="text-xs bg-blue-900/50 hover:bg-blue-800 text-blue-300 px-3 py-1.5 rounded transition-colors disabled:opacity-50"
                  >
                    {working[connector.id] === 'syncing' ? 'Syncing...' : 'Sync'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <AddConnectorModal
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); fetchConnectors(); }}
        />
      )}
    </div>
  );
}

function AddConnectorModal({ onClose, onSaved }) {
  const [form, setForm] = useState({
    type: 'TACTICAL_RMM',
    label: '',
    baseUrl: '',
    tenantId: '',
    credentials: '{}',
  });
  const [tenants, setTenants] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/tenants').then(res => setTenants(res.data)).catch(console.error);
  }, []);

  const handleSubmit = async () => {
    setSaving(true);
    setError('');
    try {
      let credentials;
      try {
        credentials = JSON.parse(form.credentials);
      } catch {
        setError('Credentials must be valid JSON');
        setSaving(false);
        return;
      }
      await api.post('/connectors', {
        type: form.type,
        label: form.label,
        baseUrl: form.baseUrl || null,
        tenantId: form.tenantId || null,
        credentials,
      });
      onSaved();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save connector');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-lg">
        <h3 className="text-lg font-semibold text-white mb-4">Add Connector</h3>

        {error && (
          <div className="bg-red-900/40 border border-red-700 text-red-300 text-sm px-4 py-2 rounded mb-4">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Type</label>
            <select
              value={form.type}
              onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
            >
              {CONNECTOR_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Label</label>
            <input
              value={form.label}
              onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
              placeholder="My TacticalRMM"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Tenant</label>
            <select
              value={form.tenantId}
              onChange={e => setForm(f => ({ ...f, tenantId: e.target.value }))}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
            >
              <option value="">— Select Tenant —</option>
              {tenants.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Base URL (optional)</label>
            <input
              value={form.baseUrl}
              onChange={e => setForm(f => ({ ...f, baseUrl: e.target.value }))}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
              placeholder="https://api.example.com"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Credentials (JSON)</label>
            <textarea
              value={form.credentials}
              onChange={e => setForm(f => ({ ...f, credentials: e.target.value }))}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 font-mono text-sm"
              rows={5}
              placeholder='{"apiKey": "..."}'
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onClose}
            className="text-sm text-gray-400 hover:text-white px-4 py-2 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm px-4 py-2 rounded-lg transition-colors"
          >
            {saving ? 'Saving...' : 'Save Connector'}
          </button>
        </div>
      </div>
    </div>
  );
}
