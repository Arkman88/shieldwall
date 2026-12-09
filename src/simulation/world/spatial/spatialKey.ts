export const spatialKey = (x: number, z: number, size: number): string => `${Math.floor(x / size)},${Math.floor(z / size)}`
