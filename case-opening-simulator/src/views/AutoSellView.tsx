import { useState } from 'react'
import { AutoSellControl } from '../components/AutoSellControl'
import { AutoSellRulesPanel } from '../components/AutoSellRulesPanel'
import { useGame } from '../hooks/useGame'
import { formatCurrency } from '../utils/format'

export function AutoSellView() {
  const { state, addAutoSellRule, removeAutoSellRule, reorderAutoSellRules, updateAutoSellRule } = useGame()
  const [showRules, setShowRules] = useState(false)
  const sales = state.marketplace.transactions.filter((transaction) => transaction.source === 'auto-sell').slice(0, 10)
  const total = sales.reduce((sum, sale) => sum + sale.price, 0)
  return <section className="mx-auto w-full max-w-6xl space-y-4 pb-8">
    <div><h1 className="text-2xl font-semibold text-cs-text">Auto-Sell</h1><p className="text-sm text-cs-muted">Automatically sell unwanted case drops using rules you choose.</p></div>
    <AutoSellControl onRules={() => setShowRules(true)} />
    <div className="grid gap-3 md:grid-cols-2">
      <div className="border border-cs-border bg-cs-panel p-4"><h2 className="font-semibold">Active Rules</h2><p className="mt-1 text-sm text-cs-muted">{state.autoSellRules.filter((rule) => rule.enabled).length} active rules. Rules are checked in order. Protected skins are kept.</p><button className="mt-3 min-h-10 border border-cs-border px-3 text-sm" onClick={() => setShowRules(true)} type="button">{state.autoSellRules.length ? 'Preview Rules' : 'Add Rule'}</button></div>
      <div className="border border-cs-border bg-cs-panel p-4"><h2 className="font-semibold">Protected Items</h2><p className="mt-1 text-sm text-cs-muted">Locked and favorite skins are always kept. Exceptional patterns are protected unless disabled in the duplicate rule. Factory New, knife and glove, StatTrak and Souvenir protections depend on your active rules.</p></div>
    </div>
    {showRules ? <AutoSellRulesPanel inventory={state.inventory} onAddRule={addAutoSellRule} onRemoveRule={removeAutoSellRule} onReorderRules={reorderAutoSellRules} onUpdateRule={updateAutoSellRule} rules={state.autoSellRules} /> : null}
    <section className="border border-cs-border bg-cs-panel p-4"><h2 className="font-semibold">Recent Auto-Sales</h2><p className="mt-1 text-sm text-cs-muted">Total Cash Received from recent recorded sales: {formatCurrency(total)}</p>{sales.length ? <ul className="mt-3 divide-y divide-cs-border text-sm">{sales.map((sale) => <li className="flex flex-wrap justify-between gap-2 py-2" key={sale.id}><span>{sale.item.weapon} | {sale.item.finish}</span><span>{formatCurrency(sale.price)} · {new Date(sale.createdAt).toLocaleString()}</span></li>)}</ul> : <p className="mt-3 text-sm text-cs-muted">No automatic sales yet.</p>}</section>
  </section>
}
