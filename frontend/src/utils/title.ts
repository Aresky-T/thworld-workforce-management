export const formatDocumentTitle = (
    pageTitle: string | null,
    unseenNotificationCount: number,
    allowNotificationCount: boolean,
    appName: string
): string => {
    const baseTitle = pageTitle ? `${appName} | ${pageTitle}` : appName;
    if (allowNotificationCount && unseenNotificationCount > 0) {
        return `(${unseenNotificationCount}) ${baseTitle}`;
    }
    return baseTitle;
}