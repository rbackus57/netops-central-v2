import { useEffect, useState } from 'react';
import api from '../api';
import { useNavigate } from 'react-router-dom';

export default function MSPs() {
  const [msps, setMsps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editMsp, setEditMsp] = useState(null);
  const navigate = useNavigate();

  const fetchMsps = async () => {
    try {
      const res = await api.get('/msps');
      setMsps(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMsps(); }, []);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-white">MSPs</h2>
        <button
          onClick={() => { setEditMsp(null); setShowForm(true); }}
          className="bg-blue-600 hover:bg-blue-500 text-white text-sm px-4 py-2 rounded-lg transition-colors"
        >
          + Add MSP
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
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Slug</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Email</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Tenants</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Users</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {msps.map(msp => (
                <tr key={msp.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="px-5 py-3 text-white font-medium">{msp.name}</td>
                  <td className="px-5 py-3 text-gray-400">{msp.slug}</td>
                  <td className="px-5 py-3 text-gray-400">{msp.email}</td>
                  <td className="px-5 py-3 text-gray-400">{msp._count?.tenants ?? '—'}</td>
                  <td className="px-5 py-3 text-gray-400">{msp._count?.users ?? '—'}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded ${msp.isActive ? 'bg-green-900 text-green-300' : 'bg-gray-800 text-gray-500'}`}>
                      {msp.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
		  <td className="px-5 py-3">
                    <div className="flex gap-3">
                      <button
                        onClick={() => { setEditMsp(msp); setShowForm(true); }}
                        className="text-xs text-gray-400 hover:text-white transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => navigate(`/billing/profile/${msp.id}`)}
                        className="text-xs text-blue-400 hover:text-blue-200 transition-colors"
                      >
                        Billing
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <MSPModal
          msp={editMsp}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); fetchMsps(); }}
        />
      )}
    </div>
  );
}

function MSPModal({ msp, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: msp?.name || '',
    slug: msp?.slug || '',
    email: msp?.email || '',
    phone: msp?.phone || '',
    isActive: msp?.isActive ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setSaving(true);
    setError('');
    try {
      if (msp) {
        await api.patch(`/msps/${msp.id}`, form);
      } else {
        await api.post('/msps', form);
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save MSP');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-md">
        <h3 className="text-lg font-semibold text-white mb-4">{msp ? 'Edit MSP' : 'Add MSP'}</h3>

        {error && (
          <div className="bg-red-900/40 border border-red-700 text-red-300 text-sm px-4 py-2 rounded mb-4">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Name</label>
            <input
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
              placeholder="Acme MSP"
            />
          </div>
          {!msp && (
            <div>
              <label className="block text-sm text-gray-400 mb-1">Slug</label>
              <input
                value={form.slug}
                onChange={e => setForm(f => ({ ...f, slug: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
                placeholder="acme-msp"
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
              placeholder="admin@acmemsp.com"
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
          {msp && (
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
            {saving ? 'Saving...' : msp ? 'Save Changes' : 'Create MSP'}
          </button>
        </div>
      </div>
    </div>
  );
}
