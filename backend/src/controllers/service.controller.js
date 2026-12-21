import { processServiceImages } from "../services/image.service.js";
import { uploadImage, deleteImage } from "../services/storage.service.js";

import {
  createService,
  getServiceTypes,
  getCategoriesByType,
  getServicesByProvider,
  searchServices,
  getServiceById,
  updateService,
} from "../models/service.model.js";

const validDays = new Set([
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
  "domingo",
]);

const normalizeDay = (day) =>
  typeof day === "string" ? day.trim().toLocaleLowerCase("es") : "";

const isValidTime = (time) =>
  typeof time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);

const validateServicePayload = ({
  name,
  description,
  categoryId,
  costoVisita,
  location,
  availability,
}) => {
  if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
    return "El nombre es obligatorio y no puede superar los 100 caracteres.";
  }

  if (typeof description !== "string" || !description.trim()) {
    return "La descripción del servicio es obligatoria.";
  }

  if (!Number.isInteger(Number(categoryId)) || Number(categoryId) <= 0) {
    return "La categoría seleccionada no es válida.";
  }

  const price = Number(costoVisita);

  if (
    costoVisita === undefined ||
    costoVisita === null ||
    costoVisita === "" ||
    !Number.isFinite(price) ||
    price < 0 ||
    price > 99999999.99 ||
    !/^\d{1,8}(\.\d{1,2})?$/.test(String(costoVisita))
  ) {
    return "El precio de visita o presupuesto debe ser un importe válido igual o mayor que cero.";
  }

  if (
    !location ||
    typeof location !== "object" ||
    Array.isArray(location) ||
    typeof location.locality !== "string" ||
    !location.locality.trim() ||
    typeof location.province !== "string" ||
    !location.province.trim() ||
    location.country !== "Argentina" ||
    !Number.isFinite(Number(location.latitude)) ||
    !Number.isFinite(Number(location.longitude)) ||
    Number(location.latitude) < -90 ||
    Number(location.latitude) > 90 ||
    Number(location.longitude) < -180 ||
    Number(location.longitude) > 180
  ) {
    return "Seleccioná una ubicación válida de Argentina.";
  }

  if (!Array.isArray(availability) || availability.length === 0) {
    return "Debe seleccionar al menos un día disponible.";
  }

  const normalizedDays = availability.map(({ day }) => normalizeDay(day));

  const invalidAvailability = availability.some(
    ({ day, start, end }) =>
      !validDays.has(normalizeDay(day)) ||
      !isValidTime(start) ||
      !isValidTime(end) ||
      start >= end,
  );

  if (
    invalidAvailability ||
    new Set(normalizedDays).size !== normalizedDays.length
  ) {
    return "Los días y horarios de disponibilidad no son válidos.";
  }

  return null;
};

const normalizeAvailability = (availability) =>
  availability.map((item) => ({
    ...item,
    day: normalizeDay(item.day),
  }));

// Identifica errores de validación generados por image.service.js.
const isImageValidationError = (error) => {
  const validationMessages = [
    "Los archivos recibidos no son válidos.",
    "Uno de los archivos recibidos no es válido.",
    "Podés subir un máximo de 6 imágenes por servicio.",
    "Cada imagen puede pesar como máximo 5 MB.",
    "Formato no permitido.",
    "Una de las imágenes no tiene dimensiones válidas.",
    "La imagen supera las dimensiones máximas permitidas.",
    "No se permiten imágenes animadas.",
    "Una de las imágenes está dañada o no tiene un formato válido.",
  ];

  return validationMessages.some((message) =>
    error.message?.startsWith(message),
  );
};

export const publishService = async (req, res) => {
  let processedImages = [];
  const uploadedImageKeys = [];

  try {
    const payload = req.body;

    let location;
    let availability;

    // Convertir los campos complejos recibidos como multipart/form-data.
    try {
      location =
        typeof payload.location === "string"
          ? JSON.parse(payload.location)
          : payload.location;

      availability =
        typeof payload.availability === "string"
          ? JSON.parse(payload.availability)
          : payload.availability;
    } catch {
      return res.status(400).json({
        message: "La ubicación o disponibilidad tienen un formato inválido.",
      });
    }

    const normalizedPayload = {
      ...payload,
      location,
      availability,
    };

    const validationError = validateServicePayload(normalizedPayload);

    if (validationError) {
      return res.status(400).json({
        message: validationError,
      });
    }

    // Procesar y validar las imágenes.
    processedImages = await processServiceImages(req.files || []);

    // Subir imágenes a Railway Storage.
    for (const image of processedImages) {
      await uploadImage({
        buffer: image.buffer,
        objectKey: image.objectKey,
        contentType: image.contentType,
      });

      uploadedImageKeys.push(image.objectKey);
    }

    // Crear el servicio y registrar las imágenes en MySQL.
    const service = await createService({
      name: payload.name.trim(),
      description: payload.description.trim(),
      categoryId: Number(payload.categoryId),
      costoVisita: Number(payload.costoVisita),
      location,
      availability: normalizeAvailability(availability),
      providerId: req.user.id,
      images: processedImages,
    });

    return res.status(201).json({
      message: "Servicio publicado correctamente.",
      service,
    });
  } catch (error) {
    console.error("Error al publicar el servicio:", error);

    // Eliminar las posibles imágenes subidas, incluso si alguna
    // operación de Storage falló durante el proceso.
    if (uploadedImageKeys.length > 0) {
      const cleanupResults = await Promise.allSettled(
        uploadedImageKeys.map((objectKey) => deleteImage(objectKey)),
      );

      cleanupResults.forEach((result) => {
        if (result.status === "rejected") {
          console.error(
            "No se pudo eliminar una imagen de Storage:",
            result.reason,
          );
        }
      });
    }

    if (isImageValidationError(error)) {
      return res.status(400).json({
        message: error.message,
      });
    }

    return res.status(500).json({
      message: "Ocurrió un error al publicar el servicio.",
    });
  }
};

export const getServiceTypesController = async (req, res) => {
  try {
    const types = await getServiceTypes();

    return res.status(200).json({ types });
  } catch (error) {
    console.error("Error al obtener los tipos de servicio:", error);

    return res.status(500).json({
      message: "No se pudieron obtener los tipos de servicio.",
    });
  }
};

export const getCategoriesByTypeController = async (req, res) => {
  try {
    const typeId = Number(req.query.typeId);

    if (!Number.isInteger(typeId) || typeId <= 0) {
      return res.status(400).json({
        message: "El tipo de servicio seleccionado no es válido.",
      });
    }

    const categories = await getCategoriesByType(typeId);

    return res.status(200).json({ categories });
  } catch (error) {
    console.error("Error al obtener las categorías:", error);

    return res.status(500).json({
      message: "No se pudieron obtener las categorías.",
    });
  }
};

export const getMyServices = async (req, res) => {
  try {
    const services = await getServicesByProvider(req.user.id);

    return res.status(200).json({ services });
  } catch (error) {
    console.error("Error al obtener los servicios del prestador:", error);

    return res.status(500).json({
      message: "No se pudieron obtener los servicios publicados.",
    });
  }
};

export const getMyServiceById = async (req, res) => {
  try {
    const serviceId = Number(req.params.id);

    if (!Number.isInteger(serviceId) || serviceId <= 0) {
      return res.status(400).json({
        message: "El servicio seleccionado no es válido.",
      });
    }

    const service = await getServiceById(serviceId, req.user.id);

    if (!service) {
      return res.status(404).json({
        message: "No se encontró el servicio solicitado.",
      });
    }

    return res.status(200).json({ service });
  } catch (error) {
    console.error("Error al obtener el servicio:", error);

    return res.status(500).json({
      message: "No se pudo obtener el servicio.",
    });
  }
};

export const searchServicesController = async (req, res) => {
  try {
    const typeId = Number(req.query.typeId);

    const categoryId = req.query.categoryId
      ? Number(req.query.categoryId)
      : null;

    const locality = req.query.locality?.trim() || null;
    const date = req.query.date || null;

    if (!Number.isInteger(typeId) || typeId <= 0) {
      return res.status(400).json({
        message: "El tipo de servicio seleccionado no es válido.",
      });
    }

    if (
      categoryId !== null &&
      (!Number.isInteger(categoryId) || categoryId <= 0)
    ) {
      return res.status(400).json({
        message: "La categoría seleccionada no es válida.",
      });
    }

    if (date) {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

      if (!dateRegex.test(date)) {
        return res.status(400).json({
          message: "La fecha debe tener el formato YYYY-MM-DD.",
        });
      }

      const [year, month, day] = date.split("-").map(Number);

      const parsedDate = new Date(Date.UTC(year, month - 1, day));

      if (
        parsedDate.getUTCFullYear() !== year ||
        parsedDate.getUTCMonth() !== month - 1 ||
        parsedDate.getUTCDate() !== day
      ) {
        return res.status(400).json({
          message: "La fecha seleccionada no es válida.",
        });
      }
    }

    const services = await searchServices({
      typeId,
      categoryId,
      locality,
      date,
    });

    return res.status(200).json({ services });
  } catch (error) {
    console.error("Error al buscar servicios:", error);

    return res.status(500).json({
      message: "No se pudieron obtener los servicios.",
    });
  }
};

export const updateMyService = async (req, res) => {
  try {
    const serviceId = Number(req.params.id);

    if (!Number.isInteger(serviceId) || serviceId <= 0) {
      return res.status(400).json({
        message: "El servicio seleccionado no es válido.",
      });
    }

    const payload = req.body;

    const validationError = validateServicePayload(payload);

    if (validationError) {
      return res.status(400).json({
        message: validationError,
      });
    }

    const service = await updateService({
      serviceId,
      providerId: req.user.id,
      name: payload.name.trim(),
      description: payload.description.trim(),
      categoryId: Number(payload.categoryId),
      costoVisita: Number(payload.costoVisita),
      location: payload.location,
      availability: normalizeAvailability(payload.availability),
    });

    if (!service) {
      return res.status(404).json({
        message: "No se encontró el servicio solicitado.",
      });
    }

    return res.status(200).json({
      message: "El servicio se actualizó correctamente.",
      service,
    });
  } catch (error) {
    console.error("Error al actualizar el servicio:", error);

    return res.status(500).json({
      message: "No se pudo actualizar el servicio.",
    });
  }
};
