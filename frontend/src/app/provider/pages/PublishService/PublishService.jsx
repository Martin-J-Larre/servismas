
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import AppHeader from "../../../components/AppHeader/AppHeader";
import ServiceInformation from "./components/ServiceInformation/ServiceInformation";
import ServiceArea from "./components/ServiceArea/ServiceArea";
import ServiceAvailability from "./components/ServiceAvailability/ServiceAvailability";
import ServicePricing from "./components/ServicePricing/ServicePricing";
import ServiceSummary from "./components/ServiceSummary/ServiceSummary";

import styles from "./PublishService.module.css";

import {
  publishService,
  getServiceTypes,
  getCategoriesByType,
} from "../../../../services/service.service";

const initialFormData = {
  typeServiceId: "",
  categoryId: "",
  name: "",
  description: "",
  images: [],
  location: null,
  radius: 20,
  availability: [
    { day: "Lunes", enabled: true, start: "", end: "" },
    { day: "Martes", enabled: true, start: "", end: "" },
    { day: "Miércoles", enabled: true, start: "", end: "" },
    { day: "Jueves", enabled: true, start: "", end: "" },
    { day: "Viernes", enabled: true, start: "", end: "" },
    { day: "Sábado", enabled: false, start: "", end: "" },
    { day: "Domingo", enabled: false, start: "", end: "" },
  ],
  costoVisita: 0,
};

const PublishService = () => {
  const navigate = useNavigate();

  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState("");
  const [formData, setFormData] = useState(initialFormData);
  const [serviceTypes, setServiceTypes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoadingTypes, setIsLoadingTypes] = useState(true);
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [catalogError, setCatalogError] = useState("");

  useEffect(() => {
    const loadServiceTypes = async () => {
      try {
        setCatalogError("");

        const response = await getServiceTypes();

        setServiceTypes(response.types);
      } catch (error) {
        console.error("Error al cargar los tipos de servicio:", error);
        setCatalogError("No se pudieron cargar los tipos de servicio.");
      } finally {
        setIsLoadingTypes(false);
      }
    };

    loadServiceTypes();
  }, []);

  useEffect(() => {
    if (!formData.typeServiceId) {
      setCategories([]);
      return;
    }

    const loadCategories = async () => {
      try {
        setIsLoadingCategories(true);
        setCatalogError("");
        setCategories([]);

        const response = await getCategoriesByType(formData.typeServiceId);

        setCategories(response.categories);
      } catch (error) {
        console.error("Error al cargar las categorías:", error);
        setCatalogError("No se pudieron cargar las categorías.");
      } finally {
        setIsLoadingCategories(false);
      }
    };

    loadCategories();
  }, [formData.typeServiceId]);

  const updateFormData = (field, value) => {
    setFormData((previousData) => ({
      ...previousData,
      [field]: value,
      ...(field === "typeServiceId" && { categoryId: "" }),
    }));
  };

  const updateAvailability = (day, field, value) => {
    setFormData((previousData) => ({
      ...previousData,
      availability: previousData.availability.map((item) =>
        item.day === day ? { ...item, [field]: value } : item,
      ),
    }));
  };

  const handleCancel = () => {
    navigate("/app/prestador/panel");
  };

  const handlePublish = async (event) => {
    event.preventDefault();
    setPublishError("");

    const {
      name,
      description,
      typeServiceId,
      categoryId,
      location,
      availability,
      costoVisita,
      images,
    } = formData;

    if (!name.trim() || !description.trim() || !typeServiceId || !categoryId) {
      setPublishError("Completá todos los campos obligatorios.");
      return;
    }

    if (
      costoVisita === "" ||
      !Number.isFinite(Number(costoVisita)) ||
      Number(costoVisita) < 0 ||
      Number(costoVisita) > 99999999.99
    ) {
      setPublishError("Ingresá un precio de visita o presupuesto válido.");
      return;
    }

    if (
      !location ||
      !location.locality ||
      !location.province ||
      location.country !== "Argentina" ||
      !Number.isFinite(Number(location.latitude)) ||
      !Number.isFinite(Number(location.longitude))
    ) {
      setPublishError("Seleccioná una ubicación válida de las sugerencias.");
      return;
    }

    const selectedAvailability = availability
      .filter((item) => item.enabled)
      .map(({ day, start, end }) => ({ day, start, end }));

    if (
      selectedAvailability.length === 0 ||
      selectedAvailability.some(
        (item) =>
          !item.start ||
          !item.end ||
          item.start >= item.end,
      )
    ) {
      setPublishError(
        "Completá correctamente los horarios de los días seleccionados.",
      );
      return;
    }

    const serviceData = {
      name: name.trim(),
      description: description.trim(),
      categoryId: Number(categoryId),
      costoVisita: Number(costoVisita),
      location,
      availability: selectedAvailability,
      images,
    };

    try {
      setIsPublishing(true);

      const response = await publishService(serviceData);

      navigate("/app/prestador/servicios/publicado", {
        state: {
          serviceName: response.service.name,
        },
      });
    } catch (error) {
      console.error("Error al publicar el servicio:", error);
      setPublishError(error.message);
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className={styles.page}>
      <AppHeader />

      <main className={styles.main}>
        <button
          type="button"
          className={styles.backButton}
          onClick={handleCancel}
        >
          <span aria-hidden="true">‹</span>
          Volver al panel
        </button>

        <header className={styles.pageHeader}>
          <span className={styles.eyebrow}>MIS SERVICIOS</span>

          <h1>Publicar nuevo servicio</h1>

          <p>
            Completá la información para que los clientes puedan conocer y
            solicitar tu servicio.
          </p>
        </header>

        <form className={styles.layout} onSubmit={handlePublish}>
          <div className={styles.formSections}>
            <ServiceInformation
              formData={formData}
              onChange={updateFormData}
              serviceTypes={serviceTypes}
              categories={categories}
              isLoadingTypes={isLoadingTypes}
              isLoadingCategories={isLoadingCategories}
              catalogError={catalogError}
            />

            <ServiceArea formData={formData} onChange={updateFormData} />

            <ServiceAvailability
              availability={formData.availability}
              onChange={updateAvailability}
            />

            <ServicePricing formData={formData} onChange={updateFormData} />
          </div>

          {publishError && (
            <p role="alert" className={styles.errorMessage}>
              {publishError}
            </p>
          )}

          <aside className={styles.sidebar}>
            <ServiceSummary formData={formData} />

            <div className={styles.actions}>
              <button
                type="submit"
                className={styles.publishButton}
                disabled={isPublishing}
              >
                <span aria-hidden="true">↗</span>
                {isPublishing ? "Publicando..." : "Publicar servicio"}
              </button>

              <button
                type="button"
                className={styles.cancelButton}
                onClick={handleCancel}
              >
                Cancelar
              </button>
            </div>
          </aside>
        </form>
      </main>
    </div>
  );
};

export default PublishService;
