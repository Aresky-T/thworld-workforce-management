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
// import { authServiceApi } from "@/apis/services/auth";
import type { ApiPromise } from "@/types/api.types";
import { getBaseURL } from "../config";
import { generateIdempotencyKey, IDEMPOTENCY_HEADER } from "@/utils/idempotency";
import { getDeviceId, DEVICE_ID_HEADER, PLATFORM_HEADER } from "@/utils/device";

export interface IdempotentRequestConfig extends AxiosRequestConfig {
    idempotencyKey?: string;
}

declare module 'axios' {
    interface InternalAxiosRequestConfig {
        _retry?: boolean;
    }
}

class BaseService {
    // private withAuth: boolean;
    // private accessToken: string | null;
    private logger: ConsoleLogger;
    protected client: AxiosInstance;

    // -- Static shared state
    private static _authServiceApi: typeof import("@/apis/services/auth").authServiceApi | null = null;
    private static accessToken: string | null = null;
    private static refreshTokenPromise: ApiPromise<string> | null = null;
    private static retryApisQueue: Array<{
        resolve: (value: unknown) => void;
        reject: (error: unknown) => void;
        config: InternalAxiosRequestConfig;
    }> = [];

    private static async getAuthServiceApi() {
        if (!BaseService._authServiceApi) {
            const module = await import("@/apis/services/auth");
            BaseService._authServiceApi = module.authServiceApi;
        }
        return BaseService._authServiceApi;
    }

    public static setAccessToken(token: string | null) {
        BaseService.accessToken = token;
    }

    public static getAccessToken() {
        return BaseService.accessToken;
    }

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
        // this.accessToken = null;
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
                // Thêm Accept-Language header từ localStorage (i18nextLng)
                const currentLang = localStorage.getItem('i18nextLng') || 'vi';
                config.headers['Accept-Language'] = currentLang;
                config.headers[DEVICE_ID_HEADER] = getDeviceId();
                config.headers[PLATFORM_HEADER] = 'web';

                const withAuth = config.headers._withAuth ?? false;
                delete config.headers._withAuth;
                if (!withAuth) {
                    delete config.headers.Authorization;
                    return config;
                }

                const token = BaseService.getAccessToken();
                if (!token) {
                    event.emit(AUTH_EVENTS.MISSING_ACCESS_TOKEN);
                    return config;
                }

                config.headers.Authorization = `Bearer ${token}`;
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
                    const retryAfterHeader = error.response?.headers?.['retry-after'];
                    const retryAfter = Number(retryAfterHeader) || 1;
                    const data = error.response?.data as any;
                    const payload = {
                        status: 429,
                        retryAfter,
                        code: data?.error?.code || data?.code || 'TOO_MANY_REQUESTS',
                        message:
                            data?.error?.message ||
                            data?.message ||
                            `Bạn thao tác quá nhanh. Vui lòng thử lại sau ${retryAfter} giây.`,
                    };
                    event.emit(AUTH_EVENTS.RATE_LIMITED, payload);
                    return Promise.reject(payload);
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
                const isRefreshOrSignin = originalRequest?.url?.includes('/refresh-token') || originalRequest?.url?.includes('/signin');

                if (is401Error && notRetried && !isRefreshOrSignin) {
                    if (BaseService.refreshTokenPromise) {
                        this.logger.log("Token refresh in progress, queuing request...", BaseService.retryApisQueue.length + 1)
                        return new Promise((resolve, reject) => {
                            BaseService.retryApisQueue.push({ resolve, reject, config: originalRequest });
                        });
                    }

                    try {
                        this.logger.log("Attempting to refresh token...");
                        const authApi = await BaseService.getAuthServiceApi();
                        BaseService.refreshTokenPromise = authApi.refreshToken();
                        const response = await BaseService.refreshTokenPromise;
                        const accessToken = response.data.data;

                        if (!accessToken) {
                            throw new Error('Token refresh failed: no access token received');
                        }

                        // this.accessToken = accessToken;
                        BaseService.setAccessToken(accessToken);
                        event.emit(AUTH_EVENTS.REFRESH_TOKEN_SUCCESS);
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
        // this.accessToken = accessToken;
        BaseService.accessToken = accessToken;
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

    protected withIdempotency(config: IdempotentRequestConfig = {}): AxiosRequestConfig {
        const key = config.idempotencyKey || generateIdempotencyKey();
        return {
            ...config,
            headers: {
                ...config.headers,
                [IDEMPOTENCY_HEADER]: key
            }
        };
    }

    public postWithIdempotency<T>(endpoint: string, data?: unknown, config: IdempotentRequestConfig = {}): ApiPromise<T> {
        return this.postWithAuth(endpoint, data, this.withIdempotency(config));
    }

    public putWithIdempotency<T>(endpoint: string, data?: unknown, config: IdempotentRequestConfig = {}): ApiPromise<T> {
        return this.putWithAuth(endpoint, data, this.withIdempotency(config));
    }

    public patchWithIdempotency<T>(endpoint: string, data?: unknown, config: IdempotentRequestConfig = {}): ApiPromise<T> {
        return this.patchWithAuth(endpoint, data, this.withIdempotency(config));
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