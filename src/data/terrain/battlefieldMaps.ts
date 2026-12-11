import borderRoad from './maps/border-road.json'
import borderCamp from './maps/border-camp.json'
import borderCity from './maps/border-city.json'
import riverCrossing from './maps/river-crossing.json'
import siegeCamp from './maps/siege-camp.json'
import capitalCity from './maps/capital-city.json'

export const battlefieldMaps = {
  'border-road': borderRoad,
  'border-camp': borderCamp,
  'border-city': borderCity,
  'river-crossing': riverCrossing,
  'siege-camp': siegeCamp,
  'capital-city': capitalCity
} as const
