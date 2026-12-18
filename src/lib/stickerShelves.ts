// Browse taxonomy only; never changes the wire ID, asset or displayed sticker text.
const shelves = [
  ['laugh','fun','Kahkaha ve şakalar','Laughs & jokes','Lachen & Witze','1 2 3 17 18 19 36 42 72 108 131 134 139 140 191 243 247 252 259 265 317 318 333'],
  ['celebrate','fun','Sevinç ve kutlama','Joy & celebrations','Freude & Feiern','4 14 20 30 39 44 56 91 92 94 110 142 237 235'],
  ['smile','fun','Muziplik','Playful moments','Albernheiten','11 69 77 95 136 144 145 146 160 165 174 175 182 194 197 241 244 253 273 294 295 302 303 304 308 309 310 316'],
  ['kiss','affection','Öpücükler','Kisses','Küsse','16 32 35 49-52 60 63 114 117 127 164 206 213 214 282 286'],
  ['hug','affection','Sarılma ve yakınlık','Hugs & closeness','Umarmung & Nähe','34 45 48 53 54 62 106 115 120 125 179 184 200 202 205 207 212 218 231 232 233 283 284 289 297 298 332'],
  ['heart','affection','Kalpler ve aşk sözleri','Hearts & sweet words','Herzen & Liebesworte','46 55 59 61 89 105 109 118 119 124 128 168 173 176 178 186 189 192 193 203 204 208 215 281 285 288 291 313'],
  ['gifts','affection','Çiçekler ve sürprizler','Flowers & surprises','Blumen & Überraschungen','57 58 88 90 121 123 216 219 220 221 229 230 260 300'],
  ['pout','trip','Küsme ve naz','Sulking & teasing','Schmollen & Necken','40 47 70 75 149 150 151 154-159 161 163 167 170 187 198 250 258 262-264 266-272 274-278 307 314 319'],
  ['reconcile','trip','Gönül alma ve barışma','Making up','Versöhnung','8 24 41 104 152 172 180 279 280'],
  ['surprise','reaction','Şaşkınlık ve itiraz','Surprise & disbelief','Überraschung & Zweifel','9 10 25 26 27 65 66 68 130 141 171 177 183 195 199 242 245 254 257 296 306 320'],
  ['thinking','reaction','Düşünme ve bakışlar','Thinking & watching','Denken & Schauen','71 67 76 78 79 129 132 133 135 138 143 153 162 166 185 188 246 251 255 256 261 301 305 311'],
  ['miss','sad','Özlem ve kavuşma','Missing you & reunions','Vermissen & Wiedersehen','7 23 33 38 86 87 101 148 169 181 190 234 239 299 326'],
  ['comfort','sad','Üzüntü ve teselli','Sadness & comfort','Traurigkeit & Trost','5 6 12 21 22 28 37 73 74 84 85 100 103 107 116 147 293'],
  ['greetings','daily','Selamlar ve kısa cevaplar','Greetings & quick replies','Grüße & kurze Antworten','15 31 80 82 96 99 102 111 112 137 249 290 323 324 325 329 331'],
  ['sleep','daily','Uyku ve iyi geceler','Sleep & good night','Schlaf & gute Nacht','13 29 43 83 97 98 126 211 287 322 327'],
  ['food','daily','Yemek ve içecek','Food & drinks','Essen & Trinken','81 196 201 210 217 227 292 312 315 321 328 330'],
  ['plans','daily','Buluşmalar ve gündelik anlar','Dates & everyday moments','Verabredungen & Alltag','64 93 113 122 209 222-226 228 236 238 240 248'],
] as const;

const shelfById = new Map<string, typeof shelves[number]>();
for (const shelf of shelves) {
  for (const token of shelf[5].split(' ')) {
    const [start, end = start] = token.split('-').map(Number);
    for (let n = start; n <= end; n++) {
      const id = 'rt-' + String(n).padStart(2, '0');
      if (shelfById.has(id)) throw new Error('Duplicate sticker shelf assignment: ' + id);
      shelfById.set(id, shelf);
    }
  }
}
export const stickerShelf = (id: string) => shelfById.get(id);
export const stickerShelfOrder = shelves.map(shelf => shelf[0]);
