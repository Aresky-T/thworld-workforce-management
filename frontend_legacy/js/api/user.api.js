import { getHeaders, USER_API_BASE } from "../api/index.js";

export function getUserByUsernameApi(username) {
    return fetch(`${USER_API_BASE}/username/${username}`, {
        method: 'GET',
        headers: getHeaders()
    });
}