const RAW_BASE = import.meta.env.VITE_API_URL || '/api';
export const API_BASE_URL = RAW_BASE.replace(/\/+$/, '');

const TOKEN_KEY = 'unievents_token';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export class ApiClientError extends Error {
  constructor(message, status, code = null, details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    body:
      options.body && typeof options.body !== 'string'
        ? JSON.stringify(options.body)
        : options.body,
  });

  if (options.responseType === 'blob') {
    if (!response.ok) {
      let msg = `Request failed (${response.status})`;
      try {
        const json = await response.json();
        msg = json.message || msg;
      } catch {
        // ignore
      }
      throw new ApiClientError(msg, response.status);
    }
    return response.blob();
  }

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    throw new ApiClientError(
      data?.message || `Request failed with status ${response.status}`,
      response.status,
      data?.code || null,
      data?.details || null
    );
  }

  return data;
}

export const api = {
  // Auth
  login: (body) => apiRequest('/auth/login', { method: 'POST', body }),
  register: (body) => apiRequest('/auth/register', { method: 'POST', body }),
  me: () => apiRequest('/auth/me'),
  updateMe: (body) => apiRequest('/auth/me', { method: 'PUT', body }),

  // Events
  listEvents: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/events${suffix}`);
  },
  getEvent: (id) => apiRequest(`/events/${id}`),
  createEvent: (body) => apiRequest('/events', { method: 'POST', body }),
  updateEvent: (id, body) => apiRequest(`/events/${id}`, { method: 'PUT', body }),
  cancelEvent: (id, reason = '') =>
    apiRequest(`/events/${id}/cancel`, { method: 'PATCH', body: { reason } }),
  deleteEvent: (id) => apiRequest(`/events/${id}`, { method: 'DELETE' }),
  updateEventOrganizers: (id, authorizedOrganizers) =>
    apiRequest(`/events/${id}/organizers`, {
      method: 'PUT',
      body: { authorizedOrganizers },
    }),

  // Registrations
  registerForEvent: (id) => apiRequest(`/events/${id}/register`, { method: 'POST' }),
  myRegistrations: (status = 'all') => apiRequest(`/registrations/my?status=${encodeURIComponent(status)}`),
  cancelRegistration: (id) => apiRequest(`/registrations/${id}`, { method: 'DELETE' }),
  getEventRegistrations: (id, params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/events/${id}/registrations${suffix}`);
  },
  updateAttendeeStatus: (eventId, regId, body) =>
    apiRequest(`/events/${eventId}/registrations/${regId}/status`, { method: 'PATCH', body }),
  exportAttendeesCsv: (eventId) =>
    apiRequest(`/events/${eventId}/registrations/export`, { responseType: 'blob' }),

  // Dashboards
  studentDashboard: () => apiRequest('/dashboard/student'),
  organizerDashboard: () => apiRequest('/dashboard/organizer'),
  adminDashboard: () => apiRequest('/dashboard/admin'),

  // Admin
  listUsers: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/admin/users${suffix}`);
  },
  listOrganizers: () => apiRequest('/admin/organizers'),
  createUser: (body) => apiRequest('/admin/users', { method: 'POST', body }),
  updateUserRole: (id, body) =>
    apiRequest(`/admin/users/${id}/role`, { method: 'PATCH', body }),

  // Notifications
  listNotifications: () => apiRequest('/notifications'),
  markNotificationRead: (id) => apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => apiRequest('/notifications/read-all', { method: 'PATCH' }),
};
