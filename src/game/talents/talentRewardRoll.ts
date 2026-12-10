// A separate deterministic stream keeps rewards independent of simulation draw count.
export const talentRewardRoll = (id: string): number => {
  let state = 2166136261

  for (const character of id) {
    state = Math.imul(state ^ character.charCodeAt(0), 16777619) >>> 0
  }
  return state / 4294967296
}
