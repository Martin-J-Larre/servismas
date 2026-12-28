import { Router } from "express";

import {
  getNotificationsController,
  getUnreadNotificationsCountController,
  markNotificationAsReadController,
  markAllNotificationsAsReadController,
} from "../controllers/notification.controller.js";

import { authenticateToken } from "../middlewares/auth.middleware.js";

const router = Router();

// Obtener notificaciones paginadas del usuario autenticado
router.get("/", authenticateToken, getNotificationsController);

// Obtener cantidad de notificaciones no leídas
router.get(
  "/unread-count",
  authenticateToken,
  getUnreadNotificationsCountController,
);

// Marcar todas las notificaciones como leídas
router.patch(
  "/read-all",
  authenticateToken,
  markAllNotificationsAsReadController,
);

// Marcar una notificación individual como leída
router.patch("/:id/read", authenticateToken, markNotificationAsReadController);

export default router;
