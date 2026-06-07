export function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('vi-VN', { weekday: 'short', month: 'short', day: 'numeric' });
}