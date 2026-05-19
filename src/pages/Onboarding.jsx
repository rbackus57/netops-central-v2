import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

const STEPS = [
  { id: 1, label: 'MSP Setup' },
  { id: 2, label: 'Tenant Setup' },
  { id: 3, label: 'Billing Setup' },
  { id: 4, label: 'Connectors' },
  { id: 5, label: 'Initial Sync' },
  { id: 6, label: 'Summary' },
];

const ACTIVE_CONNECTORS = ['TACTICAL_RMM', 'UNTANGLE_ETM', 'WEBROOT_MSP', 'AZURE_BACKUP', 'ITFLOW'];
const PLANNED_CONNECTORS = ['VEEAM', 'MICROSOFT_365', 'CONNECTWISE_MANAGE', 'AUTOTASK', 'CROWDSTRIKE', 'SENTINELONE', 'DATTO', 'ACRONIS'];

const CONNECTOR_LABELS = {
  TACTICAL_RMM: 'TacticalRMM',
  UNTANGLE_ETM: 'Untangle ETM',
  WEBROOT_MSP: 'Webroot MSP',
  AZURE_BACKUP: 'Azure Backup',
  ITFLOW: 'ITFlow PSA',
  VEEAM: 'Veeam',
  MICROSOFT_365: 'Microsoft 365',
  CONNECTWISE_MANAGE: 'ConnectWise Manage',
  AUTOTASK: 'Autotask',
  CROWDSTRIKE: 'CrowdStrike',
  SENTINELONE: 'SentinelOne',
  DATTO: 'Datto',
  ACRONIS: 'Acronis',
};

const CONNECTOR_CREDENTIAL_FIELDS = {
  TACTICAL_RMM: [
    { key: 'apiKey', label: 'API Key', type: 'password' },
  ],
  UNTANGLE_ETM: [
    { key: 'username', label: 'Username', type: 'text' },
    { key: 'password', label: 'Password', type: 'password' },
  ],
  WEBROOT_MSP: [
    { key: 'clientId', label: 'Client ID', type: 'text' },
    { key: 'clientSecret', label: 'Client Secret', type: 'password' },
    { key: 'username', label: 'Username', type: 'text' },
    { key: 'password', label: 'Password', type: 'password' },
    { key: 'siteId', label: 'Site ID', type: 'text' },
  ],
  AZURE_BACKUP: [
    { key: 'azureTenantId', label: 'Azure Tenant ID', type: 'text' },
    { key: 'clientId', label: 'Client ID', type: 'text' },
    { key: 'clientSecret', label: 'Client Secret', type: 'password' },
    { key: 'subscriptionId', label: 'Subscription ID', type: 'text' },
    { key: 'resourceGroup', label: 'Resource Group', type: 'text' },
    { key: 'vaultName', label: 'Vault Name', type: 'text' },
  ],
  ITFLOW: [
    { key: 'apiKey', label: 'API Key', type: 'password' },
  ],
};

function StepIndicator({ currentStep }) {
  return (
    <div className="flex items-center justify-center mb-8">
      {STEPS.map((step, i) => (
        <div key={step.id} className="flex items-center">
          <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition-colors ${
            step.id < currentStep ? 'bg-green-600 text-white' :
            step.id === currentStep ? 'bg-blue-600 text-white' :
            'bg-gray-800 text-gray-500'
          }`}>
            {step.id < currentStep ? '✓' : step.id}
          </div>
          <div className="hidden md:block ml-2 mr-4">
            <p className={`text-xs font-medium ${step.id === currentStep ? 'text-white' : 'text-gray-500'}`}>
              {step.label}
            </p>
          </div>
          {i < STEPS.length - 1 && (
            <div className={`w-8 h-0.5 mr-4 ${step.id < currentStep ? 'bg-green-600' : 'bg-gray-800'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');

  // Step 1 state
  const [mspMode, setMspMode] = useState('new'); // 'new' or 'existing'
  const [existingMsps, setExistingMsps] = useState([]);
  const [selectedMspId, setSelectedMspId] = useState('');
  const [mspForm, setMspForm] = useState({ name: '', slug: '', email: '', phone: '' });
  const [createdMsp, setCreatedMsp] = useState(null);

  // Step 2 state
  const [tenantForm, setTenantForm] = useState({ name: '', slug: '', email: '', phone: '', address: '' });
  const [createdTenant, setCreatedTenant] = useState(null);

  // Step 3 state
  const [billingForm, setBillingForm] = useState({
    billingContactName: '', billingContactEmail: '',
    billingCycle: 'MONTHLY', paymentTerms: 'NET30',
    hasRMM: false, rmmMonthlyFee: '50.00', rmmPerAgentFee: '2.00',
    hasPSA: false, psaMonthlyFee: '30.00',
    perConnectorFee: '10.00', billableConnectors: [],
    taxable: false, taxRate: '',
  });
  const [tiers, setTiers] = useState([]);
  const [estimatedCost, setEstimatedCost] = useState(0);

  // Step 4 state
  const [selectedConnectors, setSelectedConnectors] = useState([]);
  const [connectorForms, setConnectorForms] = useState({});
  const [connectorBaseUrls, setConnectorBaseUrls] = useState({});
  const [testResults, setTestResults] = useState({});
  const [testing, setTesting] = useState({});
  const [createdConnectors, setCreatedConnectors] = useState([]);

  // Step 5 state
  const [syncResults, setSyncResults] = useState({});
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    api.get('/msps').then(r => setExistingMsps(r.data)).catch(console.error);
    api.get('/billing/tiers').then(r => setTiers(r.data)).catch(console.error);
  }, []);

  // Calculate estimated cost
  useEffect(() => {
    const tenantCount = 1;
    let tier = tiers[tiers.length - 1];
    for (const t of tiers) {
      if (tenantCount >= t.minTenants && (t.maxTenants === null || tenantCount <= t.maxTenants)) {
        tier = t;
        break;
      }
    }
    if (!tier) return;
    let cost = parseFloat(tier.pricePerTenant) * tenantCount;
    if (billingForm.hasRMM) cost += parseFloat(billingForm.rmmMonthlyFee || 0);
    if (billingForm.hasPSA) cost += parseFloat(billingForm.psaMonthlyFee || 0);
    cost += billingForm.billableConnectors.length * parseFloat(billingForm.perConnectorFee || 0);
    if (billingForm.taxable && billingForm.taxRate) cost += cost * parseFloat(billingForm.taxRate);
    setEstimatedCost(cost);
  }, [billingForm, tiers]);

  // Auto-generate slug
  const generateSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const handleMspNameChange = (name) => {
    setMspForm(f => ({ ...f, name, slug: generateSlug(name) }));
  };

  const handleTenantNameChange = (name) => {
    setTenantForm(f => ({ ...f, name, slug: generateSlug(name) }));
  };

  // Step navigation
  const handleNext = async () => {
    setError('');
    try {
      if (step === 1) await handleMspStep();
      else if (step === 2) await handleTenantStep();
      else if (step === 3) await handleBillingStep();
      else if (step === 4) await handleConnectorStep();
      else if (step === 5) setStep(6);
      else navigate('/');
    } catch (err) {
      setError(err.message || 'An error occurred');
    }
  };

  const handleMspStep = async () => {
    if (mspMode === 'existing') {
      if (!selectedMspId) throw new Error('Please select an MSP');
      const msp = existingMsps.find(m => m.id === selectedMspId);
      setCreatedMsp(msp);
    } else {
      if (!mspForm.name || !mspForm.slug || !mspForm.email) throw new Error('Name, slug, and email are required');
      const res = await api.post('/msps', mspForm);
      setCreatedMsp(res.data);
    }
    setStep(2);
  };

  const handleTenantStep = async () => {
    if (!tenantForm.name || !tenantForm.slug) throw new Error('Name and slug are required');
    const res = await api.post('/tenants', { ...tenantForm, mspId: createdMsp.id });
    setCreatedTenant(res.data);
    setStep(3);
  };

  const handleBillingStep = async () => {
    const mspId = createdMsp.id;
    await api.put(`/billing/profile/${mspId}`, {
      ...billingForm,
      taxRate: billingForm.taxRate ? parseFloat(billingForm.taxRate) : null,
      rmmMonthlyFee: parseFloat(billingForm.rmmMonthlyFee),
      rmmPerAgentFee: parseFloat(billingForm.rmmPerAgentFee),
      psaMonthlyFee: parseFloat(billingForm.psaMonthlyFee),
      perConnectorFee: parseFloat(billingForm.perConnectorFee),
    });
    setStep(4);
  };

  const handleConnectorStep = async () => {
    const created = [];
    for (const type of selectedConnectors) {
      if (!testResults[type]?.success) continue;
      const res = await api.post('/connectors', {
        tenantId: createdTenant.id,
        type,
        label: `${createdMsp.name} ${CONNECTOR_LABELS[type]}`,
        baseUrl: connectorBaseUrls[type] || null,
        credentials: connectorForms[type] || {},
      });
      created.push(res.data);
    }
    setCreatedConnectors(created);
    setStep(5);
    // Auto-start sync
    handleSync(created);
  };

  const handleTestConnector = async (type) => {
    setTesting(t => ({ ...t, [type]: true }));
    try {
      // Create temp connector to test
      const res = await api.post('/connectors', {
        tenantId: createdTenant?.id || null,
        type,
        label: `[TEST] ${CONNECTOR_LABELS[type]}`,
        baseUrl: connectorBaseUrls[type] || null,
        credentials: connectorForms[type] || {},
      });
      const connId = res.data.id;
      const testRes = await api.post(`/connectors/${connId}/test`);
      setTestResults(r => ({ ...r, [type]: testRes.data }));
      // Clean up temp connector if failed
      if (!testRes.data.success) {
        await api.patch(`/connectors/${connId}`, { isActive: false });
      }
    } catch (err) {
      setTestResults(r => ({ ...r, [type]: { success: false, error: err.message } }));
    } finally {
      setTesting(t => ({ ...t, [type]: false }));
    }
  };

  const handleSync = async (connectors) => {
    setSyncing(true);
    const results = {};
    for (const connector of connectors) {
      try {
        const res = await api.post(`/connectors/${connector.id}/sync`);
        results[connector.type] = res.data;
      } catch (err) {
        results[connector.type] = { success: false, error: err.message };
      }
    }
    setSyncResults(results);
    setSyncing(false);
  };

  const toggleBillableConnector = (type) => {
    setBillingForm(f => ({
      ...f,
      billableConnectors: f.billableConnectors.includes(type)
        ? f.billableConnectors.filter(c => c !== type)
        : [...f.billableConnectors, type],
    }));
  };

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-white">Onboarding Wizard</h2>
        <p className="text-gray-500 text-sm mt-1">Set up a new MSP client step by step</p>
      </div>

      <StepIndicator currentStep={step} />

      {error && (
        <div className="bg-red-900/40 border border-red-700 text-red-300 text-sm px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {/* ─── STEP 1: MSP SETUP ─── */}
      {step === 1 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h3 className="font-semibold text-white mb-4">MSP Setup</h3>
          <div className="flex gap-3 mb-6">
            <button
              onClick={() => setMspMode('new')}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors ${mspMode === 'new' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'}`}
            >
              New MSP
            </button>
            <button
              onClick={() => setMspMode('existing')}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors ${mspMode === 'existing' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'}`}
            >
              Existing MSP
            </button>
          </div>

          {mspMode === 'existing' ? (
            <div>
              <label className="block text-sm text-gray-400 mb-1">Select MSP</label>
              <select value={selectedMspId} onChange={e => setSelectedMspId(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5">
                <option value="">— Select MSP —</option>
                {existingMsps.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">MSP Name</label>
                <input value={mspForm.name} onChange={e => handleMspNameChange(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
                  placeholder="Acme Managed Services" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Slug</label>
                <input value={mspForm.slug} onChange={e => setMspForm(f => ({ ...f, slug: e.target.value }))}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
                  placeholder="acme-managed-services" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Email</label>
                <input type="email" value={mspForm.email} onChange={e => setMspForm(f => ({ ...f, email: e.target.value }))}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
                  placeholder="admin@acmemsp.com" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Phone</label>
                <input value={mspForm.phone} onChange={e => setMspForm(f => ({ ...f, phone: e.target.value }))}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
                  placeholder="555-555-5555" />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── STEP 2: TENANT SETUP ─── */}
      {step === 2 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h3 className="font-semibold text-white mb-1">Tenant Setup</h3>
          <p className="text-gray-500 text-sm mb-4">Adding tenant under <span className="text-blue-400">{createdMsp?.name}</span></p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Tenant Name</label>
              <input value={tenantForm.name} onChange={e => handleTenantNameChange(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
                placeholder="Client Company Name" />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Slug</label>
              <input value={tenantForm.slug} onChange={e => setTenantForm(f => ({ ...f, slug: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5" />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Email</label>
              <input type="email" value={tenantForm.email} onChange={e => setTenantForm(f => ({ ...f, email: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
                placeholder="contact@client.com" />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Phone</label>
              <input value={tenantForm.phone} onChange={e => setTenantForm(f => ({ ...f, phone: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
                placeholder="555-555-5555" />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Address</label>
              <input value={tenantForm.address} onChange={e => setTenantForm(f => ({ ...f, address: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5"
                placeholder="123 Main St" />
            </div>
          </div>
        </div>
      )}

      {/* ─── STEP 3: BILLING SETUP ─── */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <h3 className="font-semibold text-white mb-4">Billing Setup</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Billing Contact Name</label>
                <input value={billingForm.billingContactName}
                  onChange={e => setBillingForm(f => ({ ...f, billingContactName: e.target.value }))}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Billing Email</label>
                <input type="email" value={billingForm.billingContactEmail}
                  onChange={e => setBillingForm(f => ({ ...f, billingContactEmail: e.target.value }))}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Billing Cycle</label>
                <select value={billingForm.billingCycle}
                  onChange={e => setBillingForm(f => ({ ...f, billingCycle: e.target.value }))}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm">
                  <option value="MONTHLY">Monthly</option>
                  <option value="QUARTERLY">Quarterly</option>
                  <option value="ANNUAL">Annual</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Payment Terms</label>
                <select value={billingForm.paymentTerms}
                  onChange={e => setBillingForm(f => ({ ...f, paymentTerms: e.target.value }))}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm">
                  <option value="NET15">Net 15</option>
                  <option value="NET30">Net 30</option>
                  <option value="NET45">Net 45</option>
                  <option value="DUE_ON_RECEIPT">Due on Receipt</option>
                </select>
              </div>
              <div className="col-span-2">
                <div className="flex items-center gap-3 mb-2">
                  <input type="checkbox" id="taxable" checked={billingForm.taxable}
                    onChange={e => setBillingForm(f => ({ ...f, taxable: e.target.checked }))} className="w-4 h-4" />
                  <label htmlFor="taxable" className="text-sm text-gray-400">Taxable</label>
                </div>
                {billingForm.taxable && (
                  <input type="number" step="0.0001" value={billingForm.taxRate}
                    onChange={e => setBillingForm(f => ({ ...f, taxRate: e.target.value }))}
                    className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm"
                    placeholder="Tax rate e.g. 0.0600" />
                )}
              </div>
            </div>
          </div>

          {/* Add-ons */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <h3 className="font-semibold text-white mb-4">Add-on Services</h3>
            <div className="space-y-3">
              <label className="flex items-center gap-3 p-3 bg-gray-800 rounded-lg cursor-pointer">
                <input type="checkbox" checked={billingForm.hasRMM}
                  onChange={e => setBillingForm(f => ({ ...f, hasRMM: e.target.checked }))} className="w-4 h-4" />
                <div className="flex-1">
                  <p className="text-white text-sm font-medium">Hosted RMM (TacticalRMM)</p>
                  <p className="text-gray-500 text-xs">${billingForm.rmmMonthlyFee}/month + ${billingForm.rmmPerAgentFee}/agent</p>
                </div>
              </label>
              <label className="flex items-center gap-3 p-3 bg-gray-800 rounded-lg cursor-pointer">
                <input type="checkbox" checked={billingForm.hasPSA}
                  onChange={e => setBillingForm(f => ({ ...f, hasPSA: e.target.checked }))} className="w-4 h-4" />
                <div className="flex-1">
                  <p className="text-white text-sm font-medium">Hosted PSA (ITFlow)</p>
                  <p className="text-gray-500 text-xs">${billingForm.psaMonthlyFee}/month flat</p>
                </div>
              </label>
            </div>
          </div>

          {/* Estimated Cost */}
          <div className="bg-blue-900/30 border border-blue-800 rounded-xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-blue-300 text-sm font-medium">Estimated Monthly Cost</p>
              <p className="text-2xl font-bold text-white">${estimatedCost.toFixed(2)}</p>
            </div>
            <p className="text-blue-400/60 text-xs mt-1">Based on 1 tenant at current tier pricing</p>
          </div>
        </div>
      )}

      {/* ─── STEP 4: CONNECTORS ─── */}
      {step === 4 && (
        <div className="space-y-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <h3 className="font-semibold text-white mb-2">Configure Connectors</h3>
            <p className="text-gray-500 text-sm mb-4">Select connectors to set up for <span className="text-blue-400">{createdTenant?.name}</span></p>

            {/* Active connectors */}
            <div className="space-y-2 mb-6">
              <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-2">Available</p>
              {ACTIVE_CONNECTORS.map(type => (
                <div key={type} className={`border rounded-xl transition-colors ${selectedConnectors.includes(type) ? 'border-blue-600 bg-blue-900/20' : 'border-gray-800 bg-gray-800/50'}`}>
                  <div className="flex items-center gap-3 p-4 cursor-pointer" onClick={() => {
                    setSelectedConnectors(s => s.includes(type) ? s.filter(t => t !== type) : [...s, type]);
                  }}>
                    <input type="checkbox" checked={selectedConnectors.includes(type)}
                      onChange={() => {}} className="w-4 h-4" />
                    <span className="text-white text-sm font-medium">{CONNECTOR_LABELS[type]}</span>
                    {testResults[type] && (
                      <span className={`ml-auto text-xs px-2 py-0.5 rounded ${testResults[type].success ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'}`}>
                        {testResults[type].success ? '✓ Connected' : '✗ Failed'}
                      </span>
                    )}
                  </div>

                  {selectedConnectors.includes(type) && (
                    <div className="px-4 pb-4 border-t border-gray-700/50 pt-3 space-y-3">
                      {['UNTANGLE_ETM', 'WEBROOT_MSP', 'AZURE_BACKUP'].includes(type) && (
                        <div>
                          <label className="block text-xs text-gray-400 mb-1">Base URL</label>
                          <input value={connectorBaseUrls[type] || ''}
                            onChange={e => setConnectorBaseUrls(u => ({ ...u, [type]: e.target.value }))}
                            className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 text-sm"
                            placeholder="https://..." />
                        </div>
                      )}
                      {(CONNECTOR_CREDENTIAL_FIELDS[type] || []).map(field => (
                        <div key={field.key}>
                          <label className="block text-xs text-gray-400 mb-1">{field.label}</label>
                          <input type={field.type}
                            value={connectorForms[type]?.[field.key] || ''}
                            onChange={e => setConnectorForms(f => ({
                              ...f,
                              [type]: { ...(f[type] || {}), [field.key]: e.target.value }
                            }))}
                            className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 text-sm" />
                        </div>
                      ))}
                      <button
                        onClick={() => handleTestConnector(type)}
                        disabled={testing[type]}
                        className="text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 px-3 py-1.5 rounded transition-colors disabled:opacity-50"
                      >
                        {testing[type] ? 'Testing...' : 'Test Connection'}
                      </button>
                      {testResults[type] && !testResults[type].success && (
                        <p className="text-red-400 text-xs">{testResults[type].error}</p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Planned connectors */}
            <div>
              <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-2">Coming Soon</p>
              <div className="grid grid-cols-2 gap-2">
                {PLANNED_CONNECTORS.map(type => (
                  <div key={type} className="flex items-center gap-2 p-3 bg-gray-800/30 border border-gray-800 rounded-lg opacity-50">
                    <span className="text-gray-500 text-sm">{CONNECTOR_LABELS[type]}</span>
                    <span className="ml-auto text-xs bg-gray-700 text-gray-500 px-2 py-0.5 rounded">Planned</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <p className="text-gray-500 text-sm text-center">
            Only connectors with a successful test will be saved. You can skip this step and add connectors later.
          </p>
        </div>
      )}

      {/* ─── STEP 5: INITIAL SYNC ─── */}
      {step === 5 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h3 className="font-semibold text-white mb-4">Initial Sync</h3>
          {syncing ? (
            <div className="text-center py-8">
              <div className="text-blue-400 text-lg mb-2">Syncing connectors...</div>
              <p className="text-gray-500 text-sm">This may take a moment</p>
            </div>
          ) : createdConnectors.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-400">No connectors were configured. You can add them later from the Connectors page.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {createdConnectors.map(connector => {
                const result = syncResults[connector.type];
                return (
                  <div key={connector.id} className="flex items-center justify-between p-4 bg-gray-800 rounded-xl">
                    <div>
                      <p className="text-white text-sm font-medium">{connector.label}</p>
                      <p className="text-gray-500 text-xs">{connector.type}</p>
                    </div>
                    {!result ? (
                      <span className="text-xs text-blue-400">Syncing...</span>
                    ) : result.success ? (
                      <div className="text-right">
                        <span className="text-xs bg-green-900 text-green-300 px-2 py-0.5 rounded">✓ Success</span>
                        <p className="text-gray-500 text-xs mt-1">
                          {result.agents !== undefined && `${result.agents} agents`}
                          {result.clients !== undefined && ` · ${result.clients} clients`}
                        </p>
                      </div>
                    ) : (
                      <span className="text-xs bg-red-900 text-red-300 px-2 py-0.5 rounded">✗ {result.error}</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ─── STEP 6: SUMMARY ─── */}
      {step === 6 && (
        <div className="space-y-4">
          <div className="bg-green-900/20 border border-green-800 rounded-xl p-6 text-center">
            <div className="text-4xl mb-3">✓</div>
            <h3 className="text-xl font-semibold text-white mb-1">Onboarding Complete</h3>
            <p className="text-gray-400 text-sm">{createdTenant?.name} has been set up successfully</p>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <h3 className="font-semibold text-white mb-4">Summary</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">MSP</span>
                <span className="text-white">{createdMsp?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Tenant</span>
                <span className="text-white">{createdTenant?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Connectors</span>
                <span className="text-white">{createdConnectors.length} configured</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Est. Monthly</span>
                <span className="text-green-400 font-semibold">${estimatedCost.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => navigate('/tenants')}
              className="bg-gray-800 hover:bg-gray-700 text-white text-sm px-4 py-3 rounded-lg transition-colors">
              View Tenants
            </button>
            <button onClick={() => navigate('/connectors')}
              className="bg-gray-800 hover:bg-gray-700 text-white text-sm px-4 py-3 rounded-lg transition-colors">
              View Connectors
            </button>
            <button onClick={() => navigate(`/billing/profile/${createdMsp?.id}`)}
              className="bg-gray-800 hover:bg-gray-700 text-white text-sm px-4 py-3 rounded-lg transition-colors">
              Billing Profile
            </button>
            <button onClick={() => { setStep(1); setCreatedMsp(null); setCreatedTenant(null); setCreatedConnectors([]); }}
              className="bg-blue-600 hover:bg-blue-500 text-white text-sm px-4 py-3 rounded-lg transition-colors">
              Onboard Another
            </button>
          </div>
        </div>
      )}

      {/* Navigation */}
      {step < 6 && (
        <div className="flex justify-between mt-6">
          <button
            onClick={() => step > 1 && setStep(s => s - 1)}
            disabled={step === 1}
            className="text-sm text-gray-400 hover:text-white px-4 py-2 transition-colors disabled:opacity-30"
          >
            ← Back
          </button>
          <button
            onClick={handleNext}
            className="bg-blue-600 hover:bg-blue-500 text-white text-sm px-6 py-2 rounded-lg transition-colors"
          >
            {step === 4 ? 'Save & Continue' :
             step === 5 ? 'Finish' :
             'Next →'}
          </button>
        </div>
      )}
    </div>
  );
}
