import styles from "./RequestFilters.module.css";

const filters = [
  { id: "all", label: "Total", countKey: "total", className: "total" },
  {
    id: "pending",
    label: "Pendientes",
    countKey: "pending",
    className: "pending",
  },
  {
    id: "accepted",
    label: "Aceptadas",
    countKey: "accepted",
    className: "accepted",
  },
  {
    id: "rejected",
    label: "Rechazadas",
    countKey: "rejected",
    className: "rejected",
  },
  {
    id: "cancelled",
    label: "Canceladas",
    countKey: "cancelled",
    className: "cancelled",
  },
];

const RequestFilters = ({
  activeFilter,
  onFilterChange,
  counts,
  disabled = false,
}) => {
  return (
    <section
      className={styles.filters}
      aria-label="Resumen y filtros de solicitudes"
    >
      {filters.map((filter) => {
        const isActive = activeFilter === filter.id;

        return (
          <button
            key={filter.id}
            type="button"
            className={`${styles.filterCard} ${
              styles[`${filter.className}Card`]
            } ${isActive ? styles.active : ""}`}
            onClick={() => onFilterChange(filter.id)}
            aria-pressed={isActive}
            disabled={disabled}
          >
            <strong>{counts[filter.countKey]}</strong>
            <span>{filter.label}</span>
          </button>
        );
      })}
    </section>
  );
};

export default RequestFilters;
