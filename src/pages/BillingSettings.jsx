import { useEffect, useState } from 'react';
import api from '../api';

export default function BillingSettings() {
  const [tiers, setTiers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editTier, setEditTier] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchTiers = async () => {
    try {
      const res = await api.get('/billing/tiers');
      setTiers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTiers(); }, []);

  const handleDelete = async (id) => {
    if (!confirm('Delete this tier?')) return;
    try {
      await api.delete(`/billing/tiers/${id}`);
      fetchTiers();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Billing Settings</h2>
          <p className="text-gray-500 text-sm mt-1">Configure pricing tiers and add-on fees</p>
        </div>
        <button
          onClick={() => { setEditTier(null); setShowForm(true); }}
          className="bg-blue-600 hover:bg-blue-500 text-white text-sm px-4 py-2 rounded-lg transition-colors"
        >
          + Add Tier
        </button>
      </div>

      {/* Tiers Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-gray-800">
          <h3 className="font-semibold text-white">Volume Pricing Tiers</h3>
          <p className="text-gray-500 text-xs mt-1">Price per tenant per month based on total tenant count</p>
        </div>
        {loading ? (
          <div className="p-5 text-gray-400">Loading...</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Tier Name</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Min Tenants</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Max Tenants</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Price/Tenant/Month</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tiers.map(tier => (
                <tr key={tier.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="px-5 py-3 text-white font-medium">{tier.name}</td>
                  <td className="px-5 py-3 text-gray-400">{tier.minTenants}</td>
                  <td className="px-5 py-3 text-gray-400">{tier.maxTenants ?? '∞'}</td>
                  <td className="px-5 py-3 text-green-400 font-semibold">${parseFloat(tier.pricePerTenant).toFixed(2)}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded ${tier.isActive ? 'bg-green-900 text-green-300' : 'bg-gray-800 text-gray-500'}`}>
                      {tier.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex gap-3">
                      <button
                        onClick={() => { setEditTier(tier); setShowForm(true); }}
                        className="text-xs text-gray-400 hover:text-white transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(tier.id)}
                        className="text-xs text-red-500 hover:text-red-300 transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Default Add-on Pricing Info */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <h3 className="font-semibold text-white mb-4">Default Add-on Pricing</h3>
        <p className="text-gray-500 text-xs mb-4">These are the default rates. Each MSP subscription can override these values.</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-800 rounded-xl p-4">
            <p className="text-gray-400 text-sm">Hosted RMM</p>
            <p className="text-white font-semibold mt-1">$50.00/month base</p>
            <p className="text-gray-500 text-xs mt-0.5">+ $2.00 per agent</p>
          </div>
          <div className="bg-gray-800 rounded-xl p-4">
            <p className="text-gray-400 text-sm">Hosted PSA</p>
            <p className="text-white font-semibold mt-1">$30.00/month flat</p>
            <p className="text-gray-500 text-xs mt-0.5">Per MSP instance</p>
          </div>
          <div className="bg-gray-800 rounded-xl p-4">
            <p className="text-gray-400 text-sm">Managed Connectors</p>
            <p className="text-white font-semibold mt-1">$10.00/connector/month</p>
            <p className="text-gray-500 text-xs mt-0.5">Per billable connector</p>
          </div>
        </div>
      </div>

      {showForm && (
        <TierModal
          tier={editTier}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); fetchTiers(); }}
        />
      )}
    </div>
  );
}

function TierModal({ tier, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: tier?.name || '',
    minTenants: tier?.minTenants || '',
    maxTenants: tier?.maxTenants || '',
    pricePerTenant: tier?.pricePerTenant || '',
    sortOrder: tier?.sortOrder || 0,
    isActive: tier?.isActive ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        minTenants: parseInt(form.minTenants),
        maxTenants: form.maxTenants ? parseInt(form.maxTenants) : null,
        pricePerTenant: parseFloat(form.pricePerTenant),
        sortOrder: parseInt(form.sortOrder),
      };
      if (tier) {
        await api.patch(`/billing/tiers/${tier.id}`, payload);
      } else {
        await api.post('/billing/tiers', payload);
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save tier');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-md">
        <h3 className="text-lg font-semibold text-white mb-4">{tier ? 'Edit Tier' : 'Add Tier'}</h3>
        {error && <div className="bg-red-900/40 border border-red-700 text-red-300 text-sm px-4 py-2 rounded mb-4">{error}</div>}
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Tier Name</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
              placeholder="Starter" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Min Tenants</label>
              <input type="number" value={form.minTenants} onChange={e => setForm(f => ({ ...f, minTenants: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5" />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Max Tenants (blank = ∞)</label>
              <input type="number" value={form.maxTenants} onChange={e => setForm(f => ({ ...f, maxTenants: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Price/Tenant/Month ($)</label>
              <input type="number" step="0.01" value={form.pricePerTenant} onChange={e => setForm(f => ({ ...f, pricePerTenant: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5" />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Sort Order</label>
              <input type="number" value={form.sortOrder} onChange={e => setForm(f => ({ ...f, sortOrder: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5" />
            </div>
          </div>
          {tier && (
            <div className="flex items-center gap-3">
              <input type="checkbox" id="isActive" checked={form.isActive}
                onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))} className="w-4 h-4" />
              <label htmlFor="isActive" className="text-sm text-gray-400">Active</label>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="text-sm text-gray-400 hover:text-white px-4 py-2 transition-colors">Cancel</button>
          <button onClick={handleSubmit} disabled={saving}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm px-4 py-2 rounded-lg transition-colors">
            {saving ? 'Saving...' : tier ? 'Save Changes' : 'Create Tier'}
          </button>
        </div>
      </div>
    </div>
  );
}
