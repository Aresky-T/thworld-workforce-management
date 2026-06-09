import { sseManager } from "./manager";

export const SSE_EVENT_TYPE = {
    CONNECTION: "CONNECTION",
    NOTIFICATION: "NOTIFICATION",
    HEARTBEAT: "HEARTBEAT",
    ERROR: "ERROR",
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
        });
    };

/**
 * Close SSE connection
 */
export const closeSSEConnection = (username: string) => {
    return sseManager.disconnect(`sse-stream-${username}`);
}
