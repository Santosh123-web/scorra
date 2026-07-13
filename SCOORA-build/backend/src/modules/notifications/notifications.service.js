// notifications.service.js
const db = require('../../config/database');

const getNotifications = async (userId, page = 1, limit = 30) => {
  const offset = (page - 1) * limit;
  const { rows } = await db.query(
    `SELECT n.*, u.username AS actor_username, u.full_name AS actor_name, u.avatar_url AS actor_avatar
     FROM notifications n
     LEFT JOIN users u ON n.actor_id = u.id
     WHERE n.user_id=$1
     ORDER BY n.created_at DESC LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );
  return rows;
};

const markRead = async (userId, notifId, notifIds = []) => {
  if (notifId) notifIds = [notifId];
  if (notifIds.length > 0) {
    const params = notifIds.map((_, i) => `$${i + 2}`).join(',');
    await db.query(`UPDATE notifications SET is_read=true WHERE user_id=$1 AND id IN (${params})`, [userId, ...notifIds]);
  } else {
    await db.query('UPDATE notifications SET is_read=true WHERE user_id=$1', [userId]);
  }
  return { message: 'Marked as read' };
};

const getUnreadCount = async (userId) => {
  const { rows } = await db.query('SELECT COUNT(*) FROM notifications WHERE user_id=$1 AND is_read=false', [userId]);
  return { count: +rows[0].count };
};

module.exports = { getNotifications, markRead, getUnreadCount };
