export default function RecentActivity() {
  const activities = [
    { id: 1, type: 'upload', name: 'invoice_jan.pdf', time: '2 hours ago', status: 'completed' },
    { id: 2, type: 'upload', name: 'expenses.xlsx', time: '5 hours ago', status: 'completed' },
    { id: 3, type: 'process', name: 'Q4_Report.csv', time: '1 day ago', status: 'processing' },
  ]

  return (
    <div className="card">
      <h2 className="text-lg font-bold text-gray-900 mb-4">Recent Activity</h2>
      <div className="space-y-3">
        {activities.map((activity) => (
          <div key={activity.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
            <div className="flex items-center space-x-3 flex-1 min-w-0">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                📄
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-900 truncate">{activity.name}</p>
                <p className="text-xs text-gray-500">{activity.time}</p>
              </div>
            </div>
            <span className={`badge ${activity.status === 'completed' ? 'badge-success' : 'badge-warning'}`}>
              {activity.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
