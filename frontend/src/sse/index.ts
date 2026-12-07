import { sseManager } from "./manager";
import apis from "@/apis";
import { useAuthStore } from "@/store/useAuthStore";
import events, { AUTH_EVENTS } from "@/events";

export const SSE_EVENT_TYPE = {
    CONNECTION: "CONNECTION",
    NOTIFICATION: "NOTIFICATION",
    HEARTBEAT: "HEARTBEAT",
    ERROR: "ERROR",
    SCHEDULE: "SCHEDULE",
}

/**
 * SSE connections
 */
type ConnectToSseStreamFunc = (
    username: string,
    accessToken: string,
    onNotification: (data: any) => void,
    onError: (err: any) => void
) => void;
export const connectToSseStream: ConnectToSseStreamFunc =
    (username, accessToken, onNotification, onError) => {
        sseManager.connect(`/api/v1/sse/stream`, {
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
            connectionId: `sse-stream-${username}`,
            onMessage: (data: any) => {
                if (onNotification) onNotification(data);
            },
            onError: (error: any) => {
                if (onError) onError(error);
            },
            onAuthError: async () => {
                try {
                    const response = await apis.auth.refreshToken();
                    const newToken = response.data?.data;
                    if (newToken) {
                        useAuthStore.getState().login(
                            newToken,
                            useAuthStore.getState().userInfo!,
                            useAuthStore.getState().activeRole
                        );
                        return newToken;
                    }
                    return null;
                } catch {
                    events.emit(AUTH_EVENTS.REFRESH_TOKEN_FAILED);
                    return null;
                }
            },
        });
    };

/**
 * Close SSE connection
 */
export const closeSSEConnection = (username: string) => {
    return sseManager.disconnect(`sse-stream-${username}`);
}

// Kết nối SSE đến scheduling-service
export const connectToSchedulingSseStream = (
    username: string,
    accessToken: string,
    onScheduleEvent: (topic: string, payload: any) => void,
    onError?: (err: any) => void
) => {
    sseManager.connect(`/api/v1/schedules/sse/stream`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        connectionId: `sse-scheduling-${username}`,
        onMessage: (eventData: any) => {
            // eventData = { type, topic, data } từ CustomSseEvent
            const { topic, data } = eventData;
            if (onScheduleEvent) onScheduleEvent(topic, data);
        },
        onError: (error: any) => {
            if (onError) onError(error);
        },
        onAuthError: async () => {
            try {
                const response = await apis.auth.refreshToken();
                const newToken = response.data?.data;
                if (newToken) {
                    useAuthStore.getState().login(
                        newToken,
                        useAuthStore.getState().userInfo!,
                        useAuthStore.getState().activeRole
                    );
                    return newToken;
                }
                return null;
            } catch {
                events.emit(AUTH_EVENTS.REFRESH_TOKEN_FAILED);
                return null;
            }
        },
    });
};

export const closeSchedulingSSEConnection = (username: string) => {
    return sseManager.disconnect(`sse-scheduling-${username}`);
};
