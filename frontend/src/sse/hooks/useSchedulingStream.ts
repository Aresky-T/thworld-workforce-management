import { useEffect, useCallback } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { connectToSchedulingSseStream, closeSchedulingSSEConnection } from '@/sse';
import events, { SCHEDULE_EVENTS, AUTH_EVENTS } from '@/events';
import { useStaffStore } from '@/store/useStaffStore';

export const useSchedulingStream = () => {
    const { details: staffInfo } = useStaffStore();
    const { userInfo, accessToken } = useAuthStore();
    const username = userInfo?.username

    const connectSchedulingSse = useCallback(() => {
        if (!username || !accessToken || !staffInfo) return;
        closeSchedulingSSEConnection(username);
        connectToSchedulingSseStream(
            username,
            accessToken,
            (topic: string, payload: any) => {
                for (const eventKey in SCHEDULE_EVENTS) {
                    const eventValue = SCHEDULE_EVENTS[eventKey as keyof typeof SCHEDULE_EVENTS];
                    if (eventValue !== topic) continue; // Skip if the topic does not match the event value
                    events.emit(eventValue, payload);
                }

                // switch (topic) {
                //     case SCHEDULE_EVENTS.NEW_SCHEDULE_PUBLISHED:
                //         events.emit(SCHEDULE_EVENTS.NEW_SCHEDULE_PUBLISHED, payload);
                //         break;
                //     case SCHEDULE_EVENTS.STAFF_SCHEDULE_UPDATED:
                //         events.emit(SCHEDULE_EVENTS.STAFF_SCHEDULE_UPDATED, payload);
                //         break;
                //     case SCHEDULE_EVENTS.SOLVER_NEW_BEST_SOLUTION:
                //         events.emit(SCHEDULE_EVENTS.SOLVER_NEW_BEST_SOLUTION, payload);
                //         break;
                //     case SCHEDULE_EVENTS.SOLVER_COMPLETED:
                //         events.emit(SCHEDULE_EVENTS.SOLVER_COMPLETED, payload);
                //         break;
                //     case SCHEDULE_EVENTS.SOLVER_ERROR:
                //         events.emit(SCHEDULE_EVENTS.SOLVER_ERROR, payload);
                //         break;
                // }
            },
            (error: any) => console.error('[Scheduling SSE] Error:', error)
        );
    }, [username, accessToken, staffInfo]);

    useEffect(() => {
        connectSchedulingSse();
        return () => {
            if (username) {
                closeSchedulingSSEConnection(username);
            }
        };
    }, [connectSchedulingSse, username]);

    // Reconnect khi token refresh thành công
    useEffect(() => {
        events.on(AUTH_EVENTS.REFRESH_TOKEN_SUCCESS, connectSchedulingSse);
        return () => {
            events.off(AUTH_EVENTS.REFRESH_TOKEN_SUCCESS, connectSchedulingSse);
        };
    }, [connectSchedulingSse]);
};
