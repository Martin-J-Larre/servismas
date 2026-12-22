import pool from "../config/database.js";
import { getImageUrl } from "../services/storage.service.js";

const normalizeDay = (day) => String(day).trim().toLocaleLowerCase("es");

const formatLocation = (location) => {
  const street =
    typeof location.street === "string" ? location.street.trim() : "";

  const houseNumber =
    typeof location.houseNumber === "string" ? location.houseNumber.trim() : "";

  return (
    [street, houseNumber].filter(Boolean).join(" ") ||
    [location.locality, location.province].filter(Boolean).join(", ")
  );
};

const mapLocation = (row) => ({
  address: row.address,
  locality: row.locality,
  province: row.province,
  country: "Argentina",
  latitude: Number(row.latitude),
  longitude: Number(row.longitude),
});

const getAvailabilityByServiceIds = async (serviceIds, executor = pool) => {
  if (!serviceIds.length) return [];

  const placeholders = serviceIds.map(() => "?").join(", ");

  const [rows] = await executor.execute(
    `SELECT
       id_servicio AS serviceId,
       dia AS day,
       TIME_FORMAT(hora_inicio, '%H:%i') AS start,
       TIME_FORMAT(hora_fin, '%H:%i') AS end
     FROM disponibilidad
     WHERE id_servicio IN (${placeholders})
     ORDER BY
       FIELD(
         dia,
         'lunes',
         'martes',
         'miércoles',
         'jueves',
         'viernes',
         'sábado',
         'domingo'
       ),
       hora_inicio`,
    serviceIds,
  );

  return rows;
};

const getImagesByServiceIds = async (serviceIds, executor = pool) => {
  if (!serviceIds.length) return [];

  const placeholders = serviceIds.map(() => "?").join(", ");

  const [rows] = await executor.execute(
    `SELECT
       id_imagen AS id,
       id_servicio AS serviceId,
       object_key AS objectKey,
       tipo_contenido AS contentType,
       tamano_bytes AS size,
       orden
     FROM imagen_servicio
     WHERE id_servicio IN (${placeholders})
     ORDER BY id_servicio, orden`,
    serviceIds,
  );

  return Promise.all(
    rows.map(async (image) => ({
      id: image.id,
      serviceId: image.serviceId,
      url: await getImageUrl(image.objectKey),
      contentType: image.contentType,
      size: image.size,
      order: image.orden,
    })),
  );
};

export const createService = async ({
  name,
  description,
  categoryId,
  costoVisita,
  location,
  availability,
  providerId,
  images = [],
}) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [areaResult] = await connection.execute(
      `INSERT INTO area_geografica (
        ubicacion,
        localidad,
        provincia,
        latitud,
        longitud
      )
      VALUES (?, ?, ?, ?, ?)`,
      [
        formatLocation(location),
        location.locality.trim(),
        location.province.trim(),
        Number(location.latitude),
        Number(location.longitude),
      ],
    );

    const [serviceResult] = await connection.execute(
      `INSERT INTO servicio (
        nombre,
        descripcion,
        id_usuario_prestador,
        id_categoria,
        id_area_geografica,
        costo_visita
      )
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        name,
        description,
        providerId,
        categoryId,
        areaResult.insertId,
        costoVisita,
      ],
    );

    if (availability.length) {
      const values = availability.map(({ day, start, end }) => [
        normalizeDay(day),
        start,
        end,
        serviceResult.insertId,
      ]);

      await connection.query(
        `INSERT INTO disponibilidad (
          dia,
          hora_inicio,
          hora_fin,
          id_servicio
        )
        VALUES ?`,
        [values],
      );
    }

    if (images.length) {
      const imageValues = images.map((image, index) => [
        serviceResult.insertId,
        image.objectKey,
        image.contentType,
        image.size,
        index + 1,
      ]);

      await connection.query(
        `INSERT INTO imagen_servicio (
          id_servicio,
          object_key,
          tipo_contenido,
          tamano_bytes,
          orden
        )
        VALUES ?`,
        [imageValues],
      );
    }

    await connection.commit();

    return {
      id: serviceResult.insertId,
      name,
      costoVisita,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const getServiceTypes = async () => {
  const [rows] = await pool.execute(
    `SELECT
       id_tipo_servicio AS id,
       nombre,
       descripcion
     FROM tipo_servicio
     ORDER BY id_tipo_servicio`,
  );

  return rows;
};

export const getCategoriesByType = async (typeId) => {
  const [rows] = await pool.execute(
    `SELECT
       id_categoria AS id,
       nombre,
       descripcion,
       id_tipo_servicio AS typeId
     FROM categoria
     WHERE id_tipo_servicio = ?
     ORDER BY id_categoria`,
    [typeId],
  );

  return rows;
};

export const getServicesByProvider = async (providerId) => {
  const [services] = await pool.execute(
    `SELECT
       s.id_servicio AS id,
       s.nombre AS name,
       s.descripcion AS description,
       s.costo_visita AS costoVisita,
       s.estado_servicio AS estadoServicio,
       c.nombre AS category,
       ag.ubicacion AS address,
       ag.localidad AS locality,
       ag.provincia AS province,
       ag.latitud AS latitude,
       ag.longitud AS longitude
     FROM servicio s
     INNER JOIN categoria c
       ON c.id_categoria = s.id_categoria
     INNER JOIN area_geografica ag
       ON ag.id_area_geografica = s.id_area_geografica
     WHERE s.id_usuario_prestador = ?
     ORDER BY s.id_servicio DESC`,
    [providerId],
  );

  const availability = await getAvailabilityByServiceIds(
    services.map(({ id }) => id),
  );

  const images = await getImagesByServiceIds(services.map(({ id }) => id));

  return services.map((service) => ({
    ...service,
    costoVisita: Number(service.costoVisita),
    location: mapLocation(service),

    availability: availability
      .filter((item) => Number(item.serviceId) === Number(service.id))
      .map(({ day, start, end }) => ({
        day,
        start,
        end,
      })),

    images: images
      .filter((image) => Number(image.serviceId) === Number(service.id))
      .map(({ id, url, contentType, size, order }) => ({
        id,
        url,
        contentType,
        size,
        order,
      })),
  }));
};

export const searchServices = async ({
  typeId,
  categoryId,
  locality,
  date,
}) => {
  let query = `
    SELECT
      s.id_servicio AS id,
      s.nombre AS name,
      s.descripcion AS description,
      s.costo_visita AS costoVisita,
      c.id_categoria AS categoryId,
      c.nombre AS category,
      ts.id_tipo_servicio AS typeId,
      ts.nombre AS serviceType,
      u.id_usuario AS providerId,
      u.nombre AS firstName,
      u.apellido AS lastName,
      p.experiencia AS experience,
      p.estado_verificacion AS verificationStatus,
      ag.ubicacion AS address,
      ag.localidad AS locality,
      ag.provincia AS province,
      ag.latitud AS latitude,
      ag.longitud AS longitude
    FROM servicio s
    INNER JOIN categoria c
      ON c.id_categoria = s.id_categoria
    INNER JOIN tipo_servicio ts
      ON ts.id_tipo_servicio = c.id_tipo_servicio
    INNER JOIN prestador p
      ON p.id_usuario = s.id_usuario_prestador
    INNER JOIN usuario u
      ON u.id_usuario = p.id_usuario
    INNER JOIN area_geografica ag
      ON ag.id_area_geografica = s.id_area_geografica
    WHERE ts.id_tipo_servicio = ?
      AND s.estado_servicio = 1
  `;

  const params = [typeId];

  if (categoryId) {
    query += " AND c.id_categoria = ?";
    params.push(categoryId);
  }

  if (locality) {
    query += " AND ag.localidad LIKE ?";
    params.push(`%${locality}%`);
  }

  if (date) {
    const selectedDate = new Date(`${date}T12:00:00Z`);

    if (Number.isNaN(selectedDate.getTime())) {
      throw new Error("La fecha recibida no es válida.");
    }

    const days = [
      "domingo",
      "lunes",
      "martes",
      "miércoles",
      "jueves",
      "viernes",
      "sábado",
    ];

    query += ` AND EXISTS (
      SELECT 1
      FROM disponibilidad d
      WHERE d.id_servicio = s.id_servicio
        AND d.dia = ?
    )`;

    params.push(days[selectedDate.getUTCDay()]);
  }

  query += " ORDER BY c.id_categoria, s.id_servicio";

  const [rows] = await pool.execute(query, params);

  const images = await getImagesByServiceIds(rows.map(({ id }) => id));

  return rows.map((service) => ({
    ...service,
    costoVisita: Number(service.costoVisita),
    location: mapLocation(service),

    images: images
      .filter((image) => Number(image.serviceId) === Number(service.id))
      .map(({ id, url, contentType, size, order }) => ({
        id,
        url,
        contentType,
        size,
        order,
      })),
  }));
};

export const getServiceById = async (serviceId, providerId) => {
  const [rows] = await pool.execute(
    `SELECT
       s.id_servicio AS id,
       s.nombre AS name,
       s.descripcion AS description,
       s.id_categoria AS categoryId,
       s.costo_visita AS costoVisita,
       s.estado_servicio AS estadoServicio,
       c.nombre AS category,
       c.id_tipo_servicio AS typeId,
       ag.ubicacion AS address,
       ag.localidad AS locality,
       ag.provincia AS province,
       ag.latitud AS latitude,
       ag.longitud AS longitude
     FROM servicio s
     INNER JOIN categoria c
       ON c.id_categoria = s.id_categoria
     INNER JOIN area_geografica ag
       ON ag.id_area_geografica = s.id_area_geografica
     WHERE s.id_servicio = ?
       AND s.id_usuario_prestador = ?
     LIMIT 1`,
    [serviceId, providerId],
  );

  if (!rows.length) return null;

  const service = rows[0];

  const availability = await getAvailabilityByServiceIds([serviceId]);

  const images = await getImagesByServiceIds([serviceId]);

  return {
    ...service,
    costoVisita: Number(service.costoVisita),
    location: mapLocation(service),
    availability: availability.map(({ day, start, end }) => ({
      day,
      start,
      end,
    })),
    images: images.map(({ id, url, contentType, size, order }) => ({
      id,
      url,
      contentType,
      size,
      order,
    })),
  };
};

export const updateService = async ({
  serviceId,
  providerId,
  name,
  description,
  categoryId,
  costoVisita,
  location,
  availability,
}) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [services] = await connection.execute(
      `SELECT id_area_geografica
       FROM servicio
       WHERE id_servicio = ?
         AND id_usuario_prestador = ?
       LIMIT 1`,
      [serviceId, providerId],
    );

    if (!services.length) {
      await connection.rollback();
      return null;
    }

    const areaId = services[0].id_area_geografica;

    await connection.execute(
      `UPDATE servicio
       SET
         nombre = ?,
         descripcion = ?,
         id_categoria = ?,
         costo_visita = ?
       WHERE id_servicio = ?
         AND id_usuario_prestador = ?`,
      [name, description, categoryId, costoVisita, serviceId, providerId],
    );

    await connection.execute(
      `UPDATE area_geografica
       SET
         ubicacion = ?,
         localidad = ?,
         provincia = ?,
         latitud = ?,
         longitud = ?
       WHERE id_area_geografica = ?`,
      [
        formatLocation(location),
        location.locality.trim(),
        location.province.trim(),
        Number(location.latitude),
        Number(location.longitude),
        areaId,
      ],
    );

    await connection.execute(
      "DELETE FROM disponibilidad WHERE id_servicio = ?",
      [serviceId],
    );

    if (availability.length) {
      const values = availability.map(({ day, start, end }) => [
        normalizeDay(day),
        start,
        end,
        serviceId,
      ]);

      await connection.query(
        `INSERT INTO disponibilidad (
          dia,
          hora_inicio,
          hora_fin,
          id_servicio
        )
        VALUES ?`,
        [values],
      );
    }

    await connection.commit();

    return {
      id: serviceId,
      name,
      costoVisita,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
