import { validPrivatePhoto, type PrivatePhoto } from './privatePhoto';

export const PERSONAL_STICKER_EDGE = 448;
export const MAX_PERSONAL_STICKERS = 40;
export function personalStickerScope(user: string, pair: string): string | undefined {
  return /^[\w-]{1,128}$/.test(user) && /^[A-F0-9]{12}$/.test(pair) ? user.length + '-' + user + '-' + pair : undefined;
}
export function personalStickerPhoto(photo: PrivatePhoto): boolean {
  return photo.width === photo.height && photo.width <= PERSONAL_STICKER_EDGE && validPrivatePhoto(photo);
}

export const personalStickerCategories = [
  ['uncategorized','Kategorisiz','Uncategorized','Ohne Kategorie'],
  ['fun','Komik','Funny','Lustig'],
  ['affection','Sevgi','Love','Liebe'],
  ['sad','Üzgün','Sad','Traurig'],
  ['reaction','Tepkiler','Reactions','Reaktionen'],
  ['daily','Günlük','Everyday','Alltag'],
] as const;
export type CustomStickerCategoryId = `custom-${string}`;
export type CustomStickerCategory = Readonly<{id:CustomStickerCategoryId; name:string}>;
export type PersonalStickerCategory = typeof personalStickerCategories[number][0] | CustomStickerCategoryId;
export const MAX_PERSONAL_CATEGORIES = 20;
export const MAX_PERSONAL_CATEGORY_LABEL = 32;
const customId = /^custom-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const reservedLabels = ['Tümü','All','Alle','Son kullanılanlar','Recent','Zuletzt verwendet',
  ...personalStickerCategories.flatMap(it=>it.slice(1))];
const foldCategory = (value:string)=>value.toLocaleLowerCase('tr').replaceAll('ı','i');
export function cleanCustomStickerCategoryName(value:unknown) {
  if (typeof value !== 'string' || value.length > 100 || /[\p{Cc}\p{Cf}]/u.test(value)) return undefined;
  const cleaned = value.normalize('NFC').trim().replace(/ +/g,' ');
  return cleaned && Array.from(cleaned).length <= MAX_PERSONAL_CATEGORY_LABEL ? cleaned : undefined;
}
export function checkedCustomStickerCategory(id:string, name:unknown, existing:readonly CustomStickerCategory[]):CustomStickerCategory|undefined {
  const label = cleanCustomStickerCategoryName(name);
  return label && customId.test(id) && !existing.some(x=>x.id===id || foldCategory(x.name)===foldCategory(label))
    && !reservedLabels.some(x=>foldCategory(x)===foldCategory(label)) && existing.length<MAX_PERSONAL_CATEGORIES
    ? {id:id as CustomStickerCategoryId,name:label} : undefined;
}
export type PersonalStickerFilter = PersonalStickerCategory | 'all' | 'recent';
export type PersonalStickerMeta = { category: PersonalStickerCategory; sentAt?: number };
export type PersonalStickerMetadata = Record<string,PersonalStickerMeta>;
export const personalStickerFileName = /^\d{13}-[a-f0-9-]{36}\.jpg$/;
const categoryIds = new Set<string>(personalStickerCategories.map(([id]) => id));

export function personalStickerMetadataKey(scope:string) {
  const match = /^(\d{1,3})-([\w-]{1,128})-([A-F0-9]{12})$/.exec(scope);
  if (!match || String(match[2].length) !== match[1] || personalStickerScope(match[2],match[3]) !== scope)
    throw new Error('Invalid personal sticker scope');
  return 'bizbize.personal-sticker-meta.v1.' + scope;
}

export function decodePersonalStickerCatalog(raw:string|null): {stickers:PersonalStickerMetadata; categories:CustomStickerCategory[]} {
  const categories:CustomStickerCategory[]=[];
  const stickers=decodePersonalStickerMetadata(raw,categories);
  return {stickers,categories};
}

export function decodePersonalStickerMetadata(raw: string | null, decodedCategories:CustomStickerCategory[] = []): PersonalStickerMetadata {
  const metadata: PersonalStickerMetadata = {};
  if (!raw || raw.length > 16000) return metadata;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value) || !('version' in value)
      || value.version !== 1 || !('stickers' in value) || !value.stickers
      || typeof value.stickers !== 'object' || Array.isArray(value.stickers)) return metadata;
    if ('categories' in value && Array.isArray(value.categories)) {
      for(const entry of value.categories.slice(0,MAX_PERSONAL_CATEGORIES)) {
        if (!entry || typeof entry !== 'object' || typeof entry.id !== 'string') continue;
        const category = checkedCustomStickerCategory(entry.id,entry.name,decodedCategories);
        if (category) decodedCategories.push(category);
      }
    }
    const known = new Set([...categoryIds,...decodedCategories.map(category=>category.id)]);
    for (const [name,entry] of Object.entries(value.stickers).slice(0,MAX_PERSONAL_STICKERS)) {
      if (!personalStickerFileName.test(name) || !entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      const cat = typeof entry.category === 'string' && known.has(entry.category) ? entry.category as PersonalStickerCategory : 'uncategorized';
      const sent = typeof entry.sentAt === 'number' && Number.isSafeInteger(entry.sentAt) && entry.sentAt > 0 && entry.sentAt <= Date.now()+86400000
        ? entry.sentAt as number : undefined;
      metadata[name] = { category:cat, ...(sent ? {sentAt:sent} : {}) };
    }
  } catch { /* Older uncategorized files remain visible below. */ }
  return metadata;
}

export function encodePersonalStickerMetadata(metadata: PersonalStickerMetadata, fileNames: readonly string[], categories:readonly CustomStickerCategory[] = []): string {
  const existing = [...new Set(fileNames)].filter(n => personalStickerFileName.test(n)).slice(0,MAX_PERSONAL_STICKERS);
  return JSON.stringify({version:1,categories,stickers:Object.fromEntries(existing.flatMap(n => metadata[n] ? [[n,metadata[n]]] : []))});
}

export const personalStickerCategoryFor = (name:string, metadata:PersonalStickerMetadata):PersonalStickerCategory =>
  metadata[name]?.category ?? 'uncategorized';

export function personalStickerSelection<T extends {name:string}>(files: readonly T[], metadata:PersonalStickerMetadata, filter:PersonalStickerFilter): T[] {
  if (filter === 'all') return [...files];
  if (filter === 'recent') return files.filter(f=>Boolean(metadata[f.name]?.sentAt))
    .sort((a,b)=>(metadata[b.name].sentAt! - metadata[a.name].sentAt!) || b.name.localeCompare(a.name)).slice(0,12);
  return files.filter(f=>personalStickerCategoryFor(f.name,metadata) === filter);
}
