import { useState } from 'react'
import { useGame } from '../hooks/useGame'

export function AutoSellControl({ onRules }: { onRules: () => void }) {
  const { state, updateSettings } = useGame()
  const [dialog, setDialog] = useState<'intro' | 'enable'>()
  const hasRules = state.autoSellRules.length > 0
  const hasActiveRules = state.autoSellRules.some((rule) => rule.enabled)
  const isOn = state.settings.autoSellEnabled && hasActiveRules

  return <section className="border border-cs-border bg-cs-panel p-3 text-sm" aria-label="Auto-Sell">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="font-semibold text-cs-text">Auto-Sell</h2><p className="text-cs-muted">Automatically sell skins that match the rules you choose.</p><p className="mt-1 font-mono text-xs text-cs-text">{isOn ? 'Auto-Sell On' : 'Auto-Sell Off'}</p></div>
      <div className="flex flex-wrap gap-2">
        <button className="min-h-11 border border-cs-border px-3 text-cs-text" onClick={() => hasRules ? onRules() : setDialog('intro')} type="button">{hasRules ? 'Change Rules' : 'Set Up Auto-Sell'}</button>
        {hasActiveRules ? <button className="min-h-11 border border-cs-border px-3 text-cs-text" onClick={() => isOn ? updateSettings({ autoSellEnabled: false }) : setDialog('enable')} type="button">{isOn ? 'Turn Off Auto-Sell' : 'Turn On Auto-Sell'}</button> : null}
      </div>
    </div>
    {dialog ? <div className="fixed inset-0 z-[130] grid place-items-center bg-black/80 p-3"><section aria-label={dialog === 'intro' ? 'Spend Less Time Selling' : 'Turn On Auto-Sell?'} aria-modal="true" className="w-full max-w-md border border-cs-border bg-cs-surface p-5 text-cs-text" role="dialog"><h3 className="text-xl font-semibold">{dialog === 'intro' ? 'Spend Less Time Selling' : 'Turn On Auto-Sell?'}</h3><p className="mt-3 whitespace-pre-line text-sm text-cs-muted">{dialog === 'intro' ? 'Auto-Sell can automatically sell unwanted skins after you receive them.\n\nYou choose which skins qualify. Protected skins stay safe.' : 'Newly received skins that match your rules may be sold automatically. Review your rules before continuing.'}</p><div className="mt-5 flex flex-wrap gap-2"><button className="min-h-11 border border-cs-border px-3" onClick={() => setDialog(undefined)} type="button">{dialog === 'intro' ? 'Not Now' : 'Cancel'}</button><button className="min-h-11 border border-rarity-special px-3 text-rarity-special" onClick={() => { if (dialog === 'intro') onRules(); else updateSettings({ autoSellEnabled: true }); setDialog(undefined) }} type="button">{dialog === 'intro' ? 'Choose My Rules' : 'Turn On Auto-Sell'}</button></div></section></div> : null}
  </section>
}
