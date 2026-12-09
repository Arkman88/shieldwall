// Same expression as the former Three.js MathUtils.clamp, including operation order.
export const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value))
