const DATA_FILE = 'data.json';
let state = { tasks: [], history: [], sessions: [] };

// Helpers
const qs = s=>document.querySelector(s);

// Salvar e carregar estado
function saveState(){
  localStorage.setItem('agenda_state', JSON.stringify(state));
  pushHistory('Estado salvo');
}
function loadState(){
  const saved = localStorage.getItem('agenda_state');
  if(saved){
    state = JSON.parse(saved);
    return Promise.resolve();
  }
  return fetch(DATA_FILE)
    .then(r=>r.json())
    .then(data=>{ state = data; pushHistory('Carregou do data.json'); })
    .catch(()=>{ state = {tasks:[],history:[],sessions:[]}; });
}
function pushHistory(action){
  state.history.unshift({ts:new Date().toISOString(), action});
  if(state.history.length>50) state.history.length=50;
  renderHistory();
}

// Calendário
let current = new Date();
function renderMonth(){
  const cal = qs('#calendar');
  cal.innerHTML='';
  const year=current.getFullYear(), month=current.getMonth();
  const first = new Date(year, month, 1);
  const startDay = first.getDay();
  const daysIn = new Date(year, month+1, 0).getDate();
  qs('#monthLabel').textContent = first.toLocaleString('pt-BR',{month:'long',year:'numeric'});
  for(let i=0;i<startDay;i++) cal.appendChild(document.createElement('div'));
  for(let d=1; d<=daysIn; d++){
    const el=document.createElement('div');
    el.className='day';
    const date=new Date(year,month,d);
    const dateStr=date.toISOString().slice(0,10);
    if(date.toDateString()===new Date().toDateString()) el.classList.add('today');
    el.innerHTML=`<div class="date">${d}</div>`;
    const tasks=(state.tasks||[]).filter(t=>t.date===dateStr);
    tasks.forEach(t=>{ const span=document.createElement('div'); span.textContent=t.title; el.appendChild(span); });
    el.addEventListener('click', ()=>{ qs('#taskDate').value=dateStr; qs('#taskTitle').focus(); });
    cal.appendChild(el);
  }
}

// Tarefas
function renderTasks(){
  const upcoming=qs('#upcomingList'), important=qs('#importantList');
  upcoming.innerHTML=''; important.innerHTML='';
  (state.tasks||[]).forEach(t=>{
    const li=document.createElement('li');
    li.textContent=`${t.date||''} ${t.title}`;
    if(t.priority==='high') li.classList.add('high');
    const del=document.createElement('button');
    del.textContent='✕'; del.className='btn small ghost';
    del.onclick=()=>{ state.tasks=state.tasks.filter(x=>x.id!==t.id); pushHistory('Removeu '+t.title); saveState(); renderAll(); };
    li.appendChild(del);
    if(t.priority==='high') important.appendChild(li); else upcoming.appendChild(li);
  });
}

// Alertas
function renderAlerts(){
  const ul=qs('#dueSoon'); ul.innerHTML='';
  const now=new Date();
  (state.tasks||[]).forEach(t=>{
    if(!t.date) return;
    const diff=(new Date(t.date)-now)/(1000*60*60*24);
    if(diff>=0 && diff<=3){
      const li=document.createElement('li');
      li.textContent=`${t.title} vence em ${Math.ceil(diff)} dia(s)`;
      ul.appendChild(li);
    }
  });
}

// Histórico
function renderHistory(){
  const ul=qs('#actionHistory'); ul.innerHTML='';
  (state.history||[]).forEach(h=>{
    const li=document.createElement('li');
    li.textContent=`${new Date(h.ts).toLocaleString()} — ${h.action}`;
    ul.appendChild(li);
  });
}

// Timer
let timerInterval=null, elapsed=0, running=false;
function formatTime(s){const h=Math.floor(s/3600),m=Math.floor((s%3600)/60),sec=s%60;return [h,m,sec].map(v=>String(v).padStart(2,'0')).join(':');}
function startTimer(){ if(running) return; running=true; timerInterval=setInterval(()=>{ elapsed++; qs('#timerDisplay').textContent=formatTime(elapsed); },1000); }
function pauseTimer(){ running=false; clearInterval(timerInterval); }
function resetTimer(){ pauseTimer(); elapsed=0; qs('#timerDisplay').textContent='00:00:00'; }
function saveSession(){ const label=qs('#sessionLabel').value.trim()||'Geral'; if(elapsed===0) return; state.sessions.unshift({label,seconds:elapsed,created:new Date().toISOString()}); pushHistory('Sessão: '+label); resetTimer(); saveState(); renderSessions(); }
function renderSessions(){ const ul=qs('#studyHistory'); ul.innerHTML=''; (state.sessions||[]).forEach(s=>{ const li=document.createElement('li'); li.textContent=`${s.label} — ${formatTime(s.seconds)}`; ul.appendChild(li); }); }

// Exportar
function exportJSON(){ const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='agenda.json'; a.click(); URL.revokeObjectURL(url); }

function renderAll(){ renderMonth(); renderTasks(); renderAlerts(); renderHistory(); renderSessions(); }

// Eventos
window.addEventListener('DOMContentLoaded',()=>{
  loadState().then(()=>renderAll());
  qs('#prevMonth').onclick=()=>{ current.setMonth(current.getMonth()-1); renderMonth(); };
  qs('#nextMonth').onclick=()=>{ current.setMonth(current.getMonth()+1); renderMonth(); };
  qs('#taskForm').onsubmit=e=>{ e.preventDefault(); const title=qs('#taskTitle').value, date=qs('#taskDate').value, priority=qs('#taskPriority').value; state.tasks.push({id:Date.now(),title,date,priority}); pushHistory('Adicionou '+title); saveState(); renderAll(); e.target.reset(); };
  qs('#exportBtn').onclick=exportJSON;
  qs('#clearBtn').onclick=()=>{ if(confirm('Limpar tudo?')){ state={tasks:[],history:[],sessions:[]}; saveState(); renderAll(); } };
  qs('#startTimer').onclick=startTimer;
  qs('#pauseTimer').onclick=pauseTimer;
  qs('#resetTimer').onclick=resetTimer;
  qs('#saveSession').onclick=saveSession;
});
