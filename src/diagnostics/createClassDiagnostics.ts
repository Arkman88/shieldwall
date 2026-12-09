export type ClassDiagnostic = { attacks: number; kills: number; attackStops: number; blocked: number }

export const createClassDiagnostics = (kinds: readonly string[]): Record<string, ClassDiagnostic> => Object.fromEntries(
 kinds.map(kind => [kind, { attacks: 0, kills: 0, attackStops: 0, blocked: 0 }])
)
