import {
  Rocket, Banknote, BookMarked, Vault, Cog, Shirt,
  PackageOpen, Bot, ShieldCheck, ScanSearch, Radar, Tags, Percent, Boxes, Trophy, Repeat2, ListFilter,
  FileCheck2, BriefcaseBusiness, GraduationCap, Timer, Layers, Warehouse, Store, Calculator, Network,
  FlaskConical, UserRoundPlus, Compass, BookOpen, BadgeDollarSign, ChartCandlestick, Gem,
  Landmark, Medal, Save, CalendarClock, Wallet, ShoppingBag, HandCoins, Sparkles, Palette, Gauge,
  Pickaxe, TrafficCone, Plane, ClipboardCheck, LibraryBig, type LucideIcon
} from 'lucide-react'

const symbols: Record<string, LucideIcon> = {
  'batch-controls': PackageOpen, 'operator-batching': Bot, 'capacity-brake': ShieldCheck,
  'scout-watchlists': ScanSearch, 'scout-coverage': Radar, 'listing-capacity': Tags, 'fee-desk': Percent,
  'storage-cases': Boxes, 'trophy-expansion': Trophy, 'specialist-throughput': Repeat2,
  'candidate-scanning': ListFilter, 'safe-execution': FileCheck2, 'operating-desk': BriefcaseBusiness,
  'training-plans': GraduationCap, scheduler: Timer, 'operation-batching': Layers, 'warehouse-racks': Warehouse,
  'listing-infrastructure': Store, 'overhead-controls': Calculator, 'scout-network': Network,
  'contract-lab': FlaskConical, 'junior-desk': UserRoundPlus,
  xpAcceleration: Rocket, startingCash: Banknote, researchRetention: BookMarked, legacyVault: Vault, businessEfficiency: Cog, careerCosmetics: Shirt,
  start: Compass, cases: PackageOpen, inventory: Boxes, wear: Gauge, patterns: Palette, quests: ClipboardCheck,
  work: BriefcaseBusiness, selling: HandCoins, tradeups: Repeat2, career: GraduationCap, business: Landmark,
  prestige: Sparkles, achievements: Medal, saves: Save, market: ChartCandlestick, collection: LibraryBig,
  trophy: Trophy, events: CalendarClock, glossary: BookOpen, rarity: Gem, money: Wallet,
  'buy-orders': ShoppingBag, 'auto-sell': BadgeDollarSign, miner: Pickaxe, crossing: TrafficCone, flight: Plane,
}
export function Insignia({id}: {id:string}) {
  const Icon = symbols[id.split('.').pop()!] ?? Gem
  return <span aria-hidden="true" data-insignia={id} className="inline-grid h-8 w-8 shrink-0 place-items-center bg-gradient-to-br from-slate-700 to-slate-950 text-amber-300" style={{clipPath:'polygon(22% 0,100% 0,100% 78%,78% 100%,0 100%,0 22%)'}}><Icon size={18} strokeWidth={1.8}/></span>
}
