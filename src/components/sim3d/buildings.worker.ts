/** Decodes OpenStreetMap building footprints (OpenFreeMap vector tiles) and extrudes them. */
import { VectorTile, classifyRings } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";
import { ShapeUtils, Vector2 } from "three";

export type BuildingRequest = { url: string; west: number; north: number; side: number; maxR: number; limit: number };
/** Per vertex: position xyz (y relative to the building base), centre x,z, building height, seed·2 (+0 wall, +1 roof). */
export type BuildingMesh = { pos: Float32Array; info: Float32Array; normal: Int8Array; index: Uint32Array; count: number; centres: Float32Array; ranges: Uint32Array };

self.onmessage = async (ev: MessageEvent<BuildingRequest & { id: number }>) => {
  const { id, url, west, north, side, maxR, limit } = ev.data;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(String(r.status));
    const layer = new VectorTile(new PbfReader(new Uint8Array(await r.arrayBuffer()))).layers.building;
    const mesh = layer ? build(layer, west, north, side, maxR, limit) : null;
    (self as unknown as Worker).postMessage({ id, mesh }, mesh ? [mesh.pos.buffer, mesh.info.buffer, mesh.normal.buffer, mesh.index.buffer, mesh.centres.buffer, mesh.ranges.buffer] : []);
  } catch {
    self.postMessage({ id, mesh: null });
  }
};

function build(layer: VectorTile["layers"][string], west: number, north: number, side: number, maxR: number, limit: number): BuildingMesh {
  const pos: number[] = [];
  const info: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const centres: number[] = [];
  const ranges: number[] = [];
  const k = side / layer.extent;
  let count = 0;
  for (let i = 0; i < layer.length && count < limit; i++) {
    const f = layer.feature(i);
    if (f.type !== 3 || f.properties.hide_3d) continue;
    const h = Math.max(3, Number(f.properties.render_height) || 6);
    const y0 = Math.max(0, Number(f.properties.render_min_height) || 0);
    for (const poly of classifyRings(f.loadGeometry())) {
      const rings = poly.map((ring) => {
        const pts = ring.map((p) => new Vector2(west + p.x * k, north + p.y * k));
        if (pts.length > 1 && pts[0].distanceToSquared(pts[pts.length - 1]) < 1e-3) pts.pop();
        return pts;
      });
      const outer = rings[0];
      if (!outer || outer.length < 3) continue;
      let cx = 0;
      let cz = 0;
      for (const p of outer) {
        cx += p.x;
        cz += p.y;
      }
      cx /= outer.length;
      cz /= outer.length;
      if (Math.hypot(cx, cz) > maxR) continue;
      const seed = Math.floor(hash(cx, cz) * 1000) * 2;
      const start = pos.length / 3;
      const push = (x: number, y: number, z: number, roof: number, nx: number, ny: number, nz: number) => {
        pos.push(x, y, z);
        info.push(cx, cz, h, seed + roof);
        nor.push(Math.round(nx * 127), Math.round(ny * 127), Math.round(nz * 127), 0);
      };
      for (const ring of rings)
        for (let a = 0; a < ring.length; a++) {
          const p = ring[a];
          const q = ring[(a + 1) % ring.length];
          const dx = q.x - p.x;
          const dz = q.y - p.y;
          const l = Math.hypot(dx, dz);
          if (l < 0.3) continue;
          const b = pos.length / 3;
          push(p.x, y0, p.y, 0, -dz / l, 0, dx / l);
          push(q.x, y0, q.y, 0, -dz / l, 0, dx / l);
          push(q.x, h, q.y, 0, -dz / l, 0, dx / l);
          push(p.x, h, p.y, 0, -dz / l, 0, dx / l);
          idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
        }
      const holes = rings.slice(1);
      const b = pos.length / 3;
      for (const p of [outer, ...holes].flat()) push(p.x, h, p.y, 1, 0, 1, 0);
      for (const t of ShapeUtils.triangulateShape(outer, holes)) idx.push(b + t[0], b + t[1], b + t[2]);
      centres.push(cx, cz);
      ranges.push(start, pos.length / 3);
      if (++count >= limit) break;
    }
  }
  return { pos: new Float32Array(pos), info: new Float32Array(info), normal: new Int8Array(nor), index: new Uint32Array(idx), count, centres: new Float32Array(centres), ranges: new Uint32Array(ranges) };
}

function hash(x: number, y: number) {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
}
