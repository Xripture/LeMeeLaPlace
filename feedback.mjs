import {groupRatings,PROFILES,RATINGS,VOTE_LABELS,voteFor} from './model.mjs?v=20270101-1';
import {$, el, button, iconButton, icon, read, save, show, toast} from './ui.mjs?v=20270101-1';

const service = ['127.0.0.1','localhost'].includes(location.hostname)
  ? '/feedback' : 'https://lemeelaplace-feedback.jrossow69129.chatgpt.site/feedback';
const storageKey = 'lemeelaplace-profile-v1';
const symbols = {heart:['❤️','Herz'],like:['👍','Daumen hoch'],think:['🤔','Nachdenklich'],fire:['🔥','Feuer']};
export const moodIcons = {love:'heart', maybe:'minus', no:'dislike'};
export function concealedVote() {
  const badge=el('span','vote-label concealed','Verdeckt');
  badge.prepend(icon('lock'));
  badge.title='Erst nach deiner eigenen Bewertung sichtbar';
  return badge;
}
const date = new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeStyle:'short'});
const avatar = name => {
  const node=el('span','avatar'+(name==='Leonora'?' second':''),name[0]);
  node.setAttribute('aria-hidden','true');
  return node;
};

async function request(payload) {
  const controller = new AbortController();
  const timer = setTimeout(()=>controller.abort(),15000);
  try {
    const response = await fetch(service,{
      method:'POST', credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer',
      headers:{'Content-Type':'text/plain;charset=UTF-8'},
      body:JSON.stringify(payload), signal:controller.signal, redirect:'error',
    });
    const result = await response.json();
    if (!response.ok) throw Object.assign(new Error('feedback'),result);
    return result;
  } finally { clearTimeout(timer); }
}

export function createFeedback(onChange) {
  let auth = read(storageKey,null);
  if (auth && !(auth.expires > Date.now())) { save(storageKey,null); auth=null; }
  let state = null, active = null, continuation = null, pending = Promise.resolve(), offline = false;
  let ratings = new Map(), counts = new Map();
  const drafts = new Map();
  const user = () => state?.name;
  const home = () => active?.id || '';
  const account = $('account');
  const login = $('login');
  const form = $('login-form');
  const pin = $('pin');

  function renderAccount() {
    const name = user();
    if (name) account.replaceChildren(avatar(name),name,icon('down'));
    else account.replaceChildren(icon('user'),auth ? 'Verbinden…' : 'Anmelden');
    account.classList.toggle('logged',!!name);
    const count = counts.get('board') || 0;
    $('board-count').hidden = !count;
    $('board-count').textContent = count;
  }
  function connection(failed) {
    offline = failed;
    const bar = $('connection');
    bar.hidden = !failed;
    if (failed) {
      bar.replaceChildren('Keine Verbindung zum Bewertungsdienst. Änderungen sind derzeit nicht bestätigt.',
        button('Erneut versuchen','text-action',refresh,'reset'));
    }
    if (active) active.error.hidden = !failed;
  }
  function apply(next) {
    const before = user();
    const {ratings:rows,...snapshot}=next || {};
    state = next ? snapshot : null;
    ratings = groupRatings(rows,user());
    counts = new Map((next?.counts || []).map(r=>[r.home,r.count]));
    connection(false);
    renderAccount();
    if (active) renderThread(before!==user());
    onChange();
  }
  function disconnect(forget=true) {
    auth=null;
    if (forget) save(storageKey,null);
    drafts.clear();
    if ($('rating-dialog').open) $('rating-dialog').close();
    apply(null);
  }

  // Serialize reads and writes. A late response from a previous account must
  // never replace the current user's data or clear a newer session.
  function send(action, fields={}, requestedHome=home()) {
    const session = auth;
    if (!session) return Promise.resolve(false);
    pending = pending.then(async()=>{
      if (session!==auth || (action==='state' && requestedHome!==home())) return false;
      try {
        const result = await request({...fields,action,home:requestedHome,token:session.token,ratingMode:'individual'});
        if (session!==auth) return false;
        apply(result);
        return true;
      } catch (error) {
        if (session!==auth) return false;
        if (error.error==='session') {
          disconnect();
          toast('Bitte melde dich erneut an.');
        } else if (['missing','denied','duplicate'].includes(error.error)) {
          toast('Dieser Beitrag hat sich inzwischen geändert. Bitte erneut prüfen.');
          queueMicrotask(refresh);
        } else if (error.error==='length') {
          toast('Bitte schreib zwischen 1 und 2.000 Zeichen.');
        } else {
          connection(true);
          if (action!=='state') toast('Änderung nicht bestätigt. Bitte Verbindung prüfen.');
        }
        return false;
      }
    });
    return pending;
  }
  const refresh = () => send('state');

  function promptLogin(after=null) {
    if (login.open) return;
    continuation = after;
    form.hidden = false;
    $('profile').hidden = true;
    $('login-title').textContent='Anmelden';
    $('login-error').hidden=true;
    pin.value='';
    show(login);
    pin.focus({preventScroll:true});
  }
  function requireLogin(after=null) {
    if (user()) after?.();
    else promptLogin(after);
  }
  login.addEventListener('close',()=>{ pin.value=''; continuation=null; });
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    const submit = $('login-submit');
    if (submit.disabled) return;
    submit.disabled=true;
    submit.textContent='Anmeldung läuft…';
    $('login-error').hidden=true;
    try {
      const result=await request({action:'login',name:form.elements.profile.value,pin:pin.value});
      if (!login.open) { request({action:'logout',token:result.token}).catch(()=>{}); return; }
      auth = result;
      const remembered = save(storageKey,auth);
      const after = continuation;
      login.close();
      renderAccount();
      if (await refresh()) {
        if (after) after();
        if (!remembered) toast('Angemeldet, solange dieser Tab geöffnet bleibt.');
      }
    } catch (err) {
      $('login-error').hidden=false;
      $('login-error').textContent = err.error==='login' ? 'Das Passwort stimmt nicht. Bitte erneut eingeben.' :
        err.error==='limit' ? 'Zu viele Versuche. Bitte in ' + err.seconds + ' Sekunden erneut versuchen.' :
        'Anmeldung derzeit nicht möglich. Bitte versuche es noch einmal.';
      pin.select();
    } finally {
      submit.disabled=false;
      submit.textContent='Anmelden';
    }
  });
  async function signOut(switchProfile=false) {
    const name = user();
    const token = auth?.token;
    login.close();
    disconnect();
    if (switchProfile) {
      form.elements.profile.value = name==='Jameel' ? 'Leonora' : 'Jameel';
      promptLogin();
    }
    try { if (token) await request({action:'logout',token}); }
    catch (e) { if (e.error!=='session') toast('Auf diesem Gerät abgemeldet. Server war nicht erreichbar.'); }
  }
  account.addEventListener('click',()=>{
    const name=user();
    if (!name) { promptLogin(); return; }
    $('login-title').textContent='Mein Profil';
    form.hidden=true;
    $('profile').hidden=false;
    const info=el('div','inline');
    info.append(avatar(name),el('strong','',name));
    $('profile').replaceChildren(info,
      button('Profil wechseln','btn secondary',()=>signOut(true),'user'),
      button('Abmelden','btn secondary',()=>signOut(),'logout'));
    show(login);
  });

  async function rate(id, rating, container, close) {
    if (container.getAttribute('aria-busy')==='true') return;
    container.setAttribute('aria-busy','true');
    const ok = await send('rate',{rating,author:user()},id);
    container.removeAttribute('aria-busy');
    if (ok && close && container.isConnected) $('rating-dialog').close();
  }

  function ratingControls(l, close=false) {
    const box = el('div','rating-controls');
    box.dataset.rate = l.id;
    updateRatingBox(box,l,close);
    return box;
  }
  function updateRatingBox(box,l,close=false) {
    const name=user();
    const votes=ratings.get(l.id);
    const current=votes?.[name];
    const key = JSON.stringify([name,votes]);
    if (box.dataset.state===key) return;
    box.dataset.state = key;
    const mine=el('div','vote-person');
    if (name) {
      mine.append(avatar(name),el('strong','',name),el('span','small muted','(du)'));
      if (current) {
        const reset=button('Zurücksetzen','text-action',()=>rate(l.id,null,box,close));
        reset.setAttribute('aria-label','Meine Bewertung zurücksetzen');
        reset.title='Bewertet am '+date.format(current.updated);
        mine.append(reset);
      } else mine.append(el('span','vote-empty small muted','Noch offen'));
    } else {
      mine.append(el('p','muted small','Melde dich an und bewerte das Angebot, um die andere Stimme zu sehen.'));
    }
    const choices = el('div','rating-options');
    choices.setAttribute('role','group');
    choices.setAttribute('aria-label','Deine Bewertung');
    for (const [value,title] of Object.entries(RATINGS)) {
      const b=button(title,'choice '+value,()=>requireLogin(()=>{
        if (!box.isConnected) return;
        rate(l.id,value,box,close);
      }),moodIcons[value]);
      b.setAttribute('aria-pressed',String(current?.rating===value));
      choices.append(b);
    }
    box.replaceChildren(mine,choices);
    if (name) {
      const partner=PROFILES.find(p=>p!==name);
      const foot=el('div','vote-person partner');
      foot.setAttribute('aria-live','polite');
      foot.append(avatar(partner),el('strong','',partner));
      const value=voteFor(votes,name,partner);
      if (value==='hidden') {
        foot.append(concealedVote(),el('p','vote-hint muted small','Du siehst die andere Stimme, sobald du selbst bewertet hast.'));
      } else {
        const status=el('span','vote-label '+value,VOTE_LABELS[value]);
        if (value!=='unrated') {
          status.prepend(icon(moodIcons[value]));
          status.title='Bewertet am '+date.format(votes[partner].updated);
        }
        foot.append(status);
      }
      box.append(foot);
    }
  }
  function openRating(l) {
    requireLogin(()=>{
      $('rating-body').replaceChildren(el('strong','',l.title),ratingControls(l,true));
      show($('rating-dialog'));
    });
  }
  function reactions(id, target='') {
    const row = el('div','reactions');
    for (const [symbol,[emoji,title]] of Object.entries(symbols)) {
      const authors = state.reactions.filter(r=>r.home===id && r.target===target && r.symbol===symbol).map(r=>r.author);
      const mine = authors.includes(user());
      const b=button(emoji,'reaction',async()=>{
        b.disabled=true;
        await send('react',{symbol,target,active:!mine},id);
        b.disabled=false;
      });
      b.title = authors.length ? title + ' · ' + authors.join(', ') : title;
      b.setAttribute('aria-label', b.title);
      b.setAttribute('aria-pressed',String(mine));
      if (authors.length) b.append(el('span','',authors.length));
      row.append(b);
    }
    return row;
  }
  function editor(thread, original) {
    const edit = !!original;
    const f = el('form','comment-editor');
    const text = el('textarea');
    text.required=true;
    text.rows=edit ? 4 : 2;
    text.maxLength=2000;
    text.placeholder='Kommentar schreiben …';
    text.setAttribute('aria-label', edit ? 'Kommentar bearbeiten' : 'Kommentar schreiben');
    text.value=original?.body ?? drafts.get(thread.id)?.text ?? '';
    let key=drafts.get(thread.id)?.key || crypto.randomUUID();
    const sendButton = el('button','btn primary compact',edit?'Speichern':'Senden');
    sendButton.append(icon(edit?'check':'send'));
    const actions=el('div','actions');
    const counter=el('small','muted');
    function update() {
      sendButton.disabled=!text.value.trim();
      counter.textContent=text.value.length>1700 ? text.value.length+'/2000' : '';
    }
    text.addEventListener('input',()=>{
      update();
      if (!edit) {
        key=crypto.randomUUID();
        drafts.set(thread.id,{text:text.value,key});
      }
    });
    function endEdit() {
      thread.editing=false;
      thread.version='';
      if (active===thread) renderThread();
    }
    if (edit) actions.append(button('Abbrechen','text-action', endEdit));
    actions.append(counter,sendButton);
    f.append(text,actions);
    update();
    f.addEventListener('submit',async e=>{
      e.preventDefault();
      if (!text.value.trim() || text.readOnly) return;
      text.readOnly = true;
      sendButton.disabled = true;
      const ok = await send(edit?'edit':'comment',{id:original?.id || key,body:text.value.trim()},thread.id);
      if (ok && edit) endEdit();
      if (ok && !edit) {
        if (drafts.get(thread.id)?.key===key) drafts.delete(thread.id);
        key=crypto.randomUUID();
        text.value='';
      }
      text.readOnly=false;
      update();
    });
    text.addEventListener('keydown',e=>{
      if ((e.metaKey || e.ctrlKey) && e.key==='Enter') { e.preventDefault(); f.requestSubmit(); }
    });
    return f;
  }
  function commentRow(thread, c) {
    const row = el('article','comment');
    const info = el('div','author');
    info.append(avatar(c.author),el('strong','',c.author),el('span','small muted',date.format(c.created)+(c.edited?' · bearbeitet':'')));
    const actions = el('div','comment-actions');
    actions.append(reactions(thread.id,c.id));
    row.append(info,el('p','comment-text',c.body),actions);
    if (c.author===user()) {
      actions.append(button('Bearbeiten','text-action',()=>{
        if (thread.editing) return;
        thread.editing=true;
        const edit=editor(thread,c);
        row.replaceChildren(info,edit);
        edit.querySelector('textarea').focus();
      }),button('Löschen','text-action',()=>{
        if(thread.editing) return;
        thread.editing=true;
        const prompt=el('div','actions confirm-delete');
        prompt.append(el('span','','Kommentar löschen?'),
          button('Abbrechen','text-action',()=>{thread.editing=false; prompt.replaceWith(actions);}),
          button('Löschen','btn compact danger',async e=>{
            e.currentTarget.disabled=true;
            await send('delete',{id:c.id},thread.id);
            thread.editing=false;
            thread.version='';
            if (active===thread) renderThread();
          }));
        actions.replaceWith(prompt);
      }));
    }
    return row;
  }
  function renderThread(reset=false) {
    const t=active;
    if (!t) return;
    const name=user();
    if (reset || t.name!==name) {
      t.name=name;
      t.version='';
      t.editing=false;
      t.content.replaceChildren();
      if (!name) {
        t.content.append(el('p','muted',auth?'Kommentare werden geladen …':'Melde dich an, um eure Kommentare und Reaktionen zu sehen.'),
          button('Anmelden','btn secondary compact',()=>promptLogin(),'user'));
        return;
      }
      t.reactions=el('div');
      t.list=el('div','thread-list');
      t.content.append(t.reactions,editor(t),t.list);
      t.list.append(el('p','small muted','Kommentare werden geladen …'));
    }
    if (!name || state.home!==t.id || t.editing) return;
    const version=JSON.stringify([state.comments,state.reactions.filter(r=>r.home===t.id)]);
    if (t.version===version) return;
    t.version=version;
    t.reactions.replaceChildren(reactions(t.id));
    t.list.replaceChildren(...state.comments.slice().reverse().map(c=>commentRow(t,c)));
    if (!state.comments.length) t.list.append(el('p','small muted','Noch keine Kommentare.'));
  }
  function mount(id,target) {
    const error=el('div','error small','Verbindung unterbrochen. ');
    error.append(button('Erneut versuchen','text-action',refresh));
    error.hidden=!offline;
    const content=el('div','thread stack');
    target.replaceChildren(error,content);
    active={id,content,error};
    renderThread(true);
    refresh();
  }
  function unmount(id) {
    if (home()!==id) return;
    active=null;
    if (state) { state.comments=[]; state.home=''; }
  }
  window.addEventListener('storage',e=>{
    if (e.key!==storageKey && e.key!==null) return;
    disconnect(false);
    if (login.open) login.close();
    auth=read(storageKey,null);
    renderAccount();
    refresh();
  });
  let last=0;
  function poll() {
    if (!auth || document.hidden || Date.now()-last<3000) return;
    last=Date.now();
    refresh();
  }
  window.addEventListener('focus',poll);
  document.addEventListener('visibilitychange',poll);
  window.addEventListener('online',poll);
  setInterval(poll,25000);
  renderAccount();
  return {user, requireLogin, mount, unmount, ratingControls, updateRatingBox, openRating, refresh,
    get ratings(){return ratings;}, get counts(){return counts;}, get connecting(){return !!auth && !user();}};
}
