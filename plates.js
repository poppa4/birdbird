/* NORDAP – plates.js: one technical line drawing per subject area, in the "Technical Note" style
   (black ink on white, one navy accent). Drawn here in SVG, so they are crisp at any size and weigh almost nothing.
   PLATES.svg(key) → an <svg> string, viewBox 320 × 200. Keys: pof met gnav rnav inst sys mb perf fp law hf. */
(function(){
'use strict';
if(window.PLATES) return;
const INK='#111', NAV='#0B3D91', MUTE='#9AA3A8';
const wrap=b=>`<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><g fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${b}</g></svg>`;
const txt=(x,y,s,o)=>{ o=o||{}; return `<text x="${x}" y="${y}" fill="${o.c||INK}" stroke="none" font-family="Helvetica Neue,Helvetica,Arial,sans-serif" font-size="${o.s||10}" font-weight="${o.w||600}" text-anchor="${o.a||'middle'}">${s}</text>`; };
const arrow=(x1,y1,x2,y2,c,w)=>{ const a=Math.atan2(y2-y1,x2-x1), h=7; return `<path d="M${x1},${y1} L${x2},${y2}" stroke="${c||INK}" stroke-width="${w||1.6}"/><path d="M${x2},${y2} L${(x2-h*Math.cos(a-.4)).toFixed(1)},${(y2-h*Math.sin(a-.4)).toFixed(1)} L${(x2-h*Math.cos(a+.4)).toFixed(1)},${(y2-h*Math.sin(a+.4)).toFixed(1)} Z" fill="${c||INK}" stroke="none"/>`; };
/* a NACA-like section, chord c, at (x,y), rotated a degrees nose up */
function foil(x,y,c,a,cam){ const up=[],lo=[]; for(let i=0;i<=30;i++){ const f=(1-Math.cos(Math.PI*i/30))/2, t=.6*(.2969*Math.sqrt(f)-.126*f-.3516*f*f+.2843*f**3-.1036*f**4), m=cam?(f<.4?.04/.16*(.8*f-f*f):.04/.36*(.2+.8*f-f*f)):0; up.push([f,m+t]); lo.push([f,m-t]); }
  const r=a*Math.PI/180, P=([f,z])=>{ const X=(f-.25)*c, Y=-z*c; return (x+X*Math.cos(r)+Y*Math.sin(r)).toFixed(1)+','+(y-X*Math.sin(r)+Y*Math.cos(r)).toFixed(1); };
  return 'M'+up.map(P).join(' L')+' L'+lo.reverse().map(P).join(' L')+'Z'; }

const D={
 pof(){ let b=''; for(let i=0;i<6;i++){ const y=46+i*24, k=(i<3?-1:1)*(3-Math.abs(i-2.5))*5; b+=`<path d="M14,${y} C90,${y} 120,${y+k-8} 170,${y+k-6} S260,${y+6} 306,${y+8}" stroke="${MUTE}" stroke-width="1.1"/>`; }
   b+=`<path d="${foil(160,106,170,8,true)}" fill="#fff" stroke="${INK}" stroke-width="1.8"/>`;
   b+=`<path d="M70,119 L262,92" stroke="${INK}" stroke-dasharray="5 4" stroke-width="1.2"/><path d="M60,119 L250,119" stroke="${NAV}" stroke-width="1.3" stroke-dasharray="2 3"/>`;
   b+=`<path d="M150,119 A90,90 0 0,0 148,107" stroke="${NAV}"/>`+txt(132,116,'α',{c:NAV,s:12,w:700})+arrow(150,104,150,38,NAV,2)+txt(162,44,'L',{c:NAV,s:12,w:700,a:'start'})+arrow(20,170,60,170)+txt(70,174,'V∞',{a:'start',s:11});
   return wrap(b); },
 met(){ let b=`<path d="M86,150 C80,138 86,126 98,124 C94,110 104,98 118,100 C116,86 126,76 138,78 L140,66 C112,62 64,60 44,54 C70,46 120,40 168,40 C214,40 262,44 300,50 C280,56 236,60 206,64 L204,78 C218,78 226,90 222,102 C236,104 244,118 238,130 C248,136 246,150 234,150 Z" stroke-width="1.7" fill="#fff"/>`;
   b+=`<path d="M138,78 C150,84 166,82 176,74 M204,78 C190,86 180,86 176,74" stroke="${MUTE}" stroke-width="1.1"/>`+txt(170,32,'anvil',{s:10,w:500});
   for(let i=0;i<8;i++){ const x=104+i*16; b+=`<path d="M${x},156 L${x-8},176" stroke="${NAV}" stroke-width="1.1"/>`; }
   b+=`<path d="M14,188 L306,188" stroke-width="1.4"/>`; for(let i=0;i<5;i++){ const x=30+i*28; b+=`<path d="M${x},188 L${x+8},176 L${x+16},188 Z" fill="${NAV}" stroke="none"/>`; } for(let i=0;i<4;i++){ const x=186+i*28; b+=`<path d="M${x},188 A8,8 0 0,1 ${x+16},188" fill="${INK}" stroke="none"/>`; }
   return wrap(b); },
 gnav(){ let b=`<circle cx="160" cy="100" r="80" stroke-width="1.8"/>`; for(let i=1;i<6;i++){ const rx=80*Math.abs(Math.cos(i*Math.PI/6)); b+=`<ellipse cx="160" cy="100" rx="${rx.toFixed(1)}" ry="80" stroke="${MUTE}" stroke-width="1"/>`; }
   for(let i=-2;i<=2;i++){ const y=100+i*28, w=Math.sqrt(80*80-(i*28)**2); b+=`<path d="M${(160-w).toFixed(1)},${y} L${(160+w).toFixed(1)},${y}" stroke="${MUTE}" stroke-width="1"/>`; }
   b+=`<path d="M106,128 C130,70 190,52 222,78" stroke="${NAV}" stroke-width="2.2"/><circle cx="106" cy="128" r="4" fill="${NAV}" stroke="none"/><circle cx="222" cy="78" r="4" fill="${NAV}" stroke="none"/>`;
   b+=txt(160,14,'N',{s:11,w:700})+`<path d="M160,20 L160,8" stroke-width="1.2"/>`; return wrap(b); },
 rnav(){ let b=`<circle cx="120" cy="100" r="72" stroke-width="1.8"/>`; for(let d=0;d<360;d+=10){ const r=d%30?6:11, a=(d-90)*Math.PI/180; b+=`<path d="M${(120+Math.cos(a)*72).toFixed(1)},${(100+Math.sin(a)*72).toFixed(1)} L${(120+Math.cos(a)*(72-r)).toFixed(1)},${(100+Math.sin(a)*(72-r)).toFixed(1)}" stroke-width="1.1"/>`; }
   [['N',0],['E',90],['S',180],['W',270]].forEach(([s,d])=>{ const a=(d-90)*Math.PI/180; b+=txt((120+Math.cos(a)*50).toFixed(1),(104+Math.sin(a)*50).toFixed(1),s,{s:12,w:700}); });
   b+=arrow(120,100,120+Math.cos(-30*Math.PI/180)*95,100+Math.sin(-30*Math.PI/180)*95,NAV,2)+txt(214,40,'060°',{c:NAV,s:11,w:700,a:'start'});
   b+=`<path d="M210,170 L306,170" stroke-width="2.4"/><path d="M306,170 L214,128 M306,170 L214,150" stroke="${NAV}" stroke-width="1.2" stroke-dasharray="4 3"/>`+txt(250,192,'ILS',{s:10});
   return wrap(b); },
 inst(){ let b=`<circle cx="160" cy="100" r="78" stroke-width="2"/><clipPath id="pai"><circle cx="160" cy="100" r="76"/></clipPath><g clip-path="url(#pai)" transform="rotate(-14 160 100)"><rect x="70" y="106" width="180" height="90" fill="#E9ECEE" stroke="none"/><path d="M70,106 L250,106" stroke-width="2"/>`;
   for(let i=-3;i<=3;i++){ if(!i) continue; const y=106-i*16, w=i%2?18:34; b+=`<path d="M${160-w},${y} L${160+w},${y}" stroke-width="1.2"/>`; }
   b+=`</g><path d="M112,104 L146,104 L152,112 M208,104 L174,104 L168,112" stroke="${NAV}" stroke-width="3"/><circle cx="160" cy="104" r="3" fill="${NAV}" stroke="none"/>`;
   for(let d=-60;d<=60;d+=30){ const a=(d-90)*Math.PI/180; b+=`<path d="M${(160+Math.cos(a)*78).toFixed(1)},${(100+Math.sin(a)*78).toFixed(1)} L${(160+Math.cos(a)*68).toFixed(1)},${(100+Math.sin(a)*68).toFixed(1)}" stroke-width="1.6"/>`; }
   return wrap(b); },
 sys(){ let b=`<path d="M40,56 C80,44 240,46 286,70 L286,130 C240,154 80,156 40,144" stroke-width="1.8"/><path d="M40,56 L40,144" stroke-width="1.8"/>`;
   for(let i=0;i<9;i++){ const y=62+i*9.5; b+=`<path d="M52,100 L60,${y}" stroke-width="1.2"/>`; } b+=`<ellipse cx="54" cy="100" rx="6" ry="16" fill="#fff"/>`;
   b+=`<path d="M70,80 L250,84 L276,100 L250,116 L70,120 Z" stroke-width="1.5" fill="#F2F3F4"/>`;
   for(let i=0;i<5;i++){ const x=86+i*12; b+=`<path d="M${x},82 L${x},118" stroke="${MUTE}" stroke-width="1"/>`; } b+=`<rect x="150" y="86" width="34" height="28" rx="4" fill="#fff" stroke-width="1.3"/>`+txt(167,104,'CC',{s:9});
   for(let i=0;i<3;i++){ const x=198+i*12; b+=`<path d="M${x},84 L${x},116" stroke="${MUTE}" stroke-width="1"/>`; }
   b+=arrow(8,100,36,100,NAV,2)+arrow(272,66,310,60,NAV,1.6)+arrow(272,134,310,140,NAV,1.6)+arrow(286,100,314,100,NAV,2);
   return wrap(b); },
 mb(){ let b=`<path d="M40,96 L250,92 C280,92 296,98 298,104 C290,110 270,112 250,112 L60,112 C46,112 38,106 40,96 Z" stroke-width="1.7"/><path d="M60,96 L48,62 L66,62 L92,95" stroke-width="1.7"/><path d="M130,108 L190,126 L200,126 L170,108" stroke-width="1.6"/>`;
   b+=`<path d="M16,150 L16,170 M16,160 L300,160" stroke-width="1.2"/>`+txt(20,186,'datum',{a:'start',s:10,w:500});
   b+=`<circle cx="168" cy="104" r="9" fill="#fff" stroke-width="1.6"/><path d="M168,95 A9,9 0 0,1 177,104 L168,104 Z M168,113 A9,9 0 0,1 159,104 L168,104 Z" fill="${INK}" stroke="none"/>`;
   b+=`<path d="M168,113 L168,160" stroke="${NAV}" stroke-dasharray="3 3"/>`+arrow(16,150,166,150,NAV,1.6)+txt(92,144,'arm',{c:NAV,s:11,w:700})+txt(168,82,'CG',{s:11,w:700});
   return wrap(b); },
 perf(){ let b=`<path d="M10,160 L310,160" stroke-width="1.4"/><rect x="10" y="156" width="190" height="8" fill="#E2E5E7" stroke-width="1"/>`;
   b+=`<path d="M20,152 L132,152 C160,152 186,140 230,118 L306,82" stroke="${NAV}" stroke-width="2.2"/>`;
   [[96,'V1'],[132,'VR'],[186,'V2']].forEach(([x,s])=>{ b+=`<path d="M${x},164 L${x},176" stroke-width="1.2"/>`+txt(x,190,s,{s:11,w:700}); });
   b+=`<path d="M200,160 L200,134" stroke-dasharray="3 3" stroke-width="1.2"/>`+txt(204,132,'35 ft',{a:'start',s:10,w:600})+`<path d="M262,160 L262,112 L270,112 L270,160" stroke-width="1.4"/>`+txt(266,104,'obstacle',{s:9,w:500});
   return wrap(b); },
 fp(){ let b=''; for(let x=20;x<=300;x+=40) b+=`<path d="M${x},14 L${x},186" stroke="${MUTE}" stroke-width=".8"/>`; for(let y=20;y<=180;y+=40) b+=`<path d="M10,${y} L310,${y}" stroke="${MUTE}" stroke-width=".8"/>`;
   const P=[[40,160],[110,104],[190,92],[270,40]]; b+=`<path d="M${P.map(p=>p.join(',')).join(' L')}" stroke="${NAV}" stroke-width="2.2"/>`;
   P.forEach((p,i)=>{ b+=i%3?`<path d="M${p[0]},${p[1]-7} L${p[0]+6},${p[1]+5} L${p[0]-6},${p[1]+5} Z" fill="#fff" stroke-width="1.5"/>`:`<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="#fff" stroke-width="1.6"/>`; });
   b+=txt(84,124,'062°',{s:10,w:700,c:NAV})+txt(150,90,'081°',{s:10,w:700,c:NAV})+txt(240,72,'034°',{s:10,w:700,c:NAV});
   b+=`<rect x="196" y="134" width="104" height="44" fill="#fff" stroke-width="1.2"/>`+txt(204,150,'FUEL  4 100 kg',{a:'start',s:9.5,w:600})+txt(204,168,'ETA   1432Z',{a:'start',s:9.5,w:600});
   return wrap(b); },
 law(){ let b=`<path d="M10,170 L310,170" stroke-width="1.4"/><rect x="140" y="166" width="40" height="5" fill="${INK}" stroke="none"/>`;
   b+=`<path d="M120,170 L120,110 L200,110 L200,170" stroke-width="1.6"/><path d="M70,110 L70,80 L250,80 L250,110" stroke-width="1.6"/><path d="M30,80 L30,46 L290,46 L290,80" stroke-width="1.6"/>`;
   b+=`<path d="M120,110 L200,110 L200,170 L120,170 Z" fill="rgba(11,61,145,.08)" stroke="none"/>`+txt(160,144,'CTR · D',{s:11,w:700,c:NAV})+txt(160,100,'TMA · C',{s:11,w:700})+txt(160,66,'TMA · C',{s:11,w:700})+txt(36,160,'G',{s:12,w:700})+txt(290,160,'G',{s:12,w:700})+txt(160,30,'FL 195',{s:10,w:500});
   return wrap(b); },
 hf(){ let b=`<path d="M40,100 C70,66 130,66 160,100 C130,134 70,134 40,100 Z" stroke-width="1.8"/><circle cx="100" cy="100" r="20" stroke-width="1.6"/><circle cx="100" cy="100" r="8" fill="${INK}" stroke="none"/>`;
   b+=`<path d="M170,140 L310,140" stroke-width="1.6"/>`+txt(306,156,'true horizon',{a:'end',s:9.5,w:500});
   b+=`<path d="M170,128 L310,96" stroke="${NAV}" stroke-width="1.6" stroke-dasharray="6 4"/>`+txt(306,88,'what you feel',{a:'end',s:9.5,w:600,c:NAV});
   b+=`<path d="M160,100 L230,126" stroke="${MUTE}" stroke-dasharray="3 3"/>`;
   return wrap(b); }
};
window.PLATES={svg:k=>(D[k]||D.pof)(),keys:Object.keys(D)};
})();
