import { useEffect, useRef, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";

import {
  getNotifications,
  getUnreadNotificationsCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../../../services/notification.service";

import styles from "./NotificationBell.module.css";

const NotificationBell = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const dropdownRef = useRef(null);

  // Consultar contador de notificaciones no leídas
  const fetchUnreadCount = async () => {
    try {
      const data = await getUnreadNotificationsCount();
      setUnreadCount(data.unreadCount);
    } catch (error) {
      console.error("Error al obtener el contador:", error);
    }
  };

  // Obtener notificaciones
  const fetchNotifications = async () => {
    try {
      setIsLoading(true);
      setError("");

      const data = await getNotifications(6, 0);

      setNotifications(data.notifications);
    } catch (error) {
      console.error("Error al obtener las notificaciones:", error);
      setError("No se pudieron cargar las notificaciones.");
    } finally {
      setIsLoading(false);
    }
  };

  // Abrir o cerrar el dropdown
  const handleToggle = async () => {
    const nextState = !isOpen;
    setIsOpen(nextState);

    if (nextState) {
      await Promise.all([fetchNotifications(), fetchUnreadCount()]);
    }
  };

  // Marcar una notificación como leída
  const handleMarkAsRead = async (notificationId) => {
    try {
      await markNotificationAsRead(notificationId);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === notificationId
            ? { ...notification, isRead: 1 }
            : notification,
        ),
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (error) {
      console.error("Error al marcar la notificación:", error);
    }
  };

  // Marcar todas como leídas
  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsAsRead();

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          isRead: 1,
        })),
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Error al marcar todas las notificaciones:", error);
    }
  };

  // Cerrar al hacer clic fuera del dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Consultar contador al montar el componente
  useEffect(() => {
    fetchUnreadCount();
  }, []);

  return (
    <div className={styles.wrapper} ref={dropdownRef}>
      <button
        type="button"
        className={styles.trigger}
        onClick={handleToggle}
        aria-label={`Notificaciones: ${unreadCount} sin leer`}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <Bell size={19} strokeWidth={1.8} />

        {unreadCount > 0 && (
          <span className={styles.badge}>
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className={styles.dropdown}>
          <div className={styles.header}>
            <h3>Notificaciones</h3>

            {unreadCount > 0 && (
              <button
                type="button"
                className={styles.markAllButton}
                onClick={handleMarkAllAsRead}
              >
                <CheckCheck size={15} />
                Marcar todas
              </button>
            )}
          </div>

          {isLoading ? (
            <p className={styles.feedback}>Cargando notificaciones...</p>
          ) : error ? (
            <p className={styles.feedback}>{error}</p>
          ) : notifications.length === 0 ? (
            <p className={styles.feedback}>No tenés notificaciones.</p>
          ) : (
            <div className={styles.list}>
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`${styles.notification} ${
                    !notification.isRead ? styles.unread : ""
                  }`}
                >
                  <div className={styles.notificationContent}>
                    <p>{notification.message}</p>

                    <span>
                      {new Date(notification.createdAt).toLocaleString(
                        "es-AR",
                        {
                          dateStyle: "short",
                          timeStyle: "short",
                        },
                      )}
                    </span>
                  </div>

                  {!notification.isRead && (
                    <button
                      type="button"
                      className={styles.readButton}
                      onClick={() => handleMarkAsRead(notification.id)}
                      aria-label="Marcar como leída"
                    >
                      Marcar leída
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
