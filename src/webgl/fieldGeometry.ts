export const fieldRings = 56;
export const fieldSteps = 172;

export function fieldPoint(ring: number, step: number) {
  const angle = step / fieldSteps * Math.PI * 2;
  const band = ring / fieldRings * Math.PI * 2;
  const turn = band + 1.24 * Math.sin(angle - 0.75) + 0.55 * Math.cos(angle * 2);
  const radius = 0.36 + 0.11 * Math.sin(angle * 3 + 0.4);
  const center = 0.69 + 0.095 * Math.cos(angle * 3 - 0.7);
  const x = (center + radius * Math.cos(turn)) * Math.cos(angle);
  const y = (center + radius * Math.cos(turn)) * Math.sin(angle);
  const z = radius * Math.sin(turn);
  return [
    (x * 0.91 - y * 0.31 + z * 0.49) * (1 + 0.085 * Math.sin(angle)),
    x * 0.37 + y * 0.66 - z * 0.9 + 0.125 * Math.sin(angle * 2 - 0.4),
  ];
}
