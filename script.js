/* ===== LocalStorage helpers ===== */
const LS = {
  users: 'ss_users',
  entries: 'ss_entries',   // unified offer/request posts
  history: 'ss_history',   // completed sessions
  reviews: 'ss_reviews',   // ratings
  current: 'currentUser',
  dark: 'ss_dark'
};
const read = k => JSON.parse(localStorage.getItem(k) || '[]');
const write = (k,v) => localStorage.setItem(k, JSON.stringify(v));

/* ===== Small utils ===== */
const genId = () => 'id_'+Math.random().toString(36).slice(2,9);
const escapeHtml = s => !s ? '' : String(s).replace(/[&<>"']/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c]);
const timeAgo = ts => {
  const s = Math.floor((Date.now()-ts)/1000);
  if (s<60) return `${s}s ago`; if (s<3600) return `${Math.floor(s/60)}m ago`;
  if (s<86400) return `${Math.floor(s/3600)}h ago`; return `${Math.floor(s/86400)}d ago`;
};
const findUser = u => read(LS.users).find(x=>x.user===u);
const saveUser = uo => { let a=read(LS.users); const i=a.findIndex(x=>x.user===uo.user); i>=0?a[i]=uo:a.push(uo); write(LS.users,a); };

/* ===== Auth page ===== */
function handleAuthPage(){
  const user = document.getElementById('authUser').value.trim();
  const pass = document.getElementById('authPass').value.trim();
  if (!user || !pass){ alert('Enter username & password'); return; }

  const title = document.getElementById('authTitle').textContent;
  let users = read(LS.users);

  if (title === 'Login'){
    const found = users.find(u => u.user === user && u.pass === pass);
    if (!found){ alert('Invalid credentials'); return; }
    localStorage.setItem(LS.current, user);
    location.href = 'dashboard.html';
  } else {
    if (users.find(u => u.user === user)){ alert('User already exists'); return; }
    users.push({ user, pass, credits:1, bio:'' });
    write(LS.users, users);
    alert('Signup successful — please login.');
    document.getElementById('authTitle').textContent = 'Login';
    document.getElementById('authBtn').textContent = 'Login';
    document.getElementById('toggleLink').textContent = 'Signup';
  }
}

/* ===== Dashboard ===== */
function initDashboard(){
  // dark mode
  const dark = localStorage.getItem(LS.dark) === '1';
  if (dark) document.body.classList.add('dark');
  document.getElementById('darkToggle').checked = dark;
  document.getElementById('darkToggle').addEventListener('change', e=>{
    document.body.classList.toggle('dark', e.target.checked);
    localStorage.setItem(LS.dark, e.target.checked ? '1':'0');
  });

  const me = localStorage.getItem(LS.current);
  const meObj = findUser(me);
  if (!meObj){ location.href='index.html'; return; }

  // header/user bits
  document.getElementById('currentUser').textContent = me;
  document.getElementById('profileName').textContent = me;
  document.getElementById('profileHandle').textContent = '@'+me;
  document.getElementById('miniAvatar').textContent = me.charAt(0).toUpperCase();
  document.getElementById('creditCount').textContent = `${meObj.credits||0} ✦`;

  // actions
  document.getElementById('signOutBtn').addEventListener('click', ()=>{ localStorage.removeItem(LS.current); location.href='index.html'; });
  document.getElementById('profileLink').addEventListener('click', ()=> location.href = 'profile.html');

  document.getElementById('postBtn').addEventListener('click', ()=>{
    const type = document.getElementById('postType').value;
    const skill = document.getElementById('skillInput').value.trim();
    const desc = document.getElementById('descInput').value.trim();
    if (!skill){ alert('Enter a skill'); return; }
    const entry = { id:genId(), type, user:me, skill, desc, created:Date.now() };
    const entries = read(LS.entries); entries.unshift(entry); write(LS.entries, entries);
    document.getElementById('skillInput').value=''; document.getElementById('descInput').value='';
    renderTable(); refreshStats(); refreshProfileSummary();
  });

  // search & filter
  document.getElementById('searchInput').addEventListener('input', renderTable);
  document.getElementById('typeFilter').addEventListener('change', renderTable);

  // shortcuts
  document.getElementById('myOffersBtn').addEventListener('click', ()=> showMy('offer'));
  document.getElementById('myRequestsBtn').addEventListener('click', ()=> showMy('request'));

  renderTable(); refreshStats(); refreshProfileSummary(); renderPendingReviews();
}

/* Unified board */
function renderTable(){
  const container = document.getElementById('commonTable'); if (!container) return;
  container.innerHTML = '';
  const entries = read(LS.entries);
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  const typeFilter = document.getElementById('typeFilter').value;

  const list = entries.filter(e=>{
    if (typeFilter && e.type !== typeFilter) return false;
    if (!q) return true;
    return (e.skill+' '+e.user+' '+(e.desc||'')).toLowerCase().includes(q);
  });

  if (list.length === 0){ container.innerHTML = '<div class="muted small">No posts yet.</div>'; return; }

  list.forEach(entry=>{
    const wrap = document.createElement('div'); wrap.className='entry';
    const left = document.createElement('div'); left.className='left';
    left.innerHTML = `<strong>${escapeHtml(entry.skill)}</strong>
      <div class="meta">${entry.type==='offer'?'Offered by':'Requested by'} <b>${escapeHtml(entry.user)}</b> • ${timeAgo(entry.created)}</div>
      ${entry.desc ? `<div class="muted small" style="margin-top:8px">${escapeHtml(entry.desc)}</div>`:''}`;

    const right = document.createElement('div'); right.style.minWidth='180px';
    const me = localStorage.getItem(LS.current);
    if (entry.user === me){
      right.innerHTML = `<span class="chips">${entry.type.toUpperCase()}</span>`;
    } else {
      right.innerHTML = entry.type==='offer'
        ? `<button class="btn outline" onclick="requestToLearn('${entry.id}')">Request to learn</button>`
        : `<button class="btn" onclick="acceptToTeach('${entry.id}')">Accept to teach</button>`;
    }

    wrap.appendChild(left); wrap.appendChild(right);
    container.appendChild(wrap);
  });
}

/* Learner posts a request based on an offer */
function requestToLearn(offerId){
  const entries = read(LS.entries);
  const offer = entries.find(e=>e.id===offerId); if (!offer) return alert('Offer not found');
  const me = localStorage.getItem(LS.current);
  if (offer.user === me) return alert('This is your own offer.');
  const req = { id:genId(), type:'request', user:me, skill:offer.skill, desc:`Looking for ${offer.user} or anyone experienced.`, created:Date.now() };
  entries.unshift(req); write(LS.entries, entries);
  alert('Your learn request was posted to the board.');
  renderTable(); refreshStats(); refreshProfileSummary();
}

/* Teacher accepts a request -> credit transfer + history + pending review */
function acceptToTeach(requestId){
  const me = localStorage.getItem(LS.current); // teacher
  let users = read(LS.users);
  let entries = read(LS.entries);

  const req = entries.find(e=>e.id===requestId && e.type==='request');
  if (!req) return alert('Request not found');
  if (req.user === me) return alert('You cannot accept your own request.');

  const teacher = users.find(u=>u.user===me);
  const learner = users.find(u=>u.user===req.user);
  if (!learner) return alert('Learner not found');

  if ((learner.credits||0) < 1) return alert(`${learner.user} does not have enough credits to learn.`);

  // transfer credit
  learner.credits -= 1;
  teacher.credits = (teacher.credits||0) + 1;
  write(LS.users, users);

  // session history
  const sessionId = genId();
  const history = read(LS.history);
  history.unshift({ id:sessionId, teacher:teacher.user, learner:learner.user, skill:req.skill, time:Date.now() });
  write(LS.history, history);

  // pending review for learner to rate teacher
  const reviews = read(LS.reviews);
  reviews.unshift({ id:genId(), sessionId, teacher:teacher.user, learner:learner.user, skill:req.skill, rating:null, comment:'', status:'pending', created:Date.now() });
  write(LS.reviews, reviews);

  // remove the request entry
  entries = entries.filter(e=>e.id!==requestId);
  write(LS.entries, entries);

  alert(`Accepted. ${teacher.user} earned 1 credit. ${learner.user} spent 1 credit.`);
  renderTable(); refreshStats(); refreshProfileSummary(); renderPendingReviews();
}

/* Show my items quick */
function showMy(type){
  const me = localStorage.getItem(LS.current);
  const all = read(LS.entries).filter(e=>e.user===me && e.type===type);
  const label = type==='offer' ? 'My Offers' : 'My Requests';
  const html = all.length ? all.map(a=>`• ${escapeHtml(a.skill)} (${timeAgo(a.created)})`).join('<br>') : `No ${label.toLowerCase()}.`;
  document.getElementById('mySummary').innerHTML = `<strong>${label}</strong><br>${html}`;
}

/* Stats & sidebar */
function refreshStats(){
  const me = localStorage.getItem(LS.current);
  const users = read(LS.users);
  const meObj = users.find(u=>u.user===me) || {credits:0};
  const history = read(LS.history);
  const taught = history.filter(h=>h.teacher===me).length;
  const learned = history.filter(h=>h.learner===me).length;

  document.getElementById('statsArea').innerHTML = `
    <div>Credits: <b>${meObj.credits||0}</b></div>
    <div>Sessions taught: <b>${taught}</b></div>
    <div>Sessions learned: <b>${learned}</b></div>
  `;
  document.getElementById('creditCount').textContent = `${meObj.credits||0} ✦`;
}
function refreshProfileSummary(){
  const me = localStorage.getItem(LS.current);
  const offers = read(LS.entries).filter(e=>e.user===me && e.type==='offer').length;
  const requests = read(LS.entries).filter(e=>e.user===me && e.type==='request').length;
  document.getElementById('mySummary').innerHTML = `<div><b>My offers:</b> ${offers}</div><div><b>My requests:</b> ${requests}</div>`;
}

/* Pending reviews (learner rates teacher) */
function renderPendingReviews(){
  const me = localStorage.getItem(LS.current);
  const reviews = read(LS.reviews).filter(r=>r.learner===me && r.status==='pending');
  const box = document.getElementById('pendingReviews');
  if (reviews.length===0){ box.innerHTML = 'No pending reviews.'; return; }

  box.innerHTML = reviews.map(r=>`
    <div style="margin-bottom:8px">
      • Rate <b>${escapeHtml(r.teacher)}</b> for <b>${escapeHtml(r.skill)}</b>
      <button class="btn outline" onclick="leaveReview('${r.id}')">Review</button>
    </div>
  `).join('');
}
function leaveReview(reviewId){
  let reviews = read(LS.reviews);
  const idx = reviews.findIndex(r=>r.id===reviewId);
  if (idx<0) return;

  let rating = prompt('Rate the session (1-5):');
  if (!rating) return;
  rating = parseInt(rating,10);
  if (isNaN(rating) || rating<1 || rating>5){ alert('Enter a number 1-5'); return; }
  const comment = prompt('Optional feedback (press OK to save):') || '';

  reviews[idx].rating = rating;
  reviews[idx].comment = comment.slice(0,180);
  reviews[idx].status = 'done';
  write(LS.reviews, reviews);

  alert('Thanks for your review!');
  renderPendingReviews();
}

/* ===== Profile page ===== */
function initProfilePage(){
  const me = localStorage.getItem(LS.current);
  let user = findUser(me); if (!user){ location.href='index.html'; return; }

  document.getElementById('profileAvatar').textContent = me.charAt(0).toUpperCase();
  document.getElementById('pfName').textContent = me;
  document.getElementById('pfHandle').textContent = '@'+me;
  document.getElementById('pfBio').textContent = user.bio || 'No bio yet.';

  document.getElementById('bioInput').value = user.bio || '';
  document.getElementById('saveBio').addEventListener('click', ()=>{
    user.bio = document.getElementById('bioInput').value.slice(0,120);
    saveUser(user);
    document.getElementById('pfBio').textContent = user.bio || 'No bio yet.';
    alert('Bio saved');
  });

  const offers = read(LS.entries).filter(e=>e.type==='offer' && e.user===me);
  const requests = read(LS.entries).filter(e=>e.type==='request' && e.user===me);
  const history = read(LS.history).filter(h=>h.teacher===me || h.learner===me);

  document.getElementById('pfOffers').innerHTML = offers.length ? offers.map(o=>`• ${escapeHtml(o.skill)} (${timeAgo(o.created)})`).join('<br>') : 'No offers yet.';
  document.getElementById('pfRequests').innerHTML = requests.length ? requests.map(o=>`• ${escapeHtml(o.skill)} (${timeAgo(o.created)})`).join('<br>') : 'No requests yet.';
  document.getElementById('pfHistory').innerHTML = history.length ? history.map(h=>{
    const role = h.teacher===me ? `Taught ${escapeHtml(h.skill)} to ${escapeHtml(h.learner)}` : `Learned ${escapeHtml(h.skill)} from ${escapeHtml(h.teacher)}`;
    return `• ${role} • ${timeAgo(h.time)}`;
  }).join('<br>') : 'No history yet.';

  // reviews received as teacher
  const reviews = read(LS.reviews).filter(r=>r.teacher===me && r.status==='done');
  if (reviews.length===0){
    document.getElementById('pfReviews').innerHTML = 'No reviews yet.';
  } else {
    const avg = (reviews.reduce((s,r)=>s+r.rating,0)/reviews.length).toFixed(1);
    document.getElementById('pfReviews').innerHTML =
      `<div><b>Average rating:</b> ${avg} / 5 (${reviews.length})</div>` +
      reviews.map(r=>`<div>• ${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)} — "${escapeHtml(r.comment||'')}" by ${escapeHtml(r.learner)}</div>`).join('');
  }
}

/* ===== expose for inline handlers ===== */
window.handleAuthPage = handleAuthPage;
window.initDashboard = initDashboard;
window.requestToLearn = requestToLearn;
window.acceptToTeach = acceptToTeach;
window.leaveReview = leaveReview;
window.initProfilePage = initProfilePage;
