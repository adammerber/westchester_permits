import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, GeoJSON, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { fetchLewisboroBoundary } from './api';
import { PermitRecord, PermitFilter } from './types';

// Fix Leaflet default icon issue with bundlers
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
const DefaultIcon = L.icon({ iconUrl: icon, shadowUrl: iconShadow, iconAnchor: [12, 41] });
L.Marker.prototype.options.icon = DefaultIcon;

interface Props {
  selectedYear: number | null;
  lewisboroData: PermitRecord[];
  filter: PermitFilter;
}

const TOWN_CENTER = { lat: 41.2748, lng: -73.5940 };

const LeafletMap: React.FC<Props> = ({ selectedYear, lewisboroData, filter }) => {
  const [boundary, setBoundary] = useState<GeoJSON.FeatureCollection | null>(null);

  useEffect(() => {
    fetchLewisboroBoundary().then(setBoundary);
  }, []);

  const yearData = lewisboroData.find(d => d.year === selectedYear);

  const getPermitValue = (record: PermitRecord | undefined): string => {
    if (!record) return 'No data';
    if (record.suppressed) return 'Data suppressed';
    const val = filter === 'singleFamily' ? record.singleFamily
      : filter === 'multiFamily' ? record.multiFamily
      : record.total;
    return val !== null ? `${val} permits` : 'Data suppressed';
  };

  const boundaryStyle = {
    color: selectedYear ? '#2563eb' : '#6b7280',
    weight: 3,
    fillColor: selectedYear ? '#3b82f6' : '#9ca3af',
    fillOpacity: selectedYear ? 0.15 : 0.08,
  };

  return (
    <div className="map-container">
      <MapContainer
        center={[41.27, -73.57]}
        zoom={12}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {boundary && (
          <GeoJSON
            key={`boundary-${selectedYear}-${filter}`}
            data={boundary}
            style={boundaryStyle}
          >
            <Popup>
              <div style={{ minWidth: 160 }}>
                <strong>Town of Lewisboro</strong>
                {selectedYear && (
                  <>
                    <br />
                    <span style={{ fontSize: 13 }}>
                      {selectedYear}: {getPermitValue(yearData)}
                    </span>
                  </>
                )}
              </div>
            </Popup>
          </GeoJSON>
        )}

        <GeoJSON
          key={`town-center-${selectedYear}`}
          data={{
            type: 'FeatureCollection',
            features: [{
              type: 'Feature',
              properties: { name: 'Lewisboro Town Center' },
              geometry: { type: 'Point', coordinates: [TOWN_CENTER.lng, TOWN_CENTER.lat] }
            }]
          } as GeoJSON.FeatureCollection}
          pointToLayer={(_, latlng) => L.circleMarker(latlng, {
            radius: 7,
            fillColor: '#2563eb',
            color: '#1e40af',
            weight: 2,
            fillOpacity: 0.8,
          })}
        >
          <Popup>Lewisboro Town Center</Popup>
        </GeoJSON>
      </MapContainer>

      {selectedYear && (
        <div className="map-overlay">
          <strong>{selectedYear}</strong>
          <span>{getPermitValue(yearData)}</span>
        </div>
      )}
    </div>
  );
};

export default LeafletMap;
