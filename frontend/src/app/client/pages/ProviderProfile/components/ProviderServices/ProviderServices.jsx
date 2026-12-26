import { Wrench, CheckCircle2 } from "lucide-react";
import styles from "./ProviderServices.module.css";

const ProviderServices = ({
  services = [],
  selectedServiceId,
  onSelectService,
}) => {
  return (
    <section className={styles.card}>
      <h2 className={styles.title}>Servicios ofrecidos</h2>

      {services.length > 0 ? (
        <div className={styles.servicesGrid}>
          {services.map((service) => {
            const isSelected = String(service.id) === String(selectedServiceId);

            return (
              <button
                type="button"
                key={service.id}
                className={`${styles.serviceItem} ${
                  isSelected ? styles.selected : ""
                }`}
                onClick={() => onSelectService?.(service.id)}
                aria-pressed={isSelected}
              >
                <div className={styles.icon}>
                  <Wrench size={18} aria-hidden="true" />
                </div>

                <div className={styles.content}>
                  <h3>{service.name}</h3>

                  <p>
                    {service.description ||
                      "No hay una descripción disponible para este servicio."}
                  </p>
                </div>

                <div className={styles.selectionIndicator}>
                  {isSelected && <CheckCircle2 size={19} aria-hidden="true" />}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <p className={styles.emptyMessage}>
          Este prestador todavía no ha publicado sus servicios.
        </p>
      )}
    </section>
  );
};

export default ProviderServices;
