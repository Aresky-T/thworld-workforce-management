const DEVICE_ID_STORAGE_KEY = 'thworld_device_id';

export const DEVICE_ID_HEADER = 'X-Device-ID';
export const PLATFORM_HEADER = 'X-Platform';

const generateUuidV4 = (): string => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }

    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
        const random = (Math.random() * 16) | 0;
        const value = char === 'x' ? random : (random & 0x3) | 0x8;
        return value.toString(16);
    });
};

/**
 * Trả về định danh thiết bị (UUID v4) duy nhất cho trình duyệt hiện tại.
 * Lưu trữ bền vững trong localStorage để duy trì qua các phiên đăng nhập.
 */
export const getDeviceId = (): string => {
    try {
        let deviceId = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
        if (!deviceId || deviceId.trim().length === 0) {
            deviceId = generateUuidV4();
            localStorage.setItem(DEVICE_ID_STORAGE_KEY, deviceId);
        }
        return deviceId;
    } catch {
        // Fallback trong trường hợp trình duyệt chặn localStorage (strict privacy mode)
        return generateUuidV4();
    }
};
