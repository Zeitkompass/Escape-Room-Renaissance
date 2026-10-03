import { useEffect, useMemo, useState } from 'react';
import { chapters, finalCopy, introCopy, type Chapter, type Task } from './escapeRoomData';

type Save = { opened:boolean; completed:string[]; current:string|null; taskIndex:Record<string,number>; unlocked:boolean; finale:boolean };
const KEY='manuskript-escape-room-v1';
const initial:Save={opened:false,completed:[],current:null,taskIndex:{},unlocked:false,finale:false};
function loadSave():Save{try{const raw=localStorage.getItem(KEY);return raw?{...initial,...JSON.parse(raw)}:initial}catch{return initial}}
function App(){
  const [save,setSave]=useState<Save>(loadSave);
  const [view,setView]=useState<'welcome'|'overview'|'chapter'|'code'|'finale'>(save.finale?'finale':save.unlocked?'code':save.opened?'overview':'welcome');
  const [attempt,setAttempt]=useState<string[]>([]);
  const [feedback,setFeedback]=useState<{ok:boolean;text:string}|null>(null);
  const [hint,setHint]=useState(0);
  const [orderList,setOrderList]=useState<string[]>([]);
   const [code,setCode]=useState<string[]>(Array(8).fill(''));
  const [codeError,setCodeError]=useState(false);
  const [helpLevel,setHelpLevel]=useState(0);
  const [reflection,setReflection]=useState('');
  const [showSolution,setShowSolution]=useState(false);
  useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch{/* Storage can be disabled; the session remains usable. */}},[save]);
  const chapter=useMemo(()=>chapters.find(c=>c.id===save.current)??null,[save.current]);
  const index=chapter?(save.taskIndex[chapter.id]??0):0;
  const task=chapter?.tasks[index]??null;
  const completedCount=save.completed.length;
  function update(patch:Partial<Save>){setSave(old=>({...old,...patch}))}
  function openChapter(c:Chapter){const taskIndex=save.completed.includes(c.id)?0:(save.taskIndex[c.id]??0);update({opened:true,current:c.id,taskIndex:{...save.taskIndex,[c.id]:taskIndex}});setView('chapter');setAttempt([]);setFeedback(null);setHint(0);setOrderList([...c.tasks[taskIndex]?.items??[]])}
  function back(){setView('overview');setAttempt([]);setFeedback(null);setHint(0)}
  function reset(){if(window.confirm('Möchtest du wirklich neu starten? Dein gespeicherter Fortschritt wird gelöscht.')){try{localStorage.removeItem(KEY)}catch{/* Die aktuelle Sitzung lässt sich trotzdem zurücksetzen. */}setSave(initial);setView('welcome');setAttempt([]);setCode(Array(8).fill(''));setFeedback(null);setHint(0);setOrderList([]);setHelpLevel(0);setReflection('');setShowSolution(false);setCodeError(false)}}
  function start(){update({opened:true});setView('overview')}
  function checkTask(){
    if(!chapter||!task)return;
    let answer=[...attempt];
    if(task.type==='order')answer=[...orderList];
     const normalize=(a:string[])=>a.map(x=>x.trim().toLocaleLowerCase('de'));
     const submitted=normalize(answer);
     const expected=normalize(task.correct);
     if(task.type==='multi'){submitted.sort();expected.sort()}
     const ok=JSON.stringify(submitted)===JSON.stringify(expected);
    if(!ok){setFeedback({ok:false,text:task.error});return}
    setFeedback({ok:true,text:task.success||'Richtig!'});
  }
  function continueTask(){
    if(!chapter||!feedback?.ok)return;
    const next=index+1;
    if(next>=chapter.tasks.length){
      const complete=[...new Set([...save.completed,chapter.id])];
      const all=complete.length===chapters.length;
      update({completed:complete,taskIndex:{...save.taskIndex,[chapter.id]:next},unlocked:all,current:chapter.id});
      setAttempt([]);setFeedback(null);setView(all?'code':'overview');
      return;
    }
    update({taskIndex:{...save.taskIndex,[chapter.id]:next}});
    setAttempt([]);setFeedback(null);setHint(0);setOrderList([...chapter.tasks[next].items]);
  }
  function selectValue(key:string,value:string,multi=false){
    setFeedback(null);
    setAttempt(old=>multi?(old.includes(value)?old.filter(v=>v!==value):[...old,value]):[...old.filter((_,i)=>i!==Number(key)),value]);
  }
  function moveItem(from:number,to:number){if(to<0||to>=orderList.length)return;const list=[...orderList];[list[from],list[to]]=[list[to],list[from]];setOrderList(list);setFeedback(null)}
  function submitCode(){
    if(code.join('').replace(/\s/g,'').toLocaleUpperCase('de')==='NEUEZEIT'){update({finale:true});setView('finale');setCodeError(false)}
    else setCodeError(true);
  }
  const header=<header className="topbar">
    <button className="brand" onClick={back} aria-label="Zur Manuskriptübersicht">Das verschollene Manuskript</button>
    <nav className="progress-nav" aria-label="Kapitel-Fortschritt">{chapters.map(c=><button key={c.id} className={`progress-chip ${save.completed.includes(c.id)?'done':''} ${save.current===c.id&&view==='chapter'?'active':''}`} onClick={()=>openChapter(c)}>{save.completed.includes(c.id)?'✓ ':''}{c.short}</button>)}</nav>
    <div className="symbols-count" aria-live="polite">Geheimzeichen: {completedCount*2} / 8</div>
  </header>;
  return <main className="app">{header}
    <div className="shell">
      {view==='welcome'&&<section className="intro">
        <div className="intro-copy"><div className="eyebrow">Ein Geschichts-Escape-Room · um 1500</div><h1>Das verschollene Manuskript</h1><p><strong>Eine neue Zeit beginnt</strong></p>{introCopy.map((p,i)=><p key={i}>{p}</p>)}<button className="btn wine" onClick={start}>Manuskript öffnen</button></div>
        <div className="manuscript-art" aria-label="Aufgeschlagenes Manuskript in einem Gelehrtenzimmer"><div className="page-sheet"><div className="eyebrow">Anno Domini · 1500</div><div className="orb"><i/></div><div style={{fontFamily:'Playfair Display',fontSize:22}}>De mundo novo</div><div style={{marginTop:9,color:'#75603d'}}>—— ✦ ——</div></div></div>
      </section>}
      {view==='overview'&&<section className="page">
        <div className="overview-top"><div><div className="eyebrow">Das Manuskript · Übersicht</div><h2>Vier Seiten warten auf euch</h2><p className="subhead">Bearbeitet die Kapitel in beliebiger Reihenfolge. Eure Lernlandkarte darf euch helfen.</p></div><button className="btn secondary" onClick={reset}>Neu starten</button></div>
         <div className="chapter-grid">{chapters.map((c,i)=>{const started=save.current===c.id||(save.taskIndex[c.id]??0)>0;return <button key={c.id} className="chapter-card" onClick={()=>openChapter(c)}><div><div className="chapter-mark">Siegel {String(i+1).padStart(2,'0')} · {save.completed.includes(c.id)?'abgeschlossen':started?'begonnen':'noch nicht begonnen'}</div><h3>{c.title}</h3><p>{c.description}</p></div><span className="status"><span className="status-dot">{save.completed.includes(c.id)?'✓':started?'◐':'○'}</span>{save.completed.includes(c.id)?'Abgeschlossen':'Kapitel öffnen'}</span></button>})}</div>
         {completedCount>0&&<section className="seal-wrap" aria-label="Gesammelte Geheimzeichen">{chapters.filter(c=>save.completed.includes(c.id)).flatMap(c=>c.symbols).map((s,i)=><div className="seal" key={s}><SymbolMark file={s} number={chapters.filter(c=>save.completed.includes(c.id)).flatMap(c=>c.symbols).indexOf(s)+1} /><small>{s}</small></div>)}<p>Ihr habt Zeichen des Manuskripts gefunden. Übertragt sie mit eurer Übersetzungsschablone.</p></section>}
        {save.unlocked&&<div className="completion-note">Alle vier Seiten sind rekonstruiert. Die letzte Seite wartet auf den Code <button className="btn" onClick={()=>setView('code')}>Code eingeben</button></div>}
      </section>}
      {view==='chapter'&&chapter&&task&&<section className="page">
        <div className="page-head"><div><div className="eyebrow">{chapter.title} · Aufgabe {index+1} von {chapter.tasks.length}</div><h2>{chapter.title}</h2><p className="subhead">{chapter.content[0]}</p></div><button className="btn secondary" onClick={back}>Zur Übersicht</button></div>
        <div className="workbench"><section className="task-panel">
          <div className="stepper"><span>Manuskriptseite {chapters.indexOf(chapter)+1}</span><span>{index+1} / {chapter.tasks.length}</span></div>
           <TaskView task={task} attempt={attempt} setAttempt={setAttempt} orderList={orderList} moveItem={moveItem} disabled={Boolean(feedback?.ok)} clearFeedback={()=>setFeedback(null)} />
          {feedback&&<div className={`feedback ${feedback.ok?'good':''}`} role="status">{feedback.text}</div>}
          {hint>0&&<div className="hintbox"><strong>Hinweis {hint}:</strong> {task.hints[Math.min(hint-1,1)]}</div>}
          <div className="task-actions">
            {!feedback?.ok&&<button className="btn" onClick={checkTask}>Antwort prüfen</button>}
            {feedback?.ok&&<button className="btn" onClick={continueTask}>{index===chapter.tasks.length-1?'Kapitel abschließen':'Weiter'}</button>}
            {!feedback?.ok&&<button className="btn secondary" onClick={()=>setHint(v=>Math.min(v+1,2))}>Hinweis{hint>0?' · noch einer':''}</button>}
            <button className="btn secondary" onClick={back}>Zur Übersicht</button>
          </div>
          <p className="subhead" style={{marginTop:22}}>{chapter.content.slice(1).join(' ')}</p>
        </section><aside className="aside-panel"><h3>Die vier Seiten</h3><div className="mini-progress"><span style={{width:`${completedCount*25}%`}}/></div><p>Geheimzeichen: {completedCount*2} von 8</p><div className="aside-chapters">{chapters.map(c=><button className={`aside-link ${save.completed.includes(c.id)?'done':''}`} key={c.id} onClick={()=>openChapter(c)}>{save.completed.includes(c.id)?'✓ ':''}{c.short}</button>)}</div><p>Aufgaben können beliebig oft versucht werden. Jede richtige Lösung bringt euch weiter.</p></aside></div>
      </section>}
      {view==='code'&&<section className="page task-panel" style={{maxWidth:980,marginTop:38,textAlign:'center'}}><div className="eyebrow">Die vier Seiten sind vollständig</div><h2>Die letzte Seite ist verschlüsselt</h2><p className="task-prompt">Benutzt eure Übersetzungsschablone. Tragt die acht Buchstaben ein.</p><div className="seal-wrap" style={{justifyContent:'center',flexWrap:'wrap'}}>{chapters.flatMap(c=>c.symbols).map((s,i)=><div className="seal" key={s}><SymbolMark file={s} number={i+1} /><small>{s}</small></div>)}</div><div className="code-row" aria-label="Acht Buchstaben eingeben">{Array.from({length:8},(_,i)=><span key={i} style={{display:'contents'}}>{i===4&&<span className="code-space"/>}<input aria-label={`Buchstabe ${i+1}`} autoCapitalize="characters" inputMode="text" maxLength={1} value={code[i]} onChange={e=>{const next=[...code];next[i]=e.target.value.slice(-1);setCode(next);setCodeError(false)}} onKeyDown={e=>{if(e.key==='Enter')submitCode()}} /></span>)}</div>{codeError&&<div className="feedback" role="alert">Der Code stimmt noch nicht. Kontrolliert die Zeichen noch einmal mit eurer Schablone.</div>}<button className="btn wine" onClick={submitCode}>Letzte Seite öffnen</button><p className="subhead">Groß- und Kleinschreibung wird nicht unterschieden.</p><button className="btn secondary" onClick={back}>Zur Übersicht</button></section>}
      {view === 'finale' && (
        <section className="page task-panel" style={{ maxWidth: 1060, marginTop: 34 }}>
          <div className="eyebrow">Das Manuskript ist geöffnet</div>
          <h2>{finalCopy.title}</h2>
          <p className="task-prompt" style={{ whiteSpace: 'pre-line', fontSize: 20 }}>{finalCopy.prompt}</p>
          <div className="final-grid">
            {finalCopy.cards.map(([title, text]) => (
              <article className="final-card" key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
          <p className="task-prompt">{finalCopy.lead}</p>
          <h2 style={{ fontSize: 'clamp(28px,4vw,42px)' }}>{finalCopy.question}</h2>
          <p>{finalCopy.think}</p>
          <textarea
            className="reflection"
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            aria-label="Freier Denkbereich"
            placeholder="Denkt gemeinsam nach …"
          />
          {helpLevel >= 1 && <div className="hintbox">{finalCopy.help1}</div>}
          {helpLevel >= 2 && (
            <div className="hintbox">
              {finalCopy.starters.map((starter) => <div key={starter}>{starter}</div>)}
            </div>
          )}
          <div className="task-actions">
            {helpLevel < 2 && (
              <button className="btn secondary" onClick={() => setHelpLevel((level) => level + 1)}>
                {helpLevel === 0 ? 'Ich brauche Hilfe' : 'Noch eine Hilfe'}
              </button>
            )}
            <button className="btn" onClick={() => setShowSolution(true)}>Lösung überprüfen</button>
            <button className="btn secondary" onClick={back}>Zur Übersicht</button>
          </div>
          {showSolution && (
            <div className="completion-note">
              <p>{finalCopy.solution}</p>
              <strong>{finalCopy.end}</strong>
            </div>
          )}
          <div className="footer">
            <span className="subhead">Eine gemeinsame Erklärung ist wichtiger als ein einzelner Code.</span>
            <button className="btn secondary" onClick={reset}>Neu starten</button>
          </div>
        </section>
      )}
    </div>
  </main>
}
function TaskView({task,attempt,setAttempt,orderList,moveItem,disabled,clearFeedback}:{task:Task;attempt:string[];setAttempt:(value:string[]|((old:string[])=>string[]))=>void;orderList:string[];moveItem:(from:number,to:number)=>void;disabled:boolean;clearFeedback:()=>void}){
  const [matchValues,setMatchValues]=useState<Record<number,string>>({});
  useEffect(()=>{setMatchValues({})},[task]);
  return <><h3 className="task-title">{task.title}</h3><p className="task-prompt">{task.prompt}</p>{task.title==='Zwei Weltbilder'&&<WorldviewModels />}<div className="activity-list">
    {task.type==='order'&&orderList.map((text,i)=><div className="option option-row" key={`${text}-${i}`}><span className="letter">{i+1}</span><span style={{flex:1}}>{text}</span><button className="btn secondary" aria-label={`${text} nach oben`} disabled={disabled||i===0} onClick={()=>{clearFeedback();moveItem(i,i-1)}}>↑</button><button className="btn secondary" aria-label={`${text} nach unten`} disabled={disabled||i===orderList.length-1} onClick={()=>{clearFeedback();moveItem(i,i+1)}}>↓</button></div>)}
    {(task.type==='single'||task.type==='multi')&&task.items.map((text,i)=>{const value=String(i);return <button key={i} className={`option option-row ${attempt.includes(value)?'selected':''}`} disabled={disabled} aria-pressed={attempt.includes(value)} onClick={()=>{clearFeedback();setAttempt(old=>task.type==='multi'?(old.includes(value)?old.filter(v=>v!==value):[...old,value]):[value])}}><span className="letter">{task.type==='multi'?(attempt.includes(value)?'✓':'□'):String.fromCharCode(65+i)}</span>{text}</button>})}
    {(task.type==='match'||task.type==='fill')&&task.items.map((text,i)=><div className="option-row" key={i}><div className="option" style={{flex:1}}>{text}</div><select aria-label={`Zuordnung ${i+1}`} disabled={disabled} value={matchValues[i]??''} onChange={e=>{const next={...matchValues,[i]:e.target.value};setMatchValues(next);clearFeedback();setAttempt(task.items.map((_,position)=>next[position]??''))}} className="option" style={{width:'min(100%,260px)'}}><option value="">Auswählen …</option>{task.choices?.map((c,j)=><option key={j} value={task.type==='fill'?c.value:String(j)}>{c.text}</option>)}</select></div>)}
    {task.type==='boolean'&&task.items.map((text,i)=><div className="option-row" key={i}><div className="option" style={{flex:1}}>{text}</div><div style={{display:'flex',gap:6}}>{['true','false'].map(v=><button className={`btn ${attempt[i]===v?'':'secondary'}`} key={v} disabled={disabled} onClick={()=>{clearFeedback();setAttempt(old=>{const a=[...old];a[i]=v;return a})}}>{v==='true'?'Richtig':'Falsch'}</button>)}</div></div>)}
  </div></>
}
function SymbolMark({file,number}:{file:string;number:number}){
  const [failed,setFailed]=useState(false);
  if(failed)return <div className="seal-placeholder" role="img" aria-label={`Platzhalter für Geheimzeichen ${number}`}><span>Bild-Platzhalter</span><strong>{file}</strong></div>;
  return <img src={`${import.meta.env.BASE_URL}${file}`} alt={`Geheimzeichen ${number}`} onError={()=>setFailed(true)} />;
}
function WorldviewModels(){
  return <div className="world-models" aria-label="Schematische Darstellungen der beiden Weltbilder">
    <div className="world-model"><strong>Modell A</strong><svg viewBox="0 0 180 140" role="img" aria-label="Die Erde steht im Mittelpunkt"><ellipse cx="90" cy="70" rx="64" ry="37" fill="none" stroke="currentColor" strokeWidth="1.5"/><circle cx="90" cy="70" r="18" fill="#315b55"/><text x="90" y="74" textAnchor="middle" fill="#fff" fontSize="10">Erde</text><circle cx="32" cy="70" r="6" fill="#ad853c"/><circle cx="148" cy="70" r="6" fill="#ad853c"/><circle cx="90" cy="33" r="6" fill="#ad853c"/><circle cx="90" cy="107" r="6" fill="#ad853c"/></svg><span>Erde im Mittelpunkt</span></div>
    <div className="world-model"><strong>Modell B</strong><svg viewBox="0 0 180 140" role="img" aria-label="Die Sonne steht im Mittelpunkt"><ellipse cx="90" cy="70" rx="64" ry="37" fill="none" stroke="currentColor" strokeWidth="1.5"/><circle cx="90" cy="70" r="18" fill="#ad853c"/><text x="90" y="74" textAnchor="middle" fill="#fff" fontSize="10">Sonne</text><circle cx="32" cy="70" r="6" fill="#315b55"/><circle cx="148" cy="70" r="6" fill="#315b55"/><circle cx="90" cy="33" r="6" fill="#315b55"/><circle cx="90" cy="107" r="6" fill="#315b55"/></svg><span>Sonne im Mittelpunkt</span></div>
  </div>
}
export default App;