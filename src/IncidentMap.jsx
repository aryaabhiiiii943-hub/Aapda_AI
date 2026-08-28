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

/* THE AREA THIS SYSTEM IS FOR.
 *
 * A world map that can be dragged to Peru is not a district operations tool -
 * it's a globe with some dots on it, and every accidental pan costs an
 * operator the seconds it takes to find their own city again.
 *
 * Bounded to the Bhubaneswar-Cuttack corridor rather than Bhubaneswar alone:
 * incidents are seeded in both, and a boundary that makes a real incident
 * unreachable is a worse bug than a map that pans slightly too far. */
const DISTRICT_BOUNDS = [
  [20.15, 85.65],   // south-west, below Bhubaneswar
  [20.58, 86.02],   // north-east, past Cuttack
];

/* Circle area tracks headcount, so a hundred people look like a hundred people
 * and not like eight. Square-rooted, because radius scales as the square root
 * of area - otherwise 200 people swallow the city. */
function radiusFor(people) {
  return Math.max(10, Math.min(40, Math.sqrt(people || 1) * 2.2));
}

/* Fit to the incidents ONCE, then leave the operator alone.
 *
 * THE BUG THIS FIXES
 *   This used to re-fit whenever `points` changed identity - and the dashboard
 *   re-polls every ten seconds, building a fresh array each time. So the map
 *   snapped back to its default view mid-drag, roughly six times a minute. It
 *   felt like the map was fighting you, because it was.
 *
 *   Keying on WHICH incidents exist rather than on the array object means a
 *   poll that returns the same incidents changes nothing, and a genuinely new
 *   incident still brings the view to it. */
function FitBounds({ points, fitKey }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    map.fitBounds(L.latLngBounds(points).pad(0.25), { maxZoom: 14 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, fitKey]);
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

  /* A stable identity for "which incidents are on the map". Two polls that
   * return the same set produce the same string, so the view holds still. */
  const fitKey = useMemo(
    () => located.map((i) => i.id).sort().join(","),
    [located]
  );

  /* OpenStreetMap's own tile server. No key, no account, no watermark.
   *
   * CARTO's basemaps were here first and stamped "API key needed" across every
   * tile - they now require registration. Stadia and Stamen have gone the same
   * way. OSM standard is the one that still works anonymously, which is the
   * entire reason to prefer it: nothing to expire, nothing to bill, nothing to
   * go wrong on stage.
   *
   * There is no dark variant, so dark mode inverts it in CSS below. */
  const tiles = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

  return (
    <div
      className="relative overflow-hidden rounded-3xl border border-slate-800"
      style={{ height }}
    >
      <style>{`
        .aapda-dark-tiles {
          filter: invert(1) hue-rotate(180deg) brightness(0.92) contrast(0.9);
        }
      `}</style>
      <MapContainer
        center={BHUBANESWAR}
        zoom={12}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom
        /* Locked to the district. `maxBoundsViscosity: 1` makes the edge solid
         * rather than rubber-banding - a soft edge that springs back is the
         * thing that makes a map feel like it's resisting you. */
        maxBounds={DISTRICT_BOUNDS}
        maxBoundsViscosity={1.0}
        minZoom={11}
        maxZoom={17}
      >
        <TileLayer
          url={tiles}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          /* Invert the basemap for dark mode, and only the basemap - the
           * incident circles sit in a different pane, so their colours stay
           * true. Hue-rotate puts blues back to blue after the inversion
           * flips them orange. */
          className={isLight ? "" : "aapda-dark-tiles"}
        />

        <FitBounds points={points} fitKey={fitKey} />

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

        {/* THE RING SAYS WHETHER ANYONE GOT THERE.
          * Drawn under the incident circles so it reads as a halo around them.
          *
          * This is the correction to the thing every response map gets wrong:
          * they turn green on DISPATCH. A vehicle leaving a depot is not a
          * person being helped, and the gap between those two is exactly what
          * an officer needs to see. Green here means somebody standing at that
          * location said help arrived. Red means they said it didn't. */}
        {located
          .filter((i) => i.assistance === "unreachable" || i.assistance === "arrived")
          .map((i) => (
            <CircleMarker
              key={`a${i.id}`}
              center={[i.lat, i.lng]}
              radius={radiusFor(i.people) + 8}
              pathOptions={{
                color: i.assistance === "arrived" ? "#10b981" : "#dc2626",
                fill: false,
                weight: 3,
                dashArray: i.assistance === "arrived" ? null : "5 4",
              }}
              interactive={false}
            />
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
              {i.assistance === "unreachable" && (
                <>
                  <br />
                  <strong style={{ color: "#dc2626" }}>
                    Reporter says nobody has come.
                  </strong>
                </>
              )}
              {i.assistance === "arrived" && (
                <>
                  <br />
                  <strong style={{ color: "#059669" }}>
                    Arrival confirmed from the ground.
                  </strong>
                </>
              )}
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>

      {/* A MAP NOBODY CAN READ IS DECORATION.
        * Three visual channels are in use at once - colour, opacity and size -
        * and none of them is guessable. Saying so costs one corner. */}
      <div
        className={`pointer-events-none absolute bottom-4 left-4 z-[1000] rounded-2xl border px-4 py-3 text-xs backdrop-blur-md ${
          isLight
            ? "border-slate-200 bg-white/90 text-slate-700"
            : "border-slate-700 bg-slate-900/90 text-slate-300"
        }`}
      >
        <p className="mb-2 text-[10px] font-bold uppercase tracking-wide opacity-60">
          How to read this
        </p>
        <div className="space-y-1.5">
          {[
            ["#dc2626", "Critical"],
            ["#f97316", "High"],
            ["#eab308", "Medium"],
            ["#3b82f6", "Low"],
          ].map(([c, label]) => (
            <div key={label} className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-full"
                style={{ background: c }}
              />
              <span>{label}</span>
            </div>
          ))}
          <div className="mt-2 space-y-1 border-t pt-2 opacity-80">
            <p>Fainter = less confident</p>
            <p>Bigger = more people</p>
            <p>
              <span style={{ color: "#dc2626" }}>Dashed red ring</span> = help
              hasn&apos;t arrived
            </p>
            <p>
              <span style={{ color: "#10b981" }}>Green ring</span> = arrival
              confirmed
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
