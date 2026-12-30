import { apiRequest } from "./api";

// Obtener notificaciones paginadas
export const getNotifications = async (limit = 6, offset = 0) => {
  return apiRequest(
    `/notifications?limit=${limit}&offset=${offset}`,
  );
};

// Obtener cantidad de notificaciones no leídas
export const getUnreadNotificationsCount = async () => {
  return apiRequest("/notifications/unread-count");
};

// Marcar una notificación como leída
export const markNotificationAsRead = async (notificationId) => {
  return apiRequest(`/notifications/${notificationId}/read`, {
    method: "PATCH",
  });
};

// Marcar todas las notificaciones como leídas
export const markAllNotificationsAsRead = async () => {
  return apiRequest("/notifications/read-all", {
    method: "PATCH",
  });
};