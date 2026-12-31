import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import AppHeader from "../../../components/AppHeader/AppHeader";

import RequestFilters from "./components/RequestFilters/RequestFilters";
import RequestAlert from "./components/RequestAlert/RequestAlert";
import RequestCard from "./components/RequestCard/RequestCard";

import { getMyProviderRequests } from "../../../../services/service.service";

import styles from "./ReceivedRequests.module.css";

const statusMap = {
  pendiente: "pending",
  aceptada: "accepted",
  rechazada: "rejected",
  coordinada: "coordinated",
  en_ejecucion: "inExecution",
  pendiente_confirmacion_finalizacion: "pendingConfirmation",
  finalizada: "completed",
  completada: "completed",
  cancelada: "cancelled",
};

const formatDate = (date) => {
  if (!date) return null;

  return new Date(`${String(date).slice(0, 10)}T00:00:00`).toLocaleDateString(
    "es-AR",
  );
};

const mapRequestData = (request) => {
  const clientName = request.clientName || "Cliente";

  return {
    ...request,
    id: request.id,
    clientName,
    initials: clientName
      .split(" ")
      .map((word) => word[0])
      .slice(0, 2)
      .join("")
      .toUpperCase(),
    service: request.serviceName || "Servicio",
    date: formatDate(request.serviceDate),
    time: null,
    location: request.address || "",
    price: request.visitCost != null ? `$${request.visitCost}` : "A convenir",
    status: statusMap[request.status?.toLowerCase()] ?? request.status,
  };
};

const ReceivedRequests = () => {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [activeFilter, setActiveFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let isActive = true;

    const fetchRequests = async () => {
      try {
        setIsLoading(true);
        setLoadError("");

        const response = await getMyProviderRequests();

        if (isActive) {
          const mappedRequests = (response.requests || []).map(mapRequestData);
          setRequests(mappedRequests);
        }
      } catch (error) {
        if (isActive) {
          setRequests([]);
          setLoadError(
            error.message || "No se pudieron cargar las solicitudes.",
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    fetchRequests();

    return () => {
      isActive = false;
    };
  }, []);

  const handleViewRequest = (id) => {
    navigate(`/app/prestador/solicitudes/${id}`);
  };

  const counts = useMemo(
    () => ({
      total: requests.length,
      pending: requests.filter((request) => request.status === "pending")
        .length,
      accepted: requests.filter((request) => request.status === "accepted")
        .length,
      rejected: requests.filter((request) => request.status === "rejected")
        .length,
      cancelled: requests.filter((request) => request.status === "cancelled")
        .length,
    }),
    [requests],
  );

  const filteredRequests = useMemo(() => {
    if (activeFilter === "all") {
      return requests;
    }

    return requests.filter((request) => request.status === activeFilter);
  }, [requests, activeFilter]);

  return (
    <div className={styles.page}>
      <AppHeader />

      <main className={styles.main}>
        <header className={styles.pageHeader}>
          <div className={styles.heading}>
            <h1>Solicitudes</h1>

            <p>Consultá y gestioná las solicitudes de tus clientes.</p>
          </div>
        </header>

        {isLoading ? (
          <p className={styles.message} role="status">
            Cargando solicitudes...
          </p>
        ) : loadError ? (
          <p className={styles.errorMessage} role="alert">
            {loadError}
          </p>
        ) : (
          <>
            <RequestFilters
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              counts={counts}
              disabled={isLoading}
            />

            {counts.pending > 0 &&
              (activeFilter === "all" || activeFilter === "pending") && (
                <RequestAlert count={counts.pending} />
              )}

            <section
              className={styles.requestList}
              aria-label="Lista de solicitudes"
            >
              {filteredRequests.length > 0 ? (
                filteredRequests.map((request) => (
                  <RequestCard
                    key={request.id}
                    request={request}
                    onViewRequest={handleViewRequest}
                  />
                ))
              ) : (
                <div className={styles.emptyState}>
                  <h2>
                    {requests.length === 0
                      ? "Todavía no tenés solicitudes"
                      : "No hay solicitudes en esta categoría"}
                  </h2>

                  <p>
                    {requests.length === 0
                      ? "Cuando recibas solicitudes de clientes, aparecerán acá."
                      : "Probá seleccionando otra categoría."}
                  </p>

                  {activeFilter !== "all" && (
                    <button
                      type="button"
                      onClick={() => setActiveFilter("all")}
                    >
                      Ver todas las solicitudes
                    </button>
                  )}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
};

export default ReceivedRequests;
