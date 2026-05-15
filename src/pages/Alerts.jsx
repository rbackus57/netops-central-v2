import { useEffect, useState } from 'react';
import api from '../api';

const SEVERITY_ORDER = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'];

const SEVERITY_COLORS = {
  CRITICAL: 'bg-red-900 text-red-300 border-red-800',
  HIGH: 'bg-orange-900 text-orange-300 border-orange-800',
  MEDIUM: 'bg-yellow-900 text-yellow-300 border-yellow-800',
  LOW: 'bg-blue-900 text-blue-300 border-blue-800',
  INFO: 'bg-gray-800 text-gray-400 border-gray-700',
};

const CONNECTOR_COLORS = {
  TACTICAL_RMM: 'bg-blue-900 text-blue-300',
  UNTANGLE_ETM: 'bg-orange-900 text-orange-300',
  AZURE_BACKUP: 'bg-cyan-900 text-cyan-300',
  WEBROOT_MSP: 'bg-green-900 text-green-300',
  ITFLOW: 'bg-purple-900 text-purple-300',
};

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resolving, setResolving] = useState({});
  const [resolvingAll, setResolvingAll] = useState(false);
  const [severityFilter, setSeverityFilter] = useState('all');
  const [connectorFilter, setConnectorFilter] = useState('all');

  const fetchAlerts = async () => {
    try {
      const res = await api.get('/alerts');
      setAlerts(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAlerts(); }, []);

  const handleResolve = async (id) => {
    setResolving(r => ({ ...r, [id]: true }));
    try {
      await api.patch(`/alerts/${id}/resolve`);
      setAlerts(a => a.filter(alert => alert.id !== id));
    } catch (err) {
      console.error(err);
    } finally {
      setResolving(r => ({ ...r, [id]: false }));
    }
  };

  const handleResolveAll = async () => {
    if (!confirm('Resolve all active alerts?')) return;
    setResolvingAll(true);
    try {
      await api.patch('/alerts/resolve-all');
      setAlerts([]);
    } catch (err) {
      console.error(err);
    } finally {
      setResolvingAll(false);
    }
  };

  const connectorTypes = [...new Set(alerts.map(a => a.connectorType))];

  const filteredAlerts = alerts.filter(a => {
    const matchesSeverity = severityFilter === 'all' || a.severity === severityFilter;
    const matchesConnector = connectorFilter === 'all' || a.connectorType === connectorFilter;
    return matchesSeverity && matchesConnector;
  });

  const counts = SEVERITY_ORDER.reduce((acc, s) => {
    acc[s] = alerts.filter(a => a.severity === s).length;
    return acc;
  }, {});

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Active Alerts</h2>
          <p className="text-gray-500 text-sm mt-1">{alerts.length} unresolved</p>
        </div>
        {alerts.length > 0 && (
          <button
            onClick={handleResolveAll}
            disabled={resolvingAll}
            className="text-sm bg-red-900/50 hover:bg-red-800 text-red-300 px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
          >
            {resolvingAll ? 'Resolving...' : 'Resolve All'}
          </button>
        )}
      </div>

      {/* Severity Summary */}
      <div className="grid grid-cols-5 gap-3 mb-6">
        {SEVERITY_ORDER.map(severity => (
          <button
            key={severity}
            onClick={() => setSeverityFilter(severityFilter === severity ? 'all' : severity)}
            className={`rounded-xl p-4 text-center border transition-colors ${
              severityFilter === severity
                ? SEVERITY_COLORS[severity]
                : 'bg-gray-900 border-gray-800 hover:border-gray-600'
            }`}
          >
            <p className={`text-2xl font-bold ${severityFilter === severity ? '' : SEVERITY_COLORS[severity].split(' ')[1]}`}>
              {counts[severity]}
            </p>
            <p className="text-xs text-gray-500 mt-1">{severity}</p>
          </button>
        ))}
      </div>

      {/* Connector Filter */}
      {connectorTypes.length > 1 && (
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setConnectorFilter('all')}
            className={`text-xs px-3 py-1.5 rounded transition-colors ${connectorFilter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'}`}
          >
            All Connectors
          </button>
          {connectorTypes.map(type => (
            <button
              key={type}
              onClick={() => setConnectorFilter(connectorFilter === type ? 'all' : type)}
              className={`text-xs px-3 py-1.5 rounded transition-colors ${connectorFilter === type ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'}`}
            >
              {type.replace('_', ' ')}
            </button>
          ))}
        </div>
      )}

      {/* Alert List */}
      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : filteredAlerts.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
          <p className="text-green-400 text-lg font-medium">✓ No active alerts</p>
          <p className="text-gray-600 text-sm mt-1">All systems are running normally</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredAlerts.map(alert => (
            <div
              key={alert.id}
              className={`bg-gray-900 border rounded-xl px-5 py-4 flex items-start justify-between ${
                alert.severity === 'CRITICAL' ? 'border-red-900' :
                alert.severity === 'HIGH' ? 'border-orange-900' :
                'border-gray-800'
              }`}
            >
              <div className="flex-1 mr-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className={`text-xs px-2 py-0.5 rounded border ${SEVERITY_COLORS[alert.severity]}`}>
                    {alert.severity}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded ${CONNECTOR_COLORS[alert.connectorType] || 'bg-gray-800 text-gray-400'}`}>
                    {alert.connectorType?.replace('_', ' ')}
                  </span>
                  {alert.tenant && (
                    <span className="text-xs text-gray-500">{alert.tenant.name}</span>
                  )}
                  {alert.agent && (
                    <span className="text-xs text-gray-600">· {alert.agent.hostname}</span>
                  )}
                </div>
                <p className="text-white text-sm font-medium">{alert.title}</p>
                {alert.message && (
                  <p className="text-gray-500 text-xs mt-0.5 line-clamp-2">{alert.message}</p>
                )}
                <p className="text-gray-600 text-xs mt-1">
                  {new Date(alert.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => handleResolve(alert.id)}
                disabled={resolving[alert.id]}
                className="text-xs bg-gray-800 hover:bg-green-900 hover:text-green-300 text-gray-400 px-3 py-1.5 rounded transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {resolving[alert.id] ? 'Resolving...' : 'Resolve'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
