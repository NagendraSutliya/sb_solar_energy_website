/**
 * SB Solar Energy API Service Client
 * Connects frontend to the Node.js Express REST API & MySQL database
 */

export const API_BASE_URL = import.meta.env.VITE_API_URL || (
  typeof window !== 'undefined' && window.location.hostname.includes('sbsolarenergy.in')
    ? '/api'
    : 'https://sbsolarenergy.in/api'
);

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (netErr: any) {
    throw new Error(`Database server is unreachable at ${API_BASE_URL}. (${netErr?.message || 'Network error'})`);
  }

  // Graceful fallback for Apache / LiteSpeed setups where mod_rewrite might be restricted
  if (response.status === 404) {
    let fallbackEndpoint = '';
    if (endpoint.startsWith('/auth/login')) {
      fallbackEndpoint = '/auth.php?action=login';
    } else if (endpoint.startsWith('/auth/register')) {
      fallbackEndpoint = '/auth.php?action=register';
    } else {
      const [path, query] = endpoint.split('?');
      fallbackEndpoint = `${path}.php${query ? `?${query}` : ''}`;
    }

    if (fallbackEndpoint) {
      try {
        const fallbackRes = await fetch(`${API_BASE_URL}${fallbackEndpoint}`, { ...options, headers });
        if (fallbackRes.status !== 404) {
          response = fallbackRes;
        }
      } catch {
        // keep original response
      }
    }
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Database error (${response.status}): ${response.statusText}`);
  }

  return response.json();
}

// ==================== AUTH API ====================
export const authApi = {
  login: (data: { email: string; password: string; role?: 'admin' | 'customer' }) =>
    request<{ success: boolean; token: string; user: any; message?: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  register: (data: { name: string; email: string; password: string; phone?: string; role?: 'admin' | 'customer' }) =>
    request<{ success: boolean; data: any; message?: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// ==================== COMPLAINTS API ====================
export const complaintsApi = {
  getAll: (params?: { status?: string; email?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.set('status', params.status);
    if (params?.email) searchParams.set('email', params.email);
    const qs = searchParams.toString();
    return request<{ success: boolean; data: any[] }>(`/complaints${qs ? `?${qs}` : ''}`);
  },
  create: (data: {
    category: string;
    sub_category?: string;
    nature: string;
    description?: string;
    customer_name?: string;
    customer_email?: string;
    customer_phone?: string;
  }) =>
    request<{ success: boolean; data: any; message?: string }>('/complaints', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateStatus: (id: string | number, status: string) =>
    request<{ success: boolean; message: string }>(`/complaints/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),
};

// ==================== LEADS API ====================
export const leadsApi = {
  getAll: (params?: { status?: string; search?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.set('status', params.status);
    if (params?.search) searchParams.set('search', params.search);
    const qs = searchParams.toString();
    return request<{ success: boolean; data: any[] }>(`/leads${qs ? `?${qs}` : ''}`);
  },
  getById: (id: string | number) => request<{ success: boolean; data: any }>(`/leads/${id}`),
  create: (data: any) => request<{ success: boolean; data: any }>('/leads', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string | number, data: any) => request<{ success: boolean; data: any }>(`/leads/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string | number) => request<{ success: boolean; message: string }>(`/leads/${id}`, { method: 'DELETE' }),
};

// ==================== DEALS API ====================
export const dealsApi = {
  getAll: (params?: { stage?: string; owner?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.stage) searchParams.set('stage', params.stage);
    if (params?.owner) searchParams.set('owner', params.owner);
    const qs = searchParams.toString();
    return request<{ success: boolean; data: any[] }>(`/deals${qs ? `?${qs}` : ''}`);
  },
  create: (data: any) => request<{ success: boolean; data: any }>('/deals', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string | number, data: any) => request<{ success: boolean; data: any }>(`/deals/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string | number) => request<{ success: boolean; message: string }>(`/deals/${id}`, { method: 'DELETE' }),
};

// ==================== CONTACTS API ====================
export const contactsApi = {
  getAll: (params?: { tag?: string; search?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.tag) searchParams.set('tag', params.tag);
    if (params?.search) searchParams.set('search', params.search);
    const qs = searchParams.toString();
    return request<{ success: boolean; data: any[] }>(`/contacts${qs ? `?${qs}` : ''}`);
  },
  create: (data: any) => request<{ success: boolean; data: any }>('/contacts', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string | number, data: any) => request<{ success: boolean; data: any }>(`/contacts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string | number) => request<{ success: boolean; message: string }>(`/contacts/${id}`, { method: 'DELETE' }),
};

// ==================== TASKS API ====================
export const tasksApi = {
  getAll: (params?: { section?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.section) searchParams.set('section', params.section);
    const qs = searchParams.toString();
    return request<{ success: boolean; data: any[] }>(`/tasks${qs ? `?${qs}` : ''}`);
  },
  create: (data: any) => request<{ success: boolean; data: any }>('/tasks', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string | number, data: any) => request<{ success: boolean; data: any }>(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string | number) => request<{ success: boolean; message: string }>(`/tasks/${id}`, { method: 'DELETE' }),
};

// ==================== VENDORS API ====================
export const vendorsApi = {
  getAll: (params?: { district?: string; status?: string; type?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.district) searchParams.set('district', params.district);
    if (params?.status) searchParams.set('status', params.status);
    if (params?.type) searchParams.set('type', params.type);
    const qs = searchParams.toString();
    return request<{ success: boolean; data: any[] }>(`/vendors${qs ? `?${qs}` : ''}`);
  },
  create: (data: any) => request<{ success: boolean; data: any }>('/vendors', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string | number, data: any) => request<{ success: boolean; data: any }>(`/vendors/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string | number) => request<{ success: boolean; message: string }>(`/vendors/${id}`, { method: 'DELETE' }),
};

// ==================== QUOTES API ====================
export const quotesApi = {
  getAll: () => request<{ success: boolean; data: any[] }>('/quotes'),
  create: (data: any) => request<{ success: boolean; data: any }>('/quotes', { method: 'POST', body: JSON.stringify(data) }),
};

// ==================== USERS API ====================
export const usersApi = {
  getAll: () => request<{ success: boolean; data: any[] }>('/users'),
  create: (data: { name: string; email: string; role?: string; phone?: string; password?: string }) =>
    request<{ success: boolean; data: any }>('/users', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string | number, data: any) =>
    request<{ success: boolean; data: any }>(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string | number) =>
    request<{ success: boolean; message: string }>(`/users/${id}`, { method: 'DELETE' }),
};

// ==================== NEWS & UPDATES (BLOG) API ====================
export interface NewsItem {
  id: number | string;
  title: string;
  brief: string;
  image_url?: string;
  category?: string;
  link?: string;
  is_active?: number | boolean;
  created_at?: string;
  updated_at?: string;
}

export const newsApi = {
  getAll: (adminView: boolean = false) =>
    request<{ success: boolean; data: NewsItem[]; count?: number }>(`/news${adminView ? '?all=1' : ''}`),
  getById: (id: string | number) =>
    request<{ success: boolean; data: NewsItem }>(`/news/${id}`),
  create: (data: {
    title: string;
    brief: string;
    image_url?: string;
    category?: string;
    link?: string;
    is_active?: number | boolean;
  }) => request<{ success: boolean; data: NewsItem; message?: string }>('/news', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string | number, data: Partial<NewsItem>) =>
    request<{ success: boolean; data: NewsItem; message?: string }>(`/news/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string | number) =>
    request<{ success: boolean; message: string }>(`/news/${id}`, { method: 'DELETE' }),
};

// ==================== UPLOAD API ====================
export const uploadApi = {
  uploadImage: async (base64OrFile: string | File): Promise<{ success: boolean; url: string }> => {
    if (typeof base64OrFile === 'string') {
      return request<{ success: boolean; url: string }>('/upload', {
        method: 'POST',
        body: JSON.stringify({ image: base64OrFile }),
      });
    } else {
      const formData = new FormData();
      formData.append('image', base64OrFile);
      const url = `${API_BASE_URL}/upload`;
      const res = await fetch(url, {
        method: 'POST',
        body: formData,
      });
      if (res.status === 404) {
        const fallbackRes = await fetch(`${API_BASE_URL}/upload.php`, {
          method: 'POST',
          body: formData,
        });
        if (fallbackRes.ok) return fallbackRes.json();
      }
      if (!res.ok) throw new Error('Upload failed');
      return res.json();
    }
  },
};

// Health Check
export const checkBackendHealth = async () => {
  try {
    const res = await fetch(`${API_BASE_URL}/health.php`);
    return res.ok;
  } catch {
    return false;
  }
};
