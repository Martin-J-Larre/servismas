import pool from "../config/database.js";

// Crear una solicitud de servicio
export const createRequest = async ({
  description,
  address,
  clientId,
  providerId,
  serviceId,
}) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Verificar el servicio y recuperar sus datos originales
    const [services] = await connection.execute(
      `SELECT
        s.id_servicio,
        s.id_usuario_prestador,
        s.id_categoria,
        s.nombre,
        s.descripcion,
        s.costo_visita,
        s.estado_servicio,

        CONCAT(
          ag.ubicacion, ', ',
          ag.localidad, ', ',
          ag.provincia
        ) AS ubicacion_snapshot

      FROM servicio s

      INNER JOIN area_geografica ag
        ON s.id_area_geografica = ag.id_area_geografica

      WHERE s.id_servicio = ?
        AND s.id_usuario_prestador = ?
        AND s.estado_servicio = 1`,
      [serviceId, providerId],
    );

    if (services.length === 0) {
      throw new Error(
        "El servicio no existe, no pertenece al prestador o está inactivo.",
      );
    }

    const service = services[0];

    // 2. Conservar la descripción original del servicio publicado
    const serviceDescription = service.descripcion?.trim() || service.nombre;

    // 3. Registrar la solicitud y la descripción del cliente
    const [result] = await connection.execute(
      `INSERT INTO solicitud (
        direccion,
        fecha_realizacion,
        hora_inicio,
        hora_fin,
        estado,
        id_usuario_cliente,
        id_usuario_prestador,
        id_servicio,
        presupuesto_prestador,
        precio_final_acordado,
        descripcion_servicio_snapshot,
        descripcion_cliente,
        id_categoria_snapshot,
        ubicacion_snapshot,
        costo_visita_snapshot,
        precio_referencia_snapshot
      )
      VALUES (
        ?, NULL, NULL, NULL, 'pendiente',
        ?, ?, ?, NULL, NULL, ?, ?, ?, ?, ?, NULL
      )`,
      [
        address,
        clientId,
        providerId,
        serviceId,
        serviceDescription,
        description,
        service.id_categoria,
        service.ubicacion_snapshot,
        service.costo_visita,
      ],
    );

    // 4. Notificar al prestador sobre la nueva solicitud
    await connection.execute(
      `INSERT INTO notificacion (
        id_usuario_destinatario,
        id_solicitud,
        tipo,
        mensaje
      )
      VALUES (?, ?, 'nueva_solicitud', ?)`,
      [
        providerId,
        result.insertId,
        "Recibiste una nueva solicitud de servicio.",
      ],
    );

    // 5. Confirmar la transacción
    await connection.commit();

    return {
      id: result.insertId,
      status: "pendiente",
    };
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      console.error("Error al revertir la transacción:", rollbackError);
    }

    throw error;
  } finally {
    connection.release();
  }
};

// Obtener las solicitudes de un cliente
export const getMyRequests = async (clientId) => {
  const [requests] = await pool.execute(
    `SELECT
      s.id_solicitud AS id,
      s.descripcion_cliente AS description,
      s.direccion AS address,
      s.fecha_realizacion AS serviceDate,
      s.fecha_solicitud AS requestDate,
      s.estado AS status,
      s.costo_visita_snapshot AS visitCost,
      s.precio_final_acordado AS agreedPrice,

      s.id_usuario_prestador AS providerId,
      s.id_servicio AS serviceId,

      CONCAT(u.nombre, ' ', u.apellido) AS providerName,

      sv.nombre AS serviceName,
      c.nombre AS category,
      ts.nombre AS specialty

    FROM solicitud s

    INNER JOIN usuario u
      ON s.id_usuario_prestador = u.id_usuario

    INNER JOIN servicio sv
      ON s.id_servicio = sv.id_servicio

    INNER JOIN categoria c
      ON s.id_categoria_snapshot = c.id_categoria

    INNER JOIN tipo_servicio ts
      ON c.id_tipo_servicio = ts.id_tipo_servicio

    WHERE s.id_usuario_cliente = ?

    ORDER BY s.fecha_solicitud DESC`,
    [clientId],
  );

  return requests;
};

// Obtener el detalle de una solicitud del cliente x id de la solicitud
export const getMyRequestById = async (requestId, clientId) => {
  const [requests] = await pool.execute(
    `SELECT
      s.id_solicitud AS id,
      s.descripcion_cliente AS description,
      s.descripcion_servicio_snapshot AS serviceDescription,
      s.direccion AS address,
      s.fecha_realizacion AS serviceDate,
      s.hora_inicio AS startTime,
      s.hora_fin AS endTime,
      s.fecha_solicitud AS requestDate,
      s.estado AS status,
      s.costo_visita_snapshot AS visitCost,
      s.precio_referencia_snapshot AS referencePrice,
      s.presupuesto_prestador AS providerBudget,
      s.precio_final_acordado AS agreedPrice,

      s.id_usuario_prestador AS providerId,
      s.id_servicio AS serviceId,

      CONCAT(u.nombre, ' ', u.apellido) AS providerName,

      sv.nombre AS serviceName,
      c.nombre AS category,
      ts.nombre AS specialty

    FROM solicitud s

    INNER JOIN usuario u
      ON s.id_usuario_prestador = u.id_usuario

    INNER JOIN servicio sv
      ON s.id_servicio = sv.id_servicio

    INNER JOIN categoria c
      ON s.id_categoria_snapshot = c.id_categoria

    INNER JOIN tipo_servicio ts
      ON c.id_tipo_servicio = ts.id_tipo_servicio

    WHERE s.id_solicitud = ?
      AND s.id_usuario_cliente = ?`,
    [requestId, clientId],
  );

  return requests[0] || null;
};

// Obtener las solicitudes recibidas por el prestador
export const getMyProviderRequests = async (providerId) => {
  const [requests] = await pool.execute(
    `SELECT
      s.id_solicitud AS id,
      s.descripcion_servicio_snapshot AS description,
      s.direccion AS address,
      s.fecha_realizacion AS serviceDate,
      s.fecha_solicitud AS requestDate,
      s.estado AS status,
      s.costo_visita_snapshot AS visitCost,
      s.precio_referencia_snapshot AS referencePrice,
      s.presupuesto_prestador AS providerBudget,
      s.precio_final_acordado AS agreedPrice,

      s.id_usuario_cliente AS clientId,
      s.id_servicio AS serviceId,

      CONCAT(u.nombre, ' ', u.apellido) AS clientName,

      sv.nombre AS serviceName,
      c.nombre AS category,
      ts.nombre AS specialty

    FROM solicitud s

    INNER JOIN usuario u
      ON s.id_usuario_cliente = u.id_usuario

    INNER JOIN servicio sv
      ON s.id_servicio = sv.id_servicio

    INNER JOIN categoria c
      ON s.id_categoria_snapshot = c.id_categoria

    INNER JOIN tipo_servicio ts
      ON c.id_tipo_servicio = ts.id_tipo_servicio

    WHERE s.id_usuario_prestador = ?

    ORDER BY s.fecha_solicitud DESC`,
    [providerId],
  );

  return requests;
};

// Obtener el detalle de una solicitud recibida por el prestador
export const getProviderRequestById = async (requestId, providerId) => {
  const [requests] = await pool.execute(
    `SELECT
      s.id_solicitud AS id,
      s.descripcion_servicio_snapshot AS serviceDescription,
      s.descripcion_cliente AS clientDescription,
      s.direccion AS address,
      s.fecha_realizacion AS serviceDate,
      s.hora_inicio AS startTime,
      s.hora_fin AS endTime,
      s.fecha_solicitud AS requestDate,
      s.estado AS status,
      s.costo_visita_snapshot AS visitCost,
      s.precio_referencia_snapshot AS referencePrice,
      s.presupuesto_prestador AS providerBudget,
      s.precio_final_acordado AS agreedPrice,

      s.id_usuario_cliente AS clientId,
      s.id_servicio AS serviceId,

      CONCAT(u.nombre, ' ', u.apellido) AS clientName,

      sv.nombre AS serviceName,
      c.nombre AS category,
      ts.nombre AS specialty

    FROM solicitud s

    INNER JOIN usuario u
      ON s.id_usuario_cliente = u.id_usuario

    INNER JOIN servicio sv
      ON s.id_servicio = sv.id_servicio

    INNER JOIN categoria c
      ON s.id_categoria_snapshot = c.id_categoria

    INNER JOIN tipo_servicio ts
      ON c.id_tipo_servicio = ts.id_tipo_servicio

    WHERE s.id_solicitud = ?
      AND s.id_usuario_prestador = ?`,
    [requestId, providerId],
  );

  return requests[0] || null;
};

// Actualizar el estado de una solicitud recibida
export const updateRequestStatus = async (requestId, providerId, status) => {
  const allowedStatuses = ["aceptada", "rechazada"];

  if (!allowedStatuses.includes(status)) {
    throw new Error("El estado indicado no es válido.");
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Verificar y bloquear la solicitud pendiente
    const [requests] = await connection.execute(
      `SELECT id_solicitud, id_usuario_cliente
       FROM solicitud
       WHERE id_solicitud = ?
         AND id_usuario_prestador = ?
         AND estado = 'pendiente'
       FOR UPDATE`,
      [requestId, providerId],
    );

    if (requests.length === 0) {
      await connection.rollback();
      return false;
    }

    const clientId = requests[0].id_usuario_cliente;

    // 2. Actualizar el estado de la solicitud
    const [result] = await connection.execute(
      `UPDATE solicitud
       SET estado = ?
       WHERE id_solicitud = ?
         AND id_usuario_prestador = ?
         AND estado = 'pendiente'`,
      [status, requestId, providerId],
    );

    if (result.affectedRows === 0) {
      await connection.rollback();
      return false;
    }

    // 3. Generar la notificación correspondiente al cliente
    const notificationType =
      status === "aceptada" ? "solicitud_aceptada" : "solicitud_rechazada";

    const notificationMessage =
      status === "aceptada"
        ? "Tu solicitud de servicio fue aceptada."
        : "Tu solicitud de servicio fue rechazada.";

    await connection.execute(
      `INSERT INTO notificacion (
        id_usuario_destinatario,
        id_solicitud,
        tipo,
        mensaje
      )
      VALUES (?, ?, ?, ?)`,
      [clientId, requestId, notificationType, notificationMessage],
    );

    // 4. Confirmar la transacción
    await connection.commit();

    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// Cancelar una solicitud
export const cancelRequest = async (requestId, userId, reason) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Buscar y bloquear la solicitud
    const [requests] = await connection.execute(
      `SELECT
        id_solicitud,
        id_usuario_cliente,
        id_usuario_prestador,
        estado
       FROM solicitud
       WHERE id_solicitud = ?
       FOR UPDATE`,
      [requestId],
    );

    if (requests.length === 0) {
      await connection.rollback();
      return { found: false, cancelled: false };
    }

    const request = requests[0];

    // 2. Verificar que el usuario sea participante
    const isClient = Number(request.id_usuario_cliente) === Number(userId);

    const isProvider = Number(request.id_usuario_prestador) === Number(userId);

    if (!isClient && !isProvider) {
      await connection.rollback();
      return { found: false, cancelled: false };
    }

    // 3. Verificar el estado actual
    if (!["pendiente", "aceptada"].includes(request.estado)) {
      await connection.rollback();
      return { found: true, cancelled: false };
    }

    // 4. Identificar a la contraparte
    const recipientId = isClient
      ? request.id_usuario_prestador
      : request.id_usuario_cliente;

    // 5. Actualizar la solicitud
    const [result] = await connection.execute(
      `UPDATE solicitud
       SET
         estado = 'cancelada',
         id_usuario_cancelacion = ?,
         fecha_cancelacion = CURRENT_TIMESTAMP,
         motivo_cancelacion = ?
       WHERE id_solicitud = ?
         AND estado IN ('pendiente', 'aceptada')`,
      [userId, reason, requestId],
    );

    if (result.affectedRows === 0) {
      await connection.rollback();
      return { found: true, cancelled: false };
    }

    // 6. Generar notificación para la contraparte
    await connection.execute(
      `INSERT INTO notificacion (
        id_usuario_destinatario,
        id_solicitud,
        tipo,
        mensaje
      )
      VALUES (?, ?, 'solicitud_cancelada', ?)`,
      [
        recipientId,
        requestId,
        "Una solicitud de servicio en la que participás fue cancelada.",
      ],
    );

    // 7. Confirmar transacción
    await connection.commit();

    return { found: true, cancelled: true };
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      console.error("Error al revertir la cancelación:", rollbackError);
    }

    throw error;
  } finally {
    connection.release();
  }
};

// Actualizar la etapa de una solicitud de servicio
export const updateServiceStage = async (
  requestId,
  providerId,
  currentStatus,
  newStatus,
) => {
  const allowedTransitions = {
    aceptada: "coordinada",
    coordinada: "en_ejecucion",
    en_ejecucion: "finalizada",
  };

  // Verificar que la transición esté permitida
  if (allowedTransitions[currentStatus] !== newStatus) {
    throw new Error("La transición de estado indicada no es válida.");
  }

  const [result] = await pool.execute(
    `UPDATE solicitud
     SET estado = ?
     WHERE id_solicitud = ?
     AND id_usuario_prestador = ?
     AND estado = ?`,
    [newStatus, requestId, providerId, currentStatus],
  );

  return result.affectedRows > 0;
};
