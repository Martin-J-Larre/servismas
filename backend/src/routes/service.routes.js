import { Router } from "express";

import {
  publishService,
  getServiceTypesController,
  getCategoriesByTypeController,
  getMyServices,
  getMyServiceById,
  updateMyService,
  searchServicesController,
} from "../controllers/service.controller.js";

import { authenticateToken } from "../middlewares/auth.middleware.js";
import { authorizeRole } from "../middlewares/role.middleware.js";
import { uploadServiceImages } from "../middlewares/upload.middleware.js";

const router = Router();

// Rutas públicas
router.get("/types", getServiceTypesController);
router.get("/categories", getCategoriesByTypeController);
router.get("/search", searchServicesController);

// Rutas privadas del prestador
router.get("/my", authenticateToken, authorizeRole("provider"), getMyServices);

router.get(
  "/my/:id",
  authenticateToken,
  authorizeRole("provider"),
  getMyServiceById,
);

// Actualizar servicio
router.put(
  "/my/:id",
  authenticateToken,
  authorizeRole("provider"),
  uploadServiceImages,
  updateMyService,
);

// Publicar servicio
router.post(
  "/",
  authenticateToken,
  authorizeRole("provider"),
  uploadServiceImages,
  publishService,
);

export default router;
