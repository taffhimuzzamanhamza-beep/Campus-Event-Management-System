import Notification from '../models/Notification.js';

export async function createNotification({ user, title, message, type = 'info', event = null }) {
  try {
    if (!user) return null;
    return await Notification.create({ user, title, message, type, event });
  } catch (err) {
    console.error('Failed to create notification:', err.message);
    return null;
  }
}

export async function createBulkNotifications(userIds, payload) {
  try {
    const unique = [...new Set(userIds.filter(Boolean).map(String))];
    if (!unique.length) return [];
    const docs = unique.map((user) => ({ ...payload, user }));
    return await Notification.insertMany(docs, { ordered: false });
  } catch (err) {
    console.error('Failed to create bulk notifications:', err.message);
    return [];
  }
}
