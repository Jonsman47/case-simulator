import { CheckCircle } from 'lucide-react'
import { useMemo } from 'react'
import { useGame } from '../hooks/useGame'
import { getCollectionRewardStatuses, type CollectionRewardStatus } from '../utils/collectionRewards'

function CollectionRewardRow({ status }: { status: CollectionRewardStatus }) {
  const { definition } = status

  return (
    <article className="border border-cs-border bg-cs-surface p-2">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="mt-1 break-words text-sm font-semibold text-cs-text">{definition.title}</h4>
        </div>
        <span
          className={[
            'inline-flex shrink-0 items-center gap-1 border px-2 py-1 font-mono text-[10px] uppercase',
            status.isUnlocked
              ? 'border-cs-green bg-cs-green/10 text-cs-green'
              : 'border-cs-border text-cs-muted',
          ].join(' ')}
        >
          {status.isUnlocked ? <CheckCircle size={12} /> : null}
          {status.isUnlocked ? 'Unlocked' : 'Locked'}
        </span>
      </div>
      <p className="mt-2 min-h-8 text-xs leading-5 text-cs-muted">{definition.description}</p>
      <div className="mt-3 h-2 border border-cs-border bg-cs-panel">
        <div
          className={status.isUnlocked ? 'h-full bg-cs-green' : 'h-full bg-rarity-special'}
          style={{ width: `${Math.min(100, status.percentage)}%` }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 text-xs">
        <span className="font-mono text-cs-muted">
          {status.discovered}/{status.total}
        </span>
        <span className="font-semibold text-rarity-special">{definition.effectLabel}</span>
      </div>
    </article>
  )
}

export function AlbumRewards() {
  const { state } = useGame()
  const statuses = useMemo(() => getCollectionRewardStatuses({ collectionBook: state.collectionBook, collectionRewards: state.collectionRewards }), [state.collectionBook, state.collectionRewards])
  const unlockedCount = statuses.filter((status) => status.isUnlocked).length
  const weaponStatuses = statuses.filter((status) => status.definition.type === 'WeaponSellBonus')
  const caseStatuses = statuses.filter((status) => status.definition.type === 'CaseDiscount')
  const rarityStatuses = statuses.filter((status) => status.definition.type === 'RarityLuck')
  const fullGameStatuses = statuses.filter((status) => status.definition.type === 'FullGamePrestigeBonus')

  return (
    <section className="mt-4 border border-cs-border bg-cs-panel p-3">
      <p>{unlockedCount}/{statuses.length} bonuses unlocked</p>
      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <RewardSection title="Weapon Sets" statuses={weaponStatuses} />
        <RewardSection title="Case Collections" statuses={caseStatuses} />
        <RewardSection title="Rarity Tiers" statuses={rarityStatuses} />
        <RewardSection title="Full Completion" statuses={fullGameStatuses} />
      </div>
    </section>
  )
}

function RewardSection({
  statuses,
  title,
}: {
  statuses: CollectionRewardStatus[]
  title: string
}) {
  return (
    <section>
      <h4 className="font-mono text-xs uppercase text-cs-muted">{title}</h4>
      <div className="mt-2 grid max-h-80 gap-2 overflow-auto pr-1">
        {statuses.map((status) => (
          <CollectionRewardRow key={status.definition.id} status={status} />
        ))}
      </div>
    </section>
  )
}
