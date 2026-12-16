import test from 'node:test';
import assert from 'node:assert/strict';
import { backgroundOptions, chatBackgrounds, darkColors, decodeTheme, initialTheme, lightColors, themeOptions } from '../src/lib/themePreferences';
test('appearance defaults conservatively and persists independent settings',()=>{
 assert.equal(new Set(backgroundOptions).size,11);
 for(const mode of ['light','dark'] as const) assert.equal(new Set(backgroundOptions.map(id => chatBackgrounds[id][mode][0])).size,11);
 for(const mode of themeOptions)for(const background of backgroundOptions)
   assert.deepEqual(decodeTheme(JSON.stringify({mode,background})),{mode,background});
 assert.deepEqual(decodeTheme('{oops'),initialTheme);
 assert.deepEqual(decodeTheme('null'),initialTheme);
 assert.deepEqual(decodeTheme('{"mode":"bad","background":"rose"}'),{mode:'system',background:'rose'});
});
test('normal text and action text meet WCAG contrast in both palettes',()=>{
 const lum=(color:string)=>{
   const c=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255)
     .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
   return c[0]*.2126+c[1]*.7152+c[2]*.0722;
 };
 const contrast=(a:string,b:string)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 for(const [mode,p] of [['light',lightColors],['dark',darkColors]] as const){
   for(const bg of [p.white,p.cream,p.pale,...backgroundOptions.map(id=>chatBackgrounds[id][mode][0])]){
     for(const fg of [p.ink,p.muted,p.pink]) assert.ok(contrast(fg,bg)>=4.5,[mode,fg,bg,contrast(fg,bg)].join(' '));
   }
   assert.ok(contrast('#FFFFFF',p.action)>=4.5);
 }
});
