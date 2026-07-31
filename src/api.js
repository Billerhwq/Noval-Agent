const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:3000/v1';

let accessToken = '';
let refreshPromise = null;

async function parseResponse(response) {
  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.error?.message || '请求失败，请稍后重试。');
    error.code = body.error?.code || 'REQUEST_FAILED';
    error.status = response.status;
    error.details = body.error?.details;
    throw error;
  }
  return body;
}

async function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then(parseResponse)
      .then((session) => {
        accessToken = session.accessToken;
        return session;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function request(path, options = {}, retry = true) {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('content-type')) headers.set('content-type', 'application/json');
  if (accessToken) headers.set('authorization', `Bearer ${accessToken}`);

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (response.status === 401 && retry && !path.startsWith('/auth/')) {
    await refreshSession();
    return request(path, options, false);
  }
  return parseResponse(response);
}

async function authenticate(path, payload) {
  const session = await request(path, { method: 'POST', body: JSON.stringify(payload) }, false);
  accessToken = session.accessToken;
  return session;
}

export const api = {
  restore: refreshSession,
  register: (payload) => authenticate('/auth/register', payload),
  login: (payload) => authenticate('/auth/login', payload),
  async logout() {
    try {
      await request('/auth/logout', { method: 'POST' }, false);
    } finally {
      accessToken = '';
    }
  },
  listWorkspaces: () => request('/workspaces'),
  listProjects: () => request('/projects'),
  createProject: (payload) => request('/projects', { method: 'POST', body: JSON.stringify(payload) }),
  dashboard: (projectId) => request(`/projects/${projectId}/dashboard`),
  manuscriptTree: (projectId) => request(`/projects/${projectId}/manuscript-tree`),
  createNode: (projectId, payload) => request(`/projects/${projectId}/manuscript-nodes`, { method: 'POST', body: JSON.stringify(payload) }),
  updatePlan: (sceneId, payload) => request(`/scenes/${sceneId}/plan`, { method: 'PATCH', body: JSON.stringify(payload) }),
  reorderScenes: (chapterId, payload) => request(`/chapters/${chapterId}/scene-order`, { method: 'POST', body: JSON.stringify(payload) }),
  document: (sceneId) => request(`/scenes/${sceneId}/document`),
  saveDraft: (sceneId, payload, idempotencyKey) => request(`/scenes/${sceneId}/draft`, {
    method: 'PUT',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(payload),
  }),
  revisions: (sceneId) => request(`/scenes/${sceneId}/revisions`),
  restoreRevision: (sceneId, payload, idempotencyKey) => request(`/scenes/${sceneId}/restore`, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(payload),
  }),
  updateWorkPosition: (projectId, sceneId) => request(`/projects/${projectId}/work-position`, { method: 'POST', body: JSON.stringify({ sceneId }) }),
  listEntities: (projectId) => request(`/projects/${projectId}/entities`),
  createEntity: (projectId, payload) => request(`/projects/${projectId}/entities`, { method: 'POST', body: JSON.stringify(payload) }),
  updateEntity: (id, payload) => request(`/entities/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  archiveEntity: (id) => request(`/entities/${id}`, { method: 'DELETE' }),
  listThreads: (projectId) => request(`/projects/${projectId}/threads`),
  createThread: (projectId, payload) => request(`/projects/${projectId}/threads`, { method: 'POST', body: JSON.stringify(payload) }),
  updateThread: (id, payload) => request(`/threads/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  archiveThread: (id) => request(`/threads/${id}`, { method: 'DELETE' }),
};
