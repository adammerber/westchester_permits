import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, GeoJSON, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { fetchTownBoundaries } from './api';
import { TownPermitData, PopulationData } from './types';
import { TOWN_NAMES } from './towns';

// Fix Leaflet default icon issue with bundlers
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
const DefaultIcon = L.icon({ iconUrl: icon, shadowUrl: iconShadow, iconAnchor: [12, 41] });
L.Marker.prototype.options.icon = DefaultIcon;

interface Props {
  selectedYear: number | null;
  townData: TownPermitData;
  populationData: PopulationData;
  selectedTown: string;
  onTownSelect: (town: string) => void;
  flyTrigger: number;
}

const WESTCHESTER_CENTER: [number, number] = [41.15, -73.77];

// Green choropleth scale: light to dark
const COLOR_LIGHT = [229, 245, 224]; // #e5f5e0
const COLOR_DARK = [26, 122, 46];   // #1a7a2e
const NO_DATA_COLOR = '#d1d5db';

function lerpColor(t: number): string {
  const r = Math.round(COLOR_LIGHT[0] + (COLOR_DARK[0] - COLOR_LIGHT[0]) * t);
  const g = Math.round(COLOR_LIGHT[1] + (COLOR_DARK[1] - COLOR_LIGHT[1]) * t);
  const b = Math.round(COLOR_LIGHT[2] + (COLOR_DARK[2] - COLOR_LIGHT[2]) * t);
  return `rgb(${r},${g},${b})`;
}

interface PerCapitaStats {
  values: Record<string, number>; // townName → per capita
  min: number;
  max: number;
}

function computePerCapita(
  townData: TownPermitData,
  populationData: PopulationData,
  year: number | null,
): PerCapitaStats | null {
  if (!year) return null;
  const values: Record<string, number> = {};

  for (const name of TOWN_NAMES) {
    const record = townData[name]?.find(d => d.year === year);
    const entry = populationData[name]?.[year];
    const pop = entry?.pop;
    if (record && !record.suppressed && record.total !== null && pop && pop > 0) {
      values[name] = Math.round((record.total / pop) * 10000) / 10;
    }
  }

  const vals = Object.values(values);
  if (vals.length === 0) return null;
  return { values, min: Math.min(...vals), max: Math.max(...vals) };
}

const FlyToTown: React.FC<{
  townFeatures: GeoJSON.FeatureCollection | null;
  selectedTown: string;
  flyTrigger: number;
}> = ({ townFeatures, selectedTown, flyTrigger }) => {
  const map = useMap();
  const prevTrigger = useRef(flyTrigger);

  useEffect(() => {
    if (flyTrigger === prevTrigger.current) return;
    prevTrigger.current = flyTrigger;
    if (!townFeatures) return;

    const feature = townFeatures.features.find(
      f => f.properties?._townName === selectedTown,
    );
    if (!feature) return;

    const layer = L.geoJSON(feature);
    const bounds = layer.getBounds();
    if (bounds.isValid()) {
      map.flyToBounds(bounds, { padding: [30, 30], duration: 0.8 });
    }
  }, [flyTrigger, selectedTown, townFeatures, map]);

  return null;
};

const LeafletMap: React.FC<Props> = ({
  selectedYear, townData, populationData, selectedTown, onTownSelect, flyTrigger,
}) => {
  const [boundaries, setBoundaries] = useState<GeoJSON.FeatureCollection | null>(null);

  useEffect(() => {
    fetchTownBoundaries().then(setBoundaries);
  }, []);

  const townNameSet = useMemo(() => new Set(TOWN_NAMES.map(n => n.toLowerCase())), []);

  const resolveTownName = useCallback((rawName: string): string | null => {
    const lower = rawName.toLowerCase();
    if (townNameSet.has(lower)) return rawName;
    const base = lower.replace(/\s+(town|village|city)$/, '');
    for (const name of TOWN_NAMES) {
      if (name.toLowerCase() === base) return name;
    }
    return null;
  }, [townNameSet]);

  const townFeatures = useMemo(() => {
    if (!boundaries) return null;
    const filtered = boundaries.features
      .filter(f => {
        const name = f.properties?.NAME;
        return name && resolveTownName(name) !== null;
      })
      .map(f => ({
        ...f,
        properties: { ...f.properties, _townName: resolveTownName(f.properties!.NAME) },
      }));
    return { ...boundaries, features: filtered } as GeoJSON.FeatureCollection;
  }, [boundaries, resolveTownName]);

  const perCapitaStats = useMemo(
    () => computePerCapita(townData, populationData, selectedYear),
    [townData, populationData, selectedYear],
  );

  const getFillColor = useCallback((townName: string): string => {
    if (!perCapitaStats) return NO_DATA_COLOR;
    const val = perCapitaStats.values[townName];
    if (val === undefined) return NO_DATA_COLOR;
    const range = perCapitaStats.max - perCapitaStats.min;
    const t = range > 0 ? (val - perCapitaStats.min) / range : 0.5;
    return lerpColor(t);
  }, [perCapitaStats]);

  const hasData = useCallback((townName: string): boolean => {
    if (!perCapitaStats) return false;
    return perCapitaStats.values[townName] !== undefined;
  }, [perCapitaStats]);

  const styleFeature = useCallback((feature: GeoJSON.Feature | undefined) => {
    const townName = feature?.properties?._townName as string;
    const isSelected = townName === selectedTown;
    const fillColor = getFillColor(townName);
    const townHasData = hasData(townName);

    return {
      color: isSelected ? '#2563eb' : '#6b7280',
      weight: isSelected ? 3 : 1.5,
      fillColor,
      fillOpacity: townHasData ? 0.55 : 0.15,
    };
  }, [selectedTown, getFillColor, hasData]);

  const onEachFeature = useCallback((feature: GeoJSON.Feature, layer: L.Layer) => {
    const townName = feature.properties?._townName as string | null;
    if (!townName) return;

    layer.on('click', () => {
      onTownSelect(townName);
    });

    const townHasData = hasData(townName);
    const baseFillOpacity = townHasData ? 0.55 : 0.15;

    layer.on('mouseover', (e: L.LeafletMouseEvent) => {
      const target = e.target as L.Path;
      if (townName !== selectedTown) {
        target.setStyle({ fillOpacity: baseFillOpacity + 0.15, weight: 2 });
      }
    });

    layer.on('mouseout', (e: L.LeafletMouseEvent) => {
      const target = e.target as L.Path;
      const isSelected = townName === selectedTown;
      target.setStyle({
        fillOpacity: baseFillOpacity,
        weight: isSelected ? 3 : 1.5,
      });
    });

    // Build tooltip content
    const record = townData[townName]?.find(d => d.year === selectedYear);
    const pcVal = perCapitaStats?.values[townName];
    let popupHtml = `<div style="min-width:160px"><strong>${townName}</strong>`;
    if (selectedYear) {
      popupHtml += `<br/><span style="font-size:12px;color:#64748b">${selectedYear}</span>`;
      if (!record || record.suppressed || record.total === null) {
        popupHtml += `<br/><span style="font-size:13px;color:#ef4444">Data suppressed</span>`;
      } else {
        popupHtml += `<br/><span style="font-size:13px">${record.total} permits</span>`;
        if (pcVal !== undefined) {
          popupHtml += `<br/><span style="font-size:12px;color:#1a7a2e">${pcVal} per 1k residents</span>`;
        }
      }
    }
    popupHtml += '</div>';
    layer.bindPopup(popupHtml);
  }, [selectedTown, selectedYear, townData, perCapitaStats, onTownSelect, hasData]);

  const selectedRecord = townData[selectedTown]?.find(d => d.year === selectedYear);
  const selectedPc = perCapitaStats?.values[selectedTown];

  return (
    <div className="map-container">
      <MapContainer
        center={WESTCHESTER_CENTER}
        zoom={11}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FlyToTown
          townFeatures={townFeatures}
          selectedTown={selectedTown}
          flyTrigger={flyTrigger}
        />

        {townFeatures && (
          <GeoJSON
            key={`towns-${selectedTown}-${selectedYear}`}
            data={townFeatures}
            style={styleFeature}
            onEachFeature={onEachFeature}
          />
        )}
      </MapContainer>

      {/* Town info overlay */}
      {selectedYear && (
        <div className="map-overlay">
          <strong>{selectedTown} &mdash; {selectedYear}</strong>
          {selectedRecord && !selectedRecord.suppressed && selectedRecord.total !== null ? (
            <>
              <span>{selectedRecord.total} permits</span>
              {selectedPc !== undefined && (
                <span style={{ color: '#1a7a2e' }}>{selectedPc} per 1k</span>
              )}
            </>
          ) : (
            <span style={{ color: '#9ca3af' }}>No data</span>
          )}
        </div>
      )}

      {/* Choropleth legend */}
      {perCapitaStats && (
        <div className="choropleth-legend">
          <div className="choropleth-title">Permits per 1k residents</div>
          <div className="choropleth-scale">
            <span className="choropleth-label">{perCapitaStats.min.toFixed(1)}</span>
            <div className="choropleth-gradient" />
            <span className="choropleth-label">{perCapitaStats.max.toFixed(1)}</span>
          </div>
          <div className="choropleth-no-data">
            <span className="choropleth-no-data-swatch" />
            <span>No data</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeafletMap;
