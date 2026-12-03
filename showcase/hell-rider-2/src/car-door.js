// Local +Z points to the front bumper. The driver sits on the left.
export const doorLength = 1.03;
export const doorThickness = 0.096;
export function doorPose(x, z, heading, width, length, opening) {
  const angle = heading + Math.max(0, Math.min(1, opening)) * 1.21;
  const hingeX = x - width * 0.485 * Math.cos(heading) + length * 0.20 * Math.sin(heading);
  const hingeZ = z + width * 0.485 * Math.sin(heading) + length * 0.20 * Math.cos(heading);
  return {
    x: hingeX - Math.sin(angle) * doorLength / 2,
    z: hingeZ - Math.cos(angle) * doorLength / 2,
    angle,
  };
}
