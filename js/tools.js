const Tools=(()=>{
 let notes={},drawings={},selection,clock,deadline,hidden=false;
 function close(){document.querySelector('#drawer').hidden=true;document.body.classList.remove('docked')}
 function panel(name,content){const d=document.querySelector('#drawer');d.hidden=false;d.innerHTML=`<div class="row"><h2>${name}</h2><button id="dock">Dock</button><button aria-label="Close tool" id="closeTool">×</button></div>${content}`;d.querySelector('#closeTool').onclick=close;d.querySelector('#dock').onclick=()=>{document.body.classList.toggle('docked');d.querySelector('#dock').textContent=document.body.classList.contains('docked')?'Float':'Dock'};d.querySelector('#dock').textContent=document.body.classList.contains('docked')?'Float':'Dock'}
 function sketch(id){const state=drawings[id]??={paths:[],grid:true};let color='#233050',tool='pen',path;
  panel('Sketchpad',`<div class="row wrap">${['pen','line','circle','triangle','eraser','grid','undo','clear'].map(s=>`<button data-pen="${s}">${s}</button>`).join('')}</div><div class="row">${['#233050','#7745ff','#009779','#df335b','#e59513'].map(c=>`<button aria-label="Ink ${c}" class="swatch" style="background:${c}" data-ink="${c}"></button>`).join('')}</div><canvas id="pad" width="900" height="900"></canvas><small>Drawing saved for this question during the session.</small>`);
  const pad=document.querySelector('#pad'),ctx=pad.getContext('2d');ctx.lineCap=ctx.lineJoin='round';
  function paint(){ctx.clearRect(0,0,900,900);pad.classList.toggle('grid',state.grid);
   document.querySelectorAll('[data-pen]').forEach(b=>b.classList.toggle('active',b.dataset.pen===tool||b.dataset.pen==='grid'&&state.grid));document.querySelectorAll('[data-ink]').forEach(b=>b.classList.toggle('active',b.dataset.ink===color));
   state.paths.forEach(({pts,tool,color})=>{if(tool==='clear'){ctx.clearRect(0,0,900,900);return}const [x,y]=pts[0],[u,v]=pts.at(-1);ctx.globalCompositeOperation=tool==='eraser'?'destination-out':'source-over';ctx.strokeStyle=color;ctx.lineWidth=tool==='eraser'?40:5;ctx.beginPath();
    if(tool==='circle')ctx.arc(x,y,Math.hypot(u-x,v-y),0,Math.PI*2);
    else{ctx.moveTo(x,y);if(tool==='triangle'){ctx.lineTo(x,v);ctx.lineTo(u,v);ctx.closePath()}else if(tool==='line')ctx.lineTo(u,v);else pts.forEach(p=>ctx.lineTo(...p))}ctx.stroke()});
  }
  document.querySelectorAll('[data-pen]').forEach(b=>b.onclick=()=>{const p=b.dataset.pen;if(p==='grid')state.grid=!state.grid;else if(p==='undo')state.paths.pop();else if(p==='clear')state.paths.push({tool:p});else tool=p;paint()});
  document.querySelectorAll('[data-ink]').forEach(b=>b.onclick=()=>{color=b.dataset.ink;if(tool==='eraser')tool='pen';paint()});
  const pt=e=>[e.offsetX*900/pad.clientWidth,e.offsetY*900/pad.clientHeight];pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);path={tool,color,pts:[pt(e)]};state.paths.push(path);paint()};pad.onpointermove=e=>{if(path){path.pts.push(pt(e));paint()}};pad.onpointerup=pad.onpointercancel=()=>path=null;paint();
 }
 // Stable offsets count a formula as one atomic unit, never split a KaTeX subtree.
 function annotate(id){const root=document.querySelector('#passage'),bar=document.querySelector('#marks'),margin=document.querySelector('#margin');if(!root)return;
  const source=root.innerHTML;notes[id]??=[];selection=null;
  function units(){const out=[];let i=0;function walk(node){if(node.nodeType===3||node.matches?.('.math')){const length=node.nodeType===3?node.length:1;out.push({node,start:i,end:i+length});i+=length}else node.childNodes.forEach(walk)}walk(root);return out}
  function render(){root.innerHTML=source;margin.replaceChildren();const parts=units();
   for(const {node,start,end} of parts){const spans=notes[id].filter(m=>m.l<end&&m.r>start).sort((a,b)=>a.l-b.l);if(!spans.length)continue;
    if(node.nodeType!==3){node.dataset.mark=spans[0].color;continue}
    let cursor=0;const fragment=document.createDocumentFragment();for(const m of spans){const a=Math.max(m.l-start,0),b=Math.min(m.r,end)-start;fragment.append(node.data.slice(cursor,a));const mark=document.createElement('mark');mark.dataset.mark=m.color;mark.textContent=node.data.slice(a,b);fragment.append(mark);cursor=b}fragment.append(node.data.slice(cursor));node.replaceWith(fragment)}
   notes[id].forEach((m,i)=>{const b=document.createElement('button');b.dataset.mark=m.color;b.textContent=`${m.text||'Highlight '+(i+1)} ×`;b.title='Remove highlight and note';b.onclick=()=>{notes[id].splice(i,1);render()};margin.append(b)});
  }
  function capture(){const s=getSelection();if(!s.rangeCount||s.isCollapsed||!root.contains(s.anchorNode)||!root.contains(s.focusNode))return;const r=s.getRangeAt(0),arr=units().filter(u=>r.intersectsNode(u.node));if(!arr.length)return;
   const a=arr[0],b=arr.at(-1);selection={l:a.start+(a.node===r.startContainer?r.startOffset:0),r:b.node===r.endContainer?b.start+r.endOffset:b.end};}
  root.onpointerup=root.onkeyup=capture;
  bar.innerHTML=['yellow','pink','blue'].map(c=>`<button data-color="${c}" data-mark="${c}" aria-label="Highlight ${c}"></button>`).join('')+'<button data-color="note">+ Note</button><button data-color="remove">Remove</button>';
  bar.onpointerdown=capture;bar.onclick=e=>{const color=e.target.dataset.color;if(!color)return;if(!selection)return toast('Select passage text first.');const {l,r}=selection;if(r<=l)return;
   const text=color==='note'?prompt('Margin note'):'';if(text===null)return;
   const next=[];for(const m of notes[id]){if(m.r<=l||m.l>=r)next.push(m);else{if(m.l<l)next.push({...m,r:l});if(m.r>r)next.push({...m,l:r})}}
   if(color!=='remove')next.push({l,r,text,color:color==='note'?'yellow':color});notes[id]=next;selection=null;render()};render();
 }
 function timer(seconds,done){clearInterval(clock);deadline=Date.now()+seconds*1000;const tick=()=>{const left=Math.max(0,Math.ceil((deadline-Date.now())/1000)),b=document.querySelector('#timer');if(b){b.textContent=hidden?'Show time':`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;b.classList.toggle('danger',left<60&&!hidden);b.onclick=()=>{hidden=!hidden;tick()}}if(!left){clearInterval(clock);done()}};clock=setInterval(tick,250);tick()}
 function stop(){clearInterval(clock);close()}
 function reset(){stop();notes={};drawings={};hidden=false}
 function toggle(set,i){set.has(i)?set.delete(i):set.add(i)}
 return {panel,close,sketch,annotate,timer,stop,reset,toggle};
})();
