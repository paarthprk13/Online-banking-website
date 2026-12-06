const BASE = '';

async function request(url, options = {}) {
    const res = await fetch(BASE + url, {
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...options.headers },
        ...options,
    });
    const data = await res.json();
    return { status: res.status, data };
}

export async function getMe() {
    return request('/api/me');
}

export async function login(email, password) {
    return request('/api/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
    });
}

export async function logout() {
    return request('/api/logout', { method: 'POST' });
}

export async function getDashboard() {
    return request('/api/dashboard');
}

export async function getProfile() {
    return request('/api/profile');
}

export async function getHistory(accountId) {
    return request(`/api/history/${accountId}`);
}

export async function getForecast(accountId) {
    return request(`/api/forecast/${accountId}`);
}

export async function postTransfer(payload) {
    return request('/api/transfer', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
}
