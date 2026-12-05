import { CheckCircle2, ListChecks } from 'lucide-react'
import { Link } from 'react-router-dom'
import { QUEST_DEFINITIONS, getQuestProgressState, getQuestStageStatus, isQuestUnlocked } from '../quests/questSystem'
import { useGame } from '../hooks/useGame'

export function TrackedQuestWidget() {
  const { state } = useGame()
  const tracked = state.quests.trackedQuestIds
    .map((id) => QUEST_DEFINITIONS.find((quest) => quest.id === id))
    .filter((quest) => quest && isQuestUnlocked(state, quest) && !getQuestProgressState(state, quest).completedAt)
    .slice(0, 3)

  return (
    <aside className="mt-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border border-cs-border bg-cs-panel/80 px-2 py-1" aria-label="Tracked quests" data-testid="tracked-quest-widget">
      <div className="flex items-center gap-3">
        <p className="flex items-center gap-2 font-mono text-xs uppercase text-rarity-classified"><ListChecks aria-hidden="true" size={15} /> Tracked quests</p>
        <Link className="text-xs font-semibold text-cs-muted hover:text-cs-text" to="/quests">View all</Link>
      </div>
      {tracked.length ? <div className="flex min-w-0 flex-1 flex-wrap gap-2">{tracked.map((quest) => {
        const progress = getQuestProgressState(state, quest!)
        const stage = quest!.stages[progress.stageIndex]
        const status = getQuestStageStatus(state, quest!)
        const total = status.requirements.reduce((sum, requirement) => sum + requirement.target, 0)
        const current = status.requirements.reduce((sum, requirement) => sum + Math.min(requirement.current, requirement.target), 0)
        return <Link className="flex min-w-0 items-center gap-2 text-xs hover:text-rarity-classified" key={quest!.id} to={`/quests?quest=${quest!.id}`} title={stage?.title}>
          <strong className="truncate text-cs-text">{quest!.name}</strong><span className="font-mono text-cs-muted">{current}/{total}</span>
        </Link>
      })}</div> : <p className="flex items-center gap-2 text-xs text-cs-muted"><CheckCircle2 aria-hidden="true" size={14} /> Track a quest to see progress here.</p>}
    </aside>
  )
}
