import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './MapComponent.css';

// Fix for default marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface MapComponentProps {
  externalLatitude?: number;
  externalLongitude?: number;
}

interface Location {
  latitude: number;
  longitude: number;
}

const MapComponent: React.FC<MapComponentProps> = ({ externalLatitude, externalLongitude }) => {
  const [location, setLocation] = useState<Location>({
    latitude: externalLatitude || -36.5984888,
    longitude: externalLongitude || 144.0207404,
  });

  useEffect(() => {
    if (externalLatitude && externalLongitude) {
      setLocation({ latitude: externalLatitude, longitude: externalLongitude });
    }
  }, [externalLatitude, externalLongitude]);

  return (
    <div className="map-wrapper">
      <MapContainer
        center={[location.latitude, location.longitude]}
        zoom={15}
        className="map-container"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={[location.latitude, location.longitude]}>
          <Popup>
            <strong>Tractor Position</strong><br />
            Lat: {location.latitude.toFixed(6)}<br />
            Lon: {location.longitude.toFixed(6)}
          </Popup>
        </Marker>
      </MapContainer>
    </div>
  );
};

export default MapComponent;
