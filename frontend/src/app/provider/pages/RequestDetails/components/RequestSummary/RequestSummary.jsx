import { CalendarDays, House, MapPin, Tag } from "lucide-react";
import styles from "./RequestSummary.module.css";

const RequestSummary = ({ request }) => {
  const { service, category, address, date, time } = request;

  const columns = [
    [
      {
        label: "Servicio solicitado",
        value: service || "Servicio sin especificar",
        Icon: Tag,
      },
      {
        label: "Categoría del servicio",
        value: category || "Categoría sin especificar",
        Icon: House,
      },
    ],
    [
      {
        label: "Dirección",
        value: address || "Dirección no especificada",
        Icon: MapPin,
      },
      {
        label: "Fecha y horario",
        value: [date, time].filter(Boolean).join(" · ") || "A coordinar",
        Icon: CalendarDays,
      },
    ],
  ];

  return (
    <section className={styles.section}>
      <h2 className={styles.title}>Resumen de la solicitud</h2>

      <div className={styles.summaryCard}>
        {columns.map((column, index) => (
          <div className={styles.column} key={index}>
            {column.map(({ label, value, Icon }) => (
              <div className={styles.row} key={label}>
                <div className={styles.label}>
                  <Icon size={16} aria-hidden="true" />
                  <span>{label}</span>
                </div>

                <span className={styles.value}>{value}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
};

export default RequestSummary;
