import { useNavigate } from 'react-router-dom';

const REPORTS = [
  {
    to: '/reports/executive-summary',
    title: 'Executive Summary',
    description: 'Platform overview — MSPs, tenants, endpoints, alerts, and connector health at a glance.',
    icon: '📊',
    color: 'blue',
  },
  {
    to: '/reports/agent-health',
    title: 'Agent Health',
    description: 'All agents across all tenants — online/offline status, platform, OS version, and last seen.',
    icon: '🖥',
    color: 'green',
  },
  {
     to: '/reports/patch-compliance',
     title: 'Patch Compliance',
     description: 'Agent patch status across all tenants — pending updates, reboot requirements, and overall compliance rate.',
     icon: '🔧',
     color: 'orange' ,
  }, 

  {
  to: '/reports/backup-status',
  title: 'Backup Status',
  description: 'Azure backup job history — protected items, success rate, duration, and failure details.',
  icon: '💾',
  color: 'cyan',
  },

  {
  to: '/reports/tickets',
  title: 'Ticket Report',
  description: 'PSA ticket summary by client and priority — filter by status, priority, or client.',
  icon: '🎫',
  color: 'purple',
},

];

export default function Reports() {
  const navigate = useNavigate();

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-white">Reports</h2>
        <p className="text-gray-500 text-sm mt-1">Select a report to view or export</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {REPORTS.map(report => (
          <button
            key={report.to}
            onClick={() => navigate(report.to)}
            className="bg-gray-900 border border-gray-800 hover:border-blue-600 rounded-xl p-6 text-left transition-colors group"
          >
            <div className="text-3xl mb-3">{report.icon}</div>
            <h3 className="text-white font-semibold group-hover:text-blue-400 transition-colors">
              {report.title}
            </h3>
            <p className="text-gray-500 text-sm mt-1">{report.description}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
