'use strict';

const postInternalRealtime = async (path, payload, label) => {
    const baseUrl = String(process.env.REALTIME_INTERNAL_URL || '').trim().replace(/\/$/, '');
    const secret = String(process.env.REALTIME_INTERNAL_SECRET || '').trim();
    if (!baseUrl || !secret) return false;

    const response = await fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: {
            'content-type': 'application/json',
            'x-servigo-internal-secret': secret,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(3_000),
    });

    if (!response.ok) {
        throw new Error(`${label} failed with status ${response.status}`);
    }
    return true;
};

const notifyLocationLifecycle = async (bookingId, reason) => (
    postInternalRealtime(
        '/internal/location/clear',
        { bookingId: String(bookingId), reason },
        'Realtime lifecycle notification'
    )
);

const notifyUserNotification = async (recipientId, notification) => (
    postInternalRealtime(
        '/internal/notifications/emit',
        {
            recipientId: String(recipientId),
            notification: {
                _id: String(notification._id),
                recipientId: String(recipientId),
                type: notification.type,
                title: notification.title,
                message: notification.message,
                link: notification.link || '',
                isRead: Boolean(notification.isRead),
                timestamp: notification.timestamp
                    ? new Date(notification.timestamp).toISOString()
                    : new Date().toISOString(),
            }
        },
        'Realtime user notification'
    )
);

module.exports = { notifyLocationLifecycle, notifyUserNotification };
