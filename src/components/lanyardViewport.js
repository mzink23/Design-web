import { Vector3 } from 'three';

export function constrainToViewport(min, max, value, softness) {
  const band = Math.min(softness, (max - min) / 2);
  if (band <= 0) return Math.min(max, Math.max(min, value));

  const start = min + band;
  const end = max - band;
  if (value < start) return min + band * Math.exp((value - start) / band);
  if (value > end) return max - band * Math.exp((end - value) / band);
  return value;
}

export function createViewportLimits() {
  const corner = new Vector3();
  return ({ position, quaternion }, { width, height }, thickness, camera, view) => {
    const tangent = Math.tan(camera.fov * Math.PI / 360);
    const margin = Math.min(12, view.width * 0.04, view.height * 0.04);
    const ratioX = tangent * camera.aspect * (1 - 2 * margin / view.width);
    const ratioY = tangent * (1 - 2 * margin / view.height);
    let left = -Infinity;
    let right = Infinity;
    let bottom = -Infinity;
    let top = Infinity;
    let nearestCorner = -Infinity;

    // Each rotated corner must fit in the frustum at its own depth.
    for (const x of [-width / 2, width / 2]) {
      for (const y of [-height / 2, height / 2]) {
        for (const z of [-thickness / 2, thickness / 2]) {
          corner.set(x, y, z).applyQuaternion(quaternion);
          left = Math.max(left, corner.z * ratioX - corner.x);
          right = Math.min(right, -corner.z * ratioX - corner.x);
          bottom = Math.max(bottom, corner.z * ratioY - corner.y);
          top = Math.min(top, -corner.z * ratioY - corner.y);
          nearestCorner = Math.max(nearestCorner, corner.z);
        }
      }
    }

    const minimumDepth = Math.max(
      nearestCorner + camera.near,
      (left - right) / (2 * ratioX),
      (bottom - top) / (2 * ratioY)
    ) + 0.001;
    const depth = Math.max(camera.position.z - position.z, minimumDepth);
    return {
      minX: left - depth * ratioX,
      maxX: right + depth * ratioX,
      minY: bottom - depth * ratioY,
      maxY: top + depth * ratioY,
      maxZ: camera.position.z - minimumDepth,
      resistance: 48 * 2 * depth * tangent / view.height,
    };
  };
}
