import { type SimulationView } from '../simulation/observation/simulationView'
import { type DiagnosticSample } from './diagnosticTypes'

type SerializeDiagnosticsInput = {
 context: SimulationView
 diagnosticStartAt: number
 simulationSpeed: 1 | 2 | 4
 paused: boolean
 diagnosticSamples: readonly DiagnosticSample[]
}

export const serializeDiagnostics = ({ context, diagnosticStartAt, simulationSpeed, paused, diagnosticSamples }: SerializeDiagnosticsInput) => {
const report={format:"shieldwall-battle-diagnostics",version:"0.6.0",generatedAt:new Date().toISOString(),startedAt:new Date(diagnosticStartAt).toISOString(),simulation:{fixedStep:context.config.fixedStep,tacticalDecisionInterval:1,speedAtExport:simulationSpeed,elapsedSeconds:+context.elapsed.toFixed(2),paused,finished:context.finished,winner:context.winner},configuration:{armySize:context.config.armySize,spatialCellSize:context.config.spatialCellSize,separationCellSize:context.config.separationCellSize,unitCount:context.units.length,groupCount:context.battleGroups.length},samples:diagnosticSamples,finalState:{alive:{blue:context.units.filter(u=>u.alive&&u.side==="blue").length,red:context.units.filter(u=>u.alive&&u.side==="red").length},units:context.units.map(u=>({id:u.id,side:u.side,kind:u.kind,groupId:u.groupId,alive:u.alive,hp:+u.hp.toFixed(1),x:+u.x.toFixed(2),z:+u.z.toFixed(2),targetId:u.targetId,routeRemaining:Math.max(0,u.route.length-u.routeIndex)}))}};

 return report
}
