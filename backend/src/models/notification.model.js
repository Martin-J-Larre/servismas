import pool from "../config/database.js";

// Obtener notificaciones paginadas del usuario autenticado
export const getNotifications = async (userId, limit = 6, offset = 0) => {
  const [notifications] = await pool.execute(
    `SELECT
      id_notificacion AS id,
      id_solicitud AS requestId,
      tipo AS type,
      mensaje AS message,
      leida AS isRead,
      fecha_creacion_notificacion AS createdAt

    FROM notificacion

    WHERE id_usuario_destinatario = ?

    ORDER BY fecha_creacion_notificacion DESC, id_notificacion DESC

    LIMIT ? OFFSET ?`,
    [userId, limit, offset],
  );

  return notifications;
};

// Obtener la cantidad de notificaciones no leídas
export const getUnreadNotificationsCount = async (userId) => {
  const [result] = await pool.execute(
    `SELECT COUNT(*) AS unreadCount
     FROM notificacion
     WHERE id_usuario_destinatario = ?
       AND leida = FALSE`,
    [userId],
  );

  return Number(result[0].unreadCount);
};

// Marcar una notificación individual como leída
export const markNotificationAsRead = async (notificationId, userId) => {
  const [result] = await pool.execute(
    `UPDATE notificacion
     SET leida = TRUE
     WHERE id_notificacion = ?
       AND id_usuario_destinatario = ?
       AND leida = FALSE`,
    [notificationId, userId],
  );

  if (result.affectedRows > 0) {
    return { found: true, updated: true };
  }

  // Comprobar si existe y pertenece al usuario, pero ya estaba leída
  const [notifications] = await pool.execute(
    `SELECT id_notificacion
     FROM notificacion
     WHERE id_notificacion = ?
       AND id_usuario_destinatario = ?`,
    [notificationId, userId],
  );

  if (notifications.length === 0) {
    return { found: false, updated: false };
  }

  return { found: true, updated: false };
};

// Marcar todas las notificaciones del usuario como leídas
export const markAllNotificationsAsRead = async (userId) => {
  const [result] = await pool.execute(
    `UPDATE notificacion
     SET leida = TRUE
     WHERE id_usuario_destinatario = ?
       AND leida = FALSE`,
    [userId],
  );

  return result.affectedRows;
};
