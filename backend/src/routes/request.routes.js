import { Router } from "express";

import {
  createRequestController,
  getMyRequestsController,
  getMyRequestByIdController,
  getMyProviderRequestsController,
  getProviderRequestByIdController,
  updateRequestStatusController,
  updateServiceStageController,
  cancelRequestController,
} from "../controllers/request.controller.js";

import { authenticateToken } from "../middlewares/auth.middleware.js";
import { authorizeRole } from "../middlewares/role.middleware.js";

const router = Router();

// Obtener las solicitudes del cliente autenticado
router.get(
  "/my",
  authenticateToken,
  authorizeRole("client"),
  getMyRequestsController,
);

// Obtener el detalle de una solicitud del cliente autenticado
router.get(
  "/my/:id",
  authenticateToken,
  authorizeRole("client"),
  getMyRequestByIdController,
);

// Obtener las solicitudes recibidas por el prestador autenticado
router.get(
  "/provider/my",
  authenticateToken,
  authorizeRole("provider"),
  getMyProviderRequestsController,
);

// Obtener el detalle de una solicitud recibida
router.get(
  "/provider/:id",
  authenticateToken,
  authorizeRole("provider"),
  getProviderRequestByIdController,
);

// Actualizar el estado de una solicitud
router.patch(
  "/provider/:id/status",
  authenticateToken,
  authorizeRole("provider"),
  updateRequestStatusController,
);

// Actualizar la etapa de una solicitud de servicio
router.patch(
  "/provider/:id/stage",
  authenticateToken,
  authorizeRole("provider"),
  updateServiceStageController,
);
// Cancelar una solicitud (cliente o prestador participante)
router.patch(
  "/:id/cancel",
  authenticateToken,
  cancelRequestController,
);

// Registrar una solicitud (solo clientes autenticados)
router.post(
  "/",
  authenticateToken,
  authorizeRole("client"),
  createRequestController,
);

export default router;
