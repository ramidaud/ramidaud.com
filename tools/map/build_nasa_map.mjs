// Builds the northern Ohio base map for the NASA 360 story (next/nasa-360.html).
//
// Data: US Census Bureau 1:500,000 cartographic county boundaries (public domain), clipped to the shoreline,
// as the GeoJSON in https://github.com/plotly/datasets (geojson-counties-fips.json). Not OpenStreetMap.
// The story still credits the Census Bureau.
// Site positions are NASA Glenn's published coordinates (Lewis Field 41.4128 N, 81.8624 W;
// Armstrong Test Facility 41.3498 N, 82.6505 W). City positions are the usual city-centre coordinates.
//
// Run from a folder where `npm i topojson-client topojson-server d3-geo` has been done:
//   node build_nasa_map.mjs /path/to/ramidaud.com/work/inside-nasa-glenn /path/to/geojson-counties-fips.json
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(path.join(process.cwd(), "x.js"));
const topojson = require("topojson-client");
const { topology } = require("topojson-server");
const { geoMercator, geoPath } = require("d3-geo");
const out = process.argv[2], src = process.argv[3];
if (!out || !src) throw new Error("usage: node build_nasa_map.mjs <output folder> <geojson-counties-fips.json>");
fs.mkdirSync(out, { recursive: true });

// 1 degree of longitude = 1200 map units at the centre. All views in the story are rectangles in these units.
const proj = geoMercator().center([-82.25, 41.38]).scale(1200 * 180 / Math.PI).translate([0, 0]);
const BOX = { lon0: -84.2, lon1: -80.2, lat0: 40.3, lat1: 42.1 };
const [x0, y1] = proj([BOX.lon0, BOX.lat0]), [x1, y0] = proj([BOX.lon1, BOX.lat1]);
const W = Math.round(x1 - x0), H = Math.round(y1 - y0);
proj.translate([-x0, -y0]);
const path2 = geoPath(proj).digits(1);

const all = JSON.parse(fs.readFileSync(src, "utf8"));
const feats = all.features.filter((f) => {
  const b = geoPath().bounds(f); // degrees
  return b[1][0] > BOX.lon0 && b[0][0] < BOX.lon1 && b[1][1] > BOX.lat0 && b[0][1] < BOX.lat1;
}).map((f) => ({ type: "Feature", id: f.properties.STATE + f.properties.COUNTY, properties: {}, geometry: f.geometry }));
const counties = topology({ counties: { type: "FeatureCollection", features: feats } }, 1e6);
const geoms = counties.objects.counties.geometries;
const sub = { type: "GeometryCollection", geometries: geoms };
const land = topojson.merge(counties, geoms);
const ohio = geoms.filter((g) => String(g.id).startsWith("39"));
const ohioLines = topojson.mesh(counties, { type: "GeometryCollection", geometries: ohio }, (a, b) => a !== b);
const stateLines = topojson.mesh(counties, sub, (a, b) => String(a.id).slice(0, 2) !== String(b.id).slice(0, 2));
const shore = topojson.mesh(counties, sub, (a, b) => a === b); // outer edge only (coast and tile edge)

const pt = (lat, lon) => proj([lon, lat]).map((v) => Math.round(v));
const sites = {
  lf: { name: "Lewis Field", at: pt(41.412843, -81.862399) },
  atf: { name: "Armstrong Test Facility", at: pt(41.349833, -82.6505) },
};
const cities = [
  ["Cleveland", 41.4993, -81.6944], ["Sandusky", 41.4489, -82.708], ["Toledo", 41.6639, -83.5552],
  ["Lorain", 41.4528, -82.1824], ["Akron", 41.0814, -81.519], ["Mansfield", 40.7584, -82.5154],
].map(([n, la, lo]) => ({ n, at: pt(la, lo) }));
const lake = { n: "Lake Erie", at: pt(41.82, -82.3) };

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="presentation">
<rect width="${W}" height="${H}" class="m-water"/>
<path class="m-land" d="${path2(land)}"/>
<path class="m-county" d="${path2(ohioLines)}"/>
<path class="m-state" d="${path2(stateLines)}"/>
<path class="m-shore" d="${path2(shore)}"/>
</svg>
`;
fs.writeFileSync(path.join(out, "map.svg"), svg);
fs.writeFileSync(path.join(out, "map.json"), JSON.stringify({ w: W, h: H, unitsPerDegLon: 1200, sites, cities, lake }));
console.log("map.svg", (svg.length / 1024).toFixed(1), "KB", W, "x", H, JSON.stringify(sites));
