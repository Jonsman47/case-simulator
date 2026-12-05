import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const definitionPath = path.join(root, 'src/career/careerUpgrades.ts')
const lines = fs.readFileSync(definitionPath, 'utf8').split(/\r?\n/)
const fields = ['id', 'name', 'description', 'consumer', 'effectKey', 'effectKind', 'effectPerLevel', 'effectUnit', 'baseCash', 'rankMultiplier', 'requiredLevel', 'maxLevel', 'requiredSpecializationXp']
const parse = (line, field) => {
  const quoted = line.match(new RegExp(`${field}: '([^']*)'`))
  if (quoted) return quoted[1]
  return line.match(new RegExp(`${field}: ([0-9.]+)`))?.[1]
}
const walk = (directory) => fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  const location = path.join(directory, entry.name)
  return entry.isDirectory() ? walk(location) : /\.(ts|tsx)$/.test(entry.name) ? [location] : []
})
const sources = walk(path.join(root, 'src')).map((file) => ({ file: path.relative(root, file).replaceAll('\\', '/'), lines: fs.readFileSync(file, 'utf8').split(/\r?\n/) }))
const definitions = lines.flatMap((line, index) => {
  if (!line.trim().startsWith('{ id: ')) return []
  const entry = Object.fromEntries(fields.map((field) => [field, parse(line, field)]))
  if (!entry.id || !entry.effectKey) return []
  entry.prerequisites = [...line.matchAll(/prerequisites: \[([^\]]*)\]/g)].flatMap((match) => [...match[1].matchAll(/'([^']+)'/g)].map((value) => value[1]))
  entry.line = index + 1
  entry.specialization = entry.id.split('.')[0]
  entry.requiredSpecializationXp ??= Number(entry.requiredLevel) >= 75 ? 25000 : Number(entry.requiredLevel) >= 55 ? 12500 : Number(entry.requiredLevel) >= 35 ? 5000 : Number(entry.requiredLevel) >= 15 ? 1000 : 0
  entry.uses = sources.flatMap(({ file, lines: sourceLines }) => sourceLines.flatMap((text, lineIndex) => (file !== 'src/career/careerUpgrades.ts' || !text.trim().startsWith('{ id: ')) && (text.includes(`'${entry.effectKey}'`) || text.includes(`"${entry.effectKey}"`)) ? [`${file}:${lineIndex + 1}`] : []))
  entry.idUses = sources.flatMap(({ file, lines: sourceLines }) => sourceLines.flatMap((text, lineIndex) => file !== 'src/career/careerUpgrades.ts' && !/\.test\./.test(file) && text.includes(`'${entry.id}'`) ? [`${file}:${lineIndex + 1}`] : []))
  entry.classification = entry.uses.length === 0 && entry.idUses.length === 0 ? 'REWORK REQUIRED' : 'PENDING GAMEPLAY REVIEW'
  return [entry]
})
if (definitions.length !== 95) throw new Error(`Expected 95 upgrades, found ${definitions.length}`)
const money = (value) => `$${Number(value).toFixed(2)}`
const cost = (entry, level) => money(Number((Number(entry.baseCash) * 1.72 ** level * Number(entry.rankMultiplier)).toFixed(2)))
const values = (entry) => Array.from({ length: Number(entry.maxLevel) }, (_, index) => `L${index + 1}: ${Number((Number(entry.effectPerLevel) * (index + 1)).toFixed(4))}${entry.effectUnit}`).join('; ')
const summary = definitions.reduce((counts, entry) => { counts[entry.specialization] = (counts[entry.specialization] ?? 0) + 1; return counts }, {})
const disconnected = definitions.filter((entry) => entry.classification === 'REWORK REQUIRED').length
const audit = ['# Complete upgrade audit — source-trace inventory', '', 'This inventory accounts for all 95 definitions. It is **not** a completed gameplay and balance audit. A reference to an effect key shows a possible consumer, not proof that the purchased level changes player behavior. Each connected row still needs a before/after gameplay check for visibility, usefulness and balance.', '', `Counts by path: ${Object.entries(summary).map(([name, count]) => `${name} ${count}`).join('; ')}.`, '', `Classification summary: KEEP 0 verified; COPY FIX 0 verified; BUG FIX 0 verified; REDUNDANT 0 verified; WEAK 0 verified; BALANCE REVIEW 0 verified; REWORK REQUIRED ${disconnected} by source trace; pending gameplay/value review ${definitions.length - disconnected}.`, '', `Source-trace finding: ${disconnected} upgrades have neither a direct effect-key reference nor a direct upgrade-ID reference in runtime source outside their definition. Their purchased levels can appear in the generic Career display, but no gameplay consumer was found. This supports a REWORK REQUIRED classification unless an indirect runtime path is demonstrated. These are not fixed here because implementing 72 distinct promised features is a major design change.`, '', 'The table records the source definition and explicit status for every required review dimension. “Pending” means no claim has been made; configured numbers are not verified gameplay effects.', '', '| ID | Name | Path | Unlock | Max | Cost by level | Actual effect / configured value | Declared consumer and source references | Player visible | Free duplicate | Useful at unlock | Price reasonable | Progression meaningful | Description accurate | Functions | Classification |', '|---|---|---|---|---:|---|---|---|---|---|---|---|---|---|---|---|']
for (const entry of definitions) {
  const costs = Array.from({ length: Number(entry.maxLevel) }, (_, index) => cost(entry, index)).join(', ')
  const unlock = `Career ${entry.requiredLevel}; path XP ${entry.requiredSpecializationXp}${entry.prerequisites.length ? `; prereqs ${entry.prerequisites.join(', ')}` : ''}`
  const connected = entry.classification !== 'REWORK REQUIRED'
  audit.push(`| ${entry.id} | ${entry.name} | ${entry.specialization} | ${unlock} | ${entry.maxLevel} | ${costs} | ${connected ? 'Unverified; configured ' : 'No gameplay effect found; configured '}${values(entry)} | ${entry.consumer}: ${[...entry.uses, ...entry.idUses].join('<br>') || 'No runtime reference'} | ${connected ? 'Pending' : 'Career display only'} | Pending | ${connected ? 'Pending' : 'No identified benefit'} | Pending | Pending | ${connected ? 'Pending' : 'Promise not implemented'} | ${connected ? 'Pending gameplay test' : 'No runtime consumer found'} | ${entry.classification} |`)
}
audit.push('', '## Review status', '', 'Visibility, duplicate free feature, unlock usefulness, price, progression and description accuracy require individual runtime exercises. No upgrade effect has been changed in this pass. The 72 disconnected entries need product decisions on whether to implement or rewrite their promises; the 23 connected entries need before/after gameplay and balance checks.')
fs.writeFileSync(path.join(root, 'docs/COMPLETE_UPGRADE_AUDIT.md'), `${audit.join('\n')}\n`)
const copy = ['# Upgrade copy for owner — source-trace draft', '', 'The exact current descriptions below are transcribed from the source. “Actual effect” is deliberately marked unverified until before/after gameplay checks are complete. Do not use this as final copy.', '']
for (const entry of definitions) copy.push(`## ${entry.id}`, '', 'Upgrade ID:', entry.id, '', 'Current name:', entry.name, '', 'Current description:', entry.description, '', 'Actual effect:', entry.classification === 'REWORK REQUIRED' ? `No gameplay consumer found by source trace. Configured promise: ${entry.effectKey}, ${entry.effectPerLevel}${entry.effectUnit} per level.` : `Gameplay effect not yet verified. Configured ${entry.effectKey}: ${entry.effectPerLevel}${entry.effectUnit} per level. Candidate consumer: ${entry.consumer}. Code references: ${[...entry.uses, ...entry.idUses].join(', ')}.`, '', 'Level-by-level values:', values(entry), '', 'Player-visible feature:', entry.classification === 'REWORK REQUIRED' ? 'No feature implementation found outside the generic Career display.' : 'Not verified in live UI.', '', 'Problem:', entry.classification === 'REWORK REQUIRED' ? 'The description promises an effect with no identified gameplay consumer.' : 'Effect, discoverability, and copy accuracy need individual gameplay verification.', '', 'Required explanation:', entry.classification === 'REWORK REQUIRED' ? 'Owner decision required: implement the promised feature or revise the upgrade concept before final player copy.' : `Only after verification: what ${entry.effectKey} changes, which activity it affects, and how levels ${Array.from({ length: Number(entry.maxLevel) }, (_, index) => index + 1).join(', ')} differ.`, '')
fs.writeFileSync(path.join(root, 'docs/UPGRADE_COPY_FOR_OWNER.md'), `${copy.join('\n').trimEnd()}\n`)
fs.writeFileSync(path.join(root, 'docs/UPGRADE_BALANCE_RECOMMENDATIONS.md'), `# Upgrade balance recommendations — pending review\n\nNo major balance changes are proposed as verified. The 95-entry source inventory in COMPLETE_UPGRADE_AUDIT.md needs individual before/after gameplay tests, affordability estimates at unlock and comparisons with free features before balance recommendations can be made.\n\n## Owner decisions required\n\n1. Decide whether to implement or replace the ${disconnected} upgrades whose IDs and effect keys have no identified gameplay consumer. Purchased levels currently appear in the generic Career display; no specific feature action was found for them. Avoid refunds or save migration until the intended design is chosen.\n2. Compare Quick Opening with the free Skip Animations control. The observed beginner declined its $300 level-one purchase at Career level 2 because 10% faster presentation appeared marginal. This is one simulated-persona observation, not broad balance evidence.\n3. Check Case Operator batching and reserve upgrades in the actual Business settings. Batching increases the automatic ceiling but still depends on the configured batch size and the 10-case hard cap; Capacity Brake increases the pause reserve, which may feel counterintuitive.\n4. Review the ${definitions.length - disconnected} source-connected upgrades for before/after behavior, affordability and player visibility before changing their prices.\n`)
console.log(`Wrote source-trace inventory for ${definitions.length} upgrades`)
