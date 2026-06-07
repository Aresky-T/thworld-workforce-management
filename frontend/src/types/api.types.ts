import type { AxiosError, AxiosResponse } from "axios";

export type ApiPromise<T> = Promise<AxiosResponse<ApiResponse<T>>>;
export type ApiAxiosError = AxiosError<ApiError>;

export interface PageableParams {
    page: number;
    size: number;
    sort?: string[];
}

export interface PaginatedResponse<T> {
    content: T[];
    totalElements: number;
    totalPages: number;
    size: number;
    number: number;
}

export interface ApiError {
    code: string;
    message: string;
    details?: Record<string, string>;
}

export interface ApiResponse<T> {
    success: boolean;
    message: string;
    data?: T;
    error?: ApiError;
    timestamp: number;
}

export interface SpringPage<T> {
    content: T[];
    pageable?: {
        sort?: {
            empty: boolean;
            sorted: boolean;
            unsorted: boolean;
        };
        offset?: number;
        pageNumber?: number;
        pageSize?: number;
        paged?: boolean;
        unpaged?: boolean;
    };
    totalElements: number;
    totalPages: number;
    last: boolean;
    size: number;
    number: number;
    sort?: {
        empty: boolean;
        sorted: boolean;
        unsorted: boolean;
    };
    numberOfElements: number;
    first: boolean;
    empty: boolean;
}
