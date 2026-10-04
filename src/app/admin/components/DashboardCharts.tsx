'use client';

import { useState, useEffect } from 'react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';

export default function DashboardCharts() {
  const [applications, setApplications] = useState<any[]>([]);
  const [selectedAppId, setSelectedAppId] = useState<string>('');
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 1. Fetch available applications on mount
  useEffect(() => {
    fetch('/api/admin/dashboard/stats')
      .then(res => res.json())
      .then(data => {
        if (data.error) throw new Error(data.error);
        setApplications(data.applications || []);
        if (data.applications && data.applications.length > 0) {
          setSelectedAppId(data.applications[0]._id);
        } else {
          setLoading(false);
        }
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  // 2. Fetch stats when selected application changes
  useEffect(() => {
    if (!selectedAppId) return;
    setLoading(true);
    fetch(`/api/admin/dashboard/stats?applicationId=${selectedAppId}`)
      .then(res => res.json())
      .then(data => {
        if (data.error) throw new Error(data.error);
        setStats(data);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [selectedAppId]);

  if (error) {
    return <div className="bg-red-50 text-red-600 p-4 rounded-lg mt-6 border border-red-100">{error}</div>;
  }

  if (applications.length === 0 && !loading) {
    return <div className="mt-6 text-stone-500 bg-white p-8 rounded-2xl shadow-sm border border-[#EBEAE4] text-center">No applications available for insights.</div>;
  }

  return (
    <div className="mt-8 space-y-6">
      {/* Selection Control */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-[#EBEAE4]">
        <h3 className="text-lg font-semibold text-stone-800">Application Insights</h3>
        <select 
          value={selectedAppId}
          onChange={(e) => setSelectedAppId(e.target.value)}
          className="border border-[#EBEAE4] rounded-lg shadow-sm p-2 bg-[#F8F7F2] text-stone-700 text-sm focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none w-full sm:w-64"
        >
          {applications.map(app => (
            <option key={app._id} value={app._id}>{app.title}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64 bg-white rounded-2xl shadow-sm border border-[#EBEAE4] text-stone-400">
          Loading charts...
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pie Chart: Applications per Domain */}
          <div className="bg-white p-6 rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-[#EBEAE4]">
            <h4 className="text-base font-semibold text-stone-800 mb-4 text-center">Applications per Team/Domain</h4>
            {stats.domainAppliedChartData.length > 0 ? (
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.domainAppliedChartData}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      innerRadius={60}
                      paddingAngle={2}
                      dataKey="count"
                      nameKey="name"
                    >
                      {stats.domainAppliedChartData.map((entry: any, index: number) => {
                        const colors = ['#f59e0b', '#3b82f6', '#10b981', '#6366f1', '#ec4899', '#14b8a6', '#f43f5e', '#8b5cf6', '#d946ef', '#0ea5e9', '#84cc16', '#f97316'];
                        return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                      })}
                    </Pie>
                    <RechartsTooltip formatter={(value: any, name: any) => [`${value} applicants`, name]} />
                    <Legend layout="horizontal" verticalAlign="bottom" wrapperStyle={{ paddingTop: '20px', paddingBottom: '10px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-96 flex items-center justify-center text-stone-400">No domain data available</div>
            )}
          </div>

          {/* Pie Chart: Overall Selection Status */}
          <div className="bg-white p-6 rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-[#EBEAE4]">
            <h4 className="text-base font-semibold text-stone-800 mb-4 text-center">Overall Selection Status</h4>
            {stats.overallStatusChartData.length > 0 ? (
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.overallStatusChartData}
                      cx="50%"
                      cy="50%"
                      outerRadius={110}
                      dataKey="value"
                      nameKey="name"
                    >
                      {stats.overallStatusChartData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <RechartsTooltip formatter={(value: any, name: any) => [`${value} applicants`, name]} />
                    <Legend layout="horizontal" verticalAlign="bottom" wrapperStyle={{ paddingTop: '20px', paddingBottom: '10px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-96 flex items-center justify-center text-stone-400">No status data available</div>
            )}
          </div>

          {/* Bar Chart: Status by Domain */}
          <div className="bg-white p-6 rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-[#EBEAE4] lg:col-span-2">
            <h4 className="text-base font-semibold text-stone-800 mb-6">Selection Status by Team</h4>
            {stats.domainStatusChartData.length > 0 ? (
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.domainStatusChartData} margin={{ top: 20, right: 30, left: 0, bottom: 60 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EBEAE4" />
                    <XAxis 
                      dataKey="name" 
                      tick={{ fill: '#78716c', fontSize: 11 }} 
                      axisLine={false} 
                      tickLine={false}
                      angle={-45}
                      textAnchor="end"
                      interval={0}
                    />
                    <YAxis tick={{ fill: '#78716c', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <RechartsTooltip cursor={{ fill: '#f8f7f2' }} />
                    <Legend wrapperStyle={{ paddingTop: '20px' }} verticalAlign="top" />
                    <Bar dataKey="Shortlisted" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="Review Later" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="Pending" stackId="a" fill="#6b7280" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="Rejected" stackId="a" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-96 flex items-center justify-center text-stone-400">No domain status data available</div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
