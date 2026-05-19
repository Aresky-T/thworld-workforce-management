export const AUTH_API_BASE = 'http://localhost:8083/api/v1/auth';
export const USER_API_BASE = 'http://localhost:8083/api/v1/users';
export const COMMON_API_BASE = 'http://localhost:8082/api/v1';
export const SCHEDULE_API_BASE = 'http://localhost:8081/api/v1/schedules';

// Helpers
export function getHeaders() {
    const token = localStorage.getItem("accessToken");
    const headers = {
        'Content-Type': 'application/json'
    };
    if (token) {
        if (token.toLowerCase().startsWith('bearer ')) {
            headers['Authorization'] = token;
        } else {
            headers['Authorization'] = `Bearer ${token}`;
        }
    }
    return headers;
}

export function buildPageableParams({
    page = 0,
    size = 10,
    sort = []
}) {
    const params = new URLSearchParams();

    params.append('page', page);
    params.append('size', size);

    sort.forEach(s => params.append('sort', s));

    return params;
}