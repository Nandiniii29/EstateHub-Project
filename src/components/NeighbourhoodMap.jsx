import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getPropertyCoordinates, CITY_COORDINATES } from '../data/coordinates.js';
import { formatCompactPrice, formatArea } from '../utils/format.js';
import { IconMapPin } from './icons.jsx';
import './NeighbourhoodMap.css';

const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

export default function NeighbourhoodMap({
  property = null,
  nearbyProperties = [],
  properties = null, // Optional list of properties for multi-property map view
  height = '440px',
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const navigate = useNavigate();

  const isMultiView = !property && Array.isArray(properties);
  const displayProperties = isMultiView ? properties : (property ? [property, ...nearbyProperties] : []);

  const activeCoords = property
    ? getPropertyCoordinates(property)
    : (displayProperties[0] ? getPropertyCoordinates(displayProperties[0]) : CITY_COORDINATES.Chandigarh);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Teardown existing instance if any
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const centerLat = activeCoords.lat;
    const centerLng = activeCoords.lng;

    // Initialize Leaflet map
    const map = L.map(mapContainerRef.current, {
      center: [centerLat, centerLng],
      zoom: isMultiView ? 11 : 14,
      scrollWheelZoom: false, // Prevent page scrolling trap
    });

    mapInstanceRef.current = map;

    // Standard OpenStreetMap tiles (free, verified, no API keys)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    const markerGroup = L.featureGroup().addTo(map);

    if (property) {
      // 1. Single Property Detail View: Active Property Marker (prominent gold beacon)
      const activeIcon = L.divIcon({
        className: 'estatehub-active-marker',
        html: `
          <div class="marker-beacon-wrap">
            <div class="marker-beacon-pulse"></div>
            <div class="marker-beacon-pin">
              <span>${formatCompactPrice(property.price)}</span>
            </div>
          </div>
        `,
        iconSize: [80, 48],
        iconAnchor: [40, 44],
        popupAnchor: [0, -42],
      });

      const activePopupHtml = `
        <div class="map-popup-card">
          <img src="${escapeHtml(property.images?.[0] || '')}" alt="${escapeHtml(property.title)}" class="map-popup-img" />
          <div class="map-popup-content">
            <span class="map-popup-badge">Selected Property</span>
            <h4 class="map-popup-title">${escapeHtml(property.title)}</h4>
            <p class="map-popup-loc">${escapeHtml(property.address || `${property.locality}, ${property.city}`)}</p>
            <div class="map-popup-meta">
              <strong>${formatCompactPrice(property.price)}${property.purpose === 'Rent' ? '/mo' : ''}</strong>
              <span>${property.beds ? `${property.beds} BHK · ` : ''}${formatArea(property.area)}</span>
            </div>
          </div>
        </div>
      `;

      const activeMarker = L.marker([centerLat, centerLng], { icon: activeIcon })
        .bindPopup(activePopupHtml, { maxWidth: 280, className: 'estatehub-leaflet-popup' })
        .addTo(markerGroup);

      activeMarker.openPopup();

      // Nearby Properties in same city
      const validNearby = (nearbyProperties || []).filter((p) => p.id !== property.id);

      validNearby.forEach((nearProp) => {
        const nearCoords = getPropertyCoordinates(nearProp);

        const nearIcon = L.divIcon({
          className: 'estatehub-nearby-marker',
          html: `
            <div class="marker-nearby-pin">
              <span>${formatCompactPrice(nearProp.price)}</span>
            </div>
          `,
          iconSize: [64, 32],
          iconAnchor: [32, 32],
          popupAnchor: [0, -30],
        });

        const nearPopupContainer = document.createElement('div');
        nearPopupContainer.className = 'map-popup-card';
        nearPopupContainer.innerHTML = `
          <img src="${escapeHtml(nearProp.images?.[0] || '')}" alt="${escapeHtml(nearProp.title)}" class="map-popup-img" />
          <div class="map-popup-content">
            <span class="map-popup-badge secondary">${nearProp.purpose === 'Rent' ? 'For Rent' : 'For Sale'}</span>
            <h4 class="map-popup-title">${escapeHtml(nearProp.title)}</h4>
            <p class="map-popup-loc">${escapeHtml(nearProp.locality)}, ${escapeHtml(nearProp.city)}</p>
            <div class="map-popup-meta">
              <strong>${formatCompactPrice(nearProp.price)}${nearProp.purpose === 'Rent' ? '/mo' : ''}</strong>
              <span>${nearProp.beds ? `${nearProp.beds} BHK · ` : ''}${formatArea(nearProp.area)}</span>
            </div>
            <button type="button" class="btn btn-navy btn-sm btn-block map-popup-btn">
              View Listing Details
            </button>
          </div>
        `;

        const viewBtn = nearPopupContainer.querySelector('.map-popup-btn');
        if (viewBtn) {
          viewBtn.onclick = () => {
            navigate(`/property/${nearProp.id}`);
          };
        }

        L.marker([nearCoords.lat, nearCoords.lng], { icon: nearIcon })
          .bindPopup(nearPopupContainer, { maxWidth: 280, className: 'estatehub-leaflet-popup' })
          .addTo(markerGroup);
      });
    } else if (isMultiView) {
      // 2. Browse Map Mode: All filtered properties
      displayProperties.forEach((prop) => {
        const coords = getPropertyCoordinates(prop);

        const pinIcon = L.divIcon({
          className: 'estatehub-nearby-marker',
          html: `
            <div class="marker-nearby-pin">
              <span>${formatCompactPrice(prop.price)}</span>
            </div>
          `,
          iconSize: [64, 32],
          iconAnchor: [32, 32],
          popupAnchor: [0, -30],
        });

        const popupContainer = document.createElement('div');
        popupContainer.className = 'map-popup-card';
        popupContainer.innerHTML = `
          <img src="${escapeHtml(prop.images?.[0] || '')}" alt="${escapeHtml(prop.title)}" class="map-popup-img" />
          <div class="map-popup-content">
            <span class="map-popup-badge secondary">${prop.purpose === 'Rent' ? 'For Rent' : 'For Sale'}</span>
            <h4 class="map-popup-title">${escapeHtml(prop.title)}</h4>
            <p class="map-popup-loc">${escapeHtml(prop.locality)}, ${escapeHtml(prop.city)}</p>
            <div class="map-popup-meta">
              <strong>${formatCompactPrice(prop.price)}${prop.purpose === 'Rent' ? '/mo' : ''}</strong>
              <span>${prop.beds ? `${prop.beds} BHK · ` : ''}${formatArea(prop.area)}</span>
            </div>
            <button type="button" class="btn btn-navy btn-sm btn-block map-popup-btn">
              View Listing Details
            </button>
          </div>
        `;

        const viewBtn = popupContainer.querySelector('.map-popup-btn');
        if (viewBtn) {
          viewBtn.onclick = () => {
            navigate(`/property/${prop.id}`);
          };
        }

        L.marker([coords.lat, coords.lng], { icon: pinIcon })
          .bindPopup(popupContainer, { maxWidth: 280, className: 'estatehub-leaflet-popup' })
          .addTo(markerGroup);
      });

      // Fit bounds if markers exist
      if (markerGroup.getLayers().length > 0) {
        try {
          map.fitBounds(markerGroup.getBounds().pad(0.08));
        } catch {
          // Fallback if single point
        }
      }
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [property, nearbyProperties, properties, isMultiView, displayProperties, navigate, activeCoords.lat, activeCoords.lng]);

  function handleRecenter() {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([activeCoords.lat, activeCoords.lng], isMultiView ? 11 : 14, {
        duration: 1.2,
      });
    }
  }

  return (
    <div className="neighbourhood-map-wrap">
      <div className="map-top-bar">
        <div className="map-location-info">
          <IconMapPin />
          <div>
            <strong>
              {property
                ? `${property.locality}, ${property.city}`
                : `${displayProperties.length} Properties on Map`}
            </strong>
            <span>Approximate locality coordinates (demo & privacy standard)</span>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-sm map-recenter-btn"
          onClick={handleRecenter}
        >
          {property ? 'Recenter on Property' : 'Reset View'}
        </button>
      </div>

      <div
        ref={mapContainerRef}
        className="leaflet-map-element"
        style={{ height }}
      />

      <div className="map-footer-disclaimer">
        <small>
          Note: Property coordinates are approximate based on locality/sector center for privacy and demonstration. Real street & neighbourhood data powered by OpenStreetMap.
        </small>
      </div>
    </div>
  );
}
