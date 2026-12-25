/* four invented people, flat shapes with one light from the upper left */
const wrap = (id, bg, b) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="800" height="800"><defs>
<filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="${id}"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  1.6 0 0 0 -.62"/></filter>
<filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>
<radialGradient id="b" cx=".3" cy=".22" r="1"><stop stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></radialGradient></defs>
<rect width="400" height="400" fill="url(#b)"/>${b}<rect width="400" height="400" filter="url(#g)" style="mix-blend-mode:soft-light" opacity=".55"/></svg>`;
const FACE = 'M132 158C130 100 158 74 204 74C250 74 276 102 273 160C272 206 262 236 240 258C226 272 214 278 202 278C189 278 176 272 163 257C142 234 134 206 132 158Z';
/* skin [base, shade, light, blush]; o: eyes, brows, mouth, extra */
const head = (n, [k, sh, li, bl], o = {}) => `<clipPath id="f${n}"><path d="${FACE}"/></clipPath>
<path d="M168 236H238V304C238 330 168 330 168 304Z" fill="${sh}"/>
<path d="M136 172C118 160 112 182 118 200C122 214 134 220 142 210Z" fill="${k}"/><path d="M270 172C288 160 293 182 287 200C283 214 271 220 264 210Z" fill="${sh}"/><path d="M125 182c6 2 9 8 8 16" stroke="${sh}" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="${FACE}" fill="${k}"/><g clip-path="url(#f${n})">
<path d="M222 60H300V300H196C232 276 244 240 238 214C233 196 246 178 240 150C236 124 226 96 222 60Z" fill="${sh}" opacity=".62"/>
<ellipse cx="166" cy="112" rx="40" ry="24" fill="${li}" opacity=".5" filter="url(#s)"/>
<ellipse cx="158" cy="213" rx="19" ry="13" fill="${bl}" opacity=".62" filter="url(#s)"/><ellipse cx="243" cy="213" rx="17" ry="13" fill="${bl}" opacity=".62" filter="url(#s)"/>${o.skin || ''}</g>
${o.eyes || `<path d="M153 177c7-9 23-9 30 0" fill="none" stroke="#1d1a1c" stroke-width="5.5" stroke-linecap="round"/><path d="M221 177c7-9 22-9 29 0" fill="none" stroke="#1d1a1c" stroke-width="5.5" stroke-linecap="round"/><ellipse cx="169" cy="180.500" rx="7" ry="8" fill="#1d1a1c"/><ellipse cx="235" cy="180.500" rx="7" ry="8" fill="#1d1a1c"/><circle cx="166" cy="177" r="2.300" fill="#fff"/><circle cx="232" cy="177" r="2.300" fill="#fff"/>`}
<path d="${o.brow || 'M147 157c10-9 26-10 38-4M218 153c12-6 27-5 37 4'}" fill="none" stroke="${o.browc || '#2a2224'}" stroke-width="${o.browW || 6}" stroke-linecap="round"/>
<path d="M205 168C207 186 216 198 219 209C220 218 208 221 199 218C194 217 193 213 195 211" fill="${sh}" opacity=".85"/>
${o.mouth || `<path d="M180 238C192 249 212 250 224 237C219 254 187 256 180 238Z" fill="#a83c35"/><path d="M178 237c14 9 33 10 48-1" fill="none" stroke="#7d2a29" stroke-width="3.500" stroke-linecap="round"/>`}`;
const p1 = wrap(3, ['#f2a27f', '#d9694c'], `
<path d="M96 190C84 96 130 44 206 46C286 46 322 104 308 196C303 236 312 262 300 286C276 298 250 296 236 288H164C146 298 118 298 102 286C92 262 102 232 96 190Z" fill="#251d24"/>
<path d="M46 400C52 336 104 314 164 302C176 318 230 318 242 302C304 314 350 338 356 400Z" fill="#12645d"/><path d="M160 286C176 300 228 300 244 286L250 318C232 336 172 336 154 318Z" fill="#1a7c72"/><path d="M244 286L250 318C240 329 218 333 202 333C224 326 236 312 238 290Z" fill="#0d4c48"/><path d="M290 326C330 342 352 362 356 400H270C290 380 296 352 290 326Z" fill="#0d4c48"/>
${head(1, ['#f3c5a2', '#dd9c79', '#ffe3c6', '#ef8268'], {})}
<path d="M122 186C114 116 142 70 204 68C268 68 292 116 282 188C276 168 268 152 262 138C230 146 170 146 142 136C134 152 126 168 122 186Z" fill="#251d24"/>
<path d="M136 116C150 88 176 76 204 76" stroke="#5d4350" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M130 140C132 128 134 124 138 118" stroke="#5d4350" stroke-width="5" stroke-linecap="round" fill="none"/>
<circle cx="124" cy="222" r="7" fill="#f4c55c"/><circle cx="281" cy="222" r="7" fill="#d59d35"/>`);
const p2 = wrap(8, ['#e9c067', '#cf9434'], `
<path d="M40 400C46 338 104 316 162 302C176 326 228 326 242 302C306 316 354 338 360 400Z" fill="#26364f"/><path d="M160 300L202 356L244 300L236 400H168Z" fill="#efe7d8"/><path d="M160 298L142 330L184 400H150L116 318Z" fill="#1b2840"/><path d="M244 298L262 330L220 400H254L288 318Z" fill="#141f33"/><path d="M296 324C334 342 354 362 360 400H288C302 374 304 346 296 324Z" fill="#17233a"/>
${head(2, ['#dfa67c', '#bd7c56', '#f6cda4', '#cc6a4c'], { browc: '#e3ded6', browW: 9, brow: 'M144 156c12-10 28-10 40-3M218 153c13-7 29-6 39 4',
    mouth: '<path d="M134 206C150 220 164 224 182 222C196 218 212 218 224 222C242 224 256 218 271 204C270 246 250 290 202 292C156 290 136 246 134 206Z" fill="#e9e4db"/><path d="M226 222C242 224 256 218 271 204C270 246 250 290 202 292C232 276 240 250 226 222Z" fill="#c2bbb0"/><path d="M182 241c14 8 28 8 42 0c-6 14-36 15-42 0Z" fill="#8c3a33"/><path d="M166 236C180 222 196 224 203 230C211 224 226 222 240 236C224 238 212 238 203 236C193 238 181 238 166 236Z" fill="#f6f2ea"/>',
    skin: '<path d="M178 118c16-5 34-5 50 0M184 104c12-3 24-3 36 0" stroke="#bd7c56" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>' })}
<path d="M120 178C108 116 126 70 176 66C214 46 282 64 286 116C290 140 286 164 281 180C276 160 270 148 264 134C262 112 246 100 224 100C190 104 156 98 142 124C134 142 128 158 120 178Z" fill="#dcd6cc"/><path d="M226 62C268 62 288 92 286 120C290 140 286 164 281 180C276 160 270 148 264 134C264 104 250 82 226 62Z" fill="#aca598"/><path d="M142 108C152 88 172 78 196 80" stroke="#fbf8f2" stroke-width="6" stroke-linecap="round" fill="none"/>
<g fill="#fff" fill-opacity=".16" stroke="#20242c" stroke-width="6"><circle cx="168" cy="181" r="27"/><circle cx="236" cy="181" r="27"/><path d="M195 178c4-5 10-5 14 0M141 176l-20-5M263 176l19-5" fill="none"/></g><path d="M152 172c4-7 10-10 16-11M220 172c4-7 10-10 16-11" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".75"/>`);
const curls = [[122, 150, 25], [118, 118, 28], [136, 88, 31], [168, 66, 33], [206, 58, 35], [244, 68, 33], [272, 92, 31], [287, 122, 27], [285, 152, 23], [158, 98, 26], [192, 90, 28], [228, 94, 27], [256, 112, 22]];
const p3 = wrap(5, ['#8fc0ae', '#3f8577'], `
<path d="M44 400C52 340 106 318 164 304C178 322 226 322 240 304C300 318 350 340 356 400Z" fill="#ead9bf"/><path d="M150 306C166 338 236 340 254 306L268 312C262 366 142 366 136 312Z" fill="#d9543a"/><path d="M288 324C330 340 352 364 356 400H276C294 374 298 346 288 324Z" fill="#c4ab87"/><path d="M80 352H330M66 380H346" stroke="#d9543a" stroke-width="9" opacity=".85"/>
${curls.slice(0, 9).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#4a2a1e"/>`).join('')}
${head(3, ['#c98a5e', '#a1623f', '#e8b588', '#b8523a'], { browc: '#3a2018', browW: 8, skin: [[150, 200], [160, 206], [168, 199], [146, 210], [234, 200], [244, 206], [252, 199], [226, 207]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.200" fill="#8d4f31" opacity=".7"/>`).join(''),
    mouth: '<path d="M172 233C188 240 214 240 232 231C230 258 180 262 172 233Z" fill="#7c2b28"/><path d="M178 236C192 241 212 241 227 235C225 244 183 246 178 236Z" fill="#fff"/>' })}
${curls.slice(9).concat([[142, 118, 20], [272, 128, 17]]).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#5a3425"/>`).join('')}${curls.map(([x, y, r]) => `<path d="M${x - r * 0.55} ${y - 2}a${r * 0.55} ${r * 0.55} 0 0 1 ${r * 0.8} ${-r * 0.42}" stroke="#8d5a3e" stroke-width="4" stroke-linecap="round" fill="none"/>`).join('')}`);
const p4 = wrap(11, ['#a9bfd8', '#5f7fa8'], `
<circle cx="250" cy="62" r="38" fill="#33272b"/><path d="M226 50c10-14 28-18 42-10" stroke="#6b4f54" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M212 82L286 34" stroke="#d9543a" stroke-width="7" stroke-linecap="round"/><circle cx="289" cy="32" r="8" fill="#f4c55c"/>
<path d="M112 176C106 104 144 60 206 60C268 60 300 104 292 178C284 214 276 230 262 236H146C126 232 116 210 112 176Z" fill="#33272b"/>
<path d="M44 400C50 338 104 318 164 304L202 340L242 304C300 318 350 338 356 400Z" fill="#f4ece0"/><path d="M164 302L202 346L190 366L146 314Z" fill="#fffaf0"/><path d="M242 302L202 346L214 366L262 314Z" fill="#ddd0bd"/><path d="M202 346L176 400H226Z" fill="#c9573f"/><path d="M292 324C330 340 352 364 356 400H282C298 374 300 346 292 324Z" fill="#d6c7b1"/>
${head(4, ['#edbb97', '#cf8d6b', '#ffdcbc', '#e56f5d'], { eyes: '<path d="M151 183c9-11 25-11 33 0" fill="none" stroke="#1d1a1c" stroke-width="6" stroke-linecap="round"/><path d="M220 183c8-11 23-11 32 0" fill="none" stroke="#1d1a1c" stroke-width="6" stroke-linecap="round"/><path d="M146 176l6 5M257 176l-6 5" stroke="#1d1a1c" stroke-width="4" stroke-linecap="round"/>',
    mouth: '<path d="M178 232C194 242 212 242 227 231C224 256 184 260 178 232Z" fill="#b8392f"/><path d="M184 236C196 241 210 241 222 235C218 243 190 245 184 236Z" fill="#fff"/>', brow: 'M147 158c11-8 25-8 37-3M219 155c12-5 26-5 37 3', browc: '#4a3538' })}
<path d="M120 190C112 116 146 74 206 72C262 72 292 116 283 190C278 166 268 142 238 116C222 104 204 98 190 98C172 128 134 142 120 190Z" fill="#33272b"/><path d="M142 124C152 100 172 86 194 84M224 88C246 96 262 112 270 132" stroke="#6b4f54" stroke-width="5" stroke-linecap="round" fill="none"/>`);
export const faces = { p1, p2, p3, p4 };
