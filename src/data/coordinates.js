// Geographic coordinates for cities and localities represented in EstateHub.
// Coordinates represent the verified center of each locality / sector.
// Coordinates are marked as approximate for demo and privacy purposes.

export const CITY_COORDINATES = {
  Chandigarh: { lat: 30.7333, lng: 76.7794, zoom: 13 },
  Mohali: { lat: 30.7046, lng: 76.7179, zoom: 13 },
  Zirakpur: { lat: 30.6425, lng: 76.8173, zoom: 13 },
  Delhi: { lat: 28.6139, lng: 77.2090, zoom: 12 },
  Gurugram: { lat: 28.4595, lng: 77.0266, zoom: 12 },
  Noida: { lat: 28.5355, lng: 77.3910, zoom: 12 },
  Jaipur: { lat: 26.9124, lng: 75.7873, zoom: 12 },
  Mumbai: { lat: 19.0760, lng: 72.8777, zoom: 12 },
  Pune: { lat: 18.5204, lng: 73.8567, zoom: 12 },
  Bengaluru: { lat: 12.9716, lng: 77.5946, zoom: 12 },
  Hyderabad: { lat: 17.3850, lng: 78.4867, zoom: 12 },
  Chennai: { lat: 13.0827, lng: 80.2707, zoom: 12 },
  Kolkata: { lat: 22.5726, lng: 88.3639, zoom: 12 },
  Ahmedabad: { lat: 23.0225, lng: 72.5714, zoom: 12 },
};

export const LOCALITY_COORDINATES = {
  // Chandigarh
  'Chandigarh:Sector 17': { lat: 30.7415, lng: 76.7821 },
  'Chandigarh:Sector 35': { lat: 30.7250, lng: 76.7650 },
  'Chandigarh:Sector 22': { lat: 30.7383, lng: 76.7709 },
  'Chandigarh:Sector 43': { lat: 30.7180, lng: 76.7450 },
  'Chandigarh:Sector 34': { lat: 30.7230, lng: 76.7720 },

  // Mohali
  'Mohali:Sector 70': { lat: 30.7020, lng: 76.7110 },
  'Mohali:Sector 88': { lat: 30.6750, lng: 76.7320 },
  'Mohali:Sector 78': { lat: 30.6890, lng: 76.7020 },
  'Mohali:Sector 82': { lat: 30.6865, lng: 76.7215 },
  'Mohali:Sector 116': { lat: 30.6550, lng: 76.6850 },
  'Mohali:Sector 127': { lat: 30.6480, lng: 76.6680 },

  // Zirakpur
  'Zirakpur:VIP Road': { lat: 30.6480, lng: 76.8220 },
  'Zirakpur:High Ground Road': { lat: 30.6350, lng: 76.8310 },
  'Zirakpur:Airport Road': { lat: 30.6580, lng: 76.8050 },
  'Zirakpur:Patiala Road': { lat: 30.6380, lng: 76.8120 },
  'Zirakpur:Dhakoli': { lat: 30.6520, lng: 76.8400 },

  // Delhi
  'Delhi:Karol Bagh': { lat: 28.6514, lng: 77.1907 },
  'Delhi:Dwarka': { lat: 28.5921, lng: 77.0460 },
  'Delhi:Vasant Kunj': { lat: 28.5283, lng: 77.1517 },
  'Delhi:Rohini': { lat: 28.7041, lng: 77.1025 },

  // Gurugram
  'Gurugram:Sohna Road': { lat: 28.3950, lng: 77.0420 },
  'Gurugram:DLF Phase 3': { lat: 28.4950, lng: 77.0980 },
  'Gurugram:Sector 82': { lat: 28.3880, lng: 76.9650 },
  'Gurugram:Golf Course Road': { lat: 28.4590, lng: 77.1050 },

  // Noida
  'Noida:Sector 76': { lat: 28.5700, lng: 77.3820 },
  'Noida:Sector 137': { lat: 28.5130, lng: 77.4040 },
  'Noida:Sector 62': { lat: 28.6279, lng: 77.3649 },

  // Jaipur
  'Jaipur:C-Scheme': { lat: 26.9100, lng: 75.8020 },
  'Jaipur:Vaishali Nagar': { lat: 26.9038, lng: 75.7426 },
  'Jaipur:Mansarovar': { lat: 26.8550, lng: 75.7650 },

  // Mumbai
  'Mumbai:Andheri West': { lat: 19.1363, lng: 72.8277 },
  'Mumbai:Bandra East': { lat: 19.0620, lng: 72.8480 },
  'Mumbai:Thane West': { lat: 19.2183, lng: 72.9781 },
  'Mumbai:Chembur': { lat: 19.0622, lng: 72.8974 },

  // Pune
  'Pune:Hinjewadi': { lat: 18.5913, lng: 73.7389 },
  'Pune:Kharadi': { lat: 18.5514, lng: 73.9348 },
  'Pune:Baner': { lat: 18.5590, lng: 73.7868 },

  // Bengaluru
  'Bengaluru:Sarjapur Road': { lat: 12.9230, lng: 77.6740 },
  'Bengaluru:Electronic City': { lat: 12.8399, lng: 77.6770 },

  // Hyderabad
  'Hyderabad:Hitech City': { lat: 17.4474, lng: 78.3762 },
  'Hyderabad:Gachibowli': { lat: 17.4401, lng: 78.3489 },
  'Hyderabad:Kondapur': { lat: 17.4699, lng: 78.3578 },

  // Chennai
  'Chennai:Velachery': { lat: 12.9815, lng: 80.2180 },
  'Chennai:Anna Nagar': { lat: 13.0850, lng: 80.2100 },
  'Chennai:T. Nagar': { lat: 13.0418, lng: 80.2341 },
  'Chennai:Adyar': { lat: 13.0012, lng: 80.2565 },

  // Kolkata
  'Kolkata:Salt Lake': { lat: 22.5800, lng: 88.4200 },
  'Kolkata:Ballygunge': { lat: 22.5280, lng: 88.3650 },
  'Kolkata:New Town': { lat: 22.5900, lng: 88.4700 },

  // Ahmedabad
  'Ahmedabad:Bopal': { lat: 23.0340, lng: 72.4640 },
  'Ahmedabad:Prahladnagar': { lat: 23.0100, lng: 72.5100 },
  'Ahmedabad:Bhopal': { lat: 23.0340, lng: 72.4640 },
};

/**
 * Deterministically computes lat/lng for a property given its city and locality.
 * Adds a small deterministic micro-offset based on property ID so markers within
 * the same locality do not exactly overlap.
 */
export function getPropertyCoordinates(property) {
  if (!property) return { lat: 30.7333, lng: 76.7794, isApproximate: true };

  // Explicit coordinates if set on property object
  if (property.coordinates && Number.isFinite(Number(property.coordinates.lat)) && Number.isFinite(Number(property.coordinates.lng))) {
    return {
      lat: Number(property.coordinates.lat),
      lng: Number(property.coordinates.lng),
      isApproximate: false,
    };
  }

  const localityKey = `${property.city}:${property.locality}`;
  const baseLocality = LOCALITY_COORDINATES[localityKey];
  const baseCity = CITY_COORDINATES[property.city] || CITY_COORDINATES.Chandigarh;

  const base = baseLocality || baseCity;

  // Simple deterministic hash from property ID for slight pin dispersion (~50-150m)
  const idStr = String(property.id || 'p0');
  let hash = 0;
  for (let i = 0; i < idStr.length; i++) {
    hash = (hash << 5) - hash + idStr.charCodeAt(i);
    hash |= 0;
  }
  const offsetLat = ((Math.abs(hash) % 20) - 10) * 0.00035;
  const offsetLng = ((Math.abs(hash * 31) % 20) - 10) * 0.00035;

  return {
    lat: base.lat + offsetLat,
    lng: base.lng + offsetLng,
    isApproximate: true,
  };
}
