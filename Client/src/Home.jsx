import React, { useEffect, useState } from 'react';
import { FiTrendingUp, FiDollarSign, FiUsers, FiCalendar, FiCheckCircle, FiActivity } from 'react-icons/fi';
import { api, auth } from './services/api';

function Home() {
  const user = auth.getUser();
  const isAdmin = user?.role === 'admin';
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    api.get('/dashboard')
      .then((res) => setSummary(res.data.summary))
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
        <div>
          <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight">Welcome, {user?.name}</h1>
          <p className="text-slate-500 text-sm mt-1">You are logged in as <span className="font-semibold text-slate-700">Staff</span>.</p>
        </div>
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-blue-50 rounded-2xl">
              <FiActivity className="text-3xl text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Staff Portal</h2>
              <p className="text-slate-500 mt-1">Use the sidebar to manage appointments and customers.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-red-700 font-medium">
        Failed to load dashboard: {error}
      </div>
    );
  }

  const stats = [
    { label: "Today's Appointments", value: summary?.todayAppointments ?? 0, icon: <FiCalendar />, color: 'text-blue-600 bg-blue-50 border-blue-100' },
    { label: "Today's Revenue", value: summary ? `₹${summary.todayRevenue.toLocaleString()}` : '₹0', icon: <FiDollarSign />, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
    { label: 'New Customers Today', value: summary?.newCustomersToday ?? 0, icon: <FiUsers />, color: 'text-purple-600 bg-purple-50 border-purple-100' },
    { label: 'Today Invoices', value: summary?.todayInvoices ?? 0, icon: <FiTrendingUp />, color: 'text-orange-600 bg-orange-50 border-orange-100' },
  ];

  const statusColors = {
    scheduled: 'bg-blue-100 text-blue-700',
    completed: 'bg-emerald-100 text-emerald-700',
    cancelled: 'bg-red-100 text-red-700',
    'no-show': 'bg-slate-100 text-slate-700',
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight">Dashboard Overview</h1>
        <p className="text-slate-500 text-sm mt-1">Today's business summary at a glance.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex items-start justify-between">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">{stat.label}</span>
              <h3 className="text-2xl font-black text-slate-900 tracking-tight">{stat.value}</h3>
            </div>
            <div className={`p-3.5 rounded-xl border text-xl ${stat.color}`}>
              {stat.icon}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
          <div className="p-5 border-b border-slate-100">
            <h3 className="font-bold text-slate-900">Appointment Status</h3>
          </div>
          <div className="p-5 space-y-3">
            {summary?.statusBreakdown && Object.entries(summary.statusBreakdown).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-600 capitalize">{status}</span>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${statusColors[status] || 'bg-slate-100 text-slate-700'}`}>
                  {count}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
          <div className="p-5 border-b border-slate-100">
            <h3 className="font-bold text-slate-900">Payment Breakdown</h3>
          </div>
          <div className="p-5 space-y-3">
            {summary?.paymentBreakdown?.length > 0 ? summary.paymentBreakdown.map((p, i) => (
              <div key={i} className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-600">{p.mode}</span>
                <span className="text-sm font-bold text-slate-900">₹{p.total.toLocaleString()} ({p.count})</span>
              </div>
            )) : (
              <p className="text-sm text-slate-400">No payments recorded today.</p>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
        <div className="p-5 border-b border-slate-100">
          <h3 className="font-bold text-slate-900">Upcoming Appointments</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {summary?.upcomingAppointments?.length > 0 ? summary.upcomingAppointments.slice(0, 5).map((appt) => (
            <div key={appt.id} className="p-4 px-6 flex items-center justify-between text-sm">
              <div className="flex items-center gap-3">
                <FiCheckCircle className={`text-lg ${appt.status === 'scheduled' ? 'text-blue-500' : 'text-emerald-500'}`} />
                <div>
                  <p className="font-semibold text-slate-900">{appt.bookingDate}</p>
                  <p className="text-xs text-slate-400">{appt.slotTime}</p>
                </div>
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${statusColors[appt.status] || 'bg-slate-100 text-slate-700'}`}>
                {appt.status}
              </span>
            </div>
          )) : (
            <p className="p-6 text-sm text-slate-400 text-center">No upcoming appointments.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default Home;
