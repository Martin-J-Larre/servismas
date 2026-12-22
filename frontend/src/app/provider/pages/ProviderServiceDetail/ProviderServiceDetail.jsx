import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  Wallet,
  CalendarDays,
  FileText,
  ClipboardList,
  Pencil,
  Clock3,
  Images,
  X,
} from "lucide-react";

import AppHeader from "../../../components/AppHeader/AppHeader";
import { getMyServiceById } from "../../../../services/service.service";

import styles from "./ProviderServiceDetail.module.css";

const formatPrice = (value) => {
  const price = Number(value);

  if (!Number.isFinite(price)) return "No especificado";

  if (price === 0) return "Visita gratuita";

  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 2,
  }).format(price);
};

const formatDay = (day = "") => {
  return day.charAt(0).toUpperCase() + day.slice(1).toLowerCase();
};

const ProviderServiceDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [selectedImage, setSelectedImage] = useState(null);
  const [service, setService] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isActive = true;

    const loadService = async () => {
      try {
        setIsLoading(true);
        setError("");

        const response = await getMyServiceById(id);

        if (isActive) {
          setService(response.service);
        }
      } catch (error) {
        if (isActive) {
          setService(null);
          setError(
            error.message || "No se pudo cargar la información del servicio.",
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    loadService();

    return () => {
      isActive = false;
    };
  }, [id]);

  const handleBack = () => {
    navigate("/app/prestador/panel");
  };

  const handleEdit = () => {
    navigate(`/app/prestador/mis-servicios/${id}/editar`);
  };

  const locationParts = [
    service?.location?.address,
    service?.location?.locality,
    service?.location?.province,
    service?.location?.country,
  ].filter(Boolean);

  const locationText = [...new Set(locationParts)].join(", ");

  const isPublished = Boolean(service?.estadoServicio);

  if (isLoading) {
    return (
      <div className={styles.page}>
        <AppHeader />

        <main className={styles.main}>
          <p className={styles.loadingMessage}>
            Cargando información del servicio...
          </p>
        </main>
      </div>
    );
  }

  if (!service) {
    return (
      <div className={styles.page}>
        <AppHeader />

        <main className={styles.main}>
          <section className={styles.notFound}>
            <div className={styles.notFoundIcon}>
              <ClipboardList size={26} aria-hidden="true" />
            </div>

            <h1>Servicio no encontrado</h1>

            <p>
              {error ||
                "No encontramos el servicio que estás buscando. Puede que ya no exista o que el enlace no sea válido."}
            </p>

            <button
              type="button"
              className={styles.secondaryButton}
              onClick={handleBack}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              Volver al panel
            </button>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <AppHeader />

      <main className={styles.main}>
        <button type="button" className={styles.backLink} onClick={handleBack}>
          <ArrowLeft size={15} aria-hidden="true" />
          Volver a mis servicios
        </button>

        <article className={styles.detailCard}>
          <header className={styles.detailHeader}>
            <div className={styles.headerTop}>
              <span
                className={`${styles.statusBadge} ${
                  isPublished ? styles.published : styles.inactive
                }`}
              >
                {isPublished ? "Publicado" : "Inactivo"}
              </span>

              <span className={styles.category}>
                {service.category || "Sin categoría"}
              </span>
            </div>

            <span className={styles.eyebrow}>DETALLE DEL SERVICIO</span>

            <h1>{service.name}</h1>

            <span className={styles.serviceId}>Servicio #{service.id}</span>
          </header>

          <div className={styles.content}>
            <section className={styles.summaryGrid}>
              <div className={styles.summaryCard}>
                <div className={styles.summaryIcon}>
                  <Wallet size={19} aria-hidden="true" />
                </div>

                <div>
                  <span className={styles.summaryLabel}>
                    Precio de visita o presupuesto
                  </span>

                  <strong className={styles.priceValue}>
                    {formatPrice(service.costoVisita)}
                  </strong>

                  {Number(service.costoVisita) === 0 && (
                    <span className={styles.summaryHint}>
                      Sin costo por visita inicial
                    </span>
                  )}
                </div>
              </div>

              <div className={styles.summaryCard}>
                <div className={styles.summaryIcon}>
                  <MapPin size={19} aria-hidden="true" />
                </div>

                <div>
                  <span className={styles.summaryLabel}>
                    Ubicación del servicio
                  </span>

                  <strong className={styles.summaryValue}>
                    {service.location?.locality || "No especificada"}
                  </strong>

                  <span className={styles.summaryHint}>
                    {service.location?.province || ""}
                    {service.location?.province && service.location?.country
                      ? ", "
                      : ""}
                    {service.location?.country || ""}
                  </span>
                </div>
              </div>
            </section>

            <section className={styles.section}>
              <div className={styles.sectionHeading}>
                <FileText size={17} aria-hidden="true" />
                <h2>Descripción</h2>
              </div>

              <p className={styles.description}>
                {service.description || "Sin descripción disponible."}
              </p>
            </section>

            <section className={styles.section}>
              <div className={styles.sectionHeading}>
                <Images size={17} aria-hidden="true" />
                <h2>Fotos del servicio</h2>
              </div>

              {service.images?.length ? (
                <div className={styles.imageGallery}>
                  {service.images.map((image, index) => (
                    <button
                      type="button"
                      className={styles.imageButton}
                      key={image.id}
                      onClick={() => setSelectedImage(image)}
                      aria-label={`Ampliar fotografía ${index + 1}`}
                    >
                      <img
                        src={image.url}
                        alt={`${service.name} - fotografía ${index + 1}`}
                        className={styles.serviceImage}
                      />
                    </button>
                  ))}
                </div>
              ) : (
                <p className={styles.emptyMessage}>
                  Este servicio todavía no tiene fotografías.
                </p>
              )}
            </section>

            <section className={styles.section}>
              <div className={styles.sectionHeading}>
                <MapPin size={17} aria-hidden="true" />
                <h2>Ubicación</h2>
              </div>

              <p className={styles.locationText}>
                {locationText || "Ubicación no disponible"}
              </p>
            </section>

            <section className={styles.section}>
              <div className={styles.sectionHeading}>
                <CalendarDays size={17} aria-hidden="true" />
                <h2>Disponibilidad</h2>
              </div>

              {service.availability?.length ? (
                <ul className={styles.availabilityList}>
                  {service.availability.map((item) => (
                    <li key={item.day}>
                      <span className={styles.dayName}>
                        {formatDay(item.day)}
                      </span>

                      <span className={styles.schedule}>
                        <Clock3 size={14} aria-hidden="true" />
                        {item.start} a {item.end}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.emptyMessage}>
                  No hay horarios configurados.
                </p>
              )}
            </section>

            <footer className={styles.footerActions}>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={handleEdit}
              >
                <Pencil size={15} aria-hidden="true" />
                Editar servicio
              </button>
            </footer>
          </div>
        </article>
      </main>
      {selectedImage && (
        <div
          className={styles.imageOverlay}
          onClick={() => setSelectedImage(null)}
        >
          <button
            type="button"
            className={styles.closeImageButton}
            onClick={() => setSelectedImage(null)}
            aria-label="Cerrar imagen"
          >
            <X size={22} />
          </button>

          <img
            src={selectedImage.url}
            alt={service.name}
            className={styles.expandedImage}
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};

export default ProviderServiceDetail;
