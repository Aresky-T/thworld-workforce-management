import axios, {
    type AxiosInstance,
    type InternalAxiosRequestConfig,
    type AxiosResponse,
    type AxiosError,
    type AxiosRequestConfig,
    type AxiosRequestHeaders
} from "axios";
import event, { AUTH_EVENTS } from "@/events";
import ConsoleLogger from "@/logger";
import qs from 'qs';
import { authServiceApi } from "@/apis/services/auth";
import type { ApiPromise } from "@/types/api.types";
import { getBaseURL } from "../config";

declare module 'axios' {
    interface InternalAxiosRequestConfig {
        _retry?: boolean;
    }
}

class BaseService {
    // private withAuth: boolean;
    private accessToken: string | null;
    private logger: ConsoleLogger;
    protected client: AxiosInstance;

    // -- Static shared state
    private static refreshTokenPromise: ApiPromise<string> | null = null;
    private static retryApisQueue: Array<{
        resolve: (value: unknown) => void;
        reject: (error: unknown) => void;
        config: InternalAxiosRequestConfig;
    }> = [];

    private static flushQueue(newAccessToken: string | null, error?: unknown) {
        BaseService.retryApisQueue.forEach(({ resolve, reject, config }) => {
            if (newAccessToken) {
                config.headers.Authorization = `Bearer ${newAccessToken}`;
                resolve(axios(config));
            } else {
                reject(error || new Error('Failed to refresh token'));
            }
        });
        BaseService.retryApisQueue = [];
    }

    constructor(baseURL?: string, defaultHeaders: Record<string, string> = {}) {
        this.accessToken = null;
        // this.withAuth = true;
        this.logger = new ConsoleLogger("API")

        // Create axios client
        this.client = axios.create({
            baseURL: baseURL || getBaseURL(),
            timeout: 10000, // 10 seconds timeout
            headers: {
                'Content-Type': 'application/json',
                ...defaultHeaders
            },
            paramsSerializer: (params) => qs.stringify(params, { arrayFormat: 'repeat' })
        });

        this.setupRequestInterceptor();
        this.setupResponseInterceptor();
    }

    private setupRequestInterceptor(): void {
        // Request interceptor to add authorization header
        this.client.interceptors.request.use(
            (config: InternalAxiosRequestConfig) => {
                const withAuth = config.headers._withAuth ?? false;
                delete config.headers._withAuth;
                if (!withAuth) {
                    delete config.headers.Authorization;
                    return config;
                }

                const token = this.accessToken || localStorage.getItem('accessToken');
                if (!token) {
                    event.emit(AUTH_EVENTS.MISSING_ACCESS_TOKEN);
                    return config;
                }

                this.accessToken = token;
                config.headers.Authorization = `Bearer ${this.accessToken}`;
                return config;
            },
            (error) => Promise.reject(error)
        );
    }

    private setupResponseInterceptor(): void {
        // Response interceptor to handle token refresh
        this.client.interceptors.response.use(
            (response) => response,
            async (error: AxiosError) => {
                const originalRequest = error.config as InternalAxiosRequestConfig;

                // Check conditions for token refresh
                if (this.isNetworkError(error)) {
                    event.emit(AUTH_EVENTS.NETWORK_ERROR);
                    return Promise.reject(error);
                }

                if (this.isServerError(error)) {
                    event.emit(AUTH_EVENTS.SERVER_ERROR, error.response?.data);
                    return Promise.reject(error.response?.data);
                }

                if (this.isRateLimited(error)) {
                    event.emit(AUTH_EVENTS.RATE_LIMITED, error.response?.data);
                    return Promise.reject(error.response?.data);
                }

                if (this.isNotFoundError(error)) {
                    event.emit(AUTH_EVENTS.NOT_FOUND, error.response?.data);
                    return Promise.reject(error.response?.data);
                }

                if (this.isPermissionDenied(error)) {
                    event.emit(AUTH_EVENTS.PERMISSION_DENIED, error.response?.data);
                    return Promise.reject(error.response?.data);
                }

                const is401Error = error.response?.status === 401;
                const notRetried = !originalRequest?._retry;

                if (is401Error && notRetried) {
                    if (BaseService.refreshTokenPromise) {
                        this.logger.log("Token refresh in progress, queuing request...", BaseService.retryApisQueue.length + 1)
                        return new Promise((resolve, reject) => {
                            BaseService.retryApisQueue.push({ resolve, reject, config: originalRequest });
                        });
                    }

                    try {
                        this.logger.log("Attempting to refresh token...");
                        BaseService.refreshTokenPromise = authServiceApi.refreshToken();
                        const response = await BaseService.refreshTokenPromise;
                        const accessToken = response.data.data;

                        if (!accessToken) {
                            throw new Error('Token refresh failed: no access token received');
                        }

                        this.accessToken = accessToken;
                        event.emit(AUTH_EVENTS.REFRESH_TOKEN_SUCCESS, accessToken);
                        BaseService.flushQueue(accessToken);

                        // Retry original request với token mới
                        originalRequest._retry = true;
                        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
                        return this.client(originalRequest);

                    } catch (refreshError) {
                        BaseService.flushQueue(null, refreshError);
                        event.emit(AUTH_EVENTS.REFRESH_TOKEN_FAILED);
                        return Promise.reject(refreshError);
                    } finally {
                        BaseService.refreshTokenPromise = null;
                    }
                }

                // Default Error handler
                event.emit(AUTH_EVENTS.API_ERROR, error.response?.data);
                return Promise.reject(error.response?.data);
            }
        );
    }

    private withAuthConfig(config: AxiosRequestConfig): AxiosRequestConfig {
        return {
            ...config,
            headers: {
                ...config.headers,
                _withAuth: true
            }
        };
    }

    private withoutAuthConfig(config: AxiosRequestConfig = {}): AxiosRequestConfig {
        return {
            ...config,
            headers: {
                ...config.headers,
                _withAuth: false
            }
        };
    }

    public createCancelToken(): { signal: AbortSignal; cancel: () => void } {
        const controller = new AbortController();
        return {
            signal: controller.signal,
            cancel: () => controller.abort()
        };
    }

    public withAccessToken(accessToken: string | null): this {
        this.accessToken = accessToken;
        return this;
    }

    public get<T>(endpoint: string, config: AxiosRequestConfig = {}): ApiPromise<T> {
        return this.client.get(endpoint, this.withoutAuthConfig(config));
    }

    public post<T>(endpoint: string, data?: unknown, config: AxiosRequestConfig = {}): ApiPromise<T> {
        return this.client.post(endpoint, data ?? null, this.withoutAuthConfig(config));
    }

    public put<T>(endpoint: string, data?: unknown, config: AxiosRequestConfig = {}): ApiPromise<T> {
        return this.client.put(endpoint, data ?? null, this.withoutAuthConfig(config));
    }

    public patch<T>(endpoint: string, data?: unknown, config: AxiosRequestConfig = {}): ApiPromise<T> {
        return this.client.patch(endpoint, data ?? null, this.withoutAuthConfig(config));
    }

    public delete<T>(endpoint: string, config: AxiosRequestConfig = {}): ApiPromise<T> {
        return this.client.delete(endpoint, this.withoutAuthConfig(config));
    }

    public getWithAuth<T>(endpoint: string, config: AxiosRequestConfig = {}): ApiPromise<T> {
        return this.client.get(endpoint, this.withAuthConfig(config))
    }

    public postWithAuth<T>(endpoint: string, data?: unknown, config: AxiosRequestConfig = {}): ApiPromise<T> {
        return this.client.post(endpoint, data ?? null, this.withAuthConfig(config));
    }

    public putWithAuth<T>(endpoint: string, data?: unknown, config: AxiosRequestConfig = {}): ApiPromise<T> {
        return this.client.put(endpoint, data ?? null, this.withAuthConfig(config));
    }

    public patchWithAuth<T>(endpoint: string, data?: unknown, config: AxiosRequestConfig = {}): ApiPromise<T> {
        return this.client.patch(endpoint, data ?? null, this.withAuthConfig(config));
    }

    public deleteWithAuth<T>(endpoint: string, config: AxiosRequestConfig = {}): ApiPromise<T> {
        return this.client.delete(endpoint, this.withAuthConfig(config));
    }

    public getHeaders(): AxiosRequestHeaders {
        return this.client.defaults.headers.common as AxiosRequestHeaders;
    }

    public getParams(): Record<string, unknown> {
        return (this.client.defaults.params as Record<string, unknown>) || {};
    }

    public onPermissionDenied(handler: (data: unknown) => void): this {
        event.on(AUTH_EVENTS.PERMISSION_DENIED, handler);
        return this;
    }

    public onTokenExpired(handler: () => void): this {
        event.on(AUTH_EVENTS.REFRESH_TOKEN_FAILED, handler);
        return this;
    }

    /** Method to add interceptor on api request */
    public addRequestInterceptor(
        onFulfilled?: (value: InternalAxiosRequestConfig) => InternalAxiosRequestConfig | Promise<InternalAxiosRequestConfig>,
        onRejected?: (error: unknown) => unknown
    ): void {
        this.client.interceptors.request.use(onFulfilled, onRejected);
    }

    /** Method to add interceptor on api response */
    public addResponseInterceptor(
        onFulfilled?: (value: AxiosResponse) => AxiosResponse | Promise<AxiosResponse>,
        onRejected?: (error: unknown) => unknown
    ): void {
        this.client.interceptors.response.use(onFulfilled, onRejected);
    }

    /** Private Helper method to add authorization header */
    // private getAuthConfig(config: AxiosRequestConfig = {}): AxiosRequestConfig {
    //     if (!this.accessToken) return config;

    //     return {
    //         ...config,
    //         headers: {
    //             ...config.headers,
    //             Authorization: `Bearer ${this.accessToken}`
    //         }
    //     };
    // }

    private isNetworkError(error: AxiosError): boolean {
        return !error.response && !!error.request;
    }

    private isServerError(error: AxiosError): boolean {
        return (error.response?.status ?? 0) >= 500;
    }

    private isRateLimited(error: AxiosError): boolean {
        return error.response?.status === 429;
    }

    private isNotFoundError(error: AxiosError): boolean {
        return error.response?.status === 404;
    }

    private isPermissionDenied(error: AxiosError): boolean {
        return error.response?.status === 403;
    }
}

export default BaseService;