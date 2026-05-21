import { useEffect, useState } from 'react';
import api from '../api';

const STATUS_COLORS = {
  Open: 'bg-green-900 text-green-300',
  Waiting: 'bg-yellow-900 text-yellow-300',
  Resolved: 'bg-blue-900 text-blue-300',
  Closed: 'bg-gray-800 text-gray-400',
};

const PRIORITY_COLORS = {
  Critical: 'bg-red-900 text-red-300',
  High: 'bg-orange-900 text-orange-300',
  Medium: 'bg-yellow-900 text-yellow-300',
  Low: 'bg-blue-900 text-blue-300',
};

export default function ReportTickets() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [clientFilter, setClientFilter] = useState('all');
  const [search, setSearch] = useState('');

  const fetchReport = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/reports/tickets');
      setData(res.data);
    } catch (err) {
      setError('Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchReport(); }, []);

  const filteredTickets = data?.tickets.filter(t => {
    const matchesStatus = statusFilter === 'all' || t.ticket_status_label === statusFilter;
    const matchesPriority = priorityFilter === 'all' || t.ticket_priority === priorityFilter;
    const matchesClient = clientFilter === 'all' || t.client_name === clientFilter;
    const matchesSearch = !search ||
      t.ticket_subject?.toLowerCase().includes(search.toLowerCase()) ||
      t.client_name?.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesPriority && matchesClient && matchesSearch;
  }) || [];

  const clients = [...new Set(data?.tickets.map(t => t.client_name) || [])];
  const priorities = [...new Set(data?.tickets.map(t => t.ticket_priority).filter(Boolean) || [])];

  if (loading) return <div className="p-6 text-gray-400">Generating report...</div>;
  if (error) return <div className="p-6 text-red-400">{error}</div>;

  const { summary } = data;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Ticket Report</h2>
          <p className="text-gray-500 text-sm mt-1">
            Data cached {data.cachedAt ? new Date(data.cachedAt).toLocaleString() : '—'}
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
        {[
          { label: 'Total', value: summary.total, color: 'blue' },
          { label: 'Open', value: summary.open, color: summary.open > 0 ? 'green' : 'gray' },
          { label: 'Waiting', value: summary.waiting, color: summary.waiting > 0 ? 'yellow' : 'gray' },
          { label: 'Resolved', value: summary.resolved, color: 'blue' },
          { label: 'Closed', value: summary.closed, color: 'gray' },
        ].map(card => (
          <div key={card.label} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <p className="text-gray-400 text-sm">{card.label}</p>
            <p className={`text-3xl font-bold mt-1 text-${card.color}-400`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* By Client */}
      {data.byClient.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden mb-6">
          <div className="px-5 py-4 border-b border-gray-800">
            <h3 className="font-semibold text-white">By Client</h3>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Client</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Total</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Open</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Waiting</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Resolved</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Closed</th>
              </tr>
            </thead>
            <tbody>
              {data.byClient.map((client, i) => (
                <tr key={i} className="border-b border-gray-800/50 hover:bg-gray-800/30 cursor-pointer"
                  onClick={() => setClientFilter(clientFilter === client.name ? 'all' : client.name)}>
                  <td className="px-5 py-3 text-white font-medium">{client.name}</td>
                  <td className="px-5 py-3 text-gray-400">{client.total}</td>
                  <td className="px-5 py-3">
                    <span className={client.open > 0 ? 'text-green-400 font-semibold' : 'text-gray-600'}>{client.open}</span>
                  </td>
                  <td className="px-5 py-3">
                    <span className={client.waiting > 0 ? 'text-yellow-400 font-semibold' : 'text-gray-600'}>{client.waiting}</span>
                  </td>
                  <td className="px-5 py-3 text-gray-400">{client.resolved}</td>
                  <td className="px-5 py-3 text-gray-600">{client.closed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* By Priority */}
      {Object.keys(data.byPriority).length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 mb-6">
          <h3 className="font-semibold text-white mb-4">By Priority</h3>
          <div className="flex gap-4 flex-wrap">
            {Object.entries(data.byPriority).map(([priority, count]) => (
              <div key={priority} className="text-center">
                <p className={`text-2xl font-bold ${PRIORITY_COLORS[priority]?.split(' ')[1] || 'text-gray-400'}`}>{count}</p>
                <p className="text-gray-500 text-xs mt-1">{priority}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ticket Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-800 flex flex-wrap items-center gap-3">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search subject or client..."
            className="bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2 text-sm w-56 focus:outline-none focus:border-blue-500"
          />
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            className="bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm">
            <option value="all">All Statuses</option>
            {['Open', 'Waiting', 'Resolved', 'Closed'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}
            className="bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm">
            <option value="all">All Priorities</option>
            {priorities.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={clientFilter} onChange={e => setClientFilter(e.target.value)}
            className="bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm">
            <option value="all">All Clients</option>
            {clients.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <span className="text-gray-500 text-sm ml-auto">{filteredTickets.length} tickets</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-5 py-3 text-gray-500 font-medium">ID</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Subject</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Client</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Status</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Priority</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Created</th>
                <th className="text-left px-5 py-3 text-gray-500 font-medium">Updated</th>
              </tr>
            </thead>
            <tbody>
              {filteredTickets.map(ticket => (
                <tr key={ticket.ticket_id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="px-5 py-3 text-gray-500">#{ticket.ticket_id}</td>
                  <td className="px-5 py-3 text-white">{ticket.ticket_subject || '—'}</td>
                  <td className="px-5 py-3 text-gray-400">{ticket.client_name}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded ${STATUS_COLORS[ticket.ticket_status_label] || 'bg-gray-800 text-gray-400'}`}>
                      {ticket.ticket_status_label}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded ${PRIORITY_COLORS[ticket.ticket_priority] || 'bg-gray-800 text-gray-400'}`}>
                      {ticket.ticket_priority || '—'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-500 text-xs">
                    {ticket.ticket_created_at ? new Date(ticket.ticket_created_at).toLocaleString() : '—'}
                  </td>
                  <td className="px-5 py-3 text-gray-500 text-xs">
                    {ticket.ticket_updated_at ? new Date(ticket.ticket_updated_at).toLocaleString() : '—'}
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
