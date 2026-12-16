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
  return 'dots';
}
