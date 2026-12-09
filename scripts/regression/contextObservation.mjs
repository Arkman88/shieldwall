import { createSourceFile, forEachChild, isIdentifier, isPropertyAccessExpression, isPropertyAssignment, isShorthandPropertyAssignment, ScriptTarget } from 'typescript'

// Adapt instrumentation only; preserve snapshot keys and legacy baseline source.
export const contextObservation = (source, session = false) => {
  const references = new Map(['units', 'unitById', 'battleGroups', 'nextId', 'nextGroupId', 'elapsed', 'finished', 'winner', 'tacticalSpatialIndex', 'occupancyCosts'].map(name => [name, `context.${name}`]))
  const appReferences = {
    diagnosticCounters: 'diagnostics.counters',
    diagnosticClasses: 'diagnostics.classes',
    diagnosticSampleAt: 'diagnostics.sampleAt',
    previousDiagnosticPositions: 'diagnostics.previousPositions',
    simulationSpeed: session ? 'runner.clock.simulationSpeed' : 'runner.simulationSpeed',
    paused: session ? 'runner.clock.paused' : 'runner.paused',
    accumulator: session ? 'runner.clock.accumulator' : 'runner.accumulator',
    last: session ? 'runner.clock.last' : 'runner.last',
    downloadDiagnostics: 'exportDiagnostics'
  }
  const ast = createSourceFile('observation.ts', source, ScriptTarget.ES2022, true)
  const edits = []
  const visit = node => {
    const { parent } = node

    if (isIdentifier(node)) {
      const reference = node.text === 'defs' ? 'context.config.unitDefinitions' : references.get(node.text) ?? appReferences[node.text]
      const propertyName = (isPropertyAccessExpression(parent) || isPropertyAssignment(parent)) && parent.name === node

      if (reference !== undefined && propertyName === false) {
        edits.push([node.getStart(ast), node.end, isShorthandPropertyAssignment(parent) ? `${node.text}:${reference}` : reference])
      }
    }
    forEachChild(node, visit)
  }
  let result = source

  visit(ast)
  for (const [start, end, replacement] of edits.reverse()) {
    result = result.slice(0, start) + replacement + result.slice(end)
  }
  return result
}
