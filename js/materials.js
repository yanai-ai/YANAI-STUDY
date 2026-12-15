const Materials=(()=>{
 const key='forgeDecks',load=()=>JSON.parse(localStorage.getItem(key)||'[]'),save=decks=>localStorage.setItem(key,JSON.stringify(decks));
 const uid=()=>crypto.randomUUID();let draft;
 function normalize(obj){const raw=Array.isArray(obj)?obj:obj?.cards;if(!Array.isArray(raw))throw Error('Expected a cards array.');
  const cards=raw.map(c=>{const q=c?.q??c?.term??c?.question,a=c?.a??c?.definition??c?.answer;
   if(typeof q!=='string'||!['string','number'].includes(typeof a)||!q.trim()||!String(a).trim())throw Error('Every card needs a question and an answer.');
   return {q:q.trim(),a:String(a).trim(),wrong:Array.isArray(c.wrong)?c.wrong.map(String).filter(Boolean).slice(0,3):[],why:String(c.why||'')}});
  return {id:uid(),name:String(obj.name||'Imported deck'),tags:String(obj.tags||''),cards};
 }
 function csv(text){const rows=[];let row=[],word='',quoted=false;
  for(let i=0;i<=text.length;i++){const c=text[i]??'\n';if(c==='"'){if(quoted&&text[i+1]==='"'){word+='"';i++}else quoted=!quoted}
   else if(!quoted&&(c===','||c==='\n')){row.push(word.trim());word='';if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[]}}else word+=c}
  if(quoted)throw Error('Unclosed CSV quote.');if(/^(term|question|q|front)$/i.test(rows[0]?.[0]))rows.shift();return rows.map(([q,a,why,...wrong])=>({q,a,why,wrong}));
 }
 function parse(text,ext='txt'){
  text=text.trim();if(ext==='json'||/^[\[{]/.test(text))return normalize(JSON.parse(text));
  if(ext==='csv')return normalize(csv(text));
  const cards=[];let question='';for(let line of text.split(/\r?\n/)){
   line=line.replace(/^\s*(?:#+\s*|[-*•]\s+|\d+\.\s+)/,'').replace(/\*\*/g,'').trim();if(!line)continue;
   if(/^Q(?:uestion)?:/i.test(line)){line=line.replace(/^[^:]+:/,'').trim();const [q,a]=line.split(/\s+A(?:nswer)?:\s*/i);if(a)cards.push({q,a});else question=q;continue}
   if(question){cards.push({q:question,a:line.replace(/^A(?:nswer)?:\s*/i,'')});question='';continue}
   const m=line.match(/^(.+?)(?:\s+[-–—]\s+|\s*[:=\t]\s*|\s+(?:is|are|means|refers to)\s+)(.+)$/i);
   if(m){cards.push({q:m[1],a:m[2]});continue}
   if(line.includes(',')){const [first]=csv(line);if(first?.a){cards.push(first);continue}}
   const words=line.split(/\s+/);if(words.length>=4){const term=words.reduce((a,b)=>a.length>b.length?a:b);cards.push({q:line.replace(term,'____'),a:term})}
  }if(question)throw Error('Missing answer for '+question);return normalize(cards);
 }
 function view(){const main=document.querySelector('#main');main.innerHTML=`<div class="row wrap"><h1>Study decks</h1><button class="primary" id="newDeck">+ Create deck</button></div><p>Build flashcards and quizzes from your own study materials.</p><input type="search" id="searchDeck" aria-label="Search decks" placeholder="Search decks, cards or tags"><div class="decklist" id="decks"></div>`;
  const search=main.querySelector('input'),list=main.querySelector('#decks');main.querySelector('#newDeck').onclick=()=>edit();
  function show(){const decks=load().filter(d=>[d.name,d.tags,...d.cards.map(c=>c.q+' '+c.a)].join(' ').toLowerCase().includes(search.value.toLowerCase()));
   list.innerHTML=decks.map((d,i)=>`<article class="box"><small>${esc(d.tags||'Personal')} · ${d.cards.length} cards</small><h2>${esc(d.name)}</h2><div class="row wrap">${['Flashcards','Quiz','Edit','Export','Delete'].map(label=>`<button data-deck="${i}">${label}</button>`).join('')}</div></article>`).join('')||'<div class="box">No matching decks. Create one or import a backup in the deck editor.</div>';
   list.onclick=e=>{const d=decks[e.target.dataset.deck];if(!d)return;switch(e.target.textContent){case 'Edit':edit(d);break;case 'Delete':if(confirm('Delete this deck?')){save(load().filter(x=>x.id!==d.id));show()}break;case 'Export':{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}));a.download=d.name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);break}default:App.custom(d,e.target.textContent==='Flashcards')}};
  }search.oninput=show;show();
 }
 function edit(deck){draft=deck||{id:uid(),name:'',tags:'',cards:[]};const main=document.querySelector('#main');main.innerHTML=`<div class="row wrap"><h1>Deck editor</h1><button id="cancel">Cancel</button><button id="saveDeck" class="primary">Save deck</button></div><div class="box stack"><label>Deck name<input id="deckName" value="${esc(draft.name)}"></label><label>Tags<input id="tags" value="${esc(draft.tags)}"></label><label>Paste notes, term - definition, formulas, or Q: / A: pairs<textarea rows="5" id="paste"></textarea></label><div class="row wrap"><button id="convert">Extract cards</button><input aria-label="Upload material" id="upload" type="file" accept=".txt,.md,.csv,.json"></div><small>Uploads append cards. Review extracted text before saving. Quizzes use alternate answers from your deck unless you specify distractors.</small></div><div class="row"><h2 id="cardCount"></h2><button id="manual">+ Manual card</button></div><div id="cards"></div>`;
  const $=s=>main.querySelector('#'+s);
  function render(){ $('cardCount').textContent=draft.cards.length+' cards';$('cards').innerHTML=draft.cards.map((c,i)=>`<article data-card="${i}" class="box stack"><div class="row"><strong>Card ${i+1}</strong><button>Remove</button></div>${[['q','Question or term'],['a','Answer'],['wrong','Optional distractors (one per line)'],['why','Explanation']].map(([k,label])=>`<label>${label}<textarea rows="${k==='wrong'?3:2}" data-field="${k}">${esc(k==='wrong'?c.wrong.join('\n'):c[k])}</textarea></label>`).join('')}</article>`).join('')}
  $('cards').oninput=e=>{const field=e.target.dataset.field;if(field)draft.cards[e.target.closest('article').dataset.card][field]=field==='wrong'?e.target.value.split('\n'):e.target.value};
  $('cards').onclick=e=>{if(e.target.tagName==='BUTTON'){draft.cards.splice(+e.target.closest('article').dataset.card,1);render()}};
  function append(text,ext){try{const d=parse(text,ext);if(!d.cards.length)throw Error('No complete cards found.');if(!$('deckName').value&&d.name!=='Imported deck')$('deckName').value=d.name;if(!$('tags').value)$('tags').value=d.tags;draft.cards.push(...d.cards);render();toast(`${d.cards.length} cards added`);$('paste').value=''}catch(e){toast(e.message)}}
  $('convert').onclick=()=>append($('paste').value);$('upload').onchange=e=>{const file=e.target.files[0];if(!file)return;const reader=new FileReader();reader.onerror=()=>toast('Unable to read file.');reader.onload=()=>{if($('cards'))append(reader.result,file.name.split('.').pop().toLowerCase())};reader.readAsText(file);e.target.value=''};
  $('manual').onclick=()=>{draft.cards.push({q:'',a:'',wrong:[],why:''});render();$('cards').lastChild.querySelector('textarea').focus()};$('cancel').onclick=view;
  $('saveDeck').onclick=()=>{const name=$('deckName').value.trim();if(!name||!draft.cards.length)return toast('Add a name and at least one card.');const d=normalize({...draft,name,tags:$('tags').value});d.id=draft.id;save([...load().filter(x=>x.id!==d.id),d]);view()};render();
 }
 function questions(deck,flash){return ForgeGen.shuffle(deck.cards.map((card,i)=>{const wrong=[...new Set([...card.wrong,...ForgeGen.shuffle(deck.cards.map(c=>c.a))])].filter(s=>s!==card.a).slice(0,3);
  if(!flash&&wrong.length<3)throw Error('Add four distinct answers or three distractors per question.');
  return {custom:true,s:'Custom',d:deck.name,k:'Custom deck',id:`${deck.id}:${i}`,p:deck.name,q:card.q,c:card.a,flash,a:flash?null:ForgeGen.shuffle([card.a,...wrong]),sol:card.why||`${card.q} → ${card.a}`,tip:'Recall the pair without looking, then check it again tomorrow.',traps:wrong.map(w=>{const pair=deck.cards.find(c=>c.a===w);return pair?'The deck pairs this answer with: '+pair.q:'An alternate answer, not the one recorded on this card.'}),wrong};}))}
 return {view,questions,parse};
})();
