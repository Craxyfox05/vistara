import React, { useEffect, useState } from 'react';
import { FiTrendingUp, FiDollarSign, FiPieChart, FiStar, FiCalendar } from 'react-icons/fi';
import { api, auth } from './services/api';

function Dashboard() {
  const user = auth.getUser();
  const isAdmin = user?.role === 'admin';

  const [sales, setSales] = useState(null);
  const [monthlyRevenue, setMonthlyRevenue] = useState([]);
  const [topServices, setTopServices] = useState([]);
  const [staffPerf, setStaffPerf] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    const year = new Date().getFullYear();

    Promise.all([
      api.get('/reports/sales'),
      api.get(`/reports/revenue/monthly?year=${year}`),
      api.get('/reports/services/top?limit=5'),
      api.get('/reports/staff/performance'),
    ])
      .then(([salesRes, revenueRes, servicesRes, staffRes]) => {
        setSales(salesRes.data.summary);
        setMonthlyRevenue(revenueRes.data.monthlyRevenue);
        setTopServices(servicesRes.data.topServices);
        setStaffPerf(staffRes.data.staff);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [isAdmin]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="space-y-8 animate-fadeIn">
        <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight">Analytics</h1>
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-amber-800 font-medium">
          Analytics are available for Admin users only.
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-red-700 font-medium">
        Failed to load analytics: {error}
      </div>
    );
  }

  const summaryCards = [
    { label: 'Total Revenue', value: sales ? `₹${sales.totalRevenue.toLocaleString()}` : '—', icon: <FiDollarSign />, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
    { label: 'Total Invoices', value: sales?.totalInvoices ?? '—', icon: <FiTrendingUp />, color: 'text-blue-600 bg-blue-50 border-blue-100' },
    { label: 'Avg Order Value', value: sales ? `₹${sales.avgOrderValue.toLocaleString()}` : '—', icon: <FiPieChart />, color: 'text-purple-600 bg-purple-50 border-purple-100' },
    { label: 'Total Discount', value: sales ? `₹${sales.totalDiscount.toLocaleString()}` : '—', icon: <FiStar />, color: 'text-orange-600 bg-orange-50 border-orange-100' },
  ];

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyMap = {};
  monthlyRevenue.forEach((m) => { monthlyMap[m.month] = m; });
  const allMonths = months.map((name, idx) => {
    const m = idx + 1;
    return { name, revenue: monthlyMap[m]?.revenue || 0, count: monthlyMap[m]?.invoiceCount || 0 };
  });

  return (
    <div className="space-y-8 animate-fadeIn">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight">Analytics Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Revenue, services, and staff performance report.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {summaryCards.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex items-start justify-between">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">{stat.label}</span>
              <h3 className="text-2xl font-black text-slate-900 tracking-tight">{stat.value}</h3>
            </div>
            <div className={`p-3.5 rounded-xl border text-xl ${stat.color}`}>{stat.icon}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
          <div className="p-5 border-b border-slate-100">
            <h3 className="font-bold text-slate-900 flex items-center gap-2"><FiCalendar /> Monthly Revenue</h3>
          </div>
          <div className="p-5 space-y-2">
            {allMonths.map((m) => (
              <div key={m.name} className="flex items-center gap-4">
                <span className="text-xs font-bold text-slate-500 w-8">{m.name}</span>
                <div className="flex-1 h-5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min((m.revenue / (sales?.totalRevenue || 1)) * 100, 100)}%` }}
                  />
                </div>
                <span className="text-xs font-semibold text-slate-700 w-24 text-right">₹{m.revenue.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
          <div className="p-5 border-b border-slate-100">
            <h3 className="font-bold text-slate-900">Top Services</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {topServices.length > 0 ? topServices.map((s, i) => (
              <div key={i} className="p-4 px-6 flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 bg-blue-100 text-blue-700 rounded-lg flex items-center justify-center text-xs font-bold">{i + 1}</span>
                  <span className="font-semibold text-slate-900">{s.service}</span>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-900">₹{s.totalRevenue.toLocaleString()}</p>
                  <p className="text-xs text-slate-400">{s.count} bookings</p>
                </div>
              </div>
            )) : (
              <p className="p-6 text-sm text-slate-400 text-center">No service data available.</p>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
        <div className="p-5 border-b border-slate-100">
          <h3 className="font-bold text-slate-900">Staff Performance</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="text-left p-4 px-6">Name</th>
                <th className="text-left p-4">Role</th>
                <th className="text-right p-4">Appointments</th>
                <th className="text-right p-4">Revenue</th>
                <th className="text-right p-4">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staffPerf.length > 0 ? staffPerf.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="p-4 px-6 font-semibold text-slate-900">{s.name}</td>
                  <td className="p-4 text-slate-500">{s.role}</td>
                  <td className="p-4 text-right font-medium">{s.completedAppointments}</td>
                  <td className="p-4 text-right font-bold">₹{s.totalRevenue.toLocaleString()}</td>
                  <td className="p-4 text-right">
                    <span className="inline-flex items-center gap-1 text-amber-600 font-bold">
                      <FiStar className="text-xs" /> {s.averageRating || '—'}
                    </span>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-400">No staff data available.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
