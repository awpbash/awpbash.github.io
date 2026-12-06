export interface AreaFeature {
  properties: { id: string; name: string; region: string };
  geometry: { type: "Polygon"; coordinates: number[][][] } | { type: "MultiPolygon"; coordinates: number[][][][] };
}

export const MAP_WIDTH = 1000;
const COS_LAT = Math.cos((1.35 * Math.PI) / 180);
const titleCase = (s: string) => s.toLowerCase().replace(/(^|[\s-])\w/g, (m) => m.toUpperCase());

export function projectAreas(features: AreaFeature[]) {
  const rings = (g: AreaFeature["geometry"]): number[][][] => (g.type === "Polygon" ? g.coordinates : g.coordinates.flat());
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const f of features)
    for (const ring of rings(f.geometry))
      for (const [lon, lat] of ring) {
        minX = Math.min(minX, lon * COS_LAT); maxX = Math.max(maxX, lon * COS_LAT);
        minY = Math.min(minY, -lat); maxY = Math.max(maxY, -lat);
      }
  const k = MAP_WIDTH / (maxX - minX);
  const height = (maxY - minY) * k;
  const project = ([lon, lat]: number[]) => [(lon * COS_LAT - minX) * k, (-lat - minY) * k];

  const areas = features.map((f) => {
    const polys = rings(f.geometry).map((ring) => ring.map(project));
    const d = polys.map((ring) => "M" + ring.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L") + "Z").join("");
    // Label point: vertex average of the largest ring. Good enough for small, chunky shapes.
    const largest = polys.reduce((a, b) => (b.length > a.length ? b : a));
    const cx = largest.reduce((s, p) => s + p[0], 0) / largest.length;
    const cy = largest.reduce((s, p) => s + p[1], 0) / largest.length;
    return { id: f.properties.id, name: titleCase(f.properties.name), region: titleCase(f.properties.region), d, cx, cy };
  });
  return { areas, height };
}
