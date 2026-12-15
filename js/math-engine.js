const Calculator=(()=>{
 let ans=0,degrees=false,lines=['y = x^2 - 4','y = x + 2'],scale=27,cx=0,cy=0,formula='',answer='',tab='graph';
 const palette=['#8056f5','#06a595','#e34c76','#da8626','#3185f6'];
 function perm(n,k,comb){if(!Number.isInteger(n)||!Number.isInteger(k)||k<0||k>n||n>10000)return NaN;let p=1;for(let i=1;i<=k;i++)p*= (n-i+1)/(comb?i:1);return Math.round(p)}
 // Compile a bounded arithmetic grammar to closures. No evaluation of JavaScript strings.
 function compile(source){
  const src=source.toLowerCase().replace(/π/g,'pi').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/²/g,'^2').replace(/\s/g,'');
  const tokens=src.match(/\d*\.\d+|\d+\.?\d*|[a-z]+|[()+*/^!,%-]/g)||[];
  const fail=()=>{throw Error('Check numbers, operators and parentheses.')};
  if(!tokens.length||tokens.length>160||tokens.join('')!==src)fail();
  const angle=degrees?Math.PI/180:1;
  const f={sin:x=>Math.sin(x*angle),cos:x=>Math.cos(x*angle),tan:x=>Math.tan(x*angle),asin:x=>Math.asin(x)/angle,acos:x=>Math.acos(x)/angle,atan:x=>Math.atan(x)/angle,ln:Math.log,log:Math.log10,exp:Math.exp,sqrt:Math.sqrt,abs:Math.abs,floor:Math.floor,ceil:Math.ceil,round:Math.round,ncr:(n,k)=>perm(n,k,true),npr:(n,k)=>perm(n,k,false)};
  let i=0;const eat=t=>tokens[i]===t&&(i++,true);
  function parse(min=0){
   let left;const t=tokens[i++];
   if(t==='('){left=parse();if(!eat(')'))fail()}
   else if(t==='-'||t==='+'){const a=parse(3);left=t==='-'?x=>-a(x):a}
   else if(t==='x')left=x=>x;
   else if(['pi','e','ans'].includes(t)){const value={pi:Math.PI,e:Math.E,ans}[t];left=()=>value}
   else if(Number.isFinite(Number(t)))left=()=>Number(t);
   else if(Object.hasOwn(f,t)&&eat('(')){
    const a=parse(),b=eat(',')?parse():null;if(!eat(')')||!!b!==['ncr','npr'].includes(t))fail();
    left=b?x=>f[t](a(x),b(x)):x=>f[t](a(x));
   }else fail();
   while(i<tokens.length){
    let op=tokens[i];const l=left;
    if(eat('!')){left=x=>perm(l(x),l(x),false);continue}
    if(eat('%')){left=x=>l(x)/100;continue}
    const implicit=/^[a-z(\d.]/.test(op);if(implicit)op='*';
    const prec={'+':1,'-':1,'*':2,'/':2,'^':4}[op];if(!prec||prec<min)break;
    if(!implicit)i++;const right=parse(prec+(op==='^'?0:1));
    left=x=>{const a=l(x),b=right(x);switch(op){case '+':return a+b;case '-':return a-b;case '*':return a*b;case '/':return a/b;case '^':return a**b}};
   }return left;
  }
  const fun=parse();if(i!==tokens.length)fail();return fun;
 }
 const fmt=x=>Number(x.toPrecision(8)).toString();
 function open(mode=tab){tab=mode;Tools.panel('Calculator',`<div class="row tabs"><button data-c="graph" class="${mode==='graph'?'active':''}">Graph</button><button data-c="science" class="${mode==='science'?'active':''}">Scientific</button><button data-c="angle">${degrees?'DEG':'RAD'}</button></div><section id="calc"></section>`);
  const el=document.querySelector('#calc');
  document.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{if(b.dataset.c==='angle'){degrees=!degrees;open()}else open(b.dataset.c)});
  if(mode==='science'){
   el.innerHTML=`<input id="formula" aria-label="Expression" maxlength="240" autocomplete="off"><h3 id="result" aria-live="polite"></h3><div class="keys"></div><p>Use / for fractions, ^ for powers and nCr(n,k) or nPr(n,k). Trig mode also applies to graphs.</p>`;
   const input=el.querySelector('input'),result=el.querySelector('#result');input.value=formula;result.textContent=answer;input.oninput=()=>formula=input.value;
   function key(k){if(k==='='){try{if(/\bx\b/i.test(formula))throw Error('Use the graph for x.');const z=compile(formula)(NaN);if(!Number.isFinite(z))throw Error('Undefined result');ans=z;answer=fmt(ans)}catch(e){answer=e.message}result.textContent=answer;return}
    if(k==='AC'){input.value='';result.textContent=answer=''}else if(k==='⌫'){input.setRangeText('',Math.max(0,input.selectionStart-1),input.selectionEnd,'end')}else input.setRangeText(k,input.selectionStart,input.selectionEnd,'end');formula=input.value;input.focus()}
   for(const k of ['sin(','cos(','tan(','log(','ln(','sqrt(','nCr(','nPr(','!','^','(',')',',','π','ans','7','8','9','/','⌫','4','5','6','*','AC','1','2','3','-','%','0','.','e','+','=']){const b=document.createElement('button');b.textContent=k;b.onclick=()=>key(k);el.querySelector('.keys').append(b)}
   input.onkeydown=e=>{if(e.key==='Enter')key('=')};input.focus();return;
  }
  el.innerHTML=`<div id="expressions"></div><div class="row"><button id="addLine">+ Plot</button><button id="minus">−</button><button id="plus">+</button><button id="origin">Reset</button><small id="cursor"></small></div><canvas id="graph" width="840" height="680"></canvas><div id="points"></div><small>Drag to pan · Scroll to zoom · Try y &lt; sin(x), f(x) = 2^x or x = 3. Points are numerical estimates in view.</small>`;
  const canvas=el.querySelector('canvas'),ctx=canvas.getContext('2d'),W=420,H=340;ctx.scale(2,2);
  lines.forEach((line,i)=>{const row=document.createElement('div');row.className='row';const inp=document.createElement('input');inp.value=line;inp.maxLength=160;inp.style.color=palette[i];inp.setAttribute('aria-label','Plot '+(i+1));inp.oninput=()=>{lines[i]=inp.value;draw()};const del=document.createElement('button');del.textContent='×';del.onclick=()=>{lines.splice(i,1);open()};row.append(inp,del);el.querySelector('#expressions').append(row)});
  el.querySelector('#addLine').disabled=lines.length>=palette.length;el.querySelector('#addLine').onclick=()=>{lines.push('');open();el.querySelector('#expressions .row:last-child input').focus()};
  function zoom(k){scale=Math.min(4000,Math.max(.1,scale*k));draw()}
  el.querySelector('#minus').onclick=()=>zoom(.7);el.querySelector('#plus').onclick=()=>zoom(1/.7);el.querySelector('#origin').onclick=()=>{cx=cy=0;scale=27;draw()};
  const X=x=>W/2+(x-cx)*scale,Y=y=>H/2-(y-cy)*scale,xx=u=>cx+(u-W/2)/scale,yy=u=>cy-(u-H/2)/scale;
  let drag;canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?.85:1/.85)};
  canvas.onpointerdown=e=>{drag=e;canvas.setPointerCapture(e.pointerId)};canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
  canvas.onpointermove=e=>{const f=W/canvas.clientWidth;if(drag){cx-=(e.clientX-drag.clientX)*f/scale;cy+=(e.clientY-drag.clientY)*f/scale;drag=e;draw()}el.querySelector('#cursor').textContent=`${xx(e.offsetX*f).toFixed(2)}, ${yy(e.offsetY*f).toFixed(2)}`};
  function draw(){
   ctx.fillStyle='#fafbff';ctx.fillRect(0,0,W,H);ctx.font='10px sans-serif';
   const step=2**Math.ceil(Math.log2(32/scale));
   for(let i=0;i<18;i++){
    const x=(Math.ceil(xx(0)/step)+i)*step,y=(Math.ceil(yy(H)/step)+i)*step;
    ctx.fillStyle=x?'#dfe2f0':'#657197';ctx.fillRect(X(x),0,x?1:1.6,H);ctx.fillStyle=y?'#dfe2f0':'#657197';ctx.fillRect(0,Y(y),W,y?1:1.6);
    ctx.fillStyle='#4a5269';ctx.fillText(fmt(x),X(x)+2,Math.max(12,Math.min(H-3,Y(0)+12)));if(y)ctx.fillText(fmt(y),Math.max(2,Math.min(W-28,X(0)+4)),Y(y)-2);
   }
   const points=[],plots=[];
   function dot(x,y,type){if(!Number.isFinite(x+y)||X(x)<0||X(x)>W||Y(y)<0||Y(y)>H||points.length>=25)return;
    const prev=points.find(p=>Math.abs(X(p.x)-X(x))+Math.abs(Y(p.y)-Y(y))<2);
    if(prev){if(!prev.type.includes(type))prev.type+=' / '+type;return}points.push({x,y,type})}
   function roots(f,g,type){let l=xx(0),fl=f(l);for(let i=1;i<=W;i++){const r=xx(i),fr=f(r);if(fl*fr<=0&&fl!==fr){let lo=l,hi=r;for(let j=0;j<38;j++){const m=(lo+hi)/2;if(f(m)*fl>0)lo=m;else hi=m}const z=(lo+hi)/2;if(Math.abs(f(z))<1e-5)dot(z,g(z),type)}l=r;fl=fr}}
   lines.forEach((line,i)=>{const input=el.querySelectorAll('input')[i];input.classList.remove('invalid');if(!line.trim())return;
    try{const m=line.replace(/\s/g,'').replace('≤','<=').replace('≥','>=').match(/^(?:([xy]|f\(x\))(<=|>=|<|>|=))?(.+)$/i);const f=compile(m[3]),vertical=m[1]?.toLowerCase()==='x',op=m[2]||'=';
     ctx.strokeStyle=ctx.fillStyle=palette[i];ctx.lineWidth=2;ctx.setLineDash(op.includes('=')?[]:[5,3]);ctx.beginPath();
     if(vertical){const z=f(NaN);if(!Number.isFinite(z))throw Error();ctx.moveTo(X(z),0);ctx.lineTo(X(z),H);if(op!='='){ctx.globalAlpha=.14;ctx.fillRect(X(z),0,op[0]==='>'?W-X(z):-X(z),H);ctx.globalAlpha=1}plots.push({z});}
     else{let last=NaN;for(let u=0;u<=W;u++){const y=Y(f(xx(u)));if(Number.isFinite(y)){if(op!=='='){ctx.globalAlpha=.14;ctx.fillRect(u,y,1,op[0]==='>'?-y:H-y);ctx.globalAlpha=1}if(Math.abs(last-y)<H)ctx.lineTo(u,y);else ctx.moveTo(u,y)}last=y}
      roots(f,f,'Root');const delta=.001/scale;roots(x=>(f(x+delta)-f(x-delta))/(2*delta),f,'Turning point');plots.push({f});}
     ctx.stroke();
    }catch{input.classList.add('invalid')}
   });
   plots.forEach(({f,z},i)=>plots.slice(0,i).forEach(p=>{if(f&&p.f)roots(x=>f(x)-p.f(x),f,'Intersection');else if(f||p.f){const x=z??p.z;dot(x,(f||p.f)(x),'Intersection')}}));
   const list=el.querySelector('#points');list.replaceChildren();points.forEach(({x,y,type},i)=>{ctx.fillStyle='#161d31';ctx.beginPath();ctx.arc(X(x),Y(y),4,0,2*Math.PI);ctx.fill();ctx.fillText(i+1,X(x)+6,Y(y)-5);const p=document.createElement('div');p.textContent=`${i+1}. ${type}: (${+x.toFixed(5)}, ${+y.toFixed(5)})`;list.append(p)});
  }draw();
 }
 function reference(){Tools.panel('Quick reference',`<h3>Geometry</h3>${rich('Circle: $A=\\pi r^2$, $C=2\\pi r$. Arc or sector: multiply circumference or area by $\\theta/360^\\circ$.\nTriangle: $A=bh/2$, $a^2+b^2=c^2$. Angles total $180^\\circ$.\n30–60–90 sides: $1:\\sqrt{3}:2$. 45–45–90: $1:1:\\sqrt{2}$.\n$\\sin=O/H$, $\\cos=A/H$, $\\tan=O/A$.\nPrism: $V=Bh$. Cylinder: $V=\\pi r^2h$. Cone or pyramid: $V=Bh/3$. Sphere: $V=4\\pi r^3/3$.')}<h3>Algebra</h3>${rich('Slope: $(y_2-y_1)/(x_2-x_1)$. Line: $y=mx+b$.\nVertex axis: $x=-b/(2a)$. Roots: $x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}$.\nExponential change: $P(1\\pm r)^t$.')}<h3>Reading & Writing</h3><p>Join independent clauses with a period, semicolon, or comma plus a coordinating conjunction. Put a colon after a complete thought to introduce an explanation or list.</p><p>Set off nonessential descriptions on both sides. Match verbs to the head noun, not the nearest noun. An opening modifier describes the next subject.</p><p>Transitions: however signals contrast; thus signals result; for instance supplies an example.</p>`)}
 return {open,reference,compile};
})();
