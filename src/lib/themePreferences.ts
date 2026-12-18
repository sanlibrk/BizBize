export const themeOptions=['system','light','dark'] as const;
export const backgroundOptions=['default','rose','lavender','sage','sky','sand','mint','peach','plum','mist','honey'] as const;
export type ThemeMode=typeof themeOptions[number];
export type ChatBackground=typeof backgroundOptions[number];
export type ThemePreference=Readonly<{ mode:ThemeMode; background:ChatBackground }>;
export const initialTheme:ThemePreference={mode:'system',background:'default'};
export function decodeTheme(raw:string|null):ThemePreference {
  try {
    const value=JSON.parse(raw??'null');
    return {mode:themeOptions.includes(value?.mode)?value.mode:initialTheme.mode,
      background:backgroundOptions.includes(value?.background)?value.background:initialTheme.background};
  } catch {return initialTheme;}
}
export const lightColors={cream:'#FBF8FA',white:'#FFFFFF',pink:'#903D61',pale:'#F6E6EE',ink:'#2A2029',muted:'#625661',line:'#EDE2E9',green:'#396858',action:'#903D61',outer:'#F2EAF0'};
export const darkColors:typeof lightColors={cream:'#1C171D',white:'#29222B',pink:'#F1A8CA',pale:'#432B3D',ink:'#FAF2F7',muted:'#C9BDC8',line:'#514252',green:'#A1D6BC',action:'#903D61',outer:'#151116'};
export type ThemeColors=typeof lightColors;
export const chatBackgrounds={
  default:{light:['#FBF8FA','#E8D7E1'],dark:['#1C171D','#433343']},
  rose:{light:['#FAE9EF','#DCAFC4'],dark:['#281B25','#62465C']},
  lavender:{light:['#EEEAFB','#CAC1E6'],dark:['#231F31','#514666']},
  sage:{light:['#E8F2EA','#ACCAB4'],dark:['#1C2A25','#3F5D4E']},
  sky:{light:['#E7F2F8','#AFD1E3'],dark:['#1C2631','#405B70']},
  sand:{light:['#F7F0E7','#D4BA97'],dark:['#282218','#635439']},
  mint:{light:['#E6F6F2','#A8D8CC'],dark:['#172824','#346256']},
  peach:{light:['#FAEEE7','#E3B69B'],dark:['#302119','#6C4D42']},
  plum:{light:['#F2E6F3','#D3ABDA'],dark:['#2D1E32','#60456B']},
  mist:{light:['#EFF1F5','#BFCADA'],dark:['#20242D','#4C566B']},
  honey:{light:['#FBF3E0','#E7C984'],dark:['#2D2519','#6A5938']},
} as const;

export const chatBackgroundLabels = {
  default:'Düz',rose:'Kalpli',lavender:'Lavanta',sage:'Adaçayı',sky:'Gökyüzü',sand:'Kum',
  mint:'Nane',peach:'Rex & Teddy · Şeftali',plum:'Rex & Teddy · Gece',mist:'Sis',honey:'Bal',
} as const satisfies Record<ChatBackground,string>;
export function wallpaperPattern(id: ChatBackground) {
  if (id==='default') return 'plain';
  if (id==='rose') return 'hearts';
  if (id==='peach'||id==='plum') return 'mascots';
  return 'art';
}

// Each design is a single, non-tiling artwork in a 390×844 viewBox.
// Fields occupy the margins; low-alpha contours keep the reading area quiet.
export const wallpaperArt = {
  rose: {
    field:'M0 0H390V182C287 137 160 202 0 110Z M0 755C127 686 247 784 390 708V844H0Z',
    contour:'M57 128C48 120 39 126 45 135L57 147L69 135C75 126 66 120 57 128Z M317 698C311 692 304 697 309 703L317 712L325 703C330 697 323 692 317 698Z',
  },
  lavender:{
    field:'M0 0H390V120C285 82 153 184 0 134Z M0 799C130 737 264 831 390 743V844H0Z',
    contour:'M-10 150C147 207 270 100 407 150 M-15 725C126 673 277 773 405 684',
  },
  sage:{
    field:'M0 0H202C211 82 127 171 0 196Z M251 844C224 768 272 698 390 658V844Z',
    contour:'M-10 246C60 223 102 183 124 112 M23 229C31 195 55 174 78 175 M390 623C334 649 295 698 273 751 M323 672C343 674 364 665 376 646',
  },
  sky:{
    field:'M0 0H390V148C308 205 260 111 172 150C88 188 38 223 0 177Z M0 802C118 745 272 662 390 736V844H0Z',
    contour:'M-10 204C61 259 136 157 227 165C292 171 351 229 402 177 M-10 759C95 730 128 689 220 682C279 678 346 684 402 709',
  },
  sand:{
    field:'M0 0H390V90C316 149 263 159 199 126C131 90 93 141 0 159Z M0 789C103 696 198 774 236 798C270 819 327 769 390 755V844H0Z',
    contour:'M-6 187C83 170 111 122 186 156C264 192 315 157 396 121 M-3 746C77 683 146 710 196 735',
  },
  mint:{
    field:'M0 0H105C168 68 157 140 110 191C80 225 43 232 0 230Z M390 621C327 632 289 687 280 739C274 785 309 824 326 844H390Z',
    contour:'M0 260C97 253 150 197 167 118 M256 844C214 798 224 718 262 668',
  },
  peach:{
    field:'M0 0H390V126C319 167 252 106 164 139C103 162 49 189 0 146Z M0 777C163 712 255 829 390 736V844H0Z',
    contour:'M-4 171C88 224 202 108 280 150C321 173 355 177 394 153',
  },
  plum:{
    field:'M0 0H390V152C249 91 185 192 0 162Z M0 770C142 692 256 820 390 759V844H0Z',
    contour:'M247 26C225 77 270 113 313 89C272 90 245 62 247 26Z M-5 234C146 252 214 177 393 202',
  },
  mist:{
    field:'M0 0H390V104C233 54 165 190 0 124Z M0 816C97 765 244 727 390 782V844H0Z',
    contour:'M-10 159C144 225 218 105 397 156 M-8 198C143 248 210 144 397 189 M-8 766C131 709 231 714 397 740',
  },
  honey:{
    field:'M0 0H390V167C339 177 320 116 278 98C189 62 81 129 0 118Z M0 744C79 688 194 739 218 844H0Z',
    contour:'M309 56C336 31 365 34 394 66 M288 35C323 2 366 3 398 37 M-8 783C58 733 164 766 172 850',
  },
} as const satisfies Record<Exclude<ChatBackground,'default'>,{field:string;contour:string}>;
export const wallpaperAlpha = {light:{field:.18,contour:.44},dark:{field:.21,contour:.40}} as const;
