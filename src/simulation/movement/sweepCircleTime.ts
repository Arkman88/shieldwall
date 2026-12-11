// Earliest entry into an expanded obstacle circle; a tangent or motion away from contact remains free.
export const sweepCircleTime = (startX: number, startZ: number, deltaX: number, deltaZ: number, obstacleX: number, obstacleZ: number, radius: number): number => {
  const x = startX - obstacleX
  const z = startZ - obstacleZ
  const lengthSquared = deltaX * deltaX + deltaZ * deltaZ
  const projection = x * deltaX + z * deltaZ
  const clearance = x * x + z * z - radius * radius
  const discriminant = projection * projection - lengthSquared * clearance

  if (lengthSquared > 0 && projection < 0) {
    if (clearance <= 0) {
      return 0
    }
    if (discriminant > 0) {
      const time = (-projection - Math.sqrt(discriminant)) / lengthSquared

      if (time >= 0 && time < 1) {
        return time
      }
    }
  }
  return 1
}
