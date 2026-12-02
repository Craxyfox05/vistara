import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  redirectToHome,
  saveSession,
} from './authState';

// Relative `/api` works with the Vite dev proxy and a same-origin reverse proxy
// in production. Override with VITE_API_BASE when the API is on another host.
export const API_BASE = (import.meta.env.VITE_API_BASE || '/api').replace(/\/$/, '');

function getAuthHeaders() {
  const token = getAccessToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
  };
}

// ─── High-Speed In-Memory Cache for Master Data ───────────────
const apiCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export async function fetchWithCache(key, fetcherFn) {
  const cached = apiCache.get(key);
  const now = Date.now();
  if (cached && (now - cached.timestamp < CACHE_TTL_MS)) {
    return cached.data;
  }
  const result = await fetcherFn();
  apiCache.set(key, { timestamp: now, data: result });
  return result;
}

export function invalidateCache(keyPrefix) {
  if (!keyPrefix) {
    apiCache.clear();
    return;
  }
  for (const key of apiCache.keys()) {
    if (key.startsWith(keyPrefix)) {
      apiCache.delete(key);
    }
  }
}

// Helper to reliably extract arrays from any backend response structure
function extractArray(json, preferredKey) {
  if (!json) return [];
  if (Array.isArray(json)) return json;
  if (preferredKey && Array.isArray(json[preferredKey])) return json[preferredKey];
  if (preferredKey && Array.isArray(json?.data?.[preferredKey])) return json.data[preferredKey];
  if (Array.isArray(json?.data)) return json.data;
  if (Array.isArray(json?.data?.rows)) return json.data.rows;
  if (Array.isArray(json?.rows)) return json.rows;
  return [];
}

const PUBLIC_AUTH_ENDPOINTS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
]);

let refreshPromise = null;

async function refreshAccessToken() {
  const refreshToken = getRefreshToken();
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

  saveSession({
    accessToken: json.data.accessToken,
    refreshToken: json.data.refreshToken,
  });
  return json.data.accessToken;
}

function clearSessionAndRedirect() {
  clearSession();
  redirectToHome();
}

async function apiRequest(endpoint, options = {}) {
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

    const contentType = response.headers.get('content-type');
    let json = {};
    if (contentType && contentType.includes('application/json')) {
      json = await response.json();
    }

    if (!response.ok) {
      const isPublicAuth = PUBLIC_AUTH_ENDPOINTS.has(endpoint);
      const isSessionFailure = response.status === 401 || (
        response.status === 403
        && /\b(token|session|authenticat|unauthori[sz]|login again)\b/i.test(json.message || '')
      );
      if (isSessionFailure && !isPublicAuth) {
        if (!isRetry) {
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

        clearSessionAndRedirect();
      }
      throw new Error(json.message || `Request failed: ${response.status}`);
    }
    return json;
  } catch (error) {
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
  } finally {
    clearSession();
    invalidateCache();
  }
};

export const getCurrentUser = async () => {
  const json = await apiGet('/auth/me');
  return json.data?.user || json.user || json.data || null;
};

export const resetPassword = async (password) => {
  const json = await apiPost('/auth/reset-password', { password });
  return json.data;
};

export const adminResetPassword = async (userId, password) => {
  return apiPost('/auth/admin/reset-password', { userId, password });
};

export const getUsers = async (params) => {
  const json = await apiGet('/permissions/users', params);
  return extractArray(json, 'users');
};

// ─── Dashboard ─────────────────────────────────────────
export const fetchDashboardData = async () => {
  try {
    const json = await apiGet('/dashboard/', { _t: Date.now() });
    return json;
  } catch (error) {
    console.error('Dashboard API failed:', error);
    return {
      success: false,
      data: {
        summary: {
          todayAppointments: 0,
          todayRevenue: 0,
          weeklyRevenue: 0,
          todayInvoices: 0,
          todayMemberships: 0,
          todaySessionsDeducted: 0,
          todayDailySales: [],
        },
      },
    };
  }
};

// ─── Customers ─────────────────────────────────────────
export const getCustomers = async (params) => {
  const json = await apiGet('/customers', params);
  return extractArray(json, 'customers');
};

export const createCustomer = async (data) => {
  const json = await apiPost('/customers', data);
  return json.data?.customer || json.customer || json.data;
};

export const getCustomer = async (id) => {
  const json = await apiGet(`/customers/${id}`);
  return json.data || json;
};

export const updateCustomer = async (id, data) => {
  const json = await apiPatch(`/customers/${id}`, data);
  return json.data || json;
};

export const deleteCustomer = async (id) => {
  return apiDelete(`/customers/${id}`);
};

// ─── Appointments ──────────────────────────────────────
export const getAppointments = async (params) => {
  const json = await apiGet('/appointments', params);
  return extractArray(json, 'appointments');
};

export const bookAppointment = async (data) => {
  const json = await apiPost('/appointments', data);
  return json.data?.appointment || json.appointment || json.data;
};

export const getAppointment = async (id) => {
  const json = await apiGet(`/appointments/${id}`);
  return json.data || json;
};

export const updateAppointment = async (id, data) => {
  const json = await apiPatch(`/appointments/${id}`, data);
  return json.data || json;
};

export const cancelAppointment = async (id) => {
  return apiPatch(`/appointments/${id}/cancel`);
};

// ─── Services (Cached & Robust) ────────────────────────
export const getServices = async (params) => {
  const cacheKey = params ? `services_${JSON.stringify(params)}` : 'services_default';
  return fetchWithCache(cacheKey, async () => {
    const json = await apiGet('/services', params);
    return extractArray(json, 'services');
  });
};

export const createService = async (data) => {
  const json = await apiPost('/services', data);
  invalidateCache('services_');
  return json.data?.service || json.service || json.data;
};

export const getService = async (id) => {
  const json = await apiGet(`/services/${id}`);
  return json.data || json;
};

export const updateService = async (id, data) => {
  const json = await apiPatch(`/services/${id}`, data);
  invalidateCache('services_');
  return json.data || json;
};

export const deleteService = async (id) => {
  const res = await apiDelete(`/services/${id}`);
  invalidateCache('services_');
  return res;
};

// ─── Staff (Cached & Robust) ───────────────────────────
export const getStaff = async (params) => {
  const cacheKey = params ? `staff_${JSON.stringify(params)}` : 'staff_default';
  return fetchWithCache(cacheKey, async () => {
    const json = await apiGet('/staff', params);
    return extractArray(json, 'staff');
  });
};

export const createStaff = async (data) => {
  const json = await apiPost('/staff', data);
  invalidateCache('staff_');
  return json.data?.staff || json.staff || json.data;
};

export const getStaffMember = async (id) => {
  const json = await apiGet(`/staff/${id}`);
  return json.data || json;
};

export const updateStaff = async (id, data) => {
  const json = await apiPatch(`/staff/${id}`, data);
  invalidateCache('staff_');
  return json.data || json;
};

export const deleteStaff = async (id) => {
  const json = await apiDelete(`/staff/${id}`);
  invalidateCache('staff_');
  return json.data || json;
};

export const markAttendance = async (staffId, data) => {
  const json = await apiPost(`/staff/${staffId}/attendance`, data);
  return json.data || json;
};

export const getStaffPerformance = async (staffId) => {
  const json = await apiGet(`/staff/${staffId}/performance`);
  return json.data || json;
};

// ─── Invoices ──────────────────────────────────────────
export const getInvoices = async (params) => {
  const json = await apiGet('/invoices', params);
  return extractArray(json, 'invoices');
};

export const createInvoice = async (data) => {
  const json = await apiPost('/invoices', data);
  return json.data || json;
};

export const getInvoice = async (id) => {
  const json = await apiGet(`/invoices/${id}`);
  return json.data || json;
};

export const updateInvoice = async (id, data) => {
  return apiPatch(`/invoices/${id}`, data);
};

export const deleteInvoice = async (id) => {
  return apiDelete(`/invoices/${id}`);
};

// ─── Membership History (Dedicated) ─────────────────────
export const getMembershipHistory = async (params) => {
  const json = await apiGet('/membership-history', params);
  return extractArray(json, 'memberships');
};

// ─── Inventory ─────────────────────────────────────────
export const getInventory = async (params) => {
  const json = await apiGet('/inventory', params);
  return extractArray(json, 'inventory');
};

export const addProduct = async (data) => {
  const json = await apiPost('/inventory', data);
  return json.data || json;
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
  return extractArray(json, 'attendance');
};

export const getMyAttendance = async (params) => {
  const json = await apiGet('/attendance/me', params);
  return extractArray(json, 'attendance');
};

export const updateAttendance = async (id, data) => {
  const json = await apiPatch(`/attendance/${id}`, data);
  return json.data?.attendance || json;
};

// ─── Membership Plans (Cached) ─────────────────────────
export const getMembershipPlans = async (params) => {
  const cacheKey = params ? `plans_${JSON.stringify(params)}` : 'plans_default';
  return fetchWithCache(cacheKey, async () => {
    const json = await apiGet('/membership-plans', params);
    return extractArray(json, 'plans');
  });
};

export const getMembershipPlan = async (id) => {
  const json = await apiGet(`/membership-plans/${id}`);
  return json.data || json;
};

export const createMembershipPlan = async (data) => {
  const json = await apiPost('/membership-plans', data);
  invalidateCache('plans_');
  return json.data?.plan || json.plan || json.data;
};

export const updateMembershipPlan = async (id, data) => {
  const json = await apiPatch(`/membership-plans/${id}`, data);
  invalidateCache('plans_');
  return json.data?.plan || json.plan || json.data;
};

export const duplicateMembershipPlan = async (id) => {
  const json = await apiPost(`/membership-plans/${id}/duplicate`);
  invalidateCache('plans_');
  return json.data?.plan || json.plan || json.data;
};

export const deleteMembershipPlan = async (id) => {
  const res = await apiDelete(`/membership-plans/${id}`);
  invalidateCache('plans_');
  return res;
};

// ─── Subscriptions ─────────────────────────────────────
export const getSubscriptions = async (params) => {
  const json = await apiGet('/subscriptions', params);
  return extractArray(json, 'subscriptions');
};

export const getSubscription = async (id) => {
  const json = await apiGet(`/subscriptions/${id}`);
  return json.data?.subscription || json.subscription || json.data;
};

export const createSubscription = async (data) => {
  const json = await apiPost('/subscriptions', data);
  return json.data?.subscription || json.subscription || json.data;
};

export const useSubscription = async (id, data) => {
  const json = await apiPost(`/subscriptions/${id}/use`, data);
  return json.data || json;
};

export const cancelSubscription = async (id) => {
  const json = await apiPatch(`/subscriptions/${id}/cancel`);
  return json.data?.subscription || json.subscription || json.data;
};

// ─── Enquiries ─────────────────────────────────────────
export const getEnquiries = async (params) => {
  const json = await apiGet('/enquiries', params);
  return extractArray(json, 'enquiries');
};

export const getEnquiry = async (id) => {
  const json = await apiGet(`/enquiries/${id}`);
  return json.data?.enquiry || json.enquiry || json.data;
};

export const createEnquiry = async (data) => {
  const json = await apiPost('/enquiries', data);
  return json.data?.enquiry || json.enquiry || json.data;
};

// Alias export for backward compatibility
export const createCustomerEnquiry = createEnquiry;

export const updateEnquiry = async (id, data) => {
  const json = await apiPatch(`/enquiries/${id}`, data);
  return json.data?.enquiry || json.enquiry || json.data;
};

export const convertEnquiry = async (id) => {
  const json = await apiPost(`/enquiries/${id}/convert`);
  return json.data || json;
};

export const deleteEnquiry = async (id) => {
  return apiDelete(`/enquiries/${id}`);
};

// ─── Membership Settings (Cached) ──────────────────────
export const getMembershipSettings = async () => {
  return fetchWithCache('membership_settings', async () => {
    const json = await apiGet('/membership-settings');
    return json.data?.settings || json.data || json.settings || {};
  });
};

export const updateMembershipSettings = async (data) => {
  const json = await apiPut('/membership-settings', data);
  invalidateCache('membership_settings');
  return json.data?.settings || json.data || json.settings;
};