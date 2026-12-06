import { TorusKnotGeometry } from "three";
export const forms = [
  [2, 3, 0.38],
  [2, 5, 0.28],
  [3, 4, 0.27],
  [2, 1, 0.54],
];
export function sculptureGeometry(index) {
  const [p, q, tube] = forms[index];
  const geometry = new TorusKnotGeometry(1, tube, 384, 36, p, q);
  const positions = geometry.attributes.position,
    normals = geometry.attributes.normal;
  for (let i = 0; i < positions.count; i++) {
    const t = geometry.attributes.uv.getX(i) * Math.PI * 2;
    const v = geometry.attributes.uv.getY(i) * Math.PI * 2;
    const ripple = 0.037 * Math.cos(t * 84 + v * 2);
    positions.setXYZ(
      i,
      positions.getX(i) + normals.getX(i) * ripple,
      positions.getY(i) + normals.getY(i) * ripple,
      positions.getZ(i) + normals.getZ(i) * ripple,
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}
