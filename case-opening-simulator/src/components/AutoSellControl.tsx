import { BadgeDollarSign } from 'lucide-react'
import { useState } from 'react'
import { useGame } from '../hooks/useGame'

export function AutoSellControl({ onRules, standalone }: { onRules: () => void; standalone?: boolean }) {
  const { state, updateSettings } = useGame()
  const [dialog, setDialog] = useState<'intro' | 'enable'>()
  const Heading = standalone ? 'h1' : 'h2'
  const hasRules = state.autoSellRules.length > 0
  const hasActiveRules = state.autoSellRules.some((rule) => rule.enabled)
  const isOn = state.settings.autoSellEnabled && hasActiveRules

  return <section className="border border-cs-border bg-cs-panel p-3 text-sm" aria-label="Auto-Sell">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><Heading className="flex items-center gap-2 font-semibold text-cs-text"><BadgeDollarSign size={19} className="text-cs-green"/>Auto-Sell</Heading><p role="status" className={isOn?'font-semibold text-cs-green':'text-cs-muted'}><strong>{isOn ? 'On' : 'Off'}</strong> · {isOn ? 'Auto-Sell is active for future openings' : 'Preview your rules before enabling.'}</p></div>
      <div className="flex flex-wrap gap-2">
        <button className="min-h-11 border border-rarity-special bg-rarity-special/10 px-3 font-semibold text-rarity-special" onClick={() => hasRules ? onRules() : setDialog('intro')} type="button">{hasRules ? 'Change Rules' : 'Set Up Auto-Sell'}</button>
        {hasActiveRules ? <button className="min-h-11 border border-cs-border px-3 text-cs-text" onClick={() => isOn ? updateSettings({ autoSellEnabled: false }) : setDialog('enable')} type="button">{isOn ? 'Disable Auto-Sell' : 'Enable Auto-Sell'}</button> : null}
      </div>
    </div>
    {dialog ? <div className="fixed inset-0 z-[130] grid place-items-center bg-black/80 p-3"><section aria-label={dialog === 'intro' ? 'Spend Less Time Selling' : 'Turn On Auto-Sell?'} aria-modal="true" className="w-full max-w-md border border-cs-border bg-cs-surface p-5 text-cs-text" role="dialog"><h3 className="text-xl font-semibold">{dialog === 'intro' ? 'Spend Less Time Selling' : 'Turn On Auto-Sell?'}</h3><p className="mt-3 whitespace-pre-line text-sm text-cs-muted">{dialog === 'intro' ? 'Auto-Sell can automatically sell unwanted skins after you receive them.\n\nYou choose which skins qualify. Protected skins stay safe.' : 'Future case drops that match your rules may be sold immediately. Review your rules before enabling.'}</p><div className="mt-5 flex flex-wrap gap-2"><button className="min-h-11 border border-cs-border px-3" onClick={() => setDialog(undefined)} type="button">{dialog === 'intro' ? 'Not Now' : 'Cancel'}</button><button className="min-h-11 border border-rarity-special px-3 text-rarity-special" onClick={() => { if (dialog === 'intro') onRules(); else updateSettings({ autoSellEnabled: true }); setDialog(undefined) }} type="button">{dialog === 'intro' ? 'Choose My Rules' : 'Turn On Auto-Sell'}</button></div></section></div> : null}
  </section>
}
