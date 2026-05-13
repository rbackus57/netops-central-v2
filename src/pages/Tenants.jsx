import { useEffect, useState } from 'react';
import api from '../api';

export default function Tenants() {
  const [tenants, setTenants] = useState([]);
  const [msps, setMsps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editTenant, setEditTenant] = useState(null);

  const fetchData = async () => {
    try {
      const [tenantsRes, mspsRes] = await Promise.all([
        api.get('/tenants'),
        api.get('/msps'),
      ]);
      setTenants(tenantsRes.data);
      setMsps(mspsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-white">Tenants</h2>
        <button
          onClick={() => { setEditTenant(null); setShowForm(true); }}
          className="bg-blue-600 hover:bg-blue-500 text-white text-sm px-4 py-2 rounded-lg transition-colors"
        >
          + Add Tenant
        </button>
      </div>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Name</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">MSP</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Slug</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Email</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Agents</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Alerts</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tenants.map(tenant => (
                <tr key={tenant.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="px-5 py-3 text-white font-medium">{tenant.name}</td>
                  <td className="px-5 py-3 text-gray-400">{tenant.msp?.name || '—'}</td>
                  <td className="px-5 py-3 text-gray-400">{tenant.slug}</td>
                  <td className="px-5 py-3 text-gray-400">{tenant.email || '—'}</td>
                  <td className="px-5 py-3 text-gray-400">{tenant._count?.agents ?? '—'}</td>
                  <td className="px-5 py-3 text-gray-400">{tenant._count?.alerts ?? '—'}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded ${tenant.isActive ? 'bg-green-900 text-green-300' : 'bg-gray-800 text-gray-500'}`}>
                      {tenant.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <button
                      onClick={() => { setEditTenant(tenant); setShowForm(true); }}
                      className="text-xs text-gray-400 hover:text-white transition-colors"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <TenantModal
          tenant={editTenant}
          msps={msps}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); fetchData(); }}
        />
      )}
    </div>
  );
}

function TenantModal({ tenant, msps, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: tenant?.name || '',
    slug: tenant?.slug || '',
    mspId: tenant?.mspId || '',
    email: tenant?.email || '',
    phone: tenant?.phone || '',
    address: tenant?.address || '',
    isActive: tenant?.isActive ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setSaving(true);
    setError('');
    try {
      if (tenant) {
        await api.patch(`/tenants/${tenant.id}`, form);
      } else {
        await api.post('/tenants', form);
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save tenant');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-md max-h-screen overflow-y-auto">
        <h3 className="text-lg font-semibold text-white mb-4">{tenant ? 'Edit Tenant' : 'Add Tenant'}</h3>

        {error && (
          <div className="bg-red-900/40 border border-red-700 text-red-300 text-sm px-4 py-2 rounded mb-4">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">MSP</label>
            <select
              value={form.mspId}
              onChange={e => setForm(f => ({ ...f, mspId: e.target.value }))}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
            >
              <option value="">— Select MSP —</option>
              {msps.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Name</label>
            <input
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
              placeholder="Client Company Name"
            />
          </div>
          {!tenant && (
            <div>
              <label className="block text-sm text-gray-400 mb-1">Slug</label>
              <input
                value={form.slug}
                onChange={e => setForm(f => ({ ...f, slug: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
                placeholder="client-company"
              />
            </div>
          )}
          <div>
            <label className="block text-sm text-gray-400 mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
              placeholder="contact@client.com"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Phone</label>
            <input
              value={form.phone}
              onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
              placeholder="555-555-5555"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Address</label>
            <input
              value={form.address}
              onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
              placeholder="123 Main St"
            />
          </div>
          {tenant && (
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="isActive"
                checked={form.isActive}
                onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))}
                className="w-4 h-4"
              />
              <label htmlFor="isActive" className="text-sm text-gray-400">Active</label>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="text-sm text-gray-400 hover:text-white px-4 py-2 transition-colors">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm px-4 py-2 rounded-lg transition-colors"
          >
            {saving ? 'Saving...' : tenant ? 'Save Changes' : 'Create Tenant'}
          </button>
        </div>
      </div>
    </div>
  );
}
