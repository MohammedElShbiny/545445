import React, { useEffect, memo } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Configure Leaflet default markers from cdnjs CDN
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 15);
  }, [center, map]);
  return null;
}

interface EmergencyMapProps {
  coords: [number, number];
  mapError: boolean;
  onMapError: () => void;
  maptilerKey?: string;
}

const EmergencyMap: React.FC<EmergencyMapProps> = memo(({ coords, mapError, onMapError, maptilerKey }) => {
  return (
    <MapContainer
      center={coords}
      zoom={15}
      style={{ height: '100%', width: '100%' }}
      scrollWheelZoom={false}
      zoomControl={false}
    >
      {!mapError && maptilerKey ? (
        <TileLayer
          url={`https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${maptilerKey}`}
          // @ts-ignore
          onError={onMapError}
        />
      ) : (
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
      )}
      <Marker position={coords} />
      <MapUpdater center={coords} />
    </MapContainer>
  );
});

EmergencyMap.displayName = 'EmergencyMap';
export default EmergencyMap;
