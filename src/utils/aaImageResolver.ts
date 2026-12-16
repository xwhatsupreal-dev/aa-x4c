import {
  isAllowedRobloxCdnUrl,
  isBlockedRobloxPlaceholderUrl,
  resolveRobloxAssetImageUrl,
} from './robloxAvatar.ts';

export type AaImageKind = 'stage' | 'unit' | 'item' | 'currency';

export interface AaImageQuery {
  kind: AaImageKind;
  name?: string;
  id?: string;
  world?: string;
  map?: string;
  assetId?: string;
  shiny?: boolean;
}

const WIKI_API = 'https://animeadventures.fandom.com/api.php';
const ALLOWED_WIKI_IMAGE_RE =
  /^https:\/\/static\.wikia\.nocookie\.net\/animeadventures\/images\//i;
const BAD_WIKI_FILENAME_RE =
  /(?:^|\/)(?:Unknown|Placeholder|Site-logo|Wiki-wordmark|Damage_type_|No_image)/i;
const SHINY_UNIT_FILE_RE = /(?:^|[^a-z0-9])shiny(?:[^a-z0-9]|$)/i;
const NON_UNIT_ASSET_RE =
  /(?:Unknown|Placeholder|Site[-_ ]logo|Wiki[-_ ]wordmark|Damage[-_ ]type|Trait[-_ ]|Star[-_ ]Fruit|SMILE[-_ ]Fruit|Cursed[-_ ]Orb|Curse[-_ ]Talisman|Soul[-_ ]Candy|Soul[-_ ]Partition|Ninja[-_ ]Scroll|SoulRestraint|Demon[-_ ]Extract|Unholy[-_ ]Pistols|Fate[-_ ]grail|Staff[-_ ]of[-_ ]Realms|Megumin[-_ ]staff|Dragon[-_ ]Fire|Magical[-_ ]Artifact|Ghoul[-_ ]Coffee|Scales[-_ ]of|Negation[-_ ]Box|Restraining[-_ ]Necklace|Marco[-_ ]belt|No[-_ ]image|\bGems\.png|\bGold\.png|\bTrophies\.png|\bPassive\.png)/i;

const imageResolveCache = new Map<string, { url: string | null; expiresAt: number }>();

export function isAllowedAaImageUrl(raw: string): boolean {
  if (ALLOWED_WIKI_IMAGE_RE.test(raw)) return true;
  if (isAllowedRobloxCdnUrl(raw) && !isBlockedRobloxPlaceholderUrl(raw)) return true;
  return false;
}

function cleanText(raw?: string, maxLen = 96): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function cleanUnitLookupName(raw: string): string {
  return raw
    .replace(/[✦★☆]/g, ' ')
    .replace(/\[(?:shiny)\]/gi, ' ')
    .replace(/\((?:shiny)\)/gi, ' ')
    .replace(/^shiny\s+/i, '')
    .replace(/\s+shiny$/i, '')
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function safeDecode(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function stripParens(name: string): string {
  return name.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
}

function titleCaseFromId(rawId: string): string {
  const base = rawId
    .replace(/_(evolved|evo|shiny|alt|v2|portal|raid|stage|unit|skin)$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  if (!base) return '';
  return base.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

function uniqueList(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

function normalizeMatchTokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/^file:/, '')
    .replace(/\.(png|jpg|jpeg|webp|gif)$/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 2 && w !== 'map' && w !== 'pose' && w !== 'icon');
}

async function fetchWikiJson(params: Record<string, string>): Promise<Record<string, unknown> | null> {
  try {
    const qs = new URLSearchParams({ action: 'query', format: 'json', ...params });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${WIKI_API}?${qs.toString()}`, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'AAVault/2.7',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function fetchWikiParse(pageTitle: string): Promise<Record<string, unknown> | null> {
  try {
    const qs = new URLSearchParams({
      action: 'parse',
      format: 'json',
      page: pageTitle,
      prop: 'text',
      redirects: '1',
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${WIKI_API}?${qs.toString()}`, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'AAVault/2.7',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function isGoodWikiImageUrl(url: unknown): url is string {
  return (
    typeof url === 'string' &&
    ALLOWED_WIKI_IMAGE_RE.test(url) &&
    !BAD_WIKI_FILENAME_RE.test(url) &&
    !/\.svg(?:\/|\?|$)/i.test(url)
  );
}

function isGoodUnitWikiCandidate(url: unknown, hint: string, allowShiny: boolean): url is string {
  if (!isGoodWikiImageUrl(url)) return false;
  if (/\.gif(?:\/|\?|$)/i.test(url)) return false;
  const combined = `${safeDecode(url)} ${safeDecode(hint)}`;
  if (NON_UNIT_ASSET_RE.test(combined)) return false;
  if (!allowShiny && SHINY_UNIT_FILE_RE.test(combined)) return false;
  return true;
}

async function queryWikiFiles(
  fileTitles: string[],
  width = 256,
  opts?: { allowShiny?: boolean; requireShiny?: boolean; rejectNonUnit?: boolean }
): Promise<string | null> {
  const titles = uniqueList(fileTitles).slice(0, 14);
  if (titles.length === 0) return null;

  const data = await fetchWikiJson({
    titles: titles.join('|'),
    prop: 'imageinfo',
    iiprop: 'url',
    iiurlwidth: String(width),
    redirects: '1',
  });

  const query = data?.query as
    | {
        pages?: Record<
          string,
          {
            title?: string;
            missing?: string;
            imageinfo?: Array<{ thumburl?: string; url?: string }>;
          }
        >;
      }
    | undefined;
  const pages = Object.values(query?.pages || {});
  const byTitle = new Map<string, string>();

  for (const p of pages) {
    if (!p || p.missing !== undefined) continue;
    const info = p.imageinfo?.[0];
    const url = info?.thumburl || info?.url;
    if (!p.title || !isGoodWikiImageUrl(url)) continue;
    const combined = `${safeDecode(url)} ${p.title}`;
    if (opts?.rejectNonUnit && NON_UNIT_ASSET_RE.test(combined)) continue;
    if (opts?.allowShiny === false && SHINY_UNIT_FILE_RE.test(combined)) continue;
    if (opts?.requireShiny && !SHINY_UNIT_FILE_RE.test(combined)) continue;
    byTitle.set(p.title.toLowerCase(), url);
  }

  for (const candidate of titles) {
    const hit = byTitle.get(candidate.toLowerCase());
    if (hit) return hit;
  }
  const first = byTitle.values().next().value;
  return first || null;
}

async function parseUnitInfoboxImage(pageTitle: string, wantShiny: boolean): Promise<string | null> {
  const data = await fetchWikiParse(pageTitle);
  const parseObj = data?.parse as { text?: Record<string, string> } | undefined;
  const html = parseObj?.text?.['*'] || '';
  if (!html) return null;

  const infoboxMatch = html.match(/<aside[^>]*class="[^"]*portable-infobox[^"]*"[\s\S]*?<\/aside>/i);
  const scopeHtml = infoboxMatch ? infoboxMatch[0] : html.slice(0, 12000);
  const candidates: Array<{ fileTitle?: string; url?: string; shiny: boolean }> = [];

  for (const m of scopeHtml.matchAll(
    /(?:data-image-name="([^"]+)"|alt="([^"]+)")[^>]{0,240}?(?:data-src|src)="(https:\/\/static\.wikia\.nocookie\.net\/animeadventures\/images\/[^"]+)"/gi
  )) {
    const label = m[1] || m[2] || '';
    const url = m[3];
    if (!isGoodUnitWikiCandidate(url, label, wantShiny)) continue;
    const isShiny = SHINY_UNIT_FILE_RE.test(`${safeDecode(url)} ${label}`);
    candidates.push({
      fileTitle: /\.(?:png|jpe?g|webp)$/i.test(label) ? `File:${label}` : undefined,
      url,
      shiny: isShiny,
    });
  }

  if (wantShiny) {
    const shinyPick = candidates.find((c) => c.shiny);
    if (shinyPick?.url) return shinyPick.url;
    return null;
  }

  const normalPick = candidates.find((c) => !c.shiny);
  return normalPick?.url || null;
}

async function resolveUnitFromWikiPages(pageTitles: string[], wantShiny: boolean): Promise<string | null> {
  const titles = uniqueList(pageTitles).slice(0, 6);
  if (titles.length === 0) return null;

  const data = await fetchWikiJson({
    titles: titles.join('|'),
    prop: 'pageimages|images',
    piprop: 'thumbnail|original',
    pithumbsize: '256',
    imlimit: '36',
    redirects: '1',
  });

  const query = data?.query as
    | {
        normalized?: Array<{ from?: string; to?: string }>;
        redirects?: Array<{ from?: string; to?: string }>;
        pages?: Record<
          string,
          {
            title?: string;
            missing?: string;
            thumbnail?: { source?: string };
            original?: { source?: string };
            images?: Array<{ title?: string }>;
          }
        >;
      }
    | undefined;

  const aliasToTarget = new Map<string, string>();
  for (const n of query?.normalized || []) {
    if (n.from && n.to) aliasToTarget.set(n.from.toLowerCase(), n.to.toLowerCase());
  }
  for (const r of query?.redirects || []) {
    if (r.from && r.to) aliasToTarget.set(r.from.toLowerCase(), r.to.toLowerCase());
  }

  const pageByTitle = new Map<
    string,
    {
      title?: string;
      missing?: string;
      thumbnail?: { source?: string };
      original?: { source?: string };
      images?: Array<{ title?: string }>;
    }
  >();
  for (const p of Object.values(query?.pages || {})) {
    if (p?.title && p.missing === undefined) {
      pageByTitle.set(p.title.toLowerCase(), p);
    }
  }

  const orderedPages: Array<typeof pageByTitle extends Map<string, infer V> ? V : never> = [];
  const seenTitles = new Set<string>();
  for (const cand of titles) {
    let key = cand.toLowerCase();
    for (let hop = 0; hop < 3; hop++) {
      const next = aliasToTarget.get(key);
      if (!next || next === key) break;
      key = next;
    }
    const page = pageByTitle.get(key);
    if (page?.title && !seenTitles.has(page.title.toLowerCase())) {
      seenTitles.add(page.title.toLowerCase());
      orderedPages.push(page);
    }
  }
  for (const p of pageByTitle.values()) {
    if (p.title && !seenTitles.has(p.title.toLowerCase())) {
      seenTitles.add(p.title.toLowerCase());
      orderedPages.push(p);
    }
  }

  for (const p of orderedPages) {
    const pageTitle = p.title || '';
    const pageTokens = normalizeMatchTokens(pageTitle);
    const piUrl = p.thumbnail?.source || p.original?.source;
    const piIsShiny = Boolean(piUrl && SHINY_UNIT_FILE_RE.test(safeDecode(piUrl)));

    if (!wantShiny) {
      if (piUrl && isGoodUnitWikiCandidate(piUrl, pageTitle, false)) {
        return piUrl;
      }
      const rawImgs = (p.images || [])
        .map((im) => im.title || '')
        .filter((t) => t && !NON_UNIT_ASSET_RE.test(t) && !SHINY_UNIT_FILE_RE.test(t));

      if (rawImgs.length > 0) {
        const ranked = rawImgs
          .map((fileTitle) => {
            const ftTokens = normalizeMatchTokens(fileTitle);
            const overlap = pageTokens.filter((tk) => ftTokens.includes(tk)).length;
            const poseBonus = /\(pose\)/i.test(fileTitle) ? 0.5 : 0;
            const extBonus = /\.png$/i.test(fileTitle) ? 0.5 : 0;
            return { fileTitle, score: overlap * 10 + poseBonus + extBonus };
          })
          .sort((a, b) => b.score - a.score);

        // Only query top files that have some overlap or if piUrl was rejected due to being shiny
        const strongMatches = ranked.filter((r) => r.score >= 10 || piIsShiny).map((r) => r.fileTitle);
        if (strongMatches.length > 0) {
          const hit = await queryWikiFiles(strongMatches.slice(0, 6), 256, {
            allowShiny: false,
            rejectNonUnit: true,
          });
          if (hit) return hit;
        }
      }

      if (pageTitle) {
        const infoboxHit = await parseUnitInfoboxImage(pageTitle, false);
        if (infoboxHit) return infoboxHit;
      }
    } else {
      const shinyFiles = (p.images || [])
        .map((im) => im.title || '')
        .filter((t) => t && !NON_UNIT_ASSET_RE.test(t) && SHINY_UNIT_FILE_RE.test(t));

      if (shinyFiles.length > 0) {
        const ranked = shinyFiles
          .map((fileTitle) => {
            const ftTokens = normalizeMatchTokens(fileTitle);
            const overlap = pageTokens.filter((tk) => ftTokens.includes(tk)).length;
            return { fileTitle, score: overlap };
          })
          .sort((a, b) => b.score - a.score)
          .map((r) => r.fileTitle);
        const hit = await queryWikiFiles(ranked.slice(0, 6), 256, {
          allowShiny: true,
          requireShiny: true,
          rejectNonUnit: true,
        });
        if (hit) return hit;
      }

      if (piUrl && piIsShiny && isGoodUnitWikiCandidate(piUrl, pageTitle, true)) {
        return piUrl;
      }
    }
  }

  return null;
}

async function searchWikiUnitPageTitle(searchText: string): Promise<string | null> {
  const targetTokens = normalizeMatchTokens(searchText);
  if (targetTokens.length === 0) return null;

  const data = await fetchWikiJson({
    list: 'search',
    srsearch: searchText,
    srnamespace: '0',
    srlimit: '4',
  });
  const search = (data?.query as { search?: Array<{ title?: string }> } | undefined)?.search || [];
  for (const item of search) {
    if (!item.title) continue;
    const titleTokens = normalizeMatchTokens(item.title);
    const matched = targetTokens.filter((t) => titleTokens.includes(t)).length;
    if (matched >= targetTokens.length || (targetTokens.length >= 2 && matched >= targetTokens.length - 1)) {
      return item.title;
    }
  }
  return null;
}

async function searchWikiFileStrict(
  searchText: string,
  width = 256,
  opts?: { allowShiny?: boolean; requireShiny?: boolean; rejectNonUnit?: boolean }
): Promise<string | null> {
  const targetTokens = normalizeMatchTokens(searchText);
  if (targetTokens.length === 0) return null;

  const data = await fetchWikiJson({
    generator: 'search',
    gsrsearch: searchText,
    gsrnamespace: '6',
    gsrlimit: '6',
    prop: 'imageinfo',
    iiprop: 'url',
    iiurlwidth: String(width),
  });

  const query = data?.query as
    | {
        pages?: Record<
          string,
          {
            index?: number;
            title?: string;
            imageinfo?: Array<{ thumburl?: string; url?: string }>;
          }
        >;
      }
    | undefined;

  const pages = Object.values(query?.pages || {}).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99)
  );

  for (const p of pages) {
    const url = p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url;
    if (!p.title || !isGoodWikiImageUrl(url)) continue;
    if (/\.gif(?:\/|\?|$)/i.test(url)) continue;
    const combined = `${safeDecode(url)} ${p.title}`;
    if (opts?.rejectNonUnit && NON_UNIT_ASSET_RE.test(combined)) continue;
    if (opts?.allowShiny === false && SHINY_UNIT_FILE_RE.test(combined)) continue;
    if (opts?.requireShiny && !SHINY_UNIT_FILE_RE.test(combined)) continue;
    const fileTokens = normalizeMatchTokens(p.title);
    const matched = targetTokens.filter((t) => fileTokens.includes(t)).length;
    if (matched >= targetTokens.length || (targetTokens.length >= 2 && matched >= targetTokens.length - 1)) {
      return url;
    }
  }
  return null;
}

const CURRENCY_FILE_MAP: Record<string, string[]> = {
  gold: ['File:Gold.png'],
  gems: ['File:Gems.png'],
  gem: ['File:Gems.png'],
  first_clear_gems: ['File:Gems.png'],
  summer_pearls: ['File:Summer Pearls.png', 'File:Summer Pearl.png', 'File:Pearls.png', 'File:Pearl.png'],
  summerpearls: ['File:Summer Pearls.png', 'File:Summer Pearl.png', 'File:Pearls.png', 'File:Pearl.png'],
  'summer pearls': ['File:Summer Pearls.png', 'File:Summer Pearl.png', 'File:Pearls.png', 'File:Pearl.png'],
  pearls: ['File:Summer Pearls.png', 'File:Pearls.png', 'File:Pearl.png'],
  halloween_candies: ['File:Halloween Candies.png', 'File:Halloween Candy.png', 'File:Candies.png', 'File:Candy.png'],
  halloweencandies: ['File:Halloween Candies.png', 'File:Halloween Candy.png', 'File:Candies.png', 'File:Candy.png'],
  'halloween candies': ['File:Halloween Candies.png', 'File:Halloween Candy.png', 'File:Candies.png', 'File:Candy.png'],
  halloween_candy: ['File:Halloween Candies.png', 'File:Halloween Candy.png', 'File:Candies.png', 'File:Candy.png'],
  halloween_tokens: ['File:Halloween Candies.png', 'File:Halloween Candy.png', 'File:Candies.png', 'File:Candy.png'],
  candies: ['File:Candies.png', 'File:Halloween Candies.png', 'File:Candy.png'],
  candy: ['File:Candies.png', 'File:Candy.png', 'File:Halloween Candies.png'],
  trophies: ['File:Trophies.png'],
  trophy: ['File:Trophies.png'],
  trait_tokens: ['File:Reroll Token.png', 'File:TraitsReroll.png'],
  trait_reroll: ['File:Reroll Token.png', 'File:TraitsReroll.png'],
  trait_reroll_tokens: ['File:Reroll Token.png', 'File:TraitsReroll.png'],
  reroll_token: ['File:Reroll Token.png', 'File:TraitsReroll.png'],
  'reroll token': ['File:Reroll Token.png', 'File:TraitsReroll.png'],
  'trait reroll': ['File:Reroll Token.png', 'File:TraitsReroll.png'],
  star_remnant: ['File:StarRemnant.png', 'File:Star Remnant.png'],
  star_remnant_limited: ['File:StarRemnant.png', 'File:Star Remnant.png'],
  'star remnant': ['File:StarRemnant.png', 'File:Star Remnant.png'],
  broken_star: ['File:Broken Star.png', 'File:StarRemnant.png', 'File:Star Remnant.png'],
  broken_star_limited: ['File:Broken Star.png', 'File:StarRemnant.png', 'File:Star Remnant.png'],
  curse_tokens: ['File:Cursed Finger.png', 'File:Cursed Womb.png'],
  curse_reroll_tokens: ['File:Cursed Finger.png', 'File:Cursed Womb.png'],
  'curse reroll': ['File:Cursed Finger.png', 'File:Cursed Womb.png'],
  'cursed token': ['File:Cursed Finger.png', 'File:Cursed Womb.png'],
  sukuna_finger: ['File:Cursed Finger.png', 'File:Cursed Womb.png'],
  sukuna_finger_permanent: ['File:Cursed Finger.png', 'File:Cursed Womb.png'],
  stat_cube: ['File:Stat Cube.png'],
  reroll_stat_all: ['File:Stat Cube.png'],
  'stat cube': ['File:Stat Cube.png'],
  perfect_stat_cube: ['File:Perfect Stat Cube.png', 'File:PerfectStatCube.png'],
  reroll_stat_specific: ['File:Perfect Stat Cube.png', 'File:PerfectStatCube.png'],
  'perfect stat cube': ['File:Perfect Stat Cube.png', 'File:PerfectStatCube.png'],
  rebirth_tokens: ['File:Rebirth Token.png'],
  resource: ['File:Summer Pearls.png', 'File:Pearls.png', 'File:Holiday Stars.png', 'File:Candies.png'],
};

export async function resolveAaImageUrl(query: AaImageQuery): Promise<string | null> {
  const kind: AaImageKind =
    query.kind === 'stage' ||
    query.kind === 'unit' ||
    query.kind === 'currency' ||
    query.kind === 'item'
      ? query.kind
      : 'item';
  const name = cleanText(query.name);
  const id = cleanText(query.id);
  const world = cleanText(query.world);
  const map = cleanText(query.map);
  const assetId = cleanText(query.assetId, 24);
  const wantShiny = Boolean(query.shiny) || /\bshiny\b/i.test(name);

  const cacheKey = `${kind}|${name.toLowerCase()}|${id.toLowerCase()}|${world.toLowerCase()}|${map.toLowerCase()}|${assetId}|${wantShiny ? '1' : '0'}`;
  const cached = imageResolveCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  let resolved: string | null = null;

  // 1) Try genuine public Roblox asset thumbnail first if an assetId was provided
  if (assetId && /^\d{4,15}$/.test(assetId)) {
    resolved = await resolveRobloxAssetImageUrl(assetId);
  }

  // 2) Resolve official HD Anime Adventures Wiki artwork by kind + name + id
  if (!resolved) {
    const cleanName = kind === 'unit' ? cleanUnitLookupName(name) : name;
    const baseName = stripParens(cleanName);
    const idTitle = titleCaseFromId(id);

    if (kind === 'currency') {
      const lowerId = id.toLowerCase();
      const lowerName = name.toLowerCase();
      const preset =
        CURRENCY_FILE_MAP[lowerId] ||
        CURRENCY_FILE_MAP[lowerName] ||
        (lowerName.includes('pearl') || lowerId.includes('pearl')
          ? ['File:Summer Pearls.png', 'File:Summer Pearl.png', 'File:Pearls.png', 'File:Pearl.png']
          : lowerName.includes('halloween') || lowerId.includes('halloween') || lowerName.includes('cand') || lowerId.includes('cand')
            ? ['File:Halloween Candies.png', 'File:Halloween Candy.png', 'File:Candies.png', 'File:Candy.png']
          : lowerName.includes('gem')
            ? ['File:Gems.png']
            : lowerName.includes('gold')
              ? ['File:Gold.png']
              : lowerName.includes('trophy')
                ? ['File:Trophies.png']
                : lowerName.includes('curse') || lowerId.includes('curse') || lowerId.includes('sukuna_finger')
                  ? ['File:Cursed Finger.png', 'File:Cursed Womb.png']
                  : lowerName.includes('remnant') || lowerId.includes('remnant') || lowerName.includes('broken star') || lowerId.includes('broken_star')
                    ? ['File:StarRemnant.png', 'File:Star Remnant.png']
                    : lowerName.includes('perfect') && lowerName.includes('cube')
                      ? ['File:Perfect Stat Cube.png', 'File:PerfectStatCube.png']
                      : lowerName.includes('stat cube') || lowerId.includes('reroll_stat_all')
                        ? ['File:Stat Cube.png']
                        : lowerName.includes('trait') || lowerName.includes('reroll') || lowerId.includes('trait_reroll')
                          ? ['File:Reroll Token.png', 'File:TraitsReroll.png']
                          : []);
      const candidates = uniqueList([
        ...preset,
        ...(name ? [`File:${name}.png`] : []),
        ...(baseName ? [`File:${baseName}.png`] : []),
      ]);
      resolved = await queryWikiFiles(candidates, 160);
    } else if (kind === 'stage') {
      const STAGE_WIKI_ALIAS_MAP: Array<[RegExp, string[]]> = [
        [/shibuya/i, ['File:Shibuya Incident UOThumbnail.png']],
        [/night[\s_-]*market/i, ['File:Night Market Thumbnail.png']],
        [/infinity[\s_-]*castle/i, ['File:Infinity Castle.png']],
        [/namak|namek/i, ['File:Map - Planet Namak.png']],
        [/marine/i, ["File:Map - Marine's Ford.png"]],
        [/clover/i, ['File:Map - Clover Kingdom.png']],
        [/sand[\s_-]*village|hidden[\s_-]*sand/i, ['File:Map - Hidden Sand Village.png']],
        [/hollow[\s_-]*invasion/i, ['File:Map - Hollow Invasion.png']],
        [/hollow|hueco/i, ['File:Map - Hollow World.png', 'File:Map - Hollow Invasion.png']],
        [/hero[\s_-]*city|midnight/i, ['File:Map - Hero City.png']],
        [/ghoul/i, ['File:Map - Ghoul City.png']],
        [/snowy/i, ['File:Map - Snowy Town.png']],
        [/undead|tomb/i, ['File:Map - Undead Tomb.png']],
        [/ant[\s_-]*kingdom/i, ['File:Map - Ant Kingdom.png']],
        [/alien|spaceship/i, ['File:Map - Alien Spaceship.png']],
        [/puppet|dressrosa/i, ['File:Map - Puppet Island.png']],
        [/virtual|dungeon|sao|aincrad/i, ['File:Map - Virtual Dungeon.png']],
        [/windhym/i, ['File:Map - Windhym.png']],
        [/fabled/i, ['File:Map - Fabled Kingdom.png']],
        [/cursed[\s_-]*academy|jujutsu/i, ['File:Map - Cursed Academy.png']],
        [/cape[\s_-]*canaveral|jojo/i, ['File:Map - Cape Canaveral.png']],
        [/magic[\s_-]*town/i, ['File:Map - Magic Town.png']],
        [/shinganshinu|aot|titan/i, ['File:Map - Shinganshinu District.png']],
      ];
      const mapTitle = titleCaseFromId(map);
      const stageNames = uniqueList([name, baseName, world, mapTitle]).filter(
        (s) => s.toLowerCase() !== 'lobby' && s !== 'ล็อบบี้'
      );
      const combinedStage = [name, id, world, map].filter(Boolean).join(' ');
      const aliasFiles: string[] = [];
      for (const [re, files] of STAGE_WIKI_ALIAS_MAP) {
        if (re.test(combinedStage)) aliasFiles.push(...files);
      }
      const fileCandidates = uniqueList([
        ...aliasFiles,
        ...stageNames.flatMap((s) => [
          `File:Map - ${s}.png`,
          `File:${s} UOThumbnail.png`,
          `File:${s} Thumbnail.png`,
          `File:${s}.png`,
        ]),
      ]);
      resolved = await queryWikiFiles(fileCandidates, 320);
      if (!resolved && stageNames.length > 0) {
        resolved = await searchWikiFileStrict(`Map ${stageNames[0]}`, 320);
      }
    } else if (kind === 'unit') {
      const exactNames = uniqueList([cleanName]);
      const fallbackNames = uniqueList([baseName, idTitle]).filter(
        (s) => !exactNames.some((e) => e.toLowerCase() === s.toLowerCase())
      );

      const buildNormalFiles = (list: string[]) =>
        uniqueList(
          list.flatMap((s) => [
            `File:${s}.png`,
            `File:${s} (Normal).png`,
            `File:${s} (Pose).png`,
            `File:${s} (Base).png`,
            `File:${s}.webp`,
          ])
        );
      const buildShinyFiles = (list: string[]) =>
        uniqueList(
          list.flatMap((s) => [
            `File:${s} Shiny.png`,
            `File:${s} (Shiny).png`,
            `File:${s} Shiny (Pose).png`,
            `File:${s} (Shiny) (Pose).png`,
            `File:${s} (Pose) Shiny.png`,
            `File:Shiny ${s}.png`,
            `File:${s} Shiny.webp`,
          ])
        );

      if (wantShiny) {
        // S1: Exact shiny unit files -> Wiki page shiny image -> fallback shiny files
        resolved = await queryWikiFiles(buildShinyFiles(exactNames), 256, {
          allowShiny: true,
          requireShiny: true,
          rejectNonUnit: true,
        });
        if (!resolved && exactNames.length > 0) {
          resolved = await resolveUnitFromWikiPages(exactNames, true);
        }
        if (!resolved && fallbackNames.length > 0) {
          resolved = await queryWikiFiles(buildShinyFiles(fallbackNames), 256, {
            allowShiny: true,
            requireShiny: true,
            rejectNonUnit: true,
          });
        }
      }

      // N1: Direct normal unit file match FIRST (avoids Wiki pageimages picking Shiny tabs!)
      if (!resolved && exactNames.length > 0) {
        resolved = await queryWikiFiles(buildNormalFiles(exactNames), 256, {
          allowShiny: false,
          rejectNonUnit: true,
        });
      }
      // N2: Wiki page (pageimages if non-shiny -> non-shiny page images -> infobox portrait)
      if (!resolved && exactNames.length > 0) {
        resolved = await resolveUnitFromWikiPages(exactNames, false);
      }
      // N3: Fallback base name (without evo parens) & unit ID title — strict non-shiny
      if (!resolved && fallbackNames.length > 0) {
        resolved = await queryWikiFiles(buildNormalFiles(fallbackNames), 256, {
          allowShiny: false,
          rejectNonUnit: true,
        });
        if (!resolved) {
          resolved = await resolveUnitFromWikiPages(fallbackNames, false);
        }
      }
      // N4: Strict Wiki file search + Wiki page title search fallback
      if (!resolved) {
        for (const cand of uniqueList([...exactNames, ...fallbackNames])) {
          resolved = await searchWikiFileStrict(cand, 256, {
            allowShiny: false,
            rejectNonUnit: true,
          });
          if (resolved) break;
        }
      }
      if (!resolved && cleanName) {
        const pageTitle = await searchWikiUnitPageTitle(cleanName);
        if (pageTitle) {
          resolved = await resolveUnitFromWikiPages([pageTitle], wantShiny);
          if (!resolved && wantShiny) {
            resolved = await resolveUnitFromWikiPages([pageTitle], false);
          }
        }
      }
    } else {
      // item
      const combinedItem = `${id} ${name}`.toLowerCase();
      const ITEM_WIKI_ALIAS_MAP: Array<[RegExp, string[]]> = [
        [/sukuna[\s_-]*finger|cursed[\s_-]*token|curse[\s_-]*reroll/i, ['File:Cursed Finger.png', 'File:Cursed Womb.png']],
        [/reroll[\s_-]*stat[\s_-]*specific|perfect[\s_-]*stat[\s_-]*cube/i, ['File:Perfect Stat Cube.png', 'File:PerfectStatCube.png']],
        [/reroll[\s_-]*stat[\s_-]*all|stat[\s_-]*cube/i, ['File:Stat Cube.png']],
        [/star[\s_-]*remnant/i, ['File:StarRemnant.png', 'File:Star Remnant.png']],
        [/broken[\s_-]*star/i, ['File:Broken Star.png', 'File:StarRemnant.png', 'File:Star Remnant.png']],
        [/trait[\s_-]*reroll|reroll[\s_-]*token/i, ['File:Reroll Token.png', 'File:TraitsReroll.png']],
      ];
      const aliasFiles: string[] = [];
      for (const [re, files] of ITEM_WIKI_ALIAS_MAP) {
        if (re.test(combinedItem)) aliasFiles.push(...files);
      }
      const itemNames = uniqueList([name, baseName, idTitle]);
      const fileCandidates = uniqueList([
        ...aliasFiles,
        ...itemNames.flatMap((s) => [`File:${s}.png`, `File:${s}.webp`]),
      ]);
      resolved = await queryWikiFiles(fileCandidates, 220);
      if (!resolved && name) {
        resolved = await searchWikiFileStrict(name, 220);
      }
      if (!resolved && baseName && baseName !== name) {
        resolved = await searchWikiFileStrict(baseName, 220);
      }
    }
  }

  const finalUrl = resolved && isAllowedAaImageUrl(resolved) ? resolved : null;
  imageResolveCache.set(cacheKey, {
    url: finalUrl,
    expiresAt: Date.now() + (finalUrl ? 24 * 3600_000 : 30 * 60_000),
  });
  return finalUrl;
}
