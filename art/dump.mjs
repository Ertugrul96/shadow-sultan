// The bones of every hand pose, straight from the game, for hands.py.
import { fingers } from '../src/puppets.ts'; import fs from 'fs';
const R={dog:[-.1,1.5],dove:[0,1.2],rabbit:[-.1,1.4],croc:[0,1.1],dragon:[-.1,1.5],flick:[-.1,1.1]}; const N=5, out={};
for(const k in R) for(let i=0;i<N;i++) out[`${k}_${i}`]=fingers(k,{a:R[k][0]+(R[k][1]-R[k][0])*i/(N-1),dir:1,full:false});
out.dogfull_0=fingers('dog',{a:0,dir:1,full:true}); out.dogfull_1=fingers('dog',{a:.6,dir:1,full:true});
const B=1.15; const rb=fingers('rabbit',{a:0,dir:1,full:false}); out.point_0=rb.map((f,i)=>i===6?{...f,joints:[[16,-2],[18,-14],[17,6],[13,20]].map(([x,y])=>[(x-15)*B,(y-4)*B]),deep:[2,18,28,19],nail:'front'}:f).filter((f,i)=>i!==5||true);
fs.writeFileSync('hands.json',JSON.stringify(out));
