import { type PositionXZ } from '../types/positionXZ'

export const distanceXZ = ({ x, z }: PositionXZ, b: PositionXZ): number => Math.hypot(b.x - x, b.z - z)
