import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';

const CONNECTOR_TYPES = [
  'TACTICAL_RMM', 'UNTANGLE_ETM', 'WEBROOT_MSP',
  'AZURE_BACKUP', 'VEEAM', 'MICROSOFT_365',
  'CONNECTWISE_MANAGE', 'AUTOTASK', 'CROWDSTRIKE',
  'SENTINELONE', 'DATTO', 'ACRONIS', 'ITFLOW',
];

export default function MSPBillingProfile() {
  const { mspId } = useParams();
  const navigate = useNavigate();
  const [msp, setMsp] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    billingContactName: '',
    billingContactEmail: '',
    billingAddress: '',
    billingCity: '',
    billingState: '',
    billingZip: '',
    billingCycle: 'MONTHLY',
    paymentTerms: 'NET30',
    customPricePerTenant: '',
    platformFeeOverride: '',
    notes: '',
    qbCustomerId: '',
    taxable: false,
    taxRate: '',
    hasRMM: false,
    rmmMonthlyFee: '50.00',
    rmmPerAgentFee: '2.00',
    hasPSA: false,
    psaMonthlyFee: '30.00',
    perConnectorFee: '10.00',
    billableConnectors: [],
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [mspRes, profileRes] = await Promise.all([
          api.get(`/msps/${mspId}`),
          api.get(`/billing/profile/${mspId}`).catch(() => ({ data: null })),
        ]);
        setMsp(mspRes.data);
        if (profileRes.data) {
          const p = profileRes.data;
          const sub = p.subscription;
          setProfile(p);
          setForm({
            billingContactName: p.billingContactName || '',
            billingContactEmail: p.billingContactEmail || '',
            billingAddress: p.billingAddress || '',
            billingCity: p.billingCity || '',
            billingState: p.billingState || '',
            billingZip: p.billingZip || '',
            billingCycle: p.billingCycle || 'MONTHLY',
            paymentTerms: p.paymentTerms || 'NET30',
            customPricePerTenant: p.customPricePerTenant || '',
            platformFeeOverride: p.platformFeeOverride || '',
            notes: p.notes || '',
            qbCustomerId: p.qbCustomerId || '',
	    taxable: p.taxable || false,
            taxRate: p.taxRate || '',
	    hasRMM: sub?.hasRMM || false,
            rmmMonthlyFee: sub?.rmmMonthlyFee || '50.00',
            rmmPerAgentFee: sub?.rmmPerAgentFee || '2.00',
            hasPSA: sub?.hasPSA || false,
            psaMonthlyFee: sub?.psaMonthlyFee || '30.00',
            perConnectorFee: sub?.perConnectorFee || '10.00',
            billableConnectors: sub?.billableConnectors || [],
          });
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [mspId]);

  const handleSubmit = async () => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.put(`/billing/profile/${mspId}`, {
        ...form,
        customPricePerTenant: form.customPricePerTenant ? parseFloat(form.customPricePerTenant) : null,
        platformFeeOverride: form.platformFeeOverride ? parseFloat(form.platformFeeOverride) : null,
        rmmMonthlyFee: parseFloat(form.rmmMonthlyFee),
        rmmPerAgentFee: parseFloat(form.rmmPerAgentFee),
        psaMonthlyFee: parseFloat(form.psaMonthlyFee),
        perConnectorFee: parseFloat(form.perConnectorFee),
	taxRate: form.taxRate ? parseFloat(form.taxRate) : null,
      });
      setSuccess('Billing profile saved successfully');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save billing profile');
    } finally {
      setSaving(false);
    }
  };

  const toggleConnector = (type) => {
    setForm(f => ({
      ...f,
      billableConnectors: f.billableConnectors.includes(type)
        ? f.billableConnectors.filter(c => c !== type)
        : [...f.billableConnectors, type],
    }));
  };

  if (loading) return <div className="p-6 text-gray-400">Loading...</div>;

  return (
    <div className="p-6 max-w-3xl">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/billing')} className="text-gray-500 hover:text-white transition-colors">←</button>
        <div>
          <h2 className="text-xl font-semibold text-white">Billing Profile — {msp?.name}</h2>
          <p className="text-gray-500 text-sm mt-0.5">Configure billing contact and subscription for this MSP</p>
        </div>
      </div>

      {error && <div className="bg-red-900/40 border border-red-700 text-red-300 text-sm px-4 py-3 rounded-lg mb-4">{error}</div>}
      {success && <div className="bg-green-900/40 border border-green-700 text-green-300 text-sm px-4 py-3 rounded-lg mb-4">{success}</div>}

      <div className="space-y-6">

        {/* Billing Contact */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="font-semibold text-white mb-4">Billing Contact</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Contact Name</label>
              <input value={form.billingContactName} onChange={e => setForm(f => ({ ...f, billingContactName: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Billing Email</label>
              <input type="email" value={form.billingContactEmail} onChange={e => setForm(f => ({ ...f, billingContactEmail: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm text-gray-400 mb-1">Address</label>
              <input value={form.billingAddress} onChange={e => setForm(f => ({ ...f, billingAddress: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">City</label>
              <input value={form.billingCity} onChange={e => setForm(f => ({ ...f, billingCity: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">State</label>
                <input value={form.billingState} onChange={e => setForm(f => ({ ...f, billingState: e.target.value }))}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">ZIP</label>
                <input value={form.billingZip} onChange={e => setForm(f => ({ ...f, billingZip: e.target.value }))}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm" />
              </div>
            </div>
          </div>
        </div>

        {/* Billing Terms */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="font-semibold text-white mb-4">Billing Terms</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Billing Cycle</label>
              <select value={form.billingCycle} onChange={e => setForm(f => ({ ...f, billingCycle: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm">
                <option value="MONTHLY">Monthly</option>
                <option value="QUARTERLY">Quarterly</option>
                <option value="ANNUAL">Annual</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Payment Terms</label>
              <select value={form.paymentTerms} onChange={e => setForm(f => ({ ...f, paymentTerms: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm">
                <option value="NET15">Net 15</option>
                <option value="NET30">Net 30</option>
                <option value="NET45">Net 45</option>
                <option value="DUE_ON_RECEIPT">Due on Receipt</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Custom Price/Tenant (blank = tier pricing)</label>
              <input type="number" step="0.01" value={form.customPricePerTenant}
                onChange={e => setForm(f => ({ ...f, customPricePerTenant: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm"
                placeholder="Use tier pricing" />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">QB Customer ID</label>
              <input value={form.qbCustomerId} onChange={e => setForm(f => ({ ...f, qbCustomerId: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm"
                placeholder="For future QB Online integration" />
            </div>
	    <div className="col-span-2">
              <div className="flex items-center gap-3 mb-2">
                <input type="checkbox" id="taxable" checked={form.taxable}
                  onChange={e => setForm(f => ({ ...f, taxable: e.target.checked }))} className="w-4 h-4" />
                <label htmlFor="taxable" className="text-sm text-gray-400">Taxable</label>
              </div>
              {form.taxable && (
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Tax Rate (e.g. 0.0600 for 6%)</label>
                  <input type="number" step="0.0001" value={form.taxRate}
                    onChange={e => setForm(f => ({ ...f, taxRate: e.target.value }))}
                    className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm"
                    placeholder="0.0600" />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Subscription Add-ons */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="font-semibold text-white mb-4">Subscription Add-ons</h3>
          <div className="space-y-4">

            {/* RMM */}
            <div className="bg-gray-800 rounded-xl p-4">
              <div className="flex items-center gap-3 mb-3">
                <input type="checkbox" id="hasRMM" checked={form.hasRMM}
                  onChange={e => setForm(f => ({ ...f, hasRMM: e.target.checked }))} className="w-4 h-4" />
                <label htmlFor="hasRMM" className="text-white font-medium text-sm">Hosted RMM (TacticalRMM)</label>
              </div>
              {form.hasRMM && (
                <div className="grid grid-cols-2 gap-4 mt-2">
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Monthly Base Fee ($)</label>
                    <input type="number" step="0.01" value={form.rmmMonthlyFee}
                      onChange={e => setForm(f => ({ ...f, rmmMonthlyFee: e.target.value }))}
                      className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Per Agent Fee ($)</label>
                    <input type="number" step="0.01" value={form.rmmPerAgentFee}
                      onChange={e => setForm(f => ({ ...f, rmmPerAgentFee: e.target.value }))}
                      className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 text-sm" />
                  </div>
                </div>
              )}
            </div>

            {/* PSA */}
            <div className="bg-gray-800 rounded-xl p-4">
              <div className="flex items-center gap-3 mb-3">
                <input type="checkbox" id="hasPSA" checked={form.hasPSA}
                  onChange={e => setForm(f => ({ ...f, hasPSA: e.target.checked }))} className="w-4 h-4" />
                <label htmlFor="hasPSA" className="text-white font-medium text-sm">Hosted PSA (ITFlow)</label>
              </div>
              {form.hasPSA && (
                <div className="mt-2">
                  <label className="block text-xs text-gray-400 mb-1">Monthly Fee ($)</label>
                  <input type="number" step="0.01" value={form.psaMonthlyFee}
                    onChange={e => setForm(f => ({ ...f, psaMonthlyFee: e.target.value }))}
                    className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 text-sm" />
                </div>
              )}
            </div>

            {/* Connectors */}
            <div className="bg-gray-800 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-white font-medium text-sm">Billable Connectors</p>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-400">Per connector/month ($)</label>
                  <input type="number" step="0.01" value={form.perConnectorFee}
                    onChange={e => setForm(f => ({ ...f, perConnectorFee: e.target.value }))}
                    className="w-20 bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-1.5 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {CONNECTOR_TYPES.map(type => (
                  <label key={type} className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.billableConnectors.includes(type)}
                      onChange={() => toggleConnector(type)} className="w-3.5 h-3.5" />
                    <span className="text-xs text-gray-400">{type.replace(/_/g, ' ')}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="font-semibold text-white mb-4">Notes</h3>
          <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
            rows={3} className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm"
            placeholder="Contract notes, special terms, etc." />
        </div>

        <div className="flex justify-end gap-3">
          <button onClick={() => navigate('/billing')} className="text-sm text-gray-400 hover:text-white px-4 py-2 transition-colors">
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={saving}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm px-6 py-2 rounded-lg transition-colors">
            {saving ? 'Saving...' : 'Save Billing Profile'}
          </button>
        </div>
      </div>
    </div>
  );
}
