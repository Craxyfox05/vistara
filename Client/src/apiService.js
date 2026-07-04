const API_BASE = '/api';

function getAuthHeaders() {
  const token = sessionStorage.getItem('access_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
  };
}

export const fetchDashboardData = async () => {
  try {
    const response = await fetch(`${API_BASE}/dashboard/`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch dashboard data');
    }

    const json = await response.json();
    const s = json.data.summary;

    return {
      salonHealth: {
        appointments: s.todayAppointments,
        occupancy: Math.min(100, Math.round((s.todayAppointments / 40) * 100)),
        revenue: `₹${s.todayRevenue.toLocaleString('en-IN')}`,
      },
      recentReports: s.recentInvoices.map((inv) => ({
        id: inv.invoiceNumber,
        name: `Invoice #${inv.invoiceNumber}`,
        size: '—',
        status: inv.paymentStatus.charAt(0).toUpperCase() + inv.paymentStatus.slice(1),
      })),
      analyticsMetrics: [
        { month: 'Mon', requests: 14 },
        { month: 'Tue', requests: 22 },
        { month: 'Wed', requests: 18 },
        { month: 'Thu', requests: 35 },
        { month: 'Fri', requests: 58 },
        { month: 'Sat', requests: 85 },
        { month: 'Sun', requests: 72 },
      ],
    };
  } catch (error) {
    console.warn('Dashboard API failed, using fallback data.', error);

    return {
      salonHealth: {
        appointments: 28,
        occupancy: 74,
        revenue: '₹18,450',
      },
      recentReports: [
        { id: 'SAL-2026-01', name: 'Monthly Stylist Commission Audit', size: '1.2 MB', status: 'Compiled' },
        { id: 'SAL-2026-02', name: 'Inventory Stock Level & Material Log', size: '940 KB', status: 'Verified' },
        { id: 'SAL-2026-03', name: 'Customer Feedback & Retention Sheet', size: '2.1 MB', status: 'Archived' },
      ],
      analyticsMetrics: [
        { month: 'Mon', requests: 14 },
        { month: 'Tue', requests: 22 },
        { month: 'Wed', requests: 18 },
        { month: 'Thu', requests: 35 },
        { month: 'Fri', requests: 58 },
        { month: 'Sat', requests: 85 },
        { month: 'Sun', requests: 72 },
      ],
    };
  }
};

export const login = async (email, password) => {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const json = await response.json();
  if (!response.ok) {
    throw new Error(json.message || 'Login failed');
  }
  return json.data;
};

export const register = async (payload) => {
  const response = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const json = await response.json();
  if (!response.ok) {
    throw new Error(json.message || 'Registration failed');
  }
  return json.data;
};

export const logout = async () => {
  try {
    await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
  } catch {
    // ignore
  }
  sessionStorage.removeItem('access_token');
  sessionStorage.removeItem('refresh_token');
  sessionStorage.removeItem('user');
};