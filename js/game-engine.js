const Game=(()=>{
 const key='satForgeProgress',causes=['Misread Prompt','Careless Calculation','Concept/Rule Gap','Trap Answer','Rushed'];
 const initial=()=>({xp:0,days:[],stats:{},memory:{},log:[],scores:[],best:0});
 const read=()=>JSON.parse(localStorage.getItem(key)||'null')||initial();
 function save(data){localStorage.setItem(key,JSON.stringify(data))}
 function day(offset=0){const d=new Date();d.setDate(d.getDate()-offset);return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`}
 function streak(data){let i=data.days.includes(day())?0:1,run=0;while(data.days.includes(day(i++)))run++;return run}
 function rank(xp){const level=1+Math.floor(xp/500),titles=['Freshman Scout','Rising Scholar','Sophomore Ace','Junior Strategist','Senior Champion','Merit Master','Elite Scholar','1600 Grandmaster'];return {level,title:titles[Math.min(7,Math.floor((level-1)/3))],current:xp%500}}
 function numeric(s){const t=String(s).trim().replace('−','-');if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:\/(?:\d+(?:\.\d*)?|\.\d+))?$/.test(t))return NaN;const [num,den=1]=t.split('/');return Number(num)/Number(den)}
 function correct(q,response){if(q.flash)return response==='Known';if(q.a)return response===q.c;const a=numeric(response),b=numeric(q.c);return Number.isFinite(a)&&Math.abs(a-b)<1e-8}
 function newRun(mode){return {mode,combo:0,lives:3,shield:false,xp:0,results:[],round:0,hard:{}}}
 function grade(run,q,response,seconds){const data=read(),ok=correct(q,response),now=Date.now();
  run.combo=ok?run.combo+1:0;const arcade=run.mode==='Arcade';if(arcade){if(!ok){if(run.shield)run.shield=false;else run.lives--}else if(run.combo%5===0)run.shield=true;data.best=Math.max(data.best,run.combo)}
  const mult=arcade?1+Math.min(4,Math.floor(run.combo/3)):1,xp=ok?10*mult:0;data.xp+=xp;run.xp+=xp;if(!data.days.includes(day()))data.days.push(day());
  const stats=data.stats[q.k]??={n:0,right:0,seconds:0,mastery:0};stats.n++;stats.right+=+ok;stats.seconds+=seconds;stats.mastery=Math.max(0,Math.min(100,stats.mastery+(ok?10:-5)));
  const entry=data.memory[q.id]??{q,ease:2.5,reps:0,interval:0};
  // Binary responses mapped to SM-2 grades: 2 missed, 4 slow recall, 5 fluent.
  const quality=!ok?2:seconds>(q.s==='Math'?95:71)?4:5;
  entry.reps=ok?entry.reps+1:0;entry.interval=entry.reps<2?1:entry.reps===2?6:Math.round(entry.interval*entry.ease);
  entry.ease=Math.max(1.3,entry.ease+.1-(5-quality)*(.08+(5-quality)*.02));entry.missed=!ok;entry.due=now+86400000*entry.interval;
  data.memory[q.id]=entry;
  const result={q,response,seconds,ok,xp,mult,stamp:now};run.results.push(result);
  if(!ok){data.log.unshift({id:q.id,time:now,skill:q.k,prompt:q.q,cause:''});data.log=data.log.slice(0,250)}save(data);return result;
 }
 function tag(result,cause){const data=read();const row=data.log.find(x=>x.time===result.stamp&&x.id===result.q.id);if(row){row.cause=cause;save(data)}result.cause=cause}
 function due(data=read()){return Object.values(data.memory).filter(x=>x.missed||x.due<=Date.now()).sort((a,b)=>Number(b.missed)-Number(a.missed)||a.due-b.due).map(x=>x.q)}
 function module(run){const s=run.round<2?'RW':'Math',second=run.round%2===1;if(second){const first=run.results.filter(r=>r.q.s===s);run.hard[s]=first.filter(r=>r.ok).length/first.length>=.65}
  return {questions:ForgeGen.batch(s==='RW'?27:22,{s,h:second?run.hard[s]?3:1:2}),seconds:(s==='RW'?32:35)*60,label:`${s==='RW'?'Reading & Writing':'Math'} · Module ${second?2:1}${second?run.hard[s]?' · Harder':' · Easier':''}`};
 }
 function estimate(results,hard={}){let total=0;const values={};for(const s of ['RW','Math']){const list=results.filter(r=>r.q.s===s);if(!list.length)return null;const ratio=list.filter(r=>r.ok).length/list.length;const score=Math.round((200+(hard[s]===false?470:600)*ratio)/10)*10;values[s]=score;total+=score}return {...values,total}}
 function score(run){const data=read(),value=estimate(run.results,run.hard);data.scores.unshift(value);data.scores=data.scores.slice(0,20);save(data);return value}
 function totals(data){return Object.values(data.stats).reduce((a,s)=>({n:a.n+s.n,right:a.right+s.right,seconds:a.seconds+s.seconds}),{n:0,right:0,seconds:0})}
 return {read,rank,streak,newRun,grade,correct,tag,causes,due,module,score,totals,numeric};
})();
