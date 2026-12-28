import { ClipboardList } from "lucide-react";
import styles from "./RequestDescription.module.css";

const RequestDescription = ({ description }) => {
  return (
    <section className={styles.section}>
      <article className={styles.card}>
        <h2 className={styles.cardTitle}>
          <ClipboardList size={15} aria-hidden="true" />
          Descripción del trabajo solicitado
        </h2>

        <p className={styles.text}>
          {description || "El cliente no proporcionó una descripción."}
        </p>
      </article>
    </section>
  );
};

export default RequestDescription;
