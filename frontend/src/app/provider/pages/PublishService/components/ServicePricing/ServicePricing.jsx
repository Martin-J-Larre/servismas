
import { DollarSign, Info } from "lucide-react";

import styles from "./ServicePricing.module.css";

const ServicePricing = ({ formData, onChange }) => {
  const handlePriceChange = (value) => {
    if (value === "") {
      onChange("costoVisita", "");
      return;
    }

    const price = Number(value);

    if (!Number.isFinite(price) || price < 0 || price > 99999999.99) {
      return;
    }

    onChange("costoVisita", value);
  };

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <span className={styles.sectionNumber}>4</span>

        <div className={styles.sectionTitle}>
          <DollarSign size={15} aria-hidden="true" />
          <h2>Precio de visita o presupuesto</h2>
        </div>
      </div>

      <div className={styles.content}>
        <p className={styles.description}>
          Indicá cuánto cobrás por la visita o evaluación inicial del servicio.
        </p>

        <div className={styles.priceFields}>
          <div className={styles.field}>
            <label htmlFor="service-costo-visita">
              Precio de visita o presupuesto
            </label>

            <div className={styles.priceInputWrapper}>
              <span className={styles.currency}>$</span>

              <input
                id="service-costo-visita"
                type="number"
                min="0"
                max="99999999.99"
                step="0.01"
                inputMode="decimal"
                value={formData.costoVisita ?? 0}
                onChange={(event) =>
                  handlePriceChange(event.target.value)
                }
                placeholder="0"
                required
              />
            </div>
          </div>
        </div>

        <div className={styles.agreementNotice}>
          <span className={styles.noticeIcon}>
            <Info size={17} aria-hidden="true" />
          </span>

          <div>
            <strong>¿La visita o evaluación es gratuita?</strong>

            <p>
              Si ingresás $0, el cliente entenderá que la visita o evaluación
              inicial no tiene costo.
            </p>
          </div>
        </div>

        <div className={styles.priceHint}>
          <Info size={15} aria-hidden="true" />

          <p>
            Este importe corresponde únicamente a la visita o evaluación
            inicial. El presupuesto final del trabajo podrá acordarse
            posteriormente entre el cliente y el prestador. ServisMás no
            procesa pagos.
          </p>
        </div>
      </div>
    </section>
  );
};

export default ServicePricing;
