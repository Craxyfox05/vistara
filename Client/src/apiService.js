const API_BASE = import.meta.env.VITE_API_BASE_URL;

function getAuthHeaders() {
  const token = sessionStorage.getItem('access_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
  };
}

// Shared in-flight refresh promise so multiple batched API calls that all 401
// together (expired token) trigger only ONE refresh call, then all retry.
let refreshPromise = null;

async function refreshAccessToken() {
  const refreshToken = sessionStorage.getItem('refresh_token');
  if (!refreshToken) {
    throw new Error('No refresh token available. Please log in again.');
  }

  const response = await fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  let json = {};
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    json = await response.json();
  }

  if (!response.ok || !json.data?.accessToken) {
    throw new Error(json.message || 'Session expired. Please log in again.');
  }

  sessionStorage.setItem('access_token', json.data.accessToken);
  if (json.data.refreshToken) {
    sessionStorage.setItem('refresh_token', json.data.refreshToken);
  }
  return json.data.accessToken;
}

function clearSessionAndRedirect() {
  sessionStorage.clear();
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
}

export async function apiRequest(endpoint, options = {}) {
  const { method = 'GET', body, params, isRetry = false } = options;
  let url = `${API_BASE}${endpoint}`;
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, value);
      }
    });
    const qs = searchParams.toString();
    if (qs) url += `?${qs}`;
  }

  try {
    const response = await fetch(url, {
      method,
      headers: getAuthHeaders(),
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

    // Handle responses that are entirely empty gracefully without crashing the UI parser
    const contentType = response.headers.get('content-type');
    let json = {};
    if (contentType && contentType.includes('application/json')) {
      json = await response.json();
    }

    if (!response.ok) {
      // Access token expired → silently refresh once and retry the same
      // request. Auth endpoints (login/register/refresh) are excluded so a
      // wrong-password 401 is never misread as an expired session.
      const isPublicAuth = endpoint.startsWith('/auth/');
      if (response.status === 401 && !isPublicAuth && !isRetry) {
        try {
          if (!refreshPromise) {
            refreshPromise = refreshAccessToken().finally(() => { refreshPromise = null; });
          }
          await refreshPromise;
          return apiRequest(endpoint, { method, body, params, isRetry: true });
        } catch (refreshError) {
          clearSessionAndRedirect();
          throw refreshError;
        }
      }
      throw new Error(json.message || `Request failed: ${response.status}`);
    }
    return json;
  } catch (error) {
    // Elevate the catch mechanism so mobile/desktop views can intercept and render layout alert components
    console.error(`API Layer Communication Interrupted at [${endpoint}]:`, error);
    throw error;
  }
}

export async function apiPost(endpoint, body) {
  return apiRequest(endpoint, { method: 'POST', body });
}

export async function apiPatch(endpoint, body) {
  return apiRequest(endpoint, { method: 'PATCH', body });
}

export async function apiPut(endpoint, body) {
  return apiRequest(endpoint, { method: 'PUT', body });
}

export async function apiDelete(endpoint) {
  return apiRequest(endpoint, { method: 'DELETE' });
}

export async function apiGet(endpoint, params) {
  return apiRequest(endpoint, { params });
}

// ─── Auth ─────────────────────────────────────────────
export const login = async (email, password) => {
  const json = await apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  if (!json?.data?.accessToken || !json?.data?.user) {
    throw new Error(json?.message || 'Login failed: the backend returned an invalid response.');
  }
  return json.data;
};

export const register = async (payload) => {
  const json = await apiPost('/auth/register', payload);
  return json.data;
};

export const logout = async () => {
  try {
    await apiPost('/auth/logout');
  } catch {
    // ignore
  }
  sessionStorage.clear(); // Clear all data cleanly to reset responsive layout states instantly
};

export const resetPassword = async (password) => {
  return apiPost('/auth/reset-password', { password });
};

export const adminResetPassword = async (userId, password) => {
  return apiPost('/auth/admin/reset-password', { userId, password });
};

export const getUsers = async (params) => {
  const json = await apiGet('/permissions/users', params);
  return json.data?.users || [];
};

// ─── Dashboard ─────────────────────────────────────────
export const fetchDashboardData = async () => {
  try {
    const json = await apiGet('/dashboard/');
    const s = json.data?.summary || {};
    
    // Explicit fallback bounds checking to prevent UI layout engine breakage
    const todayAppointments = s.todayAppointments || 0;
    const todayRevenue = s.todayRevenue || 0;

    return {
      salonHealth: {
        appointments: todayAppointments,
        occupancy: Math.min(100, Math.round((todayAppointments / 40) * 100)),
        revenue: `\u20b9${todayRevenue.toLocaleString('en-IN')}`,
        weeklyRevenue: `\u20b9${(s.weeklyRevenue || 0).toLocaleString('en-IN')}`,
      },
      upcomingAppointments: s.upcomingAppointments || [],
      recentReports: (s.recentInvoices || []).map((inv) => ({
        id: inv.invoiceNumber,
        name: `Invoice #${inv.invoiceNumber}`,
        size: '\u2014',
        status: inv.paymentStatus ? inv.paymentStatus.charAt(0).toUpperCase() + inv.paymentStatus.slice(1) : 'Pending',
      })),
    };
  } catch (error) {
    console.error('Dashboard API failed:', error);
    return {
      salonHealth: { appointments: 0, occupancy: 0, revenue: '\u20b90' },
      upcomingAppointments: [],
      recentReports: [],
    };
  }
};

// ─── Customers ─────────────────────────────────────────
export const getCustomers = async (params) => {
  const json = await apiGet('/customers', params);
  return json.data?.customers || [];
};

export const createCustomer = async (data) => {
  const json = await apiPost('/customers', data);
  return json.data?.customer;
};

export const getCustomer = async (id) => {
  const json = await apiGet(`/customers/${id}`);
  return json.data;
};

export const updateCustomer = async (id, data) => {
  const json = await apiPatch(`/customers/${id}`, data);
  return json.data;
};

export const deleteCustomer = async (id) => {
  return apiDelete(`/customers/${id}`);
};

// ─── Appointments ──────────────────────────────────────
export const getAppointments = async (params) => {
  const json = await apiGet('/appointments', params);
  return json.data?.appointments || [];
};

export const bookAppointment = async (data) => {
  const json = await apiPost('/appointments', data);
  return json.data?.appointment;
};

export const getAppointment = async (id) => {
  const json = await apiGet(`/appointments/${id}`);
  return json.data;
};

export const updateAppointment = async (id, data) => {
  const json = await apiPatch(`/appointments/${id}`, data);
  return json.data;
};

export const cancelAppointment = async (id) => {
  return apiPatch(`/appointments/${id}/cancel`);
};

// ─── Services ──────────────────────────────────────────
export const getServices = async (params) => {
  const json = await apiGet('/services', params);
  return json.data?.services || [];
};

export const createService = async (data) => {
  const json = await apiPost('/services', data);
  return json.data?.service;
};

export const getService = async (id) => {
  const json = await apiGet(`/services/${id}`);
  return json.data;
};

export const updateService = async (id, data) => {
  const json = await apiPatch(`/services/${id}`, data);
  return json.data;
};

export const deleteService = async (id) => {
  return apiDelete(`/services/${id}`);
};

// ─── Staff ─────────────────────────────────────────────
export const getStaff = async (params) => {
  const json = await apiGet('/staff', params);
  return json.data?.staff || [];
};

export const createStaff = async (data) => {
  const json = await apiPost('/staff', data);
  return json.data?.staff;
};

export const getStaffMember = async (id) => {
  const json = await apiGet(`/staff/${id}`);
  return json.data;
};

export const updateStaff = async (id, data) => {
  const json = await apiPatch(`/staff/${id}`, data);
  return json.data;
};

export const deleteStaff = async (id) => {
  const json = await apiDelete(`/staff/${id}`);
  return json.data;
};

export const markAttendance = async (staffId, data) => {
  const json = await apiPost(`/staff/${staffId}/attendance`, data);
  return json.data;
};

export const getStaffPerformance = async (staffId) => {
  const json = await apiGet(`/staff/${staffId}/performance`);
  return json.data;
};

// ─── Invoices ──────────────────────────────────────────
export const getInvoices = async (params) => {
  const json = await apiGet('/invoices', params);
  return json.data?.invoices || [];
};

export const createInvoice = async (data) => {
  const json = await apiPost('/invoices', data);
  return json.data;
};

export const getInvoice = async (id) => {
  const json = await apiGet(`/invoices/${id}`);
  return json.data;
};

export const updateInvoice = async (id, data) => {
  return apiPatch(`/invoices/${id}`, data);
};

export const deleteInvoice = async (id) => {
  return apiDelete(`/invoices/${id}`);
};

// ─── Inventory ─────────────────────────────────────────
export const getInventory = async (params) => {
  const json = await apiGet('/inventory', params);
  return json.data?.inventory || [];
};

export const addProduct = async (data) => {
  const json = await apiPost('/inventory', data);
  return json.data;
};

export const updateProduct = async (id, data) => {
  return apiPatch(`/inventory/${id}`, data);
};

export const deleteProduct = async (id) => {
  return apiDelete(`/inventory/${id}`);
};

// ─── Attendance ────────────────────────────────────────
export const getAllAttendance = async (params) => {
  const json = await apiGet('/attendance', params);
  return json.data?.attendance || [];
};

export const getMyAttendance = async (params) => {
  const json = await apiGet('/attendance/me', params);
  return json.data || [];
};

export const updateAttendance = async (id, data) => {
  const json = await apiPatch(`/attendance/${id}`, data);
  return json.data?.attendance;
};

// ─── Reports ───────────────────────────────────────────
export const getSalesSummary = async (params) => {
  return apiGet('/reports/sales', params);
};

export const getMonthlyRevenue = async (params) => {
  return apiGet('/reports/revenue/monthly', params);
};

export const getTopServices = async (params) => {
  return apiGet('/reports/services/top', params);
};

export const getStaffPerformanceReport = async (params) => {
  return apiGet('/reports/staff/performance', params);
};

export const getMembershipReports = async (params) => {
  return apiGet('/reports/memberships', params);
};

// ─── Membership Plans ──────────────────────────────────
export const getMembershipPlans = async (params) => {
  const json = await apiGet('/membership-plans', params);
  return json.data?.plans || [];
};

export const getMembershipPlan = async (id) => {
  const json = await apiGet(`/membership-plans/${id}`);
  return json.data;
};

export const createMembershipPlan = async (data) => {
  const json = await apiPost('/membership-plans', data);
  return json.data?.plan;
};

export const updateMembershipPlan = async (id, data) => {
  const json = await apiPatch(`/membership-plans/${id}`, data);
  return json.data?.plan;
};

export const duplicateMembershipPlan = async (id) => {
  const json = await apiPost(`/membership-plans/${id}/duplicate`);
  return json.data?.plan;
};

export const deleteMembershipPlan = async (id) => {
  return apiDelete(`/membership-plans/${id}`);
};

// ─── Subscriptions ─────────────────────────────────────
export const getSubscriptions = async (params) => {
  const json = await apiGet('/subscriptions', params);
  return json.data?.subscriptions || [];
};

export const getSubscription = async (id) => {
  const json = await apiGet(`/subscriptions/${id}`);
  return json.data?.subscription;
};

export const createSubscription = async (data) => {
  const json = await apiPost('/subscriptions', data);
  return json.data?.subscription;
};

export const useSubscription = async (id, data) => {
  const json = await apiPost(`/subscriptions/${id}/use`, data);
  return json.data;
};

export const cancelSubscription = async (id) => {
  const json = await apiPatch(`/subscriptions/${id}/cancel`);
  return json.data?.subscription;
};

// ─── Enquiries ─────────────────────────────────────────
export const getEnquiries = async (params) => {
  const json = await apiGet('/enquiries', params);
  return json.data?.enquiries || [];
};

export const createEnquiry = async (data) => {
  const json = await apiPost('/enquiries', data);
  return json.data?.enquiry;
};

export const updateEnquiry = async (id, data) => {
  const json = await apiPatch(`/enquiries/${id}`, data);
  return json.data?.enquiry;
};

export const convertEnquiry = async (id) => {
  const json = await apiPost(`/enquiries/${id}/convert`);
  return json.data;
};

// ─── Membership Settings ───────────────────────────────
export const getMembershipSettings = async () => {
  const json = await apiGet('/membership-settings');
  return json.data?.settings;
};

export const updateMembershipSettings = async (data) => {
  const json = await apiPut('/membership-settings', data);
  return json.data?.settings;
};