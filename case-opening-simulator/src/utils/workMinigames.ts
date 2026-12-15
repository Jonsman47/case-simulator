export type WorkMiniGameId =
  | 'poopCleaning'
  | 'sortBoxes'
  | 'precisionStrike'
  | 'priceQuiz'
  | 'diamondMiner'
  | 'packageDelivery'
  | 'warehouseRush'
  | 'circuitRepair'

export interface WorkMiniGameDefinition {
  cooldownMs: number
  id: WorkMiniGameId
  name: string
  performanceMaxMultiplier: number
  performanceMinMultiplier: number
  reward: number
}

export type WorkMiniGameCooldowns = Partial<Record<WorkMiniGameId, number>>

export function getPrecisionHitResult(rawDistance: number) {
  const distance = Number.isFinite(rawDistance) ? Math.max(0, rawDistance) : 100
  if (distance <= 0.75) return { label: 'Bullseye', score: 1, tier: 'bullseye' as const }
  if (distance <= 3) return { label: 'Perfect', score: 0.88, tier: 'perfect' as const }
  if (distance <= 10) return { label: 'Good', score: 0.62, tier: 'good' as const }
  return { label: 'Miss', score: Math.max(0, 0.25 - distance / 100), tier: 'miss' as const }
}

export const WORK_MINIGAMES: WorkMiniGameDefinition[] = [
  {
    cooldownMs: 3 * 60 * 1_000,
    id: 'poopCleaning',
    name: 'Poop Cleaning',
    performanceMaxMultiplier: 1,
    performanceMinMultiplier: 1,
    reward: 3,
  },
  {
    cooldownMs: 20 * 60 * 1_000,
    id: 'sortBoxes',
    name: 'Sort Boxes',
    performanceMaxMultiplier: 1,
    performanceMinMultiplier: 1,
    reward: 20,
  },
  {
    cooldownMs: 8 * 60 * 1_000,
    id: 'precisionStrike',
    name: 'Precision Strike',
    performanceMaxMultiplier: 1.35,
    performanceMinMultiplier: 0.65,
    reward: 10,
  },
  {
    cooldownMs: 15 * 60 * 1_000,
    id: 'priceQuiz',
    name: 'Which Skin Costs More?',
    performanceMaxMultiplier: 1.3,
    performanceMinMultiplier: 0.7,
    reward: 18,
  },
  {
    cooldownMs: 20 * 60 * 1_000,
    id: 'diamondMiner',
    name: 'Diamond Miner',
    performanceMaxMultiplier: 1.3,
    performanceMinMultiplier: 0,
    reward: 20,
  },
  {
    cooldownMs: 15 * 60 * 1_000,
    id: 'packageDelivery',
    name: 'Flap Finch',
    performanceMaxMultiplier: 1.25,
    performanceMinMultiplier: 0.65,
    reward: 14,
  },
  {
    cooldownMs: 18 * 60 * 1_000,
    id: 'warehouseRush',
    name: 'Bunny Boulevard',
    performanceMaxMultiplier: 1.3,
    performanceMinMultiplier: 0.55,
    reward: 17,
  },
  {
    cooldownMs: 18 * 60 * 1_000,
    id: 'circuitRepair',
    name: 'Circuit Repair',
    performanceMaxMultiplier: 1.25,
    performanceMinMultiplier: 0.65,
    reward: 16,
  },
]

export const workMiniGamesById = new Map(WORK_MINIGAMES.map((game) => [game.id, game]))

export function normalizeWorkPerformance(value: number | undefined) {
  if (!Number.isFinite(value)) {
    return 1
  }

  return Math.min(1, Math.max(0, value ?? 1))
}

export function getWorkPerformanceMultiplier(gameId: WorkMiniGameId, performance?: number) {
  const definition = workMiniGamesById.get(gameId)

  if (!definition || definition.performanceMaxMultiplier === definition.performanceMinMultiplier) {
    return 1
  }

  const normalizedPerformance = normalizeWorkPerformance(performance)

  return definition.performanceMinMultiplier +
    (definition.performanceMaxMultiplier - definition.performanceMinMultiplier) * normalizedPerformance
}

export function getWorkBaseReward(gameId: WorkMiniGameId, performance?: number, distance?: number) {
  if (distance !== undefined && (gameId === 'warehouseRush' || gameId === 'packageDelivery')) {
    if (!Number.isSafeInteger(distance) || distance <= 0) return 0
    const units = distance * (gameId === 'packageDelivery' ? 2 : 1)
    return 3 + Math.min(21, units * 0.45 + Math.min(units, 15) * 0.4)
  }
  const definition = workMiniGamesById.get(gameId)

  return definition ? definition.reward * getWorkPerformanceMultiplier(gameId, performance) : 0
}

export function getWorkMiniGameCooldownRemaining(
  gameId: WorkMiniGameId,
  now: number,
  cooldowns: WorkMiniGameCooldowns,
) {
  const definition = workMiniGamesById.get(gameId)

  if (!definition) {
    return 0
  }

  const completedAt = cooldowns[gameId] ?? 0

  return Math.max(0, completedAt + definition.cooldownMs - now)
}

export function formatWorkCooldown(value: number) {
  const totalSeconds = Math.ceil(value / 1_000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60

  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}
