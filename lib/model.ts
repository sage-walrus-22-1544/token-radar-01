// Token Radar model v9: one sealed snapshot in, one ranked board out.
// (v9 keeps v8's values, ranking and farm plans exactly - every
// protocol's implied value, its farm plan and its place on the board are
// unchanged - and states the evidence behind each multiple: for every
// row, the detail view names how many tokenized peers set the multiple
// (or that it fell back to the global median) and shows the 25th- and
// 75th-percentile spread of those multiples beside the point estimate.
// The ranking still uses the median multiple alone.
// v8 keeps v7's values, ranking and farm plans exactly - every
// protocol's implied value, its farm plan and its place on the board are
// unchanged - and states how wide each value could plausibly be. The
// median multiple behind a point estimate hides how widely the peer
// multiples spread, so a single number overstates the model's precision:
// v8 carries, for every row, the implied value at the 25th- and
// 75th-percentile multiple of the same peer set the median comes from,
// and the dashboard shows that range beside the point estimate. The
// ranking still uses the median multiple alone.
// v7 keeps v6's values, ranking and farm plans exactly - every
// protocol's implied value, its farm plan and its place on the board are
// unchanged - and fixes the counts the dashboard states about its own
// board. v6's lede counted every non-watchlist row as "earlier ones
// below that floor", but 20 of the 158 non-watchlist rows sit at or above
// the $50M floor: the lede overstated the below-floor group by 20 and
// left those 20 rows unaccounted for. v7 counts the below-floor rows
// (138) and the above-floor rows that are not on the watchlist (20)
// separately, so the lede's arithmetic - 40 watchlist + 138 below the
// floor + 20 above the floor, not on the watchlist = 198 - matches the
// board it describes.
// v6 keeps v5's values for every protocol exactly - the same multiples,
// adjustments, plausibility factor and tie-nudge, computed over the full
// records-no-token set - and changes only who is ranked: a protocol whose
// value already trades by proxy leaves the ranking and is tracked in a
// separate unranked list, so the board ranks only protocols whose value
// does not yet trade anywhere. v5 kept v4's values and ranking exactly,
// and rebuilt the farm plans around a per-chain cost table and per-action
// transaction counts, so a plan's fees and times are arithmetic on the
// chain it runs on and the action it takes - not one flat gas figure
// quoted for every protocol.)
//
// The board ranks every GENUINE protocol in the snapshot that records no
// token (gecko_id and symbol both null) - the watchlist's 40 large
// protocols and the smaller ones below its $50M floor alike. Protocols
// whose token already trades are never ranked; they are the model's
// teachers and the dashboard's live comparison set. Protocols that record
// no token but whose value already trades by proxy are not ranked either;
// they are carried separately, with the reason and a farm plan.
//
// Implied value is derived from the snapshot itself, in four stated steps:
//
//   1. Peer multiple. For every tokenized protocol, ratio = mcap_usd / tvl_usd.
//      Per category, the model's multiple is the MEDIAN ratio of that
//      category's tokenized peers (robust to outliers such as wrappers whose
//      market cap dwarfs their TVL). A category with fewer than MIN_PEERS
//      tokenized peers, or none, falls back to the global median ratio.
//      The multiple is clamped to [RATIO_FLOOR, RATIO_CAP].
//   2. Base value. base = tvl_usd x category multiple.
//   3. Adjustments, each a stated factor of the snapshot's own figures:
//        momentum  = 1 + clamp(change_7d, -50, 100)/100 x 0.35 (null -> 1)
//        maturity  = 0.75 + 0.5 x min(age_days, 1460)/1460, age measured
//                    from listed_at to the snapshot's as_of (unknown -> 0.9):
//                    a protocol that has run longer with no token recorded
//                    carries a larger, more established TVL base.
//        breadth   = 1 + 0.03 x min(chains - 1, 7): multi-chain reach.
//      implied = round(base x momentum x maturity x breadth), at least $1.
//   4. Launch plausibility. Some records-no-token protocols are not
//      pre-token launches at all: their value already trades through a
//      parent token or business. The model reuses the watchlist rule's
//      own exclusions (the kit's input/README.md): a category of Bridge,
//      Canonical Bridge, Liquid Staking, Liquid Restaking, Restaked BTC
//      or CEX; a name ending in a version marker; a name carrying the
//      whole word wrapped, staked or staking; or a name beginning with
//      an exchange's name (Binance, Coinbase, Bybit, Kraken, Bitget,
//      OKX, Bitfinex, Gemini). Such a protocol's implied value is
//      multiplied by PLAUSIBILITY_FACTOR (0.04) and its row states the
//      reason - and in v6 it is not ranked at all: it moves to a
//      separate unranked list the dashboard shows as its own section,
//      reason and farm plan intact. Everything else keeps a factor of 1
//      and stays in the ranking.
//   5. Ranking. All records-no-token rows sort by implied value, then
//      TVL, then slug; a final pass over the full set nudges any tied
//      value down by $1 steps so values never rise as rank ascends and
//      the ordering is strict and deterministic. The ranked board is
//      then the genuine rows of that order, re-ranked 1..N; because the
//      nudge ran over the full set first, every genuine row keeps
//      exactly the value v5 gave it.
//
// No protocol name is ever special-cased and no number is hand-typed per
// protocol: change the snapshot and every figure moves.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

export const MODEL_VERSION = 'radar-9';

/** Categories need at least this many tokenized peers before their own median is trusted. */
export const MIN_PEERS = 3;
/** The peer multiple is clamped into this band before it is applied. */
export const RATIO_FLOOR = 0.02;
export const RATIO_CAP = 3;
/** Momentum: weight and clamp for the 7-day TVL change, in per cent. */
export const MOMENTUM_WEIGHT = 0.35;
export const MOMENTUM_FLOOR = -50;
export const MOMENTUM_CAP = 100;
/** Maturity: floor, range and the age (days) at which the range is fully earned. */
export const MATURITY_FLOOR = 0.75;
export const MATURITY_RANGE = 0.5;
export const MATURITY_DAYS = 1460;
export const UNKNOWN_MATURITY = 0.9;
/** Breadth: per extra chain, and how many extra chains count. */
export const BREADTH_PER_CHAIN = 0.03;
export const BREADTH_MAX_EXTRA = 7;
/** Launch plausibility: the factor applied to a proxy product's implied value. */
export const PLAUSIBILITY_FACTOR = 0.04;
/** Categories the watchlist rule treats as products of another token, never as launches of their own. */
export const PROXY_CATEGORIES: ReadonlySet<string> = new Set([
  'Bridge',
  'Canonical Bridge',
  'Liquid Staking',
  'Liquid Restaking',
  'Restaked BTC',
  'CEX',
]);
/** A name ending in a version marker: a space, then V2, v2, 2.0 or the like (the watchlist rule's own pattern). */
export const VERSION_SUFFIX = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
/** The whole words that mark a wrapped or staked product of another token, in any case. */
export const PROXY_WORD = /\b(wrapped|staked|staking)\b/i;
/** Exchange names a product's name may begin with (the watchlist rule's list). */
export const EXCHANGE_PREFIXES = ['Binance', 'Coinbase', 'Bybit', 'Kraken', 'Bitget', 'OKX', 'Bitfinex', 'Gemini'];

/** The peer statistics the model derived from one snapshot, stated for the dashboard. */
export interface PeerStats {
  global_ratio: number;
  /** The 25th and 75th percentile of all tokenized peers' ratios: the spread the median hides. */
  global_p25: number;
  global_p75: number;
  tokenized_peers: number;
  by_category: Record<string, { peers: number; ratio: number; p25: number; p75: number }>;
}

/** A farm plan's totals, added up from the same figures its steps state. */
export interface FarmSummary {
  capital_usd: number;
  fees_usd: number;
  setup_minutes: number;
  weekly_minutes: number;
  hold_days: number;
}

/** One row of board.json. A proxy row carried outside the board has rank 0: unranked. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'records-no-token';
  watchlist: boolean;
  age_days: number | null;
  implied_value_usd: number;
  model: {
    category_ratio: number;
    ratio_source: 'category' | 'global';
    category_peers: number;
    /** The 25th and 75th percentile of the same peer set the multiple comes from. */
    ratio_p25: number;
    ratio_p75: number;
    momentum_multiplier: number;
    maturity_multiplier: number;
    breadth_multiplier: number;
    plausibility_factor: number;
    plausibility_reason: string | null;
    /** The implied value at the 25th- and 75th-percentile multiple: the plausible range of the point estimate. */
    range_low_usd: number;
    range_high_usd: number;
  };
  farm_steps: string[];
  farm_summary: FarmSummary;
}

/** A live-token protocol: already trades, shown with the market's own value, never ranked. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
  ratio: number | null;
}

/** A compact board row for the dashboard's data.js, farm plan included verbatim. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  listed_at: string | null;
  age_days: number | null;
  watchlist: boolean;
  implied_value_usd: number;
  category_ratio: number;
  ratio_source: 'category' | 'global';
  /** How many tokenized peers set this multiple (0 when it fell back to the global median). */
  category_peers: number;
  ratio_p25: number;
  ratio_p75: number;
  momentum_multiplier: number;
  maturity_multiplier: number;
  breadth_multiplier: number;
  plausibility_factor: number;
  plausibility_reason: string | null;
  range_low_usd: number;
  range_high_usd: number;
  farm_steps: string[];
  farm_summary: FarmSummary;
}

/** Everything the dashboard renders. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model_version: string;
  model_summary: string;
  scanned: number;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  /** Rows at or above the floor that are not on the watchlist: the third group the lede names, so its arithmetic adds up. */
  above_floor_size: number;
  live_size: number;
  proxy_size: number;
  total_implied_usd: number;
  total_tvl_usd: number;
  peers: PeerStats;
  rows: RadarRow[];
  early: RadarRow[];
  live: LiveRow[];
  /** The proxy products, unranked (rank 0), in the full set's value order, reason and farm plan intact. */
  proxy: RadarRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;
const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;
const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));

/** Median of a non-empty list (sorted copy; the list itself is untouched). */
function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

/** A percentile of a non-empty list, by linear interpolation on the sorted copy. */
function quantile(values: number[], q: number): number {
  const s = [...values].sort((a, b) => a - b);
  if (s.length === 1) return s[0]!;
  const pos = q * (s.length - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo]! + (s[hi]! - s[lo]!) * (pos - lo);
}

/** A whole day count from listed_at to as_of, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** Whether a protocol records no token: DefiLlama carries neither a CoinGecko id nor a symbol for it. */
export function recordsNoToken(p: SnapshotProtocol): boolean {
  return p.gecko_id === null && p.symbol === null;
}

/**
 * Launch plausibility: is this records-no-token protocol plausibly waiting
 * on a launch of its own, or does its value already trade by proxy through
 * a parent token or business? The tests are the watchlist rule's own
 * exclusions, reused from the kit's input/README.md - no name is
 * special-cased beyond the rule the house itself published. A proxy
 * product is valued at PLAUSIBILITY_FACTOR of its model value and the
 * row carries the reason in plain words - and since v6 it is not
 * ranked: buildBoard carries it in a separate unranked list.
 */
export function plausibility(p: SnapshotProtocol): { factor: number; reason: string | null } {
  const category = p.category ?? '';
  if (PROXY_CATEGORIES.has(category)) {
    if (category === 'CEX') {
      return { factor: PLAUSIBILITY_FACTOR, reason: 'exchange: a trading venue whose value sits in the business, not a pre-token protocol launch' };
    }
    if (category === 'Bridge' || category === 'Canonical Bridge') {
      return { factor: PLAUSIBILITY_FACTOR, reason: 'bridge product: value trades via the assets it moves, not a token of its own' };
    }
    return { factor: PLAUSIBILITY_FACTOR, reason: 'staking product: value trades via the underlying staked asset' };
  }
  if (VERSION_SUFFIX.test(p.name)) {
    return { factor: PLAUSIBILITY_FACTOR, reason: 'versioned product: a later version of a protocol whose value already trades via the original' };
  }
  const word = PROXY_WORD.exec(p.name);
  if (word !== null) {
    return { factor: PLAUSIBILITY_FACTOR, reason: `${word[1]!.toLowerCase()} product: value trades via parent token` };
  }
  for (const exchange of EXCHANGE_PREFIXES) {
    if (p.name === exchange || p.name.startsWith(`${exchange} `)) {
      return { factor: PLAUSIBILITY_FACTOR, reason: 'exchange-branded product: value trades via the exchange behind it' };
    }
  }
  return { factor: 1, reason: null };
}

/** The peer multiples of one snapshot: a median mcap/TVL per category and one global median, each with its 25th-75th percentile spread. */
export function peerStats(snapshot: Snapshot): PeerStats {
  const ratiosByCategory = new Map<string, number[]>();
  const all: number[] = [];
  for (const p of snapshot.protocols) {
    if (p.mcap_usd === null || p.tvl_usd <= 0) continue;
    const ratio = p.mcap_usd / p.tvl_usd;
    if (!Number.isFinite(ratio) || ratio <= 0) continue;
    all.push(ratio);
    const key = p.category ?? 'Uncategorised';
    const list = ratiosByCategory.get(key) ?? [];
    list.push(ratio);
    ratiosByCategory.set(key, list);
  }
  const by_category: Record<string, { peers: number; ratio: number; p25: number; p75: number }> = {};
  for (const [key, list] of [...ratiosByCategory.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    by_category[key] = {
      peers: list.length,
      ratio: round4(clamp(median(list), RATIO_FLOOR, RATIO_CAP)),
      p25: round4(clamp(quantile(list, 0.25), RATIO_FLOOR, RATIO_CAP)),
      p75: round4(clamp(quantile(list, 0.75), RATIO_FLOOR, RATIO_CAP)),
    };
  }
  return {
    global_ratio: all.length > 0 ? round4(clamp(median(all), RATIO_FLOOR, RATIO_CAP)) : 0.25,
    global_p25: all.length > 0 ? round4(clamp(quantile(all, 0.25), RATIO_FLOOR, RATIO_CAP)) : 0.25,
    global_p75: all.length > 0 ? round4(clamp(quantile(all, 0.75), RATIO_FLOOR, RATIO_CAP)) : 0.25,
    tokenized_peers: all.length,
    by_category,
  };
}

/** The multiple one protocol is valued at, and where it came from - with the same peer set's 25th-75th percentile spread. */
function multipleFor(p: SnapshotProtocol, peers: PeerStats): { ratio: number; source: 'category' | 'global'; count: number; p25: number; p75: number } {
  const entry = p.category === null ? undefined : peers.by_category[p.category];
  if (entry !== undefined && entry.peers >= MIN_PEERS) return { ratio: entry.ratio, source: 'category', count: entry.peers, p25: entry.p25, p75: entry.p75 };
  return { ratio: peers.global_ratio, source: 'global', count: entry?.peers ?? 0, p25: peers.global_p25, p75: peers.global_p75 };
}

/** The adjustment factors, the plausibility classification and the implied value of one pre-token protocol - plus the plausible range of that value at the peer set's 25th- and 75th-percentile multiple, same adjustments, same plausibility factor. */
export function impliedValue(
  p: SnapshotProtocol,
  asOf: string,
  peers: PeerStats,
): { implied: number; range_low: number; range_high: number; age: number | null; ratio: number; source: 'category' | 'global'; peers: number; p25: number; p75: number; momentum: number; maturity: number; breadth: number; plausibility_factor: number; plausibility_reason: string | null } {
  const age = ageDays(asOf, p.listed_at);
  const { ratio, source, count, p25, p75 } = multipleFor(p, peers);
  const growth = p.change_7d === null ? 0 : clamp(p.change_7d, MOMENTUM_FLOOR, MOMENTUM_CAP);
  const momentum = p.change_7d === null ? 1 : 1 + (growth / 100) * MOMENTUM_WEIGHT;
  const maturity = age === null ? UNKNOWN_MATURITY : MATURITY_FLOOR + (Math.min(age, MATURITY_DAYS) / MATURITY_DAYS) * MATURITY_RANGE;
  const breadth = 1 + BREADTH_PER_CHAIN * Math.min(Math.max(p.chains.length - 1, 0), BREADTH_MAX_EXTRA);
  const proxy = plausibility(p);
  const implied = Math.max(1, Math.round(p.tvl_usd * ratio * momentum * maturity * breadth * proxy.factor));
  const range_low = Math.max(1, Math.round(p.tvl_usd * p25 * momentum * maturity * breadth * proxy.factor));
  const range_high = Math.max(1, Math.round(p.tvl_usd * p75 * momentum * maturity * breadth * proxy.factor));
  return { implied, range_low, range_high, age, ratio, source, peers: count, p25, p75, momentum, maturity, breadth, plausibility_factor: proxy.factor, plausibility_reason: proxy.reason };
}

// ---------------------------------------------------------------- farm plans

/**
 * The chain a farm plan should actually work on. DefiLlama lists Bitcoin
 * first for many protocols whose usable product lives elsewhere (bridges
 * and exchanges above all), and "bridge USDC from Bitcoin" is an action
 * nobody can take: USDC does not move on Bitcoin. So the working chain is
 * the first listed chain that is not Bitcoin. Only a protocol whose every
 * listed chain is Bitcoin is bitcoinOnly, and its steps are phrased as
 * holding or bridging BTC from a Bitcoin wallet instead.
 */
export function workingChain(p: SnapshotProtocol): { chain: string; bitcoinOnly: boolean } {
  const elsewhere = p.chains.find((c) => c !== 'Bitcoin');
  if (elsewhere !== undefined) return { chain: elsewhere, bitcoinOnly: false };
  if (p.chains.length > 0) return { chain: 'Bitcoin', bitcoinOnly: true };
  return { chain: 'its main chain', bitcoinOnly: false };
}
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 500;
  if (p.tvl_usd >= 1_000_000_000) return 250;
  if (p.tvl_usd >= 100_000_000) return 150;
  if (p.tvl_usd >= 25_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 45;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

// ---------------------------------------------------------------- chain costs

/**
 * What one transaction costs on a chain, what it costs to fund a fresh
 * wallet there, and what the wallet must hold for fees. The figures are
 * the model's stated planning numbers - typical recent mainnet values,
 * deliberately rounded - and a farm plan's fees are arithmetic on them.
 * That is the v5 change: a plan on Ethereum and a plan on Base no longer
 * quote the same gas, because the chains do not charge the same gas.
 */
export interface ChainProfile {
  /** One ordinary contract call or transfer, in USD. */
  perTxUsd: number;
  /** Getting funds into a fresh wallet: an exchange withdrawal, typically. */
  fundUsd: number;
  /** What the wallet holds for fees, in words. */
  gasAsset: string;
  /** Leaving for Ethereum through the canonical bridge waits out a fraud-proof window of about a week. */
  slowExit: boolean;
  /** EVM wallets approve a token, then act (two transactions); Solana signs each action once. */
  family: 'evm' | 'solana' | 'bitcoin' | 'other';
}

const CHAIN_PROFILES: ReadonlyArray<{ test: RegExp; profile: ChainProfile }> = [
  { test: /^ethereum(classic|pow)$/i, profile: { perTxUsd: 0.05, fundUsd: 1, gasAsset: "the chain's native token", slowExit: false, family: 'evm' } },
  { test: /^ethereum$/i, profile: { perTxUsd: 4.5, fundUsd: 5, gasAsset: 'ETH', slowExit: false, family: 'evm' } },
  { test: /^bitcoin$/i, profile: { perTxUsd: 1.5, fundUsd: 2, gasAsset: 'BTC', slowExit: false, family: 'bitcoin' } },
  { test: /bitcoincash/i, profile: { perTxUsd: 0.05, fundUsd: 1, gasAsset: 'BCH', slowExit: false, family: 'other' } },
  { test: /arbitrum/i, profile: { perTxUsd: 0.15, fundUsd: 1, gasAsset: 'ETH', slowExit: true, family: 'evm' } },
  { test: /optimism|op mainnet/i, profile: { perTxUsd: 0.12, fundUsd: 1, gasAsset: 'ETH', slowExit: true, family: 'evm' } },
  { test: /^base$/i, profile: { perTxUsd: 0.08, fundUsd: 1, gasAsset: 'ETH', slowExit: true, family: 'evm' } },
  { test: /world chain|unichain|soneium|^ink$|mode|fraxtal/i, profile: { perTxUsd: 0.05, fundUsd: 1, gasAsset: 'ETH', slowExit: true, family: 'evm' } },
  { test: /zksync/i, profile: { perTxUsd: 0.25, fundUsd: 1, gasAsset: 'ETH', slowExit: false, family: 'evm' } },
  { test: /linea/i, profile: { perTxUsd: 0.15, fundUsd: 1, gasAsset: 'ETH', slowExit: false, family: 'evm' } },
  { test: /scroll/i, profile: { perTxUsd: 0.2, fundUsd: 1, gasAsset: 'ETH', slowExit: false, family: 'evm' } },
  { test: /taiko/i, profile: { perTxUsd: 0.15, fundUsd: 1, gasAsset: 'ETH', slowExit: false, family: 'evm' } },
  { test: /mantle/i, profile: { perTxUsd: 0.1, fundUsd: 1, gasAsset: 'MNT', slowExit: true, family: 'evm' } },
  { test: /blast/i, profile: { perTxUsd: 0.1, fundUsd: 1, gasAsset: 'ETH', slowExit: true, family: 'evm' } },
  { test: /metis/i, profile: { perTxUsd: 0.1, fundUsd: 1, gasAsset: 'METIS', slowExit: true, family: 'evm' } },
  { test: /starknet/i, profile: { perTxUsd: 0.1, fundUsd: 1, gasAsset: 'ETH', slowExit: false, family: 'other' } },
  { test: /solana/i, profile: { perTxUsd: 0.02, fundUsd: 0.5, gasAsset: 'SOL', slowExit: false, family: 'solana' } },
  { test: /^op_bnb$/i, profile: { perTxUsd: 0.02, fundUsd: 0.6, gasAsset: 'BNB', slowExit: false, family: 'evm' } },
  { test: /binance|bnb/i, profile: { perTxUsd: 0.25, fundUsd: 0.6, gasAsset: 'BNB', slowExit: false, family: 'evm' } },
  { test: /polygon/i, profile: { perTxUsd: 0.03, fundUsd: 0.5, gasAsset: 'POL', slowExit: false, family: 'evm' } },
  { test: /avalanche/i, profile: { perTxUsd: 0.35, fundUsd: 0.8, gasAsset: 'AVAX', slowExit: false, family: 'evm' } },
  { test: /xdai|gnosis/i, profile: { perTxUsd: 0.01, fundUsd: 0.5, gasAsset: 'xDAI', slowExit: false, family: 'evm' } },
  { test: /tron/i, profile: { perTxUsd: 1.2, fundUsd: 1, gasAsset: 'TRX', slowExit: false, family: 'other' } },
  { test: /sui/i, profile: { perTxUsd: 0.01, fundUsd: 0.5, gasAsset: 'SUI', slowExit: false, family: 'other' } },
  { test: /aptos/i, profile: { perTxUsd: 0.01, fundUsd: 0.5, gasAsset: 'APT', slowExit: false, family: 'other' } },
  { test: /near/i, profile: { perTxUsd: 0.01, fundUsd: 0.5, gasAsset: 'NEAR', slowExit: false, family: 'other' } },
  { test: /hyperliquid/i, profile: { perTxUsd: 0.05, fundUsd: 1, gasAsset: 'HYPE', slowExit: false, family: 'other' } },
  { test: /fantom|sonic/i, profile: { perTxUsd: 0.01, fundUsd: 0.5, gasAsset: "the chain's native token", slowExit: false, family: 'evm' } },
  { test: /celo/i, profile: { perTxUsd: 0.01, fundUsd: 0.5, gasAsset: 'CELO', slowExit: false, family: 'evm' } },
  { test: /moonbeam|moonriver/i, profile: { perTxUsd: 0.05, fundUsd: 0.5, gasAsset: "the chain's native token", slowExit: false, family: 'evm' } },
];

/** The cost profile of one chain name, or the mid-range default for a chain the table does not name. */
export function chainProfileFor(chain: string): ChainProfile {
  for (const row of CHAIN_PROFILES) if (row.test.test(chain)) return row.profile;
  return { perTxUsd: 0.5, fundUsd: 2, gasAsset: "the chain's native token", slowExit: false, family: 'evm' };
}

/** A USD figure the way the plans state it: cents under $10, one decimal under $100, whole dollars above. */
function fmtUsd(n: number): string {
  if (n < 10) return `$${n.toFixed(2).replace(/\.?0+$/, '')}`;
  if (n < 100) return `$${Math.round(n * 10) / 10}`;
  return `$${Math.round(n)}`;
}

/** The weekly repeat action for a category, in words a farmer can follow. */
function weeklyFor(category: string | null): string {
  const c = (category ?? '').toLowerCase();
  if (c.includes('lend') || c.includes('cdp')) return 'repay and re-borrow a small amount, or top up the supply position';
  if (c.includes('dex')) return 'make two swaps through the main pool and rebalance the liquidity range';
  if (c.includes('bridge')) return 'bridge a small amount back or forth so both directions are on record';
  if (c.includes('staking') || c.includes('restak')) return 'claim any rewards and restake them so the balance keeps compounding';
  if (c.includes('derivative') || c.includes('perpetual')) return 'open and close one small hedged trade to keep volume on record';
  if (c.includes('yield') || c.includes('curator') || c.includes('allocator')) return 'harvest the vault yield and redeposit it into the same vault';
  return 'repeat the core deposit action with a small amount so the week counts as active';
}

/**
 * One category's farm action, costed: the action itself, the weekly
 * repeat, how many transactions each takes on the working chain, how
 * long each takes, the fees that are not per-transaction gas (a bridge's
 * percentage fee, an insurance premium, an exchange's trading fees) and
 * how the position closes. v4 costed every plan with one flat gas tier;
 * v5 counts transactions per action and prices them per chain.
 */
export interface ActionSpec {
  action: string;
  weekly: string;
  setupTxs: number;
  weeklyTxs: number;
  /** Step 2's minutes, beyond step 1's wallet or account setup. */
  setupMinutes: number;
  /** The weekly action's minutes, beyond the 5-minute Sunday check. */
  weeklyMinutes: number;
  extraSetupFeeUsd: number;
  extraWeeklyFeeUsd: number;
  exitNote: string | null;
}

const UNSTAKING_NOTE = 'Unstaking is not instant on most staking products - withdrawals queue for days - so start the exit before the window ends, not after.';
const SLOW_EXIT_NOTE = 'Withdrawing back to Ethereum through the canonical bridge waits out a fraud-proof window of about 7 days, so start the exit a week before the window ends.';

/** The costed farm action for a protocol, from its category, working chain and chain family. */
function actionSpecFor(p: SnapshotProtocol, capital: number, chain: string, bitcoinOnly: boolean, profile: ChainProfile): ActionSpec {
  const c = (p.category ?? '').toLowerCase();
  const n = p.name;
  // An EVM deposit is approve-then-deposit (two transactions); a Solana action is one signature.
  const depositTxs = profile.family === 'evm' ? 2 : 1;
  const spec = (partial: Partial<ActionSpec> & { action: string }): ActionSpec => ({
    weekly: weeklyFor(p.category),
    setupTxs: depositTxs,
    weeklyTxs: 1,
    setupMinutes: 15,
    weeklyMinutes: 10,
    extraSetupFeeUsd: 0,
    extraWeeklyFeeUsd: 0,
    exitNote: null,
    ...partial,
  });
  if (bitcoinOnly) {
    if (c.includes('bridge') || c.includes('canonical')) return spec({ action: `Send $${capital} of BTC from your Bitcoin wallet through ${n}'s deposit address and hold the bridged BTC it issues on the destination chain; the deposit is the activity the bridge records`, setupTxs: 1, weeklyTxs: 1, setupMinutes: 15, weeklyMinutes: 10 });
    if (c.includes('staking') || c.includes('restak')) return spec({ action: `Commit $${capital} of BTC from your Bitcoin wallet to ${n}'s staking product and leave the BTC in place for the full holding window`, setupTxs: 1, weeklyTxs: 0, setupMinutes: 15, weeklyMinutes: 0, weekly: 'check the staking position is still committed and screenshot the balance', exitNote: UNSTAKING_NOTE });
    return spec({ action: `Move $${capital} of BTC from your Bitcoin wallet into ${n} on Bitcoin and keep the position there, untouched, for the holding window`, setupTxs: 1, weeklyTxs: 1, setupMinutes: 15, weeklyMinutes: 10 });
  }
  if (c.includes('lend')) return spec({ action: `Supply $${capital} of USDC to ${n} on ${chain}, then borrow about 40% against it and supply the borrow back, so both sides of the market carry your activity`, setupTxs: 3, weeklyTxs: 2, setupMinutes: 20, weeklyMinutes: 10, exitNote: 'Closing takes two more transactions at the end: repay the borrow in full, then withdraw the supply.' });
  if (c.includes('cdp')) return spec({ action: `Deposit $${capital} of collateral into ${n} on ${chain} and mint a modest amount of its stablecoin against it, keeping the collateral ratio comfortably above liquidation`, setupTxs: 2, weeklyTxs: 1, setupMinutes: 15, weeklyMinutes: 5, exitNote: 'Closing takes two more transactions at the end: repay the minted stablecoin, then withdraw the collateral.' });
  if (c.includes('dex')) return spec({ action: `Add $${capital} of two-sided liquidity to ${n}'s highest-TVL pool on ${chain} and make two small swaps through the same pool in the first week`, setupTxs: 3, weeklyTxs: 2, setupMinutes: 20, weeklyMinutes: 15, exitNote: 'Removing the liquidity at the end is one more transaction, and the two assets will have drifted from the ratio you deposited - that drift is impermanent loss, the real cost of LP farming.' });
  if (c.includes('bridge')) return spec({ action: `Bridge $${capital} of USDC from ${chain} to the protocol's busiest destination chain through ${n}, then use the bridged funds in one app on the far side`, setupTxs: 2, weeklyTxs: 2, setupMinutes: 15, weeklyMinutes: 10, extraSetupFeeUsd: Math.max(1, Math.round(capital * 0.001)) });
  if (c.includes('canonical')) return spec({ action: `Bridge $${capital} of ETH or USDC to ${chain} through ${n}'s canonical bridge and hold the bridged asset in the receiving wallet`, setupTxs: 1, weeklyTxs: 1, setupMinutes: 10, weeklyMinutes: 5, exitNote: profile.slowExit ? SLOW_EXIT_NOTE : null });
  if (c.includes('liquid staking')) return spec({ action: `Stake $${capital} of the chain's native asset through ${n} on ${chain} and hold the liquid staking receipt token in the same wallet`, setupTxs: 1, weeklyTxs: 0, setupMinutes: 10, weeklyMinutes: 0, weekly: 'check the receipt token balance and its exchange rate against the native asset; the receipt accrues staking yield on its own', exitNote: UNSTAKING_NOTE });
  if (c.includes('restak')) return spec({ action: `Restake $${capital} of a liquid staking token through ${n} on ${chain} and keep the restaked position untouched while it accrues points`, setupTxs: 2, weeklyTxs: 1, setupMinutes: 15, weeklyMinutes: 5, exitNote: UNSTAKING_NOTE });
  if (c.includes('staking')) return spec({ action: `Stake $${capital} of the chain's staking asset through ${n} on ${chain} and leave the position delegated for the full holding window`, setupTxs: 1, weeklyTxs: 2, setupMinutes: 10, weeklyMinutes: 10, exitNote: UNSTAKING_NOTE });
  if (c.includes('derivative') || c.includes('perpetual')) return spec({ action: `Deposit $${capital} of USDC margin on ${n} (${chain}) and run one small hedged position a week, sized so liquidation is never close`, setupTxs: 2, weeklyTxs: 2, setupMinutes: 15, weeklyMinutes: 15, exitNote: 'Close every position before withdrawing the margin: an open position at a snapshot is activity, a liquidated one is a loss.' });
  if (c.includes('risk curator') || c.includes('curator') || c.includes('allocator')) return spec({ action: `Deposit $${capital} of USDC into a curated vault on ${n} (${chain}) and keep the vault shares; curated vaults are where allocator points usually accrue`, weeklyTxs: 1, setupMinutes: 15, weeklyMinutes: 5 });
  if (c.includes('yield aggregator')) return spec({ action: `Deposit $${capital} of USDC into ${n}'s main auto-compounding vault on ${chain} and keep the vault shares for the whole window`, weeklyTxs: 2, setupMinutes: 15, weeklyMinutes: 10 });
  if (c.includes('yield')) return spec({ action: `Deposit $${capital} of USDC into ${n}'s main yield vault on ${chain} and keep the position while the yield compounds`, weeklyTxs: 1, setupMinutes: 15, weeklyMinutes: 5 });
  if (c.includes('rwa')) return spec({ action: `Mint $${capital} of ${n}'s tokenised real-world-asset product on ${chain} after its onboarding checks, and hold the asset to term`, setupTxs: 1, weeklyTxs: 0, setupMinutes: 30, weeklyMinutes: 0, weekly: 'check the position and any distribution or redemption notices' });
  if (c.includes('cex')) return spec({ action: `Deposit $${capital} on ${n} and make a few spot trades a week on its main pairs; exchange points programmes reward steady volume`, setupTxs: 0, weeklyTxs: 0, setupMinutes: 10, weeklyMinutes: 10, extraWeeklyFeeUsd: 1, weekly: 'make two or three small spot trades on its main pairs' });
  if (c.includes('basis')) return spec({ action: `Open ${n}'s basis position with $${capital} of USDC on ${chain}: the protocol pairs the spot and perpetual legs, so fund it and let the pair run`, setupTxs: 2, weeklyTxs: 1, setupMinutes: 15, weeklyMinutes: 10 });
  if (c.includes('stable')) return spec({ action: `Mint or deposit $${capital} of the stable asset through ${n} on ${chain} and hold it in the farming wallet`, setupTxs: 2, weeklyTxs: 1, setupMinutes: 15, weeklyMinutes: 5 });
  if (c.includes('insurance')) return spec({ action: `Buy $${capital} of protocol cover from ${n} on ${chain} and keep the policy active for the holding window`, setupTxs: 1, weeklyTxs: 0, setupMinutes: 10, weeklyMinutes: 0, extraSetupFeeUsd: Math.max(2, Math.round(capital * 0.02)), weekly: 'check the policy is still active and note its expiry date' });
  if (c.includes('prediction')) return spec({ action: `Fund $${capital} on ${n} and hold one position in its most liquid market on ${chain}`, setupTxs: 1, weeklyTxs: 1, setupMinutes: 10, weeklyMinutes: 10 });
  if (c.includes('privacy')) return spec({ action: `Deposit $${capital} into ${n}'s shielded pool on ${chain} and make one shielded transfer, following the protocol's own compliance guidance`, setupTxs: 2, weeklyTxs: 1, setupMinutes: 15, weeklyMinutes: 10 });
  if (c.includes('index')) return spec({ action: `Buy $${capital} of ${n}'s main index product on ${chain} and hold the index token in the farming wallet`, weeklyTxs: 0, setupMinutes: 10, weeklyMinutes: 0, weekly: 'check the index token balance in the farming wallet' });
  return spec({ action: `Deposit $${capital} of USDC into ${n} on ${chain} through its main product page and keep the position open for the holding window` });
}

/** A farm plan with every figure computed: the single source farmSteps renders and farmSummary totals. */
export interface FarmPlan {
  chain: string;
  bitcoinOnly: boolean;
  second: string | null;
  isCex: boolean;
  capital: number;
  hold: number;
  weeks: number;
  profile: ChainProfile;
  action: ActionSpec;
  /** Step 1's minutes: 10 for a wallet, 30 for an exchange account with verification. */
  setupStepMinutes: number;
  /** Gas money to hold in the wallet: every planned transaction, plus two spare. */
  gasBudgetUsd: number;
  setupFeesUsd: number;
  weeklyFeesUsd: number;
  totalFeesUsd: number;
}

/**
 * The plan for one protocol, from its own record: its working chain's
 * cost profile, its category's transaction counts, its TVL tier's
 * capital, its age's holding window. Change any input and every figure
 * in the plan moves; no figure is typed per protocol.
 */
export function buildPlan(p: SnapshotProtocol, age: number | null): FarmPlan {
  const { chain, bitcoinOnly } = workingChain(p);
  const second = p.chains.find((c) => c !== chain && c !== 'Bitcoin') ?? null;
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const weeks = Math.ceil(hold / 7);
  const profile = chainProfileFor(chain);
  const action = actionSpecFor(p, capital, chain, bitcoinOnly, profile);
  const setupFeesUsd = action.setupTxs * profile.perTxUsd + action.extraSetupFeeUsd;
  const weeklyFeesUsd = action.weeklyTxs * profile.perTxUsd + action.extraWeeklyFeeUsd;
  const plannedTxs = action.setupTxs + action.weeklyTxs * weeks + 2;
  return {
    chain,
    bitcoinOnly,
    second,
    isCex: (p.category ?? '').toLowerCase().includes('cex'),
    capital,
    hold,
    weeks,
    profile,
    action,
    setupStepMinutes: (p.category ?? '').toLowerCase().includes('cex') ? 30 : 10,
    gasBudgetUsd: Math.max(2, Math.ceil(profile.perTxUsd * plannedTxs)),
    setupFeesUsd,
    weeklyFeesUsd,
    totalFeesUsd: profile.fundUsd + setupFeesUsd + weeklyFeesUsd * weeks,
  };
}

/**
 * A protocol's farm plan: five concrete steps rendered from buildPlan -
 * each step states its own cost, computed from the working chain's
 * per-transaction price and the action's transaction count, and its own
 * time. The plan says the protocol records no token yet; it never
 * claims the protocol has none.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): string[] {
  const plan = buildPlan(p, age);
  const { chain, bitcoinOnly, second, capital, hold, profile, action } = plan;
  const txWord = (count: number): string => `${count} transaction${count === 1 ? '' : 's'}`;
  const setup = bitcoinOnly
    ? `Set up a fresh Bitcoin wallet for ${p.name}, fund it with about $${capital + 25} of BTC, and keep the seed phrase offline; ${p.name} records no token yet, so this wallet is your eligibility record. Cost: about ${fmtUsd(profile.fundUsd)} of network fees to fund. Time: 10 minutes.`
    : plan.isCex
      ? `Open an account on ${p.name} and complete its verification (a passport or driving licence and a selfie; approval can take a day), then deposit about $${capital + 25}; ${p.name} records no token yet, so this account is your eligibility record. Cost: about ${fmtUsd(profile.fundUsd)} of deposit network fees. Time: 30 minutes, plus the verification wait.`
      : `Set up a fresh wallet for ${p.name} on ${chain}, fund it with $${capital + 25} of USDC plus about ${fmtUsd(plan.gasBudgetUsd)} of ${profile.gasAsset} for gas (about ${fmtUsd(profile.perTxUsd)} a transaction on ${chain}), and keep the seed phrase offline; ${p.name} records no token yet, so this wallet is your eligibility record. Cost: about ${fmtUsd(profile.fundUsd)} to bring the funds in. Time: 10 minutes.`;
  const core = action.setupTxs > 0
    ? `${action.action} - ${txWord(action.setupTxs)} on ${bitcoinOnly ? 'Bitcoin' : chain}. Cost: $${capital} of capital plus about ${fmtUsd(plan.setupFeesUsd)} of ${bitcoinOnly ? 'network fees' : 'fees'}. Time: about ${action.setupMinutes} minutes.`
    : `${action.action}. Cost: $${capital} of capital; the exchange charges on trades, not on deposits. Time: about ${action.setupMinutes} minutes.`;
  const weekly = plan.weeklyFeesUsd > 0
    ? `Return once a week and ${action.weekly}; steady weekly activity over ${hold} days counts for more than one large deposit. Cost: about ${fmtUsd(plan.weeklyFeesUsd)} a week${action.weeklyTxs > 0 ? ` (${txWord(action.weeklyTxs)} at about ${fmtUsd(profile.perTxUsd)})` : ' of trading fees'}. Time: ${action.weeklyMinutes} minutes a week.`
    : `Return once a week and ${action.weekly}; steady weekly activity over ${hold} days counts for more than one large deposit. Cost: nothing - the position accrues on its own. Time: ${action.weeklyMinutes} minutes a week.`;
  const holdStep = `Hold the position for at least ${hold} days without withdrawing below the starting amount, so the activity spans several weekly snapshots.${action.exitNote === null ? '' : ` ${action.exitNote}`} Cost: the $${capital} stays in the position. Time: ${hold} days.`;
  const check = `Every Sunday, check ${p.name}'s own points, rewards or governance page${second === null ? '' : ` (it also runs on ${second}; activity there counts from the same wallet)`} and screenshot your balance; claim only from a link the protocol itself publishes, and never pay a fee to claim. Cost: nothing to check. Time: 5 minutes a week.`;
  return [setup, core, weekly, holdStep, check].map((s) => (s.length > 600 ? `${s.slice(0, 596)}...` : s));
}

/**
 * The plan's totals, from the same buildPlan figures farmSteps states:
 * the capital stays in the position; the fees are the funding cost, the
 * setup transactions and extras, and the weekly transactions across
 * every week of the holding window (the Sunday check is free); the time
 * is step 1 plus the core action to set up, then the weekly action plus
 * the 5-minute check, every week of the window.
 */
export function farmSummary(p: SnapshotProtocol, age: number | null): FarmSummary {
  const plan = buildPlan(p, age);
  return {
    capital_usd: plan.capital,
    fees_usd: Math.max(1, Math.round(plan.totalFeesUsd)),
    setup_minutes: plan.setupStepMinutes + plan.action.setupMinutes,
    weekly_minutes: plan.action.weeklyMinutes + 5,
    hold_days: plan.hold,
  };
}

// ---------------------------------------------------------------- the board

/**
 * The ranked board and the unranked proxy list. Every protocol that
 * records no token is scored, sorted and tie-nudged exactly as v5 did;
 * the board is then the genuine rows of that order, re-ranked 1..N, and
 * the proxy rows are carried apart with rank 0, in the same order, their
 * values, reasons and farm plans untouched.
 */
export function buildBoard(snapshot: Snapshot): { board: BoardRow[]; proxies: BoardRow[]; peers: PeerStats } {
  const peers = peerStats(snapshot);
  const watch = new Set(snapshot.watchlist);
  const scored = snapshot.protocols
    .filter(recordsNoToken)
    .map((p) => ({ p, v: impliedValue(p, snapshot.as_of, peers) }));
  scored.sort((a, b) => b.v.implied - a.v.implied || b.p.tvl_usd - a.p.tvl_usd || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  // Strict, non-increasing values: a tie is nudged down $1 at a time so rank order is the value order.
  for (let i = 1; i < scored.length; i++) {
    if (scored[i]!.v.implied >= scored[i - 1]!.v.implied) scored[i]!.v.implied = Math.max(1, scored[i - 1]!.v.implied - 1);
  }
  const all = scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'records-no-token' as const,
    watchlist: watch.has(s.p.slug),
    age_days: s.v.age,
    implied_value_usd: s.v.implied,
    model: {
      category_ratio: s.v.ratio,
      ratio_source: s.v.source,
      category_peers: s.v.peers,
      ratio_p25: s.v.p25,
      ratio_p75: s.v.p75,
      momentum_multiplier: round4(s.v.momentum),
      maturity_multiplier: round4(s.v.maturity),
      breadth_multiplier: round4(s.v.breadth),
      plausibility_factor: s.v.plausibility_factor,
      plausibility_reason: s.v.plausibility_reason,
      // The tie-nudge above lowers the point estimate by $1 steps; the range is clamped to still bracket it.
      range_low_usd: Math.min(s.v.range_low, s.v.implied),
      range_high_usd: Math.max(s.v.range_high, s.v.implied),
    },
    farm_steps: farmSteps(s.p, s.v.age),
    farm_summary: farmSummary(s.p, s.v.age),
  }));
  const board: BoardRow[] = [];
  const proxies: BoardRow[] = [];
  for (const row of all) {
    if (row.model.plausibility_factor === 1) board.push({ ...row, rank: board.length + 1 });
    else proxies.push({ ...row, rank: 0 });
  }
  return { board, proxies, peers };
}

/** The live-token comparison set: the largest tokenized protocols by market cap, never ranked. */
export function liveRows(snapshot: Snapshot, limit = 24): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !recordsNoToken(p))
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, limit)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
      ratio: p.mcap_usd !== null && p.tvl_usd > 0 ? round4(p.mcap_usd / p.tvl_usd) : null,
    }));
}

const MODEL_SUMMARY =
  'Implied value = TVL x the median market-cap/TVL multiple of the protocol\'s own category among tokenized peers in this snapshot ' +
  '(categories with fewer than 3 tokenized peers use the global median multiple), adjusted by 7-day TVL momentum ' +
  '(x0.83-x1.35), by maturity - how long the protocol has run while recording no token (x0.75-x1.25) - and by ' +
  'chain breadth (+3% per extra chain, up to +21%). One more step keeps the board honest: a protocol whose value ' +
  'already trades by proxy - a bridge or staking product of another token, an exchange, a versioned re-release, or a ' +
  'wrapped, staked or exchange-branded product, the same classes the watchlist rule leaves out - is not a launch ' +
  'waiting to happen. Its implied value still carries a launch-plausibility factor of 0.04 as a reference, and its ' +
  'row says why - but it is not ranked: it is tracked in a separate, unranked section of the dashboard, so the ' +
  'ranking holds only protocols whose value does not yet trade anywhere. Every figure is computed ' +
  'from the snapshot at run time. A single number overstates how precisely a launch can be valued: ' +
  'the peer multiples behind a category median spread widely, so each row also carries the implied ' +
  'value at its peer set\'s 25th- and 75th-percentile multiple - the plausible range the detail view ' +
  'shows beside the point estimate, together with how many tokenized peers set the multiple and the ' +
  'spread of their multiples, so a multiple resting on three peers reads differently from one resting ' +
  'on thirty. The ranking still uses the median multiple alone.';

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot): { board: BoardRow[]; radar: RadarData } {
  const { board, proxies, peers } = buildBoard(snapshot);
  const live = liveRows(snapshot);
  const compact = (r: BoardRow): RadarRow => ({
    rank: r.rank,
    slug: r.slug,
    name: r.name,
    category: r.category,
    chains: r.chains,
    tvl_usd: r.tvl_usd,
    change_7d: r.change_7d,
    listed_at: r.listed_at,
    age_days: r.age_days,
    watchlist: r.watchlist,
    implied_value_usd: r.implied_value_usd,
    category_ratio: r.model.category_ratio,
    ratio_source: r.model.ratio_source,
    category_peers: r.model.category_peers,
    ratio_p25: r.model.ratio_p25,
    ratio_p75: r.model.ratio_p75,
    momentum_multiplier: r.model.momentum_multiplier,
    maturity_multiplier: r.model.maturity_multiplier,
    breadth_multiplier: r.model.breadth_multiplier,
    plausibility_factor: r.model.plausibility_factor,
    plausibility_reason: r.model.plausibility_reason,
    range_low_usd: r.model.range_low_usd,
    range_high_usd: r.model.range_high_usd,
    farm_steps: r.farm_steps,
    farm_summary: r.farm_summary,
  });
  const rows: RadarRow[] = board.map(compact);
  const proxy: RadarRow[] = proxies.map(compact);
  // The early radar: below the watchlist floor, ranked by 7-day momentum then TVL.
  const early = rows
    .filter((r) => r.tvl_usd < snapshot.floor_usd && r.change_7d !== null && r.change_7d > 0)
    .sort((a, b) => (b.change_7d ?? 0) - (a.change_7d ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, 8);
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model_version: MODEL_VERSION,
    model_summary: MODEL_SUMMARY,
    scanned: snapshot.protocols.length,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: board.filter((r) => r.tvl_usd < snapshot.floor_usd).length,
    above_floor_size: board.filter((r) => !r.watchlist && r.tvl_usd >= snapshot.floor_usd).length,
    live_size: live.length,
    proxy_size: proxies.length,
    total_implied_usd: board.reduce((n, r) => n + r.implied_value_usd, 0),
    total_tvl_usd: board.reduce((n, r) => n + r.tvl_usd, 0),
    peers,
    rows,
    early,
    live,
    proxy,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return { as_of: o.as_of, source: o.source, floor_usd: o.floor_usd, protocols, watchlist: o.watchlist as string[] };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, values, farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  if (board.length < 100 || board.length > 4000) return `the board holds ${board.length} rows, outside 100..4000`;
  const slugs = new Set(board.map((r) => r.slug));
  if (slugs.size !== board.length) return 'the board repeats a slug';
  const known = new Set(snapshot.protocols.map((p) => p.slug));
  for (const r of board) if (!known.has(r.slug)) return `the board invents the slug ${r.slug}`;
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slugs: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  const byRank = [...board].sort((a, b) => a.rank - b.rank);
  for (let i = 1; i < byRank.length; i++) if (byRank[i]!.implied_value_usd > byRank[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && byRank[0]!.implied_value_usd === byRank[byRank.length - 1]!.implied_value_usd) return 'every row shares one implied value';
  for (const r of board) {
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0 || r.implied_value_usd > 100_000_000_000_000) return `${r.slug} has implied value ${r.implied_value_usd}`;
    if (r.farm_steps.length < 3 || r.farm_steps.length > 12) return `${r.slug} has ${r.farm_steps.length} farm steps`;
    for (const s of r.farm_steps) {
      const t = s.trim();
      if (t.length < 20 || t.length > 600) return `${r.slug} has a farm step of ${t.length} characters`;
    }
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
