import { useState } from "react";
import {
  BriefcaseBusiness,
  CheckCircle2,
  Wallet,
  // Images,
  X,
} from "lucide-react";

import styles from "./ProviderServiceInfo.module.css";

const formatCurrency = (value) => {
  if (value === null || value === undefined || value === "") {
    return "No especificado";
  }

  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 2,
  }).format(Number(value));
};

const ProviderServiceInfo = ({
  serviceName,
  category,
  description,
  visitCost,
  images = [],
  features = [],
}) => {
  const [selectedImage, setSelectedImage] = useState(null);

  const serviceImages = Array.isArray(images) ? images : [];

  return (
    <section className={styles.card}>
      <div className={styles.header}>
        <div className={styles.icon}>
          <BriefcaseBusiness size={20} aria-hidden="true" />
        </div>

        <div className={styles.headerContent}>
          <h2 className={styles.title}>Información del servicio</h2>
          {category && <span className={styles.category}>{category}</span>}
        </div>
      </div>

      <div className={styles.content}>
        <h3 className={styles.serviceName}>
          {serviceName || "Servicio no especificado"}
        </h3>

        <p className={styles.description}>
          {description ||
            "No hay una descripción disponible para este servicio."}
        </p>
      </div>

      <div className={styles.priceSection}>
        <div className={styles.priceIcon}>
          <Wallet size={19} aria-hidden="true" />
        </div>

        <div className={styles.priceContent}>
          <span className={styles.priceLabel}>
            Precio de visita o presupuesto
          </span>
          <strong className={styles.priceValue}>
            {formatCurrency(visitCost)}
          </strong>
          <p>El presupuesto final se coordina con el prestador.</p>
        </div>
      </div>

      <div className={styles.gallery}>
        {/* <div className={styles.galleryHeading}>
          <Images size={18} aria-hidden="true" />
          <h3>Trabajos realizados</h3>
        </div> */}
        {/* !TODO: cAMBIAR LA GALERIA DE LADO, PONERLA ABAJO DE SERVICIOS OFRECIDOS */}

        {serviceImages.length > 0 ? (
          <div className={styles.imageGallery}>
            {serviceImages.map((image) => (
              <button
                type="button"
                key={image.id}
                className={styles.imageButton}
                onClick={() => setSelectedImage(image)}
                aria-label="Ampliar fotografía del servicio"
              >
                <img
                  src={image.url}
                  alt={`Fotografía del servicio ${serviceName}`}
                  className={styles.serviceImage}
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        ) : (
          <p className={styles.emptyGallery}>
            Este servicio todavía no tiene fotografías publicadas.
          </p>
        )}
      </div>

      {features.length > 0 && (
        <div className={styles.features}>
          <h3 className={styles.featuresTitle}>Características</h3>

          <ul className={styles.featuresList}>
            {features.map((feature, index) => (
              <li key={index} className={styles.feature}>
                <CheckCircle2 size={17} aria-hidden="true" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {selectedImage && (
        <div
          className={styles.imageOverlay}
          role="dialog"
          aria-modal="true"
          aria-label="Fotografía ampliada del servicio"
          onClick={() => setSelectedImage(null)}
        >
          <button
            type="button"
            className={styles.closeImageButton}
            onClick={() => setSelectedImage(null)}
            aria-label="Cerrar fotografía"
          >
            <X size={22} />
          </button>

          <img
            src={selectedImage.url}
            alt={`Fotografía ampliada del servicio ${serviceName}`}
            className={styles.expandedImage}
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
};

export default ProviderServiceInfo;
