import { createEventSource, type EventSourceMessage } from "eventsource-client";
import { SSE_EVENT_TYPE } from "..";
import ConsoleLogger from "@/logger";
import { getBaseURL } from "@/apis";

export type HeadersOrFactory =
    | Record<string, string>
    | (() => Promise<Record<string, string>>);

// Định nghĩa kiểu dữ liệu cho sự kiện SSE
export interface SseOptions {
    onMessage?: (payload: any) => void;
    onError?: (error: any) => void;
    onOpen?: () => void;      // ✅ bỏ tham số event
    onClose?: () => void;
    headers?: HeadersOrFactory;
    connectionId?: string;
    onAuthError?: () => Promise<string | null>;
    /** 
     * Tự động pause kết nối khi tab bị ẩn để tiết kiệm tài nguyên.
     * Mặc định là false đối với các ứng dụng cần nhận thông báo thời gian thực ở background.
     */
    closeOnHidden?: boolean;
}

export interface SseConnection {
    eventSource: any; // Kiểu từ thư viện eventsource-client
    endpoint: string;
    headers: HeadersOrFactory;
    options: SseOptions;
    createdAt: Date;
    paused: boolean;
}

export class SSEManager {
    private static instance: SSEManager | null = null;
    private connections = new Map<string, SseConnection>();
    private reconnectAttempts = new Map<string, number>();
    private heartbeatTimers = new Map<string, NodeJS.Timeout>();
    private reconnectTimers = new Map<string, NodeJS.Timeout>();
    private noRetryConnections = new Set<string>();
    private minRetryDelays = new Map<string, number>();

    private readonly maxReconnectAttempts = 5;
    private readonly reconnectBaseInterval = 5000; // 5s base
    private readonly heartbeatTimeout = 45000;     // 45s watchdog
    private logger = new ConsoleLogger("SSE");

    private constructor() {
        // Page Visibility API
        if (typeof document !== "undefined") {
            document.addEventListener("visibilitychange", () => {
                if (document.visibilityState === "visible") {
                    this._resumeAll();
                } else {
                    this._pauseAll();
                }
            });
        }
    }

    public static getInstance(): SSEManager {
        if (!SSEManager.instance) {
            SSEManager.instance = new SSEManager();
        }
        return SSEManager.instance;
    }

    /**
     * Tạo SSE connection mới.
     */
    public async connect(
        endpoint: string,
        options: SseOptions = {}
    ): Promise<{ eventSource: any; connectionId: string } | null> {
        const connectionId = options.connectionId || `sse-${Date.now()}`;
        const { headers = {}, onMessage, onError, onOpen } = options;

        // Nếu connection này đã bị đánh dấu không retry trước đó, không tạo lại
        if (this.noRetryConnections.has(connectionId)) {
            this.logger.log(`🛑 [${connectionId}] Connection marked as no-retry, skipping connect.`);
            return null;
        }

        // Đóng triệt để kết nối cũ có cùng connectionId để tránh rò rỉ EventSource chạy ngầm
        if (this.connections.has(connectionId)) {
            this.disconnect(connectionId);
        }

        const resolvedHeaders = typeof headers === "function"
            ? await headers()
            : headers;

        try {
            let baseUrl = getBaseURL();
            if (!baseUrl.endsWith("/")) baseUrl += "/";
            const cleanEndpoint = endpoint.replace(/^\//, "");
            const fullUrl = `${baseUrl}${cleanEndpoint}`;

            this.logger.log(`🔌 Connecting SSE [${connectionId}] → ${fullUrl}`);

            this._clearReconnectTimer(connectionId);

            const customFetch = async (url: string | URL, init?: any): Promise<any> => {
                const response = await fetch(url, init);

                if (response.status === 401) {
                    this.logger.warn(`🔐 [${connectionId}] 401 Unauthorized - attempting token refresh...`);

                    const eventSourceObj = this.connections.get(connectionId)?.eventSource;
                    if (eventSourceObj) {
                        eventSourceObj.close();
                    }
                    this.disconnect(connectionId);

                    if (options.onAuthError) {
                        try {
                            const newToken = await options.onAuthError();
                            if (!newToken) {
                                this.logger.error(`🔐 [${connectionId}] Token refresh returned null, connection closed.`);
                            } else if (!this.connections.has(connectionId)) {
                                this.logger.log(`🔑 [${connectionId}] Token refreshed, reconnecting SSE...`);
                                const newOptions = {
                                    ...options,
                                    headers: typeof options.headers === "function"
                                        ? options.headers
                                        : { ...options.headers as Record<string, string>, Authorization: `Bearer ${newToken}` }
                                };
                                await this.connect(endpoint, { ...newOptions, connectionId });
                            }
                        } catch (err) {
                            this.logger.error(`🔐 [${connectionId}] Token refresh failed:`, err);
                        }
                    }

                    const error = new Error("SSE_AUTH_ERROR");
                    (error as any).status = 401;
                    throw error;
                }

                if (response.status === 204 || response.status === 403 || response.status === 404) {
                    this.logger.warn(`🚫 [${connectionId}] Server returned ${response.status}, marking as no-retry.`);
                    this.noRetryConnections.add(connectionId);
                    return response;
                }

                if (response.status === 429) {
                    const retryAfterSec = Number(response.headers.get("Retry-After")) || 5;
                    this.minRetryDelays.set(connectionId, retryAfterSec * 1000);
                    this.logger.warn(`⏳ [${connectionId}] 429 Too Many Requests, retry after ${retryAfterSec}s`);
                }

                return response;
            };

            const eventSource = createEventSource({
                url: fullUrl,
                method: "GET",
                headers: {
                    ...resolvedHeaders,
                    Accept: "text/event-stream",
                    "Cache-Control": "no-cache",
                },
                fetch: customFetch,

                // Bật với thông tin xác thực nếu API sử dụng HttpOnly cookies cho session
                // withCredentials: true,

                onConnect: () => {
                    this.logger.log(`✅ SSE connected [${connectionId}]`);
                    // this.reconnectAttempts.delete(connectionId);
                    this._resetHeartbeatTimer(connectionId, endpoint, options);
                    if (onOpen) onOpen();
                },

                onMessage: ({ data }: EventSourceMessage) => {
                    if (this.reconnectAttempts.has(connectionId)) {
                        this.logger.log(`✅ [${connectionId}] Received first message after reconnect, resetting attempt counter.`);
                        this.reconnectAttempts.delete(connectionId);
                    }

                    this._resetHeartbeatTimer(connectionId, endpoint, options);
                    try {
                        const parsed = JSON.parse(data);
                        const { type, data: payload } = parsed;
                        // this.logger.log(`📩 [${connectionId}] Received event: ${type}`);
                        switch (type) {
                            case SSE_EVENT_TYPE.CONNECTION:
                                // this.logger.log(`✅ [${connectionId}] Connection event received`, payload);
                                break;
                            case SSE_EVENT_TYPE.NOTIFICATION:
                                // this.logger.log(`✅ [${connectionId}] Notification event received`);
                                if (onMessage) onMessage(payload);
                                break;
                            case SSE_EVENT_TYPE.HEARTBEAT:
                                this.logger.log(`❤️ [${connectionId}] Heartbeat received`);
                                break;
                            case SSE_EVENT_TYPE.SCHEDULE:
                                if (onMessage) onMessage(parsed);
                                break;
                            case SSE_EVENT_TYPE.ERROR:
                                this.logger.warn(`⚠️ [${connectionId}] Server-side error:`, payload);
                                if (onError) onError(payload);
                                break;
                            default:
                                this.logger.warn(`❓ [${connectionId}] Unknown event type: ${type}`);
                                break;
                        }
                    } catch (error) {
                        this.logger.error(`[${connectionId}] Failed to parse message:`, error, "| raw data:", data);
                        if (onError) onError(error);
                    }
                },

                onDisconnect: () => {
                    this.logger.warn(`❌ SSE disconnected [${connectionId}]`);
                    this._clearHeartbeatTimer(connectionId);

                    const conn = this.connections.get(connectionId);
                    if (conn) {
                        conn.eventSource?.close();
                        this.connections.delete(connectionId);
                    }

                    if (this.noRetryConnections.has(connectionId)) {
                        this.logger.log(`🛑 [${connectionId}] Marked as no-retry (server returned 204/403/404), will NOT reconnect.`);
                        this.reconnectAttempts.delete(connectionId);
                        if (options.onClose) options.onClose();
                        return;
                    }

                    this._scheduleReconnect(connectionId, endpoint, options);
                    if (onError) onError(new Error(`SSE disconnected [${connectionId}]`));
                },

                onScheduleReconnect: (info) => {
                    this.logger.log(`🔄 [${connectionId}] eventsource-client scheduling reconnect in ${info.delay}ms`);
                },
            });

            this.connections.set(connectionId, {
                eventSource,
                endpoint,
                headers,
                options,
                createdAt: new Date(),
                paused: false,
            });

            return { eventSource, connectionId };
        } catch (error) {
            this.logger.error(`[${connectionId}] Failed to create SSE connection:`, error);
            if (onError) onError(error);
            return null;
        }
    }

    public async reconnectById(connectionId: string): Promise<{ eventSource: any; connectionId: string } | null | void> {
        const conn = this.connections.get(connectionId);
        if (!conn) {
            this.logger.warn(`[${connectionId}] Connection not found for manual reconnect`);
            return;
        }
        this.logger.log(`🔁 [${connectionId}] Manual reconnect triggered`);
        // Manual reconnect → clear noRetry flag để cho phép kết nối lại
        this.noRetryConnections.delete(connectionId);
        this.disconnect(connectionId);
        return this.connect(conn.endpoint, conn.options);
    }

    private _scheduleReconnect(
        connectionId: string,
        endpoint: string,
        options: SseOptions
    ): void {
        this._clearReconnectTimer(connectionId);

        if (this.noRetryConnections.has(connectionId)) {
            this.logger.log(`🛑 [${connectionId}] No-retry flag set, skipping reconnect scheduling.`);
            this.reconnectAttempts.delete(connectionId);
            if (options.onClose) options.onClose();
            return;
        }

        const attempts = this.reconnectAttempts.get(connectionId) ?? 0;

        if (attempts >= this.maxReconnectAttempts) {
            this.logger.error(`🚫 [${connectionId}] Max reconnect attempts (${this.maxReconnectAttempts}) reached. Giving up.`);
            const conn = this.connections.get(connectionId);
            if (conn) {
                conn.eventSource?.close();
                this.connections.delete(connectionId);
            }
            this.reconnectAttempts.delete(connectionId);
            if (options.onClose) options.onClose();
            return;
        }

        // Exponential Backoff + Jitter (Tránh Thundering Herd trên Production)
        const jitter = Math.random() * 2000; // 0s -> 2s ngẫu nhiên
        const backoffDelay = (this.reconnectBaseInterval * Math.pow(2, attempts)) + jitter;
        const minDelay = this.minRetryDelays.get(connectionId) ?? 0;
        this.minRetryDelays.delete(connectionId);
        const delay = Math.max(backoffDelay, minDelay);

        this.logger.log(`🔄 [${connectionId}] Reconnecting in ${Math.round(delay)}ms (attempt ${attempts + 1}/${this.maxReconnectAttempts})`);
        this.reconnectAttempts.set(connectionId, attempts + 1);

        const timer = setTimeout(() => {
            this.reconnectTimers.delete(connectionId);
            if (!this.connections.has(connectionId)) {
                this.connect(endpoint, { ...options, connectionId });
            }
        }, delay);
        this.reconnectTimers.set(connectionId, timer);
    }

    private _resetHeartbeatTimer(
        connectionId: string,
        endpoint: string,
        options: SseOptions
    ): void {
        this._clearHeartbeatTimer(connectionId);
        const timer = setTimeout(() => {
            this.logger.warn(`💔 [${connectionId}] Heartbeat timeout. Force reconnecting...`);
            this.disconnect(connectionId);
            this._scheduleReconnect(connectionId, endpoint, options);
        }, this.heartbeatTimeout);
        this.heartbeatTimers.set(connectionId, timer);
    }

    private _clearHeartbeatTimer(connectionId: string): void {
        const timer = this.heartbeatTimers.get(connectionId);
        if (timer) {
            clearTimeout(timer);
            this.heartbeatTimers.delete(connectionId);
        }
    }

    private _clearReconnectTimer(connectionId: string): void {
        const timer = this.reconnectTimers.get(connectionId);
        if (timer) {
            clearTimeout(timer);
            this.reconnectTimers.delete(connectionId);
        }
    }

    private _pauseAll(): void {
        for (const [connectionId, conn] of this.connections) {
            // Chỉ pause nếu options cho phép (tránh bỏ lỡ thông báo quan trọng ở tab ẩn)
            if (!conn.paused && conn.options.closeOnHidden) {
                this.logger.log(`⏸️ [${connectionId}] Pausing (tab hidden)`);
                conn.eventSource?.close();
                conn.paused = true;
                this._clearHeartbeatTimer(connectionId);
            }
        }
    }

    private _resumeAll(): void {
        for (const [connectionId, conn] of this.connections) {
            if (conn.paused) {
                this.logger.log(`▶️ [${connectionId}] Resuming (tab visible)`);
                conn.paused = false;
                this.connections.delete(connectionId);
                this.connect(conn.endpoint, {
                    ...conn.options,
                    connectionId,
                });
            }
        }
    }

    public disconnect(connectionId: string): void {
        this._clearHeartbeatTimer(connectionId);
        this._clearReconnectTimer(connectionId);
        this.minRetryDelays.delete(connectionId);
        const conn = this.connections.get(connectionId);
        if (conn) {
            conn.eventSource?.close();
            this.connections.delete(connectionId);
            this.reconnectAttempts.delete(connectionId);
            this.logger.log(`🔌 [${connectionId}] Disconnected`);
        }
    }

    public disconnectAll(): void {
        for (const [connectionId] of this.connections) {
            this.disconnect(connectionId);
        }
        this.noRetryConnections.clear();
        this.minRetryDelays.clear();
        this.logger.log("🔌 All SSE connections closed");
    }

    public clearNoRetry(connectionId: string): void {
        this.noRetryConnections.delete(connectionId);
        this.logger.log(`🔓 [${connectionId}] No-retry flag cleared.`);
    }

    public isConnected(connectionId: string): boolean {
        const conn = this.connections.get(connectionId);
        return !!(conn && conn.eventSource?.readyState === "open" && !conn.paused);
    }

    public getActiveConnections() {
        return Array.from(this.connections.entries()).map(([id, conn]) => ({
            id,
            endpoint: conn.endpoint,
            connected: conn.eventSource?.readyState === "open",
            paused: conn.paused,
            createdAt: conn.createdAt,
            reconnectAttempts: this.reconnectAttempts.get(id) ?? 0,
        }));
    }

    public getLogger() {
        return this.logger;
    }
}

export const sseManager = SSEManager.getInstance();

export const createSSEConnection = (
    endpoint: string,
    options: SseOptions = {}
) => {
    return sseManager.connect(endpoint, options);
};