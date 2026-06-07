import { AUTH_API_BASE } from '../api/index.js';

export function signinApi({ username, password }) {
    return fetch(`${AUTH_API_BASE}/signin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });
}

export function signOutApi() {
    return fetch(`${AUTH_API_BASE}/sign-out`, { method: 'POST', credentials: 'include' });
}