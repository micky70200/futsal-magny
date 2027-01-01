const KEY='magny-futsal-champ-v1';
const DEFAULT_TEAMS=['Magny Vernois (1)','Magny Vernois (2)','Franchevelle (1)','Franchevelle (2)','Pays Minier (2)','Héricourt (2)'];
const PAIRS=[[5,0],[1,3],[2,4],[0,3],[4,5],[1,2],[3,4],[0,1],[2,5],[4,0],[2,3],[5,1],[0,2],[1,4],[3,5]];
const LETTERS=['A','B','C','D','E','F'];
const ORDER_LABELS=PAIRS.map(([a,b])=>`${LETTERS[a]}/${LETTERS[b]}`);

function makePlateau(name,date,startHour='09:00',slotMin=10){
  return{
    id:'p-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),
    name,date,startHour,slotMin,
    teams:[...DEFAULT_TEAMS],
    letters:Array(6).fill(''),
    qualified:[],
    rosters:[[],[]],
    matches:PAIRS.map(([a,b])=>({a,b,x:'',y:'',events:[]}))
  };
}

let state;
try{state=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!state||!Array.isArray(state.plateaux)||!state.plateaux.length){
  state={activeId:null,plateaux:[makePlateau('Plateau 1 · Citers','2027-01-10','09:00',10)]};
  state.activeId=state.plateaux[0].id;
}

let page='Plateaux';
const main=document.getElementById('main'),nav=document.getElementById('nav');
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){alert('Stockage plein : exporte en JSON')}}
const cur=()=>state.plateaux.find(p=>p.id===state.activeId)||state.plateaux[0];

function slotTime(startHour,slotMin,i){
  const [h,m]=startHour.split(':').map(Number);
  const tot=(h||9)*60+(m||0)+i*slotMin;
  return `${String(Math.floor(tot/60)%24).padStart(2,'0')} h ${String(tot%60).padStart(2,'0')}`;
}

function computeStats(p){
  const stats=p.teams.map((t,idx)=>({idx,t,j:0,v:0,n:0,d:0,bp:0,bc:0,pts:0}));
  p.matches.forEach(m=>{
    if(m.x===''||m.y==='')return;
    const a=stats[m.a],b=stats[m.b],x=+m.x,y=+m.y;
    if(!a||!b||Number.isNaN(x)||Number.isNaN(y))return;
    a.j++;b.j++;a.bp+=x;a.bc+=y;b.bp+=y;b.bc+=x;
    if(x>y){a.v++;a.pts+=3;b.d++}else if(y>x){b.v++;b.pts+=3;a.d++}else{a.n++;b.n++;a.pts++;b.pts++}
  });
  return stats.sort((a,b)=>b.pts-a.pts||(b.bp-b.bc)-(a.bp-a.bc)||b.bp-a.bp);
}

function go(p){page=p;render();scrollTo(0,0)}

function render(){
  const p=cur();
  nav.innerHTML=['Plateaux','Équipes','Matchs','Classement'].map(tab=>`<button class="${page===tab?'active':''}" data-go="${tab}">${tab}</button>`).join('');
  nav.querySelectorAll('button').forEach(b=>b.onclick=()=>go(b.dataset.go));
  let h='';

  if(page==='Plateaux'){
    h=`<h2>Championnat · Plateaux</h2>
    <div class="card">
      <label>Nouveau plateau / week-end<input id="pName" placeholder="Ex: Plateau 2 · Luxeuil"></label>
      <label>Date<input id="pDate" type="date" value="2027-01-24"></label>
      <button id="addPlateau">Ajouter ce plateau</button>
      <button id="exportAll">Exporter JSON complet</button>
    </div>`+state.plateaux.map(pl=>`
      <div class="card">
        <b>${safe(pl.name)}</b> <span class="muted">· ${safe(pl.date)}</span>
        <p class="muted">Qualifiés cochés : ${pl.qualified.length ? pl.qualified.map(i=>safe(pl.teams[i])).join(', ') : 'aucun'}</p>
        <button data-pick="${pl.id}">${pl.id===p.id?'Actif':'Sélectionner'}</button>
        ${state.plateaux.length>1?`<button data-delp="${pl.id}">Supprimer</button>`:''}
      </div>`).join('');
  }

  if(page==='Équipes'){
    h=`<h2>${safe(p.name)} · Lettres & qualifs</h2><div class="card">`+
      p.teams.map((t,i)=>`
        <div class="row">
          <input data-tname="${i}" value="${safe(t)}" style="flex:1">
          <select data-letter="${i}"><option value="">Lettre</option>${LETTERS.map(l=>`<option ${p.letters[i]===l?'selected':''}>${l}</option>`).join('')}</select>
          <label><input type="checkbox" data-qual="${i}" ${p.qualified.includes(i)?'checked':''}> Qualifié</label>
        </div>`).join('')+`</div>`+
      [0,1].map(i=>`<div class="card"><b>Effectif ${safe(p.teams[i])}</b><textarea data-roster="${i}" rows="5" style="width:100%">${safe((p.rosters[i]||[]).join('\n'))}</textarea><button data-save="${i}">Enregistrer</button></div>`).join('');
  }

  if(page==='Matchs'){
    h=`<h2>${safe(p.name)} · 15 matchs</h2>`+p.matches.map((m,i)=>`
      <div class="card">
        <b>Match ${i+1} (${ORDER_LABELS[i]}) · ${slotTime(p.startHour,p.slotMin,i)}</b>
        <p>${safe(p.letters[m.a]||LETTERS[m.a])} ${safe(p.teams[m.a])} <b>vs</b> ${safe(p.letters[m.b]||LETTERS[m.b])} ${safe(p.teams[m.b])}</p>
        <div class="grid">
          <label>Score 1<input type="number" min="0" max="99" data-score="${i}:x" value="${m.x}"></label>
          <label>Score 2<input type="number" min="0" max="99" data-score="${i}:y" value="${m.y}"></label>
        </div>
        ${m.a<2||m.b<2?`<button data-event="${i}">Buteurs / cartons (${m.events.length})</button>`:''}
      </div>`).join('');
  }

  if(page==='Classement'){
    const stats=computeStats(p);
    const ev=p.matches.flatMap(m=>m.events||[]);
    h=`<h2>Classement · ${safe(p.name)}</h2><div class="card scroll"><table><tr><th>Équipe</th><th>J</th><th>V</th><th>N</th><th>D</th><th>BP</th><th>BC</th><th>Pts</th><th>Q</th></tr>`+
      stats.map(s=>`<tr><td>${safe(s.t)}</td><td>${s.j}</td><td>${s.v}</td><td>${s.n}</td><td>${s.d}</td><td>${s.bp}</td><td>${s.bc}</td><td><b>${s.pts}</b></td><td>${p.qualified.includes(s.idx)?'✅':''}</td></tr>`).join('')+
      `</table></div><h2>Stats Magny</h2>`+[0,1].map(i=>`<div class="card"><b>${safe(p.teams[i])}</b> — ${stats.find(s=>s.idx===i)?.bp||0} buts<br>${ev.filter(e=>e.team===i).map(e=>`${safe(e.player)} (${safe(e.kind)}${e.minute?` ${e.minute}'`:''})`).join(', ')||'Aucun événement'}</div>`).join('');
  }

  main.innerHTML=h;

  const addP=document.getElementById('addPlateau');
  if(addP)addP.onclick=()=>{
    const name=(document.getElementById('pName').value||'').trim()||`Plateau ${state.plateaux.length+1}`;
    const date=document.getElementById('pDate').value||'';
    const np=makePlateau(name,date);
    state.plateaux.push(np);state.activeId=np.id;save();render();
  };
  const exp=document.getElementById('exportAll');
  if(exp)exp.onclick=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='futsal-championnat.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  main.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{state.activeId=b.dataset.pick;save();go('Matchs')});
  main.querySelectorAll('[data-delp]').forEach(b=>b.onclick=()=>{
    if(state.plateaux.length<=1)return;
    state.plateaux=state.plateaux.filter(x=>x.id!==b.dataset.delp);
    if(state.activeId===b.dataset.delp)state.activeId=state.plateaux[0].id;
    save();render();
  });
  main.querySelectorAll('[data-tname]').forEach(el=>el.onchange=()=>{p.teams[+el.dataset.tname]=el.value.trim()||DEFAULT_TEAMS[+el.dataset.tname];save()});
  main.querySelectorAll('[data-letter]').forEach(el=>el.onchange=()=>{
    const i=+el.dataset.letter,v=el.value;
    if(v&&p.letters.some((x,j)=>x===v&&j!==i)){alert('Lettre déjà attribuée');render();return}
    p.letters[i]=v;save();
  });
  main.querySelectorAll('[data-qual]').forEach(el=>el.onchange=()=>{
    const i=+el.dataset.qual;
    if(el.checked){if(!p.qualified.includes(i))p.qualified.push(i)}else{p.qualified=p.qualified.filter(x=>x!==i)}
    save();
  });
  main.querySelectorAll('[data-save]').forEach(b=>b.onclick=()=>{
    const i=+b.dataset.save;
    p.rosters[i]=main.querySelector(`[data-roster="${i}"]`).value.split('\n').map(s=>s.trim()).filter(Boolean);
    save();alert('Présences enregistrées');
  });
  main.querySelectorAll('[data-score]').forEach(el=>el.onchange=()=>{
    const [i,k]=el.dataset.score.split(':'),v=el.value;
    if(v!==''&&(!Number.isInteger(+v)||+v<0||+v>99)){alert('Score invalide');render();return}
    p.matches[+i][k]=v;save();
  });
  main.querySelectorAll('[data-event]').forEach(b=>b.onclick=()=>events(+b.dataset.event));
}

function events(idx){
  const p=cur(),m=p.matches[idx],eligible=[m.a,m.b].filter(n=>n<2);
  main.innerHTML=`<button id="back">Retour aux matchs</button><h2>Match ${idx+1} (${ORDER_LABELS[idx]})</h2>
    <div class="card">
      <label>Équipe<select id="team">${eligible.map(n=>`<option value="${n}">${safe(p.teams[n])}</option>`).join('')}</select></label>
      <label>Joueur<input id="player" placeholder="Nom"></label>
      <label>Événement<select id="kind"><option>But</option><option>Carton jaune</option><option>Carton rouge</option></select></label>
      <label>Minute<input id="minute" type="number" min="0" max="20"></label>
      <button id="add">Ajouter</button>
    </div>
    <div class="card">${m.events.map((e,j)=>`<div class="row"><span>${safe(e.player)} · ${safe(e.kind)} · ${e.minute||'?'}'</span><button data-del="${j}">Retirer</button></div>`).join('')}</div>`;
  document.getElementById('back').onclick=()=>go('Matchs');
  document.getElementById('add').onclick=()=>{
    const player=document.getElementById('player').value.trim(),minute=document.getElementById('minute').value;
    if(!player){alert('Indique un joueur');return}
    m.events.push({team:+document.getElementById('team').value,player,kind:document.getElementById('kind').value,minute});
    save();events(idx);
  };
  main.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{m.events.splice(+b.dataset.del,1);save();events(idx)});
}

render();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
