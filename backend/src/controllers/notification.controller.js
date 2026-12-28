
import {
  getNotifications,
  getUnreadNotificationsCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../models/notification.model.js";

// Obtener notificaciones paginadas
export const getNotificationsController = async (req, res) => {
  try {
    const userId = req.user.id;

    const limit = Number(req.query.limit ?? 6);
    const offset = Number(req.query.offset ?? 0);

    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 50 ||
      !Number.isInteger(offset) ||
      offset < 0
    ) {
      return res.status(400).json({
        message: "Los parámetros de paginación no son válidos.",
      });
    }

    const notifications = await getNotifications(userId, limit, offset);

    return res.status(200).json({
      notifications,
      pagination: {
        limit,
        offset,
        count: notifications.length,
        hasMore: notifications.length === limit,
      },
    });
  } catch (error) {
    console.error("Error al obtener notificaciones:", error);

    return res.status(500).json({
      message: "No se pudieron obtener las notificaciones.",
    });
  }
};

// Obtener cantidad de notificaciones no leídas
export const getUnreadNotificationsCountController = async (req, res) => {
  try {
    const userId = req.user.id;

    const unreadCount = await getUnreadNotificationsCount(userId);

    return res.status(200).json({ unreadCount });
  } catch (error) {
    console.error("Error al obtener notificaciones no leídas:", error);

    return res.status(500).json({
      message: "No se pudo obtener el contador de notificaciones.",
    });
  }
};

// Marcar una notificación como leída
export const markNotificationAsReadController = async (req, res) => {
  try {
    const userId = req.user.id;
    const notificationId = Number(req.params.id);

    if (!Number.isInteger(notificationId) || notificationId <= 0) {
      return res.status(400).json({
        message: "El identificador de la notificación no es válido.",
      });
    }

    const result = await markNotificationAsRead(notificationId, userId);

    if (!result.found) {
      return res.status(404).json({
        message: "Notificación no encontrada.",
      });
    }

    return res.status(200).json({
      message: result.updated
        ? "Notificación marcada como leída."
        : "La notificación ya estaba leída.",
      isRead: true,
    });
  } catch (error) {
    console.error("Error al marcar notificación como leída:", error);

    return res.status(500).json({
      message: "No se pudo actualizar la notificación.",
    });
  }
};

// Marcar todas las notificaciones como leídas
export const markAllNotificationsAsReadController = async (req, res) => {
  try {
    const userId = req.user.id;

    const updatedCount = await markAllNotificationsAsRead(userId);

    return res.status(200).json({
      message: "Notificaciones marcadas como leídas.",
      updatedCount,
    });
  } catch (error) {
    console.error("Error al marcar todas las notificaciones como leídas:", error);

    return res.status(500).json({
      message: "No se pudieron actualizar las notificaciones.",
    });
  }
};
