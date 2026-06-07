export default class ConsoleLogger {
    private enabled: boolean;
    private prefix: string;

    constructor(prefix = "") {
        this.enabled = true;
        this.prefix = prefix || "✏️"
    }

    disable() {
        if (this.enabled) {
            this.enabled = false;
        }
    }

    log(message: string, ...args: unknown[]) {
        if (this.enabled) {
            console.log(`[${this.prefix}] ${message}`, ...args);
        }
    }

    debug(message: string, ...args: unknown[]) {
        if (this.enabled) {
            console.debug(`[${this.prefix}] ${message}`, ...args);
        }
    }

    error(message: string, ...args: unknown[]) {
        if (this.enabled) {
            console.error(`[${this.prefix} Error] ${message}`, ...args);
        }
    }

    warn(message: string, ...args: unknown[]) {
        if (this.enabled) {
            console.warn(`[${this.prefix} Warning] ${message}`, ...args);
        }
    }
}

export const logger = new ConsoleLogger("App");