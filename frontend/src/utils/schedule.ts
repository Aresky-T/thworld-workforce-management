import { t } from 'i18next';

export const translateSwapStatus = (status: string) => {
    status = (status || '').toUpperCase();
    switch (status) {
        case 'OPEN':
            return { text: t('staff.swap.status.open'), badgeClass: 'badge-primary' };
        case 'ACCEPTED':
            return { text: t('staff.swap.status.accepted'), badgeClass: 'badge-warning' };
        case 'APPROVED':
            return { text: t('staff.swap.status.approved'), badgeClass: 'badge-success' };
        case 'REJECTED':
            return { text: t('staff.swap.status.rejected'), badgeClass: 'badge-danger' };
        case 'COMPLETED':
            return { text: t('staff.swap.status.completed'), badgeClass: 'badge-success' };
        case 'CANCELLED':
            return { text: t('staff.swap.status.cancelled'), badgeClass: 'badge-danger' };
        case 'EXPIRED':
            return { text: t('staff.swap.status.expired'), badgeClass: 'badge-secondary' };
        default:
            return { text: status, badgeClass: 'badge-secondary' };
    }
};