import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import './MapPage.css';
import Navbar from '@/components/layout/Navbar.tsx';
import { useApiGet, getImageUrl } from '@/utils/api.ts';

interface PDI {
  id: number;
  nombre: string;
  descripcion?: string;
  lng?: number;
  lat?: number;
  color?: string;
  imagen?: string;
  localidad?: {
    nombre: string;
  };
}

// Argenmap (IGN Argentina) raster tiles: cartografía oficial en español, sin API key.
const ARGENMAP_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    argenmap: {
      type: 'raster',
      scheme: 'tms',
      tiles: [
        'https://wms.ign.gob.ar/geoserver/gwc/service/tms/1.0.0/capabaseargenmap@EPSG%3A3857@png/{z}/{x}/{y}.png',
      ],
      tileSize: 256,
      maxzoom: 18,
      attribution:
        '&copy; <a href="https://www.ign.gob.ar/">Instituto Geográfico Nacional</a> + <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    },
  },
  layers: [{ id: 'argenmap', type: 'raster', source: 'argenmap' }],
};

function Modal({
  type,
  message,
  onClose,
}: {
  type: 'loading' | 'error';
  message: string;
  onClose?: () => void;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 flex items-center justify-center z-50"
      style={{ top: '60px' }}>
      <div className={`flex flex-col items-center gap-3 px-8 py-6 rounded-xl shadow-2xl min-w-[280px] text-center backdrop-blur-sm border
        ${type === 'loading'
          ? 'bg-white/90 border-white/20'
          : 'bg-white/90 border-red-200'
        }`}>
        {type === 'loading' ? (
          <>
            <div className="spinner" />
            <p className="text-sm text-gray-700 font-medium">{message}</p>
          </>
        ) : (
          <>
            <span className="text-3xl">⚠️</span>
            <p className="text-sm text-gray-700 font-medium">{message}</p>
            {onClose && (
              <button
                className="mt-1 px-5 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-colors"
                onClick={onClose}
              >
                Cerrar
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function MapPage() {
  const navigate = useNavigate();
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [errorDismissed, setErrorDismissed] = useState(false);

  const {
    data: pdis,
    loading,
    error,
  } = useApiGet<PDI[]>('/api/puntosDeInteres');

  useEffect(() => {
    if (error) setErrorDismissed(false);
  }, [error]);

  useEffect(() => {
    if (map.current) return;

    if (!mapContainer.current) return;

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: ARGENMAP_STYLE,
      center: [-63.51, -37.53],
      zoom: 3,
    });

    // Cypress drives the map through this handle; nobody else sets `window.Cypress`.
    if ('Cypress' in window) Object.assign(window, { __discoverMap: map.current });

    map.current.on('load', () => setMapLoaded(true));

    map.current.addControl(new maplibregl.NavigationControl(), 'bottom-left');
    map.current.addControl(new maplibregl.ScaleControl(), 'bottom-right');

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapLoaded || !map.current || !pdis) return;

    const validPDIs = pdis.filter(
      (p) => typeof p.lng === 'number' && typeof p.lat === 'number',
    );

    const features = validPDIs.map((p): GeoJSON.Feature<GeoJSON.Point> => ({
      type: 'Feature',
      properties: {
        id: p.id,
        nombre: p.nombre,
        imagen: p.imagen,
        descripcion: p.descripcion || '',
        localidad: p.localidad?.nombre || '',
        color: p.color || '#3FB1CE',
      },
      geometry: {
        type: 'Point',
        coordinates: [p.lng!, p.lat!],
      },
    }));

    const geojson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features,
    };

    if (map.current.getSource('pdis')) {
      (map.current.getSource('pdis') as maplibregl.GeoJSONSource).setData(geojson);
      return;
    }

    map.current.addSource('pdis', {
      type: 'geojson',
      data: geojson,
    });

    map.current.addLayer({
      id: 'pdis-layer',
      type: 'circle',
      source: 'pdis',
      paint: {
        'circle-radius': 8,
        'circle-color': ['get', 'color'],
        'circle-stroke-width': 2,
        'circle-stroke-color': '#ffffff',
      },
    });

    map.current.on('click', 'pdis-layer', (e) => {
      const feature = e.features?.[0];
      if (!feature) return;

      const coordinates = (feature.geometry as GeoJSON.Point).coordinates.slice() as [number, number];
      const props = feature.properties;

      const popupHTML = `
        <div class="custom-popup">
          <img
            src="${getImageUrl(props.imagen)}"
            alt="${props.nombre}"
            class="card-image"
          />
          <h4>${props.nombre}</h4>
          ${props.descripcion ? `<p>${props.descripcion}</p>` : ''}
          ${props.localidad ? `<small>📍 ${props.localidad}</small>` : ''}
          <a href="/pdi/${props.id}" class="bg-blue-500 text-white px-4 py-2 rounded mt-2 inline-block">Ver detalles</a>
        </div>
      `;

      const popup = new maplibregl.Popup({
        offset: 20,
        closeButton: false,
        closeOnClick: true,
      })
        .setLngLat(coordinates)
        .setHTML(popupHTML)
        .addTo(map.current!);

      popup.getElement().querySelector('a')?.addEventListener('click', (event) => {
        event.preventDefault();
        navigate(`/pdi/${props.id}`);
      });
    });

    map.current.on('mouseenter', 'pdis-layer', () => {
      map.current!.getCanvas().style.cursor = 'pointer';
    });

    map.current.on('mouseleave', 'pdis-layer', () => {
      map.current!.getCanvas().style.cursor = '';
    });

    if (validPDIs.length > 0) {
      const bounds = new maplibregl.LngLatBounds();
      validPDIs.forEach((p) => bounds.extend([p.lng!, p.lat!]));

      map.current.fitBounds(bounds, {
        padding: 50,
        maxZoom: 3,
        duration: 1500,
      });
    }
  }, [mapLoaded, pdis, navigate]);

  return (
    <>
      <Navbar />
      <div className="map-page">
        {loading && (
          <Modal type="loading" message="Cargando puntos de interés..." />
        )}

        {error && !errorDismissed && (
          <Modal
            type="error"
            message={'Error al cargar los Puntos De Interes'}
            onClose={() => setErrorDismissed(true)}
          />
        )}

        <div ref={mapContainer} style={{ width: '100vw', height: '100vh' }} />
      </div>
    </>
  );
}