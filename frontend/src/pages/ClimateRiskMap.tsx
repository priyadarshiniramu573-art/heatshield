import React, { useEffect, useState } from 'react';
import API from '../lib/api';
import { WeatherData } from '../types';
import { RiskBadge } from '../components/Badges';
import {
  MapPin, Thermometer, CloudRain, Wind, AlertCircle,
  Users, ShieldAlert, CheckCircle2, RefreshCw
} from 'lucide-react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const TN_CITY_COORDINATES: Record<string, [number, number]> = {
  Chennai:     [13.0827, 80.2707],
  Madurai:     [9.9252,  78.1198],
  Coimbatore:  [11.0168, 76.9558],
  Trichy:      [10.7905, 78.7047],
  Salem:       [11.6643, 78.1460],
  Thanjavur:   [10.7870, 79.1378],
  Tirunelveli: [8.7139,  77.7567],
  Vellore:     [12.9165, 79.1325],
};

function ChangeMapView({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
}

export default function ClimateRiskMap() {
  const [weatherList, setWeatherList] = useState<WeatherData[]>([]);
  const [mapData, setMapData] = useState<any>(null);
  const [selectedCity, setSelectedCity] = useState<string>('Madurai');
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [wRes, mRes] = await Promise.all([
        API.get('/weather/current'),
        API.get('/admin/map-data'),
      ]);
      setWeatherList(wRes.data);
      setMapData(mRes.data);
    } catch (err) {
      console.error('Error fetching climate map data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const totalWorkers = mapData?.workers?.length || 20;
  const extremeCities = weatherList.filter(w => w.risk_level === 'extreme');
  const warningCities = weatherList.filter(w => w.risk_level === 'warning');
  const safeCities = weatherList.filter(w => w.risk_level === 'safe');

  const affectedWorkersCount = mapData?.workers?.filter((w: any) => w.risk_level === 'extreme').length || 0;

  const currentCoords = TN_CITY_COORDINATES[selectedCity] || [10.8, 78.7];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <MapPin className="w-6 h-6 text-teal-600" />
            Tamil Nadu Climate Risk Map
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Real-time geospatial parametric trigger mapping across Tamil Nadu districts
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => { setLoading(true); fetchData(); }}
            className="btn-outline text-xs py-2 px-3 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync Weather Satellites
          </button>
        </div>
      </div>

      {/* KPI Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4 bg-red-50/70 border-red-200">
          <div className="text-xs font-semibold text-red-700 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-red-600" /> Extreme Risk Zones
          </div>
          <div className="text-2xl font-bold text-red-900 mt-1">
            {extremeCities.length} Districts
          </div>
          <div className="text-[11px] text-red-600 mt-0.5">
            {affectedWorkersCount} workers eligible for auto-payout
          </div>
        </div>

        <div className="card p-4 bg-amber-50/70 border-amber-200">
          <div className="text-xs font-semibold text-amber-700 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-amber-600" /> Warning Thresholds
          </div>
          <div className="text-2xl font-bold text-amber-900 mt-1">
            {warningCities.length} Districts
          </div>
          <div className="text-[11px] text-amber-600 mt-0.5">Heat Index 35°C - 41°C</div>
        </div>

        <div className="card p-4 bg-emerald-50/70 border-emerald-200">
          <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Safe Normal Zones
          </div>
          <div className="text-2xl font-bold text-emerald-900 mt-1">
            {safeCities.length} Districts
          </div>
          <div className="text-[11px] text-emerald-600 mt-0.5">Operating within normal limits</div>
        </div>

        <div className="card p-4 bg-teal-50/70 border-teal-200">
          <div className="text-xs font-semibold text-teal-700 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-teal-600" /> Monitored Workers
          </div>
          <div className="text-2xl font-bold text-teal-900 mt-1">
            {totalWorkers} Informal
          </div>
          <div className="text-[11px] text-teal-600 mt-0.5">GPS perimeter verified</div>
        </div>
      </div>

      {/* Main Map + District Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Leaflet Map */}
        <div className="card p-2 lg:col-span-2 relative h-[520px] rounded-2xl overflow-hidden shadow-md">
          <MapContainer
            center={[10.8, 78.7]}
            zoom={7}
            scrollWheelZoom={false}
            className="w-full h-full rounded-xl"
          >
            <ChangeMapView center={currentCoords} zoom={8} />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* City Risk Markers */}
            {weatherList.map((w) => {
              const coords = TN_CITY_COORDINATES[w.location] || [w.latitude, w.longitude];
              const isExtreme = w.risk_level === 'extreme';
              const isWarning = w.risk_level === 'warning';
              const color = isExtreme ? '#ef4444' : isWarning ? '#f59e0b' : '#10b981';
              const workerCount = mapData?.city_risks?.[w.location]?.worker_count || 3;

              return (
                <CircleMarker
                  key={w.location}
                  center={coords}
                  radius={isExtreme ? 28 : isWarning ? 22 : 18}
                  pathOptions={{
                    color: color,
                    fillColor: color,
                    fillOpacity: isExtreme ? 0.6 : 0.4,
                    weight: isExtreme ? 3 : 2,
                  }}
                  eventHandlers={{
                    click: () => setSelectedCity(w.location),
                  }}
                >
                  <Popup>
                    <div className="p-2 space-y-1 text-xs">
                      <div className="font-bold text-sm text-gray-900">{w.location}</div>
                      <div className="flex items-center gap-1">
                        <span className="font-semibold">Risk:</span>
                        <RiskBadge level={w.risk_level} />
                      </div>
                      <div><strong>Temp:</strong> {w.temperature}°C</div>
                      <div><strong>Heat Index:</strong> {w.heat_index}°C</div>
                      <div><strong>Rainfall:</strong> {w.rainfall_mmh} mm/h</div>
                      <div><strong>Monitored Workers:</strong> {workerCount}</div>
                      {isExtreme && (
                        <div className="mt-1 font-semibold text-red-600">
                          ⚡ Parametric Trigger ACTIVE
                        </div>
                      )}
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>

          {/* Map legend overlay */}
          <div className="absolute bottom-5 right-5 z-[1000] bg-white/95 backdrop-blur-md p-3 rounded-xl border border-gray-200 shadow-md text-xs space-y-1.5">
            <div className="font-bold text-gray-800">Parametric Severity</div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
              <span>Extreme (&gt;41°C Heat Index / &gt;50mm Rain)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-amber-500" />
              <span>Warning (35°C - 41°C)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              <span>Normal (&lt;35°C)</span>
            </div>
          </div>
        </div>

        {/* District Weather Cards List */}
        <div className="card space-y-4 max-h-[520px] overflow-y-auto">
          <div className="flex items-center justify-between border-b pb-3 sticky top-0 bg-white z-10">
            <h3 className="text-sm font-semibold text-gray-900">Tamil Nadu District Monitor</h3>
            <span className="text-[10px] text-gray-400">8 Weather Stations</span>
          </div>

          <div className="space-y-2.5">
            {weatherList.map((w) => {
              const isSelected = selectedCity === w.location;
              return (
                <div
                  key={w.location}
                  onClick={() => setSelectedCity(w.location)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-teal-500 bg-teal-50/50 ring-2 ring-teal-500/20'
                      : 'border-gray-100 hover:border-gray-200 bg-gray-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-gray-900">{w.location}</span>
                    <RiskBadge level={w.risk_level} />
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-2 text-xs text-gray-600">
                    <div>
                      <div className="text-[10px] text-gray-400">Temp</div>
                      <div className="font-semibold text-gray-800">{w.temperature}°C</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-gray-400">Heat Index</div>
                      <div className={`font-semibold ${w.heat_index >= 41 ? 'text-red-600' : 'text-gray-800'}`}>
                        {w.heat_index}°C
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-gray-400">Rainfall</div>
                      <div className="font-semibold text-gray-800">{w.rainfall_mmh} mm</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
