import { validateRobotVisualAssets } from './validateRobotVisualAssets'
import { validateBattlefieldMaps } from './validateBattlefieldMaps'
import { evolutions } from '../../data/evolutions/evolutions'
import { factions } from '../../data/factions/factions'
import { unitAppearances } from '../../data/visuals/unitAppearances'
import { factionAppearances } from '../../data/visuals/factionAppearances'
import { campaigns, defaultCampaignId } from '../../data/campaigns/campaigns'
import { unitClasses } from '../units/unitClasses'
import { defaultSimulationConfig } from '../balance/defaultSimulationConfig'
import { validateAbilities } from '../../simulation/abilities/validateAbilities'
import { validateCampaign } from '../campaigns/validateCampaign'

// Validate cross-catalog references once when constructing a game, outside the battle loop.
export const validateGameCatalogs = (): void => {
  validateRobotVisualAssets()
  validateBattlefieldMaps()
  for (const [id, definition] of Object.entries(unitClasses)) {
    const { technicalKind, behaviorId, visualId, abilities = [] } = definition
    const valid = definition.id === id && Object.hasOwn(defaultSimulationConfig.unitDefinitions, technicalKind)
      && Object.hasOwn(defaultSimulationConfig.behaviorDefinitions, behaviorId) && Object.hasOwn(unitAppearances, visualId)

    if (valid) {
      validateAbilities(abilities)
    } else {
      throw new Error(`invalid-unit-class:${id}`)
    }
  }
  for (const [id, faction] of Object.entries(factions)) {
    if (faction.id === id && Object.hasOwn(factionAppearances, faction.visualId) && Object.keys(faction.units).length > 0) {
      for (const [classId, unit] of Object.entries(faction.units)) {
        const valid = unit.classId === classId && unit.factionId === id && unit.id.length > 0
          && Object.hasOwn(unitClasses, classId) && Object.hasOwn(unitAppearances, unit.visualId)
          && Number.isFinite(unit.baseStats.hp) && Number(unit.baseStats.hp) > 0

        if (valid) {
          validateAbilities(unit.abilities ?? [])
        } else {
          throw new Error(`invalid-faction-unit:${id}:${classId}`)
        }
      }
    } else {
      throw new Error(`invalid-faction:${id}`)
    }
  }
  for (const [id, definition] of Object.entries(evolutions)) {
    if (definition.id === id && definition.classes.every(classId => Object.hasOwn(unitClasses, classId)) && (definition.visualId === undefined || Object.hasOwn(unitAppearances, definition.visualId))) {
      validateAbilities(definition.abilities)
    } else {
      throw new Error(`invalid-evolution:${id}`)
    }
  }
  if (Object.hasOwn(campaigns, defaultCampaignId)) {
    for (const [id, campaign] of Object.entries(campaigns)) {
      if (id === campaign.id && (campaign.nextCampaignId === undefined || Object.hasOwn(campaigns, campaign.nextCampaignId))) {
        validateCampaign(campaign)
      } else {
        throw new Error(`invalid-campaign-reference:${id}`)
      }
    }
  } else {
    throw new Error('missing-default-campaign')
  }
}
