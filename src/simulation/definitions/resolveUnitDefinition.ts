import { type UnitState } from '../entities/units/unitState'
import { type UnitDefinition } from './unitDefinition'

export const resolveUnitDefinition = ({ definition, kind }: Pick<UnitState, 'definition' | 'kind'>, unitDefinitions: Readonly<Record<string, UnitDefinition>>): UnitDefinition => definition ?? unitDefinitions[kind]!
