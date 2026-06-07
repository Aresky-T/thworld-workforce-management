export const createCustomStorage = function (key: string) {
    if (!localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify({}));
    }

    const appStorage = JSON.parse(localStorage.getItem(key) || "{}");

    function save() {
        localStorage.setItem(key, JSON.stringify(appStorage));
    }

    function set(key: string, value: unknown) {
        appStorage[key] = value;
        save();
    }

    function get(key: string) {
        return appStorage[key];
    }

    function remove(key: string) {
        delete appStorage[key];
        save();
    }

    return { set, get, remove }
}

export const getLocalStorage = function (key: string) {
    const value = localStorage.getItem(key);
    if (value === null) {
        return null;
    }
    return JSON.parse(value);
}

export const removeLocalStorage = function (key: string) {
    localStorage.removeItem(key);
}