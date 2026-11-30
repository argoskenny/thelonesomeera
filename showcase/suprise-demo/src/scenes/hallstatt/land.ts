function ease(t:number) {
  const clamped=Math.max(0,Math.min(1,t));
  return clamped*clamped*(3-2*clamped);
}
export const shoreX = (z:number) => 2 + .22*z + 2.4*Math.sin((z+10)*.052) - 25*ease((-z-59)/34);
export const laneX = (z: number) => shoreX(z) + 2.4;

export function groundY(x: number, z: number) {
  const inland = x - shoreX(z);
  const north=ease((-z-52)/43);
  const headland=1-.85*ease((-z-100)/46);
  if (inland <= 14) return 1.05;
  if (inland < 21) return 1.05 + headland*(inland - 14) * (9.5 / 7);
  if (inland <= 33) return 1.05+headland*9.5;
  const rise=inland-33;
  const grade=.75 + .13*Math.sin(z*.042) + .065*Math.sin(z*.098+rise*.038);
  const foothill=Math.min(10,rise)*grade + Math.max(0,rise-10)*(grade*(1-north)+.10*north);
  return 1.05+headland*(9.5+foothill);
}

// The stone stair climbs diagonally between the waterfront and the church terrace.
export const stairStartZ = -42;
export const stairRun = 17.4;
export const stairCount = 55;
export const stairWidth = 1.28;
export const stairX = (z: number) => shoreX(z) + 14 + 7 * (z - stairStartZ) / stairRun;
export function stairY(x:number,z:number) {
  const t=(z-stairStartZ)/stairRun;
  if(t<0||t>1||Math.abs(x-stairX(z))>stairWidth/2) return undefined;
  return 1.05+9.5*Math.min(stairCount,Math.floor(t*stairCount)+1)/stairCount+.021;
}
