/*
 * A real map.
 *
 * WHAT THIS REPLACES
 *   LiveMapPage draws a dotted CSS background with two pins at hardcoded
 *   percentages - left:22%, left:65% - and hardcoded counts of 3. It looks
 *   like a map and knows nothing.
 *
 *   `leaflet` and `react-leaflet` have been in package.json all along and were
 *   never imported once. Every incident now arrives with real coordinates, so
 *   this is finally possible.
 *
 * WHY IT MATTERS BEYOND LOOKS
 *   The strategy document claims OpenStreetMap via Leaflet, "eliminating
 *   dependency on proprietary mapping APIs". Until this file that claim had
 *   nothing behind it.
 *
 * NOT WIRED IN YET - import it from LiveMapPage when the base integration is
 * confirmed working. One thing at a time.
 */
import { useEffect, useMemo } from "react";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

/* Leaflet ships its marker icons as files it expects to find by relative path.
 * Bundlers break that, and the classic symptom is markers that are invisible
 * rather than an error. Point it at the CDN copies instead. */
const ICON = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const BAND_COLOUR = {
  critical: "#dc2626",
  high: "#f97316",
  medium: "#eab308",
  low: "#3b82f6",
};

const BHUBANESWAR = [20.2961, 85.8245];

/* Circle area tracks headcount, so a hundred people look like a hundred people
 * and not like eight. Square-rooted, because radius scales as the square root
 * of area - otherwise 200 people swallow the city. */
function radiusFor(people) {
  return Math.max(10, Math.min(40, Math.sqrt(people || 1) * 2.2));
}

/* Pan to fit whatever is on the map, once, when the set of points changes. */
function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    map.fitBounds(L.latLngBounds(points).pad(0.25), { maxZoom: 14 });
  }, [map, points]);
  return null;
}

export default function IncidentMap({
  incidents = [],
  resources = [],
  isLight = false,
  height = 620,
  onSelect,
}) {
  const located = useMemo(
    () => incidents.filter((i) => typeof i.lat === "number" && typeof i.lng === "number"),
    [incidents]
  );

  const points = useMemo(
    () => located.map((i) => [i.lat, i.lng]),
    [located]
  );

  /* CARTO's light and dark basemaps, both built on OpenStreetMap data. Free,
   * no key, no quota - which is the whole argument for not using Google. */
  const tiles = isLight
    ? "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
    : "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";

  return (
    <div
      className="overflow-hidden rounded-3xl border border-slate-800"
      style={{ height }}
    >
      <MapContainer
        center={BHUBANESWAR}
        zoom={12}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom
      >
        <TileLayer
          url={tiles}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        />

        <FitBounds points={points} />

        {/* Resources first, so incidents draw on top of them. */}
        {resources
          .filter((r) => r.status === "available")
          .map((r) => (
            <Marker key={`r${r.id}`} position={[r.lat, r.lng]} icon={ICON}>
              <Popup>
                <strong>{r.name}</strong>
                <br />
                {r.kind.replace("_", " ")} · {r.org}
                <br />
                <span style={{ color: "#16a34a" }}>available</span>
              </Popup>
            </Marker>
          ))}

        {located.map((i) => (
          <CircleMarker
            key={i.id}
            center={[i.lat, i.lng]}
            radius={radiusFor(i.people)}
            pathOptions={{
              color: BAND_COLOUR[i.severityBand] || "#64748b",
              fillColor: BAND_COLOUR[i.severityBand] || "#64748b",
              /* Opacity carries CONFIDENCE. A faint circle is an unverified
               * report; a solid one has been corroborated. It's the one thing
               * the old design could not express at all - severity and
               * certainty looked identical. */
              fillOpacity: 0.25 + (i.confidence ?? 0.3) * 0.5,
              weight: i.confirmation === "confirmed" ? 3 : 1,
            }}
            eventHandlers={{ click: () => onSelect?.(i) }}
          >
            <Popup>
              <strong>{i.location}</strong>
              <br />
              {i.type} · {i.priority} · severity {i.severity}
              <br />
              {i.description}
              <br />
              <em>
                confidence {i.confidenceLabel} ({i.independentReporters}{" "}
                independent {i.independentReporters === 1 ? "report" : "reports"})
              </em>
              {i.dispatch?.length > 0 && (
                <>
                  <br />
                  <br />
                  {i.dispatch.map((d) => (
                    <span key={d.kind}>
                      → {d.unit || `no ${d.kind.replace("_", " ")} available`}
                      <br />
                    </span>
                  ))}
                </>
              )}
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
