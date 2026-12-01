// Movement patterns based on the existing exercise catalogue; unknown exercises retain their muscle group.
export function recommend(records,exercises,date,minutes=50,variant=0){
const groups=['腿','胸','背','肩','手臂','核心'],main=groups.slice(0,3);
const group=e=>['二頭','三頭'].includes(e.group)?'手臂':e.group;
const pattern=e=>{const n=e.name||'',g=group(e);if(g==='腿')return /深蹲|腿推/.test(n)?'腿部複合':/彎舉|腿後|leg curl/i.test(n)?'腿後':/extension|腿伸/i.test(n)?'膝伸':'腿其他';if(g==='胸')return /蝴蝶|飛鳥|夾胸/.test(n)?'夾胸':/上胸/.test(n)?'上胸推':'水平推';if(g==='背')return /划船/.test(n)?'水平拉':/下拉|引體/.test(n)?'垂直拉':/背伸/.test(n)?'下背':'背其他';if(g==='肩')return /側平舉|側飛鳥/.test(n)?'肩中束':/後束|反向/.test(n)?'肩後束':'肩其他';if(g==='手臂')return /三頭|下壓/.test(n)||e.group==='三頭'?'三頭':/二頭|彎舉/.test(n)||e.group==='二頭'?'二頭':'手臂其他';return g};
const age=d=>Math.round((Date.parse(date)-Date.parse(d))/86400000);
const rows=records.filter(r=>!r.deletedAt&&r.date&&age(r.date)>=0&&r.reps?.length&&Number.isFinite(Number(r.weight)));
const pool=exercises.filter(e=>groups.includes(group(e))&&rows.some(r=>r.exerciseId===e.id));
const map=new Map(pool.map(e=>[e.id,e]));const by=e=>rows.filter(r=>r.exerciseId===e.id).sort((a,b)=>b.date.localeCompare(a.date)||(b.row||0)-(a.row||0));
const load=predicate=>rows.reduce((n,r)=>{const e=map.get(r.exerciseId),d=age(r.date);return n+(e&&d<14&&predicate(e)?r.reps.length*(d<2?3:d<7?1.5:1):0)},0);
const groupLoad=g=>load(e=>group(e)===g),patternLoad=p=>load(e=>pattern(e)===p);
const selected=[];const target=minutes===30?3:minutes===75?6:5;
function pick(g,primary=false){let candidates=pool.filter(e=>group(e)===g&&!selected.some(x=>x.e.id===e.id));if(primary){const preferred=candidates.filter(e=>g==='腿'?pattern(e)==='腿部複合':g==='胸'?['水平推','上胸推'].includes(pattern(e)):['水平拉','垂直拉'].includes(pattern(e)));if(preferred.length)candidates=preferred}
if(!candidates.length)return false;
const score=e=>{const p=pattern(e),last=age(by(e)[0].date),recent=by(e).filter(r=>age(r.date)<2).length;return Math.min(last,14)*.45-patternLoad(p)*.45-recent*5-(selected.some(x=>pattern(x.e)===p)?12:0)+(/槓鈴臥推|槓鈴深蹲/.test(e.name)?2:0)};
candidates.sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id));const best=candidates.filter(e=>score(e)>=score(candidates[0])-4);const e=best[variant%best.length];selected.push({e,primary});return true}
for(const g of main)pick(g,true);
const extra=()=>{const available=groups.filter(g=>pool.some(e=>group(e)===g&&!selected.some(x=>x.e.id===e.id)));available.sort((a,b)=>{const priority=g=>groupLoad(g)/(main.includes(g)?2:1)+selected.filter(x=>group(x.e)===g).length*9;return priority(a)-priority(b)||groups.indexOf(a)-groups.indexOf(b)});return available[0]};
while(selected.length<target){const g=extra();if(!g||!pick(g))break}
return selected.map(({e,primary})=>{const g=group(e),hist=by(e),last=hist[0],range=primary?[8,12]:[10,15];const same=hist.filter(r=>r.date===last.date);const baseline=same.reduce((a,b)=>Number(a.weight)*(a.unit==='lb'?.45359237:1)<=Number(b.weight)*(b.unit==='lb'?.45359237:1)?a:b);const prev=hist.find(r=>r.date!==last.date);const ready=prev&&prev.unit===baseline.unit&&Number(prev.weight)===Number(baseline.weight)&&baseline.reps.length>=3&&prev.reps.length>=3&&[...baseline.reps,...prev.reps].every(n=>n>=range[1]);return {id:e.id,name:e.name,group:g,weight:baseline.weight,unit:baseline.unit,sets:3,range,reason:(primary?'主要動作':'補足訓練')+' · '+pattern(e)+' · '+(ready?'連續達標，可視器械級距小幅加重':'沿用近期重量'),last:last.date}})}
