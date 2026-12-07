import type { PageableParams, SortItem } from '@/types/api.types';

export const getBaseURL = () => {
    const envGateway = (window as any)._env_?.API_GATEWAY_URL;
    if (envGateway !== undefined) return envGateway;
    return import.meta.env.VITE_API_GATEWAY_URL || '';
};

export const buildQueryParams = (params: any, pageable?: PageableParams) => {
    const query = new URLSearchParams();
    Object.keys(params).forEach((key) => {
        if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
            query.append(key, String(params[key]));
        }
    });
    if (pageable) {
        if (pageable.page !== undefined) query.append('page', String(pageable.page));
        if (pageable.size !== undefined) query.append('size', String(pageable.size));
        if (pageable.sort) {
            pageable.sort.forEach((s) => query.append('sort', s));
        }
    }
    const queryString = query.toString();
    return queryString ? `?${queryString}` : '';
};

export const buildSortParam = (sorts: SortItem[]) => sorts.map((s) => `${s.colId},${s.direction.toUpperCase()}`);