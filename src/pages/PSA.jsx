import { useEffect, useState } from 'react';
import api from '../api';

const TICKET_STATUS_MAP = {
  '1': 'open',
  '2': 'waiting',
  '3': 'resolved',
  '4': 'closed',
};

const STATUS_COLORS = {
  open: 'bg-green-900 text-green-300',
  closed: 'bg-gray-800 text-gray-400',
  waiting: 'bg-yellow-900 text-yellow-300',
  resolved: 'bg-blue-900 text-blue-300',
};

const PRIORITY_COLORS = {
  critical: 'bg-red-900 text-red-300',
  high: 'bg-orange-900 text-orange-300',
  medium: 'bg-yellow-900 text-yellow-300',
  low: 'bg-blue-900 text-blue-300',
};

export default function PSA() {
  const [summary, setSummary] = useState(null);
  const [clients, setClients] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('tickets');

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [summaryRes, clientsRes, ticketsRes] = await Promise.all([
          api.get('/psa/summary'),
          api.get('/psa/clients'),
          api.get('/psa/tickets'),
        ]);
        setSummary(summaryRes.data);
        setClients(clientsRes.data);
        setTickets(ticketsRes.data);
      } catch (err) {
        console.error('Failed to fetch PSA data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const filteredTickets = statusFilter === 'all'
    ? tickets
    : tickets.filter(t => TICKET_STATUS_MAP[t.ticket_status] === statusFilter);

  if (loading) return <div className="p-6 text-gray-400">Loading...</div>;

  return (
    <div className="p-6 space-y-6">

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Clients</p>
          <p className="text-3xl font-bold mt-1 text-blue-400">{summary?.clients ?? '—'}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Total Tickets</p>
          <p className="text-3xl font-bold mt-1 text-purple-400">{summary?.tickets ?? '—'}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Open Tickets</p>
          <p className={`text-3xl font-bold mt-1 ${summary?.open > 0 ? 'text-orange-400' : 'text-green-400'}`}>
            {summary?.open ?? '—'}
          </p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Last Sync</p>
          <p className="text-sm font-medium mt-2 text-gray-300">
            {summary?.cachedAt ? new Date(summary.cachedAt).toLocaleString() : '—'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b border-gray-800">
        {['tickets', 'clients'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-3 text-sm font-medium capitalize transition-colors ${
              activeTab === tab
                ? 'text-white border-b-2 border-blue-500'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            {tab} {tab === 'tickets' ? `(${tickets.length})` : `(${clients.length})`}
          </button>
        ))}
      </div>

      {/* Tickets Tab */}
      {activeTab === 'tickets' && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-800 flex items-center gap-3">
            <span className="text-sm text-gray-400">Filter:</span>
            {['all', 'open', 'waiting', 'resolved', 'closed'].map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`text-xs px-3 py-1 rounded transition-colors capitalize ${
                  statusFilter === s
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-800 text-gray-400 hover:text-white'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          {filteredTickets.length === 0 ? (
            <div className="px-5 py-8 text-center text-gray-500">No tickets found</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">ID</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Subject</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Client</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Priority</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {filteredTickets.map(ticket => (
                  <tr key={ticket.ticket_id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                    <td className="px-5 py-3 text-gray-500">#{ticket.ticket_id}</td>
                    <td className="px-5 py-3 text-white">{ticket.ticket_subject || '—'}</td>
                    <td className="px-5 py-3 text-gray-400">
 			 {clients.find(c => c.client_id === ticket.ticket_client_id)?.client_name || `Client #${ticket.ticket_client_id}`}
		     </td>
                    <td className="px-5 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded capitalize ${STATUS_COLORS[TICKET_STATUS_MAP[ticket.ticket_status]] || 'bg-gray-800 text-gray-400'}`}>
                        {TICKET_STATUS_MAP[ticket.ticket_status] || ticket.ticket_status}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded capitalize ${PRIORITY_COLORS[ticket.ticket_priority] || 'bg-gray-800 text-gray-400'}`}>
                        {ticket.ticket_priority || '—'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-500 text-xs">
                      {ticket.ticket_created_at ? new Date(ticket.ticket_created_at).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Clients Tab */}
      {activeTab === 'clients' && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-5 py-3 text-gray-500 font-medium">ID</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Client Name</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Type</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Website</th>
              </tr>
            </thead>
            <tbody>
              {clients.map(client => (
                <tr key={client.client_id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="px-5 py-3 text-gray-500">#{client.client_id}</td>
                  <td className="px-5 py-3 text-white font-medium">{client.client_name}</td>
                  <td className="px-5 py-3 text-gray-400">{client.client_type || '—'}</td>
                  <td className="px-5 py-3 text-gray-400">{client.client_website || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
