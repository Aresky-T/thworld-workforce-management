import { useEffect, useCallback } from 'react';
import { closeSSEConnection, connectToSseStream } from '..';
import { useAuthStore } from '@/store/useAuthStore';
import { useNotificationStore } from '@/store/useNotificationStore';
import events from '@/events';

export const useNotificationStream = () => {
    const { userInfo, accessToken } = useAuthStore();
    const username = userInfo?.username;

    const { addSseNotification, allowNotifications, fetchPreferences } = useNotificationStore();

    useEffect(() => {
        if (username && accessToken) {
            fetchPreferences();
        }
    }, [username, accessToken, fetchPreferences]);

    const connectNotificationSSE = useCallback(() => {
        if (!username || !accessToken) return;
        closeSSEConnection(username);
        connectToSseStream(
            username,
            accessToken,
            (data) => addSseNotification(data),
            (error) => console.log(error)
        );
    }, [username, accessToken, addSseNotification]);

    useEffect(() => {
        if (allowNotifications && username) {
            connectNotificationSSE();
        } else if (!allowNotifications && username) {
            closeSSEConnection(username);
        }
        return () => {
            if (username) {
                closeSSEConnection(username);
            }
        };
    }, [connectNotificationSSE, username, allowNotifications]);

    // Reconnect khi token refresh thành công
    useEffect(() => {
        if (allowNotifications) {
            events.on('REFRESH_TOKEN_SUCCESS', connectNotificationSSE);
        }
        return () => {
            events.off('REFRESH_TOKEN_SUCCESS', connectNotificationSSE);
        };
    }, [connectNotificationSSE, allowNotifications]);
};