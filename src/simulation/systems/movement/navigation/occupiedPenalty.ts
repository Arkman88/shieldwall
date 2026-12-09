import { type SimulationContext } from '../../../simulationContext'
import { key, type Hex } from '../../../world/hex/hex'

export const occupiedPenalty = ({ occupancyCosts }: SimulationContext, h: Hex): number => occupancyCosts.get(key(h)) ?? 0
