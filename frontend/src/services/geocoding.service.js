const PHOTON_API_URL = "https://photon.komoot.io/api/";

const normalizeCountry = (country) =>
  country
    ?.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

const isArgentina = (properties) => {
  const countryCode = properties.countrycode?.toUpperCase();
  const countryName = normalizeCountry(properties.country);

  if (countryCode) {
    return countryCode === "AR";
  }

  return countryName === "argentina";
};

export const searchAddresses = async (query, options = {}) => {
  const searchTerm = query.trim();

  if (searchTerm.length < 3) {
    return [];
  }

  const params = new URLSearchParams({
    q: `${searchTerm}, Argentina`,
    limit: "8",
    countrycode: "AR",
  });

  const response = await fetch(`${PHOTON_API_URL}?${params}`, {
    signal: options.signal,
  });

  if (!response.ok) {
    const errorDetails = await response.text();

    console.error("Error de Photon:", errorDetails);

    throw new Error("No se pudieron obtener las ubicaciones.");
  }

  const data = await response.json();

  return data.features
    .filter((feature) => isArgentina(feature.properties))
    .map((feature) => {
      const properties = feature.properties;
      const [longitude, latitude] = feature.geometry.coordinates;

      const locality =
        properties.city ||
        properties.town ||
        properties.village ||
        properties.municipality ||
        properties.county ||
        null;

      return {
        street: properties.street || null,
        houseNumber: properties.housenumber || null,
        locality,
        province: properties.state || null,
        country: "Argentina",
        latitude,
        longitude,
      };
    })
    .filter(
      (location) =>
        location.locality &&
        location.province &&
        Number.isFinite(location.latitude) &&
        Number.isFinite(location.longitude),
    );
};
