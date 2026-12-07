// import ConsoleLogger from "@/logger";

export const AUTH_EVENTS = {
    SERVER_ERROR: 'SERVER_ERROR',
    API_ERROR: 'API_ERROR',
    MISSING_ACCESS_TOKEN: 'MISSING_ACCESS_TOKEN',
    TOKEN_EXPIRED: 'TOKEN_EXPIRED',
    UNAUTHORIZED: 'UNAUTHORIZED',
    PERMISSION_DENIED: 'PERMISSION_DENIED',
    REFRESH_TOKEN_STARTED: 'REFRESH_TOKEN_STARTED',
    REFRESH_TOKEN_FINISHED: 'REFRESH_TOKEN_FINISHED',
    REFRESH_TOKEN_SUCCESS: 'REFRESH_TOKEN_SUCCESS',
    REFRESH_TOKEN_FAILED: 'REFRESH_TOKEN_FAILED',
    LOGOUT_SUCCESS: 'LOGOUT_SUCCESS',
    RATE_LIMITED: 'RATE_LIMITED',
    NETWORK_ERROR: 'NETWORK_ERROR',
    NOT_FOUND: 'NOT_FOUND',
} as const;

export const SCHEDULE_EVENTS = {
    SCHEDULE_UPDATED: 'SCHEDULE_UPDATED',
    // SSE topics from scheduling-service
    NEW_SCHEDULE_PUBLISHED: 'NEW_SCHEDULE_PUBLISHED_EVENT',
    STAFF_SCHEDULE_UPDATED: 'STAFF_SCHEDULE_UPDATED_EVENT',
    SOLVER_NEW_BEST_SOLUTION: 'SOLVER_NEW_BEST_SOLUTION',
    SOLVER_COMPLETED: 'SOLVER_COMPLETED',
    SOLVER_ERROR: 'SOLVER_ERROR',
} as const;

type EventFunction = (...args: any[]) => void;

class EventBus {
    private events: Record<string, EventFunction[]>;
    // private logger: ConsoleLogger;

    constructor() {
        this.events = {}
        // this.logger = new ConsoleLogger("Event Bus")
    }

    on(event: string, callback: EventFunction) {
        if (!this.events[event]) {
            this.events[event] = [];
        }
        this.events[event].push(callback);
        // this.logger.log(`Registered listener for event: ${event}`)
    }

    off(event: string, callback?: EventFunction) {
        if (!this.events[event]) return;
        if (callback) {
            this.events[event] = this.events[event].filter(item => item !== callback);
            // this.logger.log(`Unregistered listener for event: ${event}`)
            return;
        }

        delete this.events[event];
        // this.logger.log(`Unregistered event: ${event}`)
    }

    emit(event: string, data?: unknown) {
        if (!this.events[event]) return;
        // this.logger.log(`Emitting event: ${event}`)
        this.events[event].forEach(callback => callback(data));
    }
}

export default new EventBus();