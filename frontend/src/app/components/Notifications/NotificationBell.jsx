import { useEffect, useRef, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

import {
  getNotifications,
  getUnreadNotificationsCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../../../services/notification.service";

import styles from "./NotificationBell.module.css";

const PAGE_SIZE = 6;

const NotificationBell = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const { user } = useAuth();

  const isProvider = user?.accountType === "provider";

  const dropdownRef = useRef(null);
  const listRef = useRef(null);
  const pendingReadIds = useRef(new Set());
  const loadingMoreRef = useRef(false);

  // Consultar contador de notificaciones no leídas
  const fetchUnreadCount = async () => {
    try {
      const data = await getUnreadNotificationsCount();
      setUnreadCount(data.unreadCount);
    } catch (error) {
      console.error("Error al obtener el contador:", error);
    }
  };

  // Obtener primera página de notificaciones
  const fetchNotifications = async () => {
    try {
      setIsLoading(true);
      setError("");
      setNotifications([]);
      setOffset(0);
      setHasMore(false);

      const data = await getNotifications(PAGE_SIZE, 0);

      setNotifications(data.notifications);
      setOffset(data.pagination.limit);
      setHasMore(data.pagination.hasMore);
    } catch (error) {
      console.error("Error al obtener las notificaciones:", error);
      setError("No se pudieron cargar las notificaciones.");
    } finally {
      setIsLoading(false);
    }
  };

  // Cargar siguientes notificaciones
  const loadMoreNotifications = async () => {
    if (!hasMore || loadingMoreRef.current) return;

    loadingMoreRef.current = true;
    setIsLoadingMore(true);

    try {
      const data = await getNotifications(PAGE_SIZE, offset);

      setNotifications((previous) => {
        const existingIds = new Set(
          previous.map((notification) => notification.id),
        );

        const newNotifications = data.notifications.filter(
          (notification) => !existingIds.has(notification.id),
        );

        return [...previous, ...newNotifications];
      });

      setOffset(offset + data.pagination.limit);
      setHasMore(data.pagination.hasMore);
    } catch (error) {
      console.error("Error al cargar más notificaciones:", error);
    } finally {
      loadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  };

  // Detectar proximidad al final de la lista
  const handleListScroll = () => {
    const list = listRef.current;

    if (!list || !hasMore || isLoadingMore) return;

    const isNearBottom =
      list.scrollTop + list.clientHeight >= list.scrollHeight - 60;

    if (isNearBottom) {
      loadMoreNotifications();
    }
  };

  // Marcar una notificación como leída
  const handleMarkAsRead = async (notificationId) => {
    if (pendingReadIds.current.has(notificationId)) return;

    const notification = notifications.find(
      (item) => item.id === notificationId,
    );

    if (!notification || Number(notification.isRead) !== 0) return;

    pendingReadIds.current.add(notificationId);

    try {
      await markNotificationAsRead(notificationId);

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notificationId ? { ...item, isRead: 1 } : item,
        ),
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (error) {
      console.error("Error al marcar la notificación:", error);
    } finally {
      pendingReadIds.current.delete(notificationId);
    }
  };

  // Abrir una notificación y navegar a la solicitud
  const handleNotificationClick = async (notification) => {
    setIsOpen(false);

    const requestPath = isProvider
      ? `/app/prestador/solicitudes/${notification.requestId}`
      : `/app/cliente/mis-solicitudes/${notification.requestId}`;

    navigate(requestPath);

    await handleMarkAsRead(notification.id);
  };

  // Abrir o cerrar el dropdown
  const handleToggle = async () => {
    const nextState = !isOpen;
    setIsOpen(nextState);

    if (nextState) {
      loadingMoreRef.current = false;

      await Promise.all([fetchNotifications(), fetchUnreadCount()]);
    }
  };

  // Marcar todas las notificaciones como leídas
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
            <div
              className={styles.list}
              ref={listRef}
              onScroll={handleListScroll}
            >
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`${styles.notification} ${
                    Number(notification.isRead) === 0 ? styles.unread : ""
                  }`}
                >
                  <Link
                    to={
                      isProvider
                        ? `/app/prestador/solicitudes/${notification.requestId}`
                        : `/app/cliente/mis-solicitudes/${notification.requestId}`
                    }
                    className={styles.notificationLink}
                    onClick={(event) => {
                      event.preventDefault();
                      handleNotificationClick(notification);
                    }}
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
                  </Link>

                  {Number(notification.isRead) === 0 && (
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

              {isLoadingMore && (
                <p className={styles.feedback}>
                  Cargando más notificaciones...
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
