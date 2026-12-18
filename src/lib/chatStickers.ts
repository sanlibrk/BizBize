import { stickerShelf, stickerShelfOrder } from './stickerShelves';
import { illustratedStickerData } from './illustratedStickerData';

/** Immutable part of the built-in pack's wire format. Never reassign or delete a published ID. */
export const stickerMoods = [
  ['laugh','Kahkaha','Laughing','Lacht'],
  ['love','Seni seviyorum','I love you','Ich liebe dich'],
  ['eye-roll','Göz devirme','Eye roll','Augenrollen'],
  ['pout','Trip attım','I’m sulking','Ich schmolle'],
  ['miss','Özledim','Miss you','Vermisse dich'],
  ['shock','Şaşırdım','Surprised','Überrascht'],
  ['sleep','İyi geceler','Good night','Gute Nacht'],
  ['party','Kutlama','Celebration','Feier'],
  ['peek','Bakıyorum','Peeking','Ich schaue nach'],
  ['wink','Göz kırpma','Wink','Zwinkern'],
  ['okay','Tamamdır','Okay','Alles klar'],
  ['cry','Ağlıyorum','Crying','Ich weine'],
  ['smile','Gülümsüyorum','Smiling','Lächle'],
  ['rofl','Gülmekten öldüm','Rolling with laughter','Kugle mich vor Lachen'],
  ['tease','Dalga geçiyorum','Teasing','Necke dich'],
  ['sad','Üzüldüm','I feel sad','Bin traurig'],
  ['happy','Çok mutluyum','So happy','Bin sehr glücklich'],
  ['angry','Sinirlendim','Angry','Wütend'],
  ['embarrassed','Utandım','Embarrassed','Verlegen'],
  ['proud','Gurur duydum','Proud of you','Bin stolz auf dich'],
  ['relieved','İçim rahatladı','Relieved','Erleichtert'],
  ['thankful','Teşekkür ederim','Thank you','Danke'],
  ['sorry','Özür dilerim','Sorry','Tut mir leid'],
  ['confused','Kafam karıştı','Confused','Verwirrt'],
  ['nervous','Heyecanlandım','Nervous','Nervös'],
  ['hungry','Acıktım','Hungry','Hungrig'],
  ['bored','Sıkıldım','Bored','Gelangweilt'],
  ['celebrate','Başardık','We did it','Geschafft'],
  ['good-morning','Günaydın','Good morning','Guten Morgen'],
  ['clap','Alkışlıyorum','Applause','Applaus'],
  ['thinking','Düşünüyorum','Thinking','Ich denke nach'],
] as const;
export type StickerMood = typeof stickerMoods[number][0] | 'hug' | 'high-five' | 'peace';
export type StickerCharacter = 'rex' | 'teddy' | 'duo';
export type ChatSticker = Readonly<{
  id: string; character: StickerCharacter; mood: StickerMood; category?: StickerCategory; section?: string; written?: true; labels: readonly [string,string,string];
}>;
const legacyStickerData: readonly ChatSticker[] = [
  ...(['rex','teddy'] as const).flatMap(character => stickerMoods.map(([mood,...labels]) =>
    ({ id: character + '-' + mood, character, mood, labels }))),
  { id:'duo-hug', character:'duo', mood:'hug', labels:['Sarılalım','Let’s hug','Umarmung'] },
  { id:'duo-high-five', character:'duo', mood:'high-five', labels:['Çak bir beşlik','High five','Gib mir fünf'] },
  { id:'duo-peace', character:'duo', mood:'peace', labels:['Barıştık','We made up','Wieder versöhnt'] },
];
// Earlier IDs can still render, but new selection only offers approved illustrations.
export const chatStickers: readonly ChatSticker[] = illustratedStickerData;
const stickersById = new Map([...legacyStickerData, ...chatStickers].map(sticker => [sticker.id, sticker]));
export const chatSticker = (id: unknown) => typeof id === 'string' ? stickersById.get(id) : undefined;
export function stickerLabel(sticker: ChatSticker, language: string) {
  return (sticker.character === 'rex' ? 'Rex' : sticker.character === 'teddy' ? 'Teddy' : 'Rex & Teddy')
    + ' · ' + sticker.labels[language === 'de' ? 2 : language === 'en' ? 1 : 0];
}
export function messageSticker(message: { kind: string; sticker_id?: string }) {
  return message.kind === 'text' ? chatSticker(message.sticker_id) : undefined;
}
export function rememberSticker(previous: readonly string[], id: string): string[] {
  return chatSticker(id) ? [id,...previous.filter(item => item !== id && chatSticker(item))].slice(0,12)
    : previous.filter(item => chatSticker(item)).slice(0,12);
}

export type StickerCategory = 'fun' | 'affection' | 'sad' | 'reaction' | 'daily' | 'trip';
const categoriesByMood: Record<StickerMood, StickerCategory> = {
  'smile':'fun',
  'rofl':'fun',
  'tease':'fun',
  'sad':'sad',
  'happy':'fun',
  'angry':'reaction',
  'embarrassed':'sad',
  'proud':'affection',
  'relieved':'daily',
  'thankful':'affection',
  'sorry':'sad',
  'confused':'reaction',
  'nervous':'reaction',
  'hungry':'daily',
  'bored':'daily',
  'celebrate':'fun',
  'good-morning':'daily',
  'clap':'fun',
  'thinking':'reaction',
  laugh:'fun', wink:'fun', peek:'fun', party:'fun', love:'affection', hug:'affection', peace:'affection',
  miss:'sad', cry:'sad', pout:'trip', 'eye-roll':'reaction', shock:'reaction', 'high-five':'reaction', sleep:'daily', okay:'daily',
};
export function stickerCategory(sticker: ChatSticker): StickerCategory {
  return stickerShelf(sticker.id)?.[1] ?? sticker.category ?? categoriesByMood[sticker.mood];
}
export function groupOfficialStickers(stickers: readonly ChatSticker[], locale: 0 | 1 | 2) {
  const sections = new Map<string, { id: string; label: string; stickers: ChatSticker[] }>();
  for (const sticker of stickers) {
    const shelf = stickerShelf(sticker.id);
    if (!shelf) continue; // Legacy IDs are for history/rendering only.
    const group = sections.get(shelf[0]) ?? { id:shelf[0], label:shelf[locale+2] as string, stickers:[] };
    group.stickers.push(sticker);
    sections.set(shelf[0],group);
  }
  return stickerShelfOrder.flatMap(id => sections.get(id) ?? []);
}
export function stickerHasText(sticker: ChatSticker): boolean { return sticker.written === true; }
export const normalizeStickerSearch = (value: string) => value.toLocaleLowerCase('tr')
  .normalize('NFD').replace(/\p{Diacritic}/gu,'').replaceAll('ı','i');
const fillerWords = new Set(['bir','olan','ve','gibi','bana','bi','sticker','cikartma','the','a','is','of','with','and']);
export function stickerSearchWords(query: string): string[] {
  return (normalizeStickerSearch(query).match(/[\p{L}\d]+(?:-[\p{L}\d]+)*/gu) ?? []).filter(word=>!fillerWords.has(word));
}
const moodSearch: Partial<Record<StickerMood,string>> = {
  laugh:'gülmek gülen kahkaha komik laugh laughing funny', rofl:'katıla katıla gülmek gülen kahkaha komik rolling laughter',
  tease:'dalga geçmek dalga geçen troll şaka makara teasing',
  love:'öpücük öpücüğü öpen gönderen atan kalp kalpli aşk sevgi kiss heart', hug:'sarılma sarılan kucak hug hugging',
  miss:'özlem özleyen özlemek hasret miss missing', pout:'trip atan attım küskün küsüyor küsmüş sulk pout',
  cry:'ağlamak ağlayan gözyaşı crying tears', sad:'üzülen üzgün üzüntü sad', 'eye-roll':'göz deviren gözünü devirme eye roll',
  shock:'şaşıran şaşırmış şok surprised shocked', sleep:'uyuyan uyku tatlı rüyalar sleeping good night',
  peace:'barışma barışan affet özür peace make up', celebrate:'kutlayan kutlama sevinç celebration',
  party:'kutlama kutlayan parti konfeti party', 'good-morning':'günaydın sabah good morning',
  sorry:'özür dilerim kusura bakma üzgünüm sorry', thankful:'teşekkür sağ ol teşekkürler thanks thank you',
};
const categorySearch: Record<StickerCategory,string> = {
  fun:'komik mizah eğlence funny lustig', affection:'sevgi romantik aşk love liebe',
  sad:'üzgün hüzün sad traurig', reaction:'tepki tepkiler reaction reaktion',
  daily:'günlük everyday alltag', trip:'trip atan attım küsen küskün kapris naz pout schmollen',
};
const indexedStickers = chatStickers.map(sticker => {
  const character = sticker.character === 'rex' ? 'rex dino dinozor dinosaur'
    : sticker.character === 'teddy' ? 'teddy ayı ayıcık bear' : 'rex teddy ikisi birlikte duo both';
  return { sticker, text:normalizeStickerSearch([sticker.id,sticker.section??'',...sticker.labels].join(' ')),
    tags:normalizeStickerSearch([character,categorySearch[stickerCategory(sticker)],...(stickerShelf(sticker.id)?.slice(2,5)??[]),moodSearch[sticker.mood],
      stickerHasText(sticker)?'yazılı yazı text':undefined,...(stickerMoods.find(([id])=>id===sticker.mood)?.slice(1)??[])]
      .filter(Boolean).join(' ')) };
});
export function findStickers(query: string, character: StickerCharacter | 'all' = 'all'): readonly ChatSticker[] {
  const words = stickerSearchWords(query);
  const wanted = words.some(word=>['rex','dino','dinozor','dinosaur'].includes(word)) ? 'rex'
    : words.some(word=>['teddy','ayi','ayicik','bear'].includes(word)) ? 'teddy' : null;
  return indexedStickers.filter(({sticker,text,tags}) => (character==='all' || sticker.character===character)
    && words.every(word=>text.includes(word) || tags.includes(word)))
    .map(({sticker,text})=>({sticker,score:words.filter(word=>text.includes(word)).length+(sticker.character===wanted ? words.length+1 : 0)}))
    .sort((a,b)=>b.score-a.score).map(({sticker})=>sticker);
}
export function decodeStickerHistory(value: string | null): string[] {
  try {
    const ids: unknown = value && JSON.parse(value);
    if (!Array.isArray(ids)) return [];
    return [...new Set(ids.flatMap(id => chatSticker(id)?.id ?? []))].slice(0,12);
  } catch { return []; }
}
