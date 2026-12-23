/* ══════════════════════════════════════════════════════════════
   யுவனேஷ் சேவை — app.js
   தமிழ்நாடு அரசு புகார் மேலாண்மை செயலி
══════════════════════════════════════════════════════════════ */

'use strict';

/* ─── DEPARTMENT MAP ──────────────────────────────────────── */
const DEPT_MAP = {
  water:       'குடிநீர் வழங்கல் துறை',
  electricity: 'தமிழ்நாடு மின் வாரியம்',
  road:        'பொதுப்பணித் துறை',
  sanitation:  'நகர சுகாதார துறை',
  environment: 'சுற்றுச்சூழல் துறை',
  transport:   'போக்குவரத்து துறை',
  health:      'சுகாதார துறை',
  education:   'கல்வி துறை',
  other:       'பொது நிர்வாக துறை'
};

const PRIORITY_LABEL = { normal:'சாதாரண', urgent:'அவசரம்', critical:'மிக அவசரம்' };
const STATUS_CLASS   = {
  'பதிவு செய்யப்பட்டது':'b-registered',
  'செயல்பாட்டில் உள்ளது':'b-inprogress',
  'தீர்க்கப்பட்டது':'b-resolved',
  'நிராகரிக்கப்பட்டது':'b-rejected'
};
const PRIO_CLASS = { normal:'b-normal', urgent:'b-urgent', critical:'b-critical' };

/* ─── STATE ───────────────────────────────────────────────── */
let photos   = [];   // Array of { file, dataURL }
let location = null; // { lat, lng, accuracy, address }
let currentEditId = null;

/* ─── LOCAL STORAGE ───────────────────────────────────────── */
function loadComplaints() {
  try { return JSON.parse(localStorage.getItem('ys_complaints') || '[]'); }
  catch(e) { return []; }
}
function saveComplaints(list) {
  localStorage.setItem('ys_complaints', JSON.stringify(list));
}

/* ─── TRACK NUMBER ────────────────────────────────────────── */
function genTrackNumber() {
  const year  = new Date().getFullYear();
  const rand  = Math.floor(100000 + Math.random() * 900000);
  return `YS-${year}-${rand}`;
}

/* ══════════════════════════════════════════════════════════
   NAVIGATION
══════════════════════════════════════════════════════════ */
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + id).classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.page === id);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (id === 'home')    renderStats();
  if (id === 'track')   renderRecent();
  if (id === 'admin')   renderAdmin();
}

function toggleMobileMenu() {
  document.getElementById('mobileMenu').classList.toggle('open');
}

/* ══════════════════════════════════════════════════════════
   HOME — STATS
══════════════════════════════════════════════════════════ */
function renderStats() {
  const list = loadComplaints();
  const counts = { total: list.length, pending: 0, progress: 0, resolved: 0 };
  list.forEach(c => {
    if (c.status === 'பதிவு செய்யப்பட்டது')    counts.pending++;
    else if (c.status === 'செயல்பாட்டில் உள்ளது') counts.progress++;
    else if (c.status === 'தீர்க்கப்பட்டது')      counts.resolved++;
  });
  animateCount('st-total',    counts.total);
  animateCount('st-pending',  counts.pending);
  animateCount('st-progress', counts.progress);
  animateCount('st-resolved', counts.resolved);
}

function animateCount(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  let current = 0;
  const step  = Math.max(1, Math.ceil(target / 30));
  const timer = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = current;
    if (current >= target) clearInterval(timer);
  }, 40);
}

/* ══════════════════════════════════════════════════════════
   QUICK COMPLAINT — FROM DEPT CARD
══════════════════════════════════════════════════════════ */
function quickComplaint(cat) {
  showPage('complaint');
  setTimeout(() => {
    const sel = document.getElementById('f-category');
    sel.value = cat;
    autoAssignDept();
    sel.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 100);
}

/* ══════════════════════════════════════════════════════════
   FORM — DEPARTMENT AUTO-ASSIGN
══════════════════════════════════════════════════════════ */
function autoAssignDept() {
  const cat  = document.getElementById('f-category').value;
  const dept = DEPT_MAP[cat] || '';
  document.getElementById('f-dept').value = dept;
  updateProgress();
}

/* ══════════════════════════════════════════════════════════
   FORM — PRIORITY
══════════════════════════════════════════════════════════ */
function setPriority(btn) {
  document.querySelectorAll('.prio-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('f-priority').value = btn.dataset.p;
}

/* ══════════════════════════════════════════════════════════
   FORM — PROGRESS BAR
══════════════════════════════════════════════════════════ */
function updateProgress() {
  const fields = ['f-name','f-phone','f-district','f-category','f-title','f-desc','f-address'];
  const filled = fields.filter(id => {
    const el = document.getElementById(id);
    return el && el.value.trim() !== '';
  }).length;
  const pct = Math.round((filled / fields.length) * 100);
  const bar = document.getElementById('formProgress');
  if (bar) bar.style.width = pct + '%';
}

/* ══════════════════════════════════════════════════════════
   FORM — CHAR COUNT
══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  renderStats();

  const descEl = document.getElementById('f-desc');
  if (descEl) {
    descEl.addEventListener('input', () => {
      const n = descEl.value.length;
      document.getElementById('descCount').textContent = n;
      if (n > 1000) descEl.value = descEl.value.slice(0, 1000);
      updateProgress();
    });
  }

  // Live progress update on all form inputs
  document.querySelectorAll('#complaintForm input, #complaintForm select, #complaintForm textarea')
    .forEach(el => el.addEventListener('change', updateProgress));

  // Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  // PWA install prompt
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    window._pwaPrompt = e;
    document.getElementById('pwaBanner').style.display = 'flex';
  });
});

/* ══════════════════════════════════════════════════════════
   LOCATION CAPTURE
══════════════════════════════════════════════════════════ */
function captureLocation() {
  const btn     = document.getElementById('locBtn');
  const dot     = document.querySelector('.loc-dot');
  const textEl  = document.getElementById('locText');

  if (!navigator.geolocation) {
    textEl.textContent = '❌ உங்கள் browser இந்த வசதியை ஆதரிக்கவில்லை';
    dot.className = 'loc-dot error';
    return;
  }

  btn.disabled = true;
  btn.innerHTML = '<span class="spin"></span> பெறுகிறது...';
  dot.className = 'loc-dot loading';
  textEl.textContent = 'இருப்பிடம் பெறுகிறது... சற்று நேரம் பொறுக்கவும்';

  navigator.geolocation.getCurrentPosition(
    pos => {
      const { latitude: lat, longitude: lng, accuracy } = pos.coords;
      location = { lat, lng, accuracy };

      dot.className   = 'loc-dot success';
      textEl.textContent = `✅ இருப்பிடம் பதிவானது (துல்லியம்: ±${Math.round(accuracy)}m)`;
      btn.disabled    = false;
      btn.textContent = '📡 மீண்டும் பெறுக';

      document.getElementById('f-lat').value = lat.toFixed(6);
      document.getElementById('f-lng').value = lng.toFixed(6);
      document.getElementById('f-acc').value = `±${Math.round(accuracy)} மீட்டர்`;

      document.getElementById('locCoords').style.display = 'block';

      // Google Maps embed
      const mapDiv = document.getElementById('mapEmbed');
      mapDiv.style.display = 'block';
      mapDiv.innerHTML = `<iframe
        src="https://maps.google.com/maps?q=${lat},${lng}&z=15&output=embed"
        width="100%" height="220" style="border:none" loading="lazy"
        title="புகார் இருப்பிடம்"></iframe>`;
    },
    err => {
      dot.className = 'loc-dot error';
      const msgs = {
        1: '❌ இருப்பிட அனுமதி மறுக்கப்பட்டது — Browser அமைப்பில் அனுமதி வழங்கவும்',
        2: '❌ இருப்பிட தகவல் கிடைக்கவில்லை',
        3: '❌ கோரிக்கை நேரம் கடந்துவிட்டது — மீண்டும் முயற்சிக்கவும்'
      };
      textEl.textContent = msgs[err.code] || '❌ தெரியாத பிழை';
      btn.disabled = false;
      btn.textContent = '📡 மீண்டும் முயற்சிக்க';
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
  );
}

/* ══════════════════════════════════════════════════════════
   PHOTO HANDLING
══════════════════════════════════════════════════════════ */
function addPhotos(files) {
  const MAX = 5, MAX_BYTES = 10 * 1024 * 1024;
  const remaining = MAX - photos.length;
  if (remaining <= 0) { alert('அதிகபட்சம் 5 படங்கள் மட்டுமே சேர்க்கலாம்.'); return; }

  const toAdd = Array.from(files).slice(0, remaining);
  toAdd.forEach(file => {
    if (!file.type.startsWith('image/')) { alert(`${file.name} ஒரு படம் அல்ல.`); return; }
    if (file.size > MAX_BYTES) { alert(`${file.name} 10MB-ஐ விட பெரியது.`); return; }
    const reader = new FileReader();
    reader.onload = e => {
      photos.push({ file, dataURL: e.target.result });
      renderPhotoGrid();
    };
    reader.readAsDataURL(file);
  });
  // Reset input so same file can be re-selected
  document.getElementById('cameraCapture').value = '';
  document.getElementById('galleryPick').value = '';
}

function removePhoto(idx) {
  photos.splice(idx, 1);
  renderPhotoGrid();
}

function renderPhotoGrid() {
  const grid = document.getElementById('photoGrid');
  const hint = document.getElementById('photoDropHint');
  hint.style.display = photos.length === 0 ? 'block' : 'none';
  grid.innerHTML = photos.map((p, i) => `
    <div class="photo-thumb">
      <img src="${p.dataURL}" alt="படம் ${i+1}" loading="lazy"/>
      <button class="rm-photo" onclick="removePhoto(${i})" type="button" title="நீக்கு">✕</button>
    </div>
  `).join('');
}

function dropPhoto(e) {
  e.preventDefault();
  document.getElementById('photoZone').classList.remove('drag-over');
  if (e.dataTransfer.files.length) addPhotos(e.dataTransfer.files);
}

document.addEventListener('dragover', e => {
  if (e.target.closest('#photoZone')) {
    document.getElementById('photoZone').classList.add('drag-over');
  }
});

/* ══════════════════════════════════════════════════════════
   FORM VALIDATION
══════════════════════════════════════════════════════════ */
function validateForm() {
  let valid = true;

  const rules = [
    { id:'f-name',     errId:'err-name',     msg:'பெயர் அவசியம்',              test: v => v.trim().length >= 2 },
    { id:'f-phone',    errId:'err-phone',    msg:'சரியான 10 இலக்க கைபேசி எண் தேவை', test: v => /^[6-9]\d{9}$/.test(v.trim()) },
    { id:'f-district', errId:'err-district', msg:'மாவட்டம் தேர்வு செய்யவும்',   test: v => v !== '' },
    { id:'f-category', errId:'err-category', msg:'புகார் வகை தேர்வு செய்யவும்', test: v => v !== '' },
    { id:'f-title',    errId:'err-title',    msg:'தலைப்பு அவசியம்',              test: v => v.trim().length >= 5 },
    { id:'f-desc',     errId:'err-desc',     msg:'விளக்கம் அவசியம் (குறைந்தது 20 எழுத்து)', test: v => v.trim().length >= 20 },
    { id:'f-address',  errId:'err-address',  msg:'முகவரி அவசியம்',              test: v => v.trim().length >= 10 },
  ];

  rules.forEach(r => {
    const el  = document.getElementById(r.id);
    const err = document.getElementById(r.errId);
    const ok  = r.test(el.value);
    err.textContent = ok ? '' : r.msg;
    if (!ok) { el.classList.add('invalid'); valid = false; }
    else       el.classList.remove('invalid');
  });

  return valid;
}

/* ══════════════════════════════════════════════════════════
   SUBMIT COMPLAINT
══════════════════════════════════════════════════════════ */
function submitComplaint(e) {
  e.preventDefault();
  if (!validateForm()) {
    document.querySelector('.f-error:not(:empty)')
      ?.closest('.f-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  const btn = document.getElementById('submitBtn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spin"></span> சமர்ப்பிக்கிறது...';

  setTimeout(() => {
    const category = document.getElementById('f-category').value;
    const dept     = DEPT_MAP[category] || 'பொது நிர்வாக துறை';
    const trackNum = genTrackNumber();
    const now      = new Date();

    const complaint = {
      id:          trackNum,
      name:        document.getElementById('f-name').value.trim(),
      phone:       document.getElementById('f-phone').value.trim(),
      email:       document.getElementById('f-email').value.trim(),
      district:    document.getElementById('f-district').value,
      category,
      department:  dept,
      priority:    document.getElementById('f-priority').value,
      title:       document.getElementById('f-title').value.trim(),
      description: document.getElementById('f-desc').value.trim(),
      address:     document.getElementById('f-address').value.trim(),
      location:    location ? { ...location } : null,
      photos:      photos.map(p => p.dataURL),
      status:      'பதிவு செய்யப்பட்டது',
      createdAt:   now.toISOString(),
      updatedAt:   now.toISOString(),
      timeline: [
        { event: 'புகார் பதிவு செய்யப்பட்டது', time: now.toISOString(), note: '' },
        { event: `${dept}-க்கு அனுப்பப்பட்டது`, time: now.toISOString(), note: 'தானியங்கி ஒதுக்கீடு' }
      ]
    };

    const list = loadComplaints();
    list.unshift(complaint);
    saveComplaints(list);

    // Reset form
    document.getElementById('complaintForm').reset();
    photos   = [];
    location = null;
    renderPhotoGrid();
    document.getElementById('locCoords').style.display = 'none';
    document.getElementById('mapEmbed').style.display  = 'none';
    document.getElementById('locText').textContent = 'இருப்பிடம் பெறப்படவில்லை — கீழே உள்ள பொத்தானை அழுத்தவும்';
    document.querySelector('.loc-dot').className = 'loc-dot pending';
    document.getElementById('f-dept').value = '';
    document.querySelectorAll('.prio-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('.prio-btn[data-p="normal"]').classList.add('active');
    document.getElementById('descCount').textContent = '0';
    document.getElementById('formProgress').style.width = '0%';

    btn.disabled = false;
    btn.textContent = '🚀 புகாரை சமர்ப்பிக்க';

    // Show modal
    document.getElementById('mTrackNum').textContent = trackNum;
    document.getElementById('mDept').textContent     = dept;
    document.getElementById('successModal').style.display = 'flex';
  }, 1200);
}

/* ══════════════════════════════════════════════════════════
   MODAL CONTROLS
══════════════════════════════════════════════════════════ */
function closeModal(e) {
  if (e && e.target !== document.getElementById('successModal')) return;
  document.getElementById('successModal').style.display = 'none';
}

function copyTrackNum() {
  const num = document.getElementById('mTrackNum').textContent;
  navigator.clipboard.writeText(num).then(() => {
    const btn = document.querySelector('.btn-copy');
    btn.textContent = '✅ நகலெடுக்கப்பட்டது!';
    setTimeout(() => btn.textContent = '📋 நகலெடுக்க', 2000);
  }).catch(() => {
    prompt('இந்த எண்ணை நகலெடுக்கவும்:', num);
  });
}

/* ══════════════════════════════════════════════════════════
   TRACK PAGE
══════════════════════════════════════════════════════════ */
function trackComplaint() {
  const raw = document.getElementById('trackInput').value.trim().toUpperCase();
  const resultDiv = document.getElementById('trackResult');

  if (!raw) {
    resultDiv.innerHTML = `<div class="not-found">
      <div class="not-found-icon">⚠️</div>
      <h3>டிராக்கிங் எண் தேவை</h3>
      <p>தயவுசெய்து உங்கள் டிராக்கிங் எண்ணை உள்ளிடவும்</p>
    </div>`;
    return;
  }

  const list       = loadComplaints();
  const complaint  = list.find(c => c.id === raw);

  if (!complaint) {
    resultDiv.innerHTML = `<div class="not-found">
      <div class="not-found-icon">🔍</div>
      <h3>புகார் கிடைக்கவில்லை</h3>
      <p><strong>${raw}</strong> என்ற எண்ணில் எந்த புகாரும் பதிவாகவில்லை.</p>
      <p style="margin-top:8px">டிராக்கிங் எண்ணை சரிபார்த்து மீண்டும் முயற்சிக்கவும்.</p>
    </div>`;
    return;
  }

  resultDiv.innerHTML = buildResultCard(complaint);
}

function buildResultCard(c) {
  const sc  = STATUS_CLASS[c.status]  || 'b-registered';
  const pc  = PRIO_CLASS[c.priority]  || 'b-normal';
  const pl  = PRIORITY_LABEL[c.priority] || c.priority;
  const cr  = new Date(c.createdAt);
  const upd = new Date(c.updatedAt);

  const timeline = (c.timeline || []).map((t, i) => `
    <div class="tl-item">
      <div>
        <div class="tl-dot"></div>
        ${i < (c.timeline.length - 1) ? '<div class="tl-line"></div>' : ''}
      </div>
      <div>
        <div class="tl-text">${t.event}${t.note ? ` — <em>${t.note}</em>` : ''}</div>
        <span class="tl-time">${formatDate(t.time)}</span>
      </div>
    </div>
  `).join('');

  const photoHtml = (c.photos && c.photos.length)
    ? `<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px">
         ${c.photos.map((p,i) => `
           <div class="photo-thumb" style="cursor:pointer" onclick="window.open('${p}')">
             <img src="${p}" alt="படம் ${i+1}" loading="lazy"/>
           </div>`).join('')}
       </div>`
    : '';

  const locHtml = c.location
    ? `<div class="detail-item">
         <div class="dl">இருப்பிடம்</div>
         <div class="dv">
           ${c.location.lat.toFixed(5)}, ${c.location.lng.toFixed(5)}
           <a href="https://maps.google.com/?q=${c.location.lat},${c.location.lng}"
              target="_blank" style="margin-left:8px;font-size:.78rem">[வரைபடத்தில் காண]</a>
         </div>
       </div>`
    : '';

  return `<div class="result-card">
    <div class="result-top">
      <div>
        <div class="result-id">📋 ${c.id}</div>
        <div style="font-size:.88rem;color:var(--muted);margin-top:4px">${c.title}</div>
      </div>
      <div class="badges">
        <span class="badge ${sc}">${c.status}</span>
        <span class="badge ${pc}">${pl}</span>
      </div>
    </div>

    <div class="detail-grid">
      <div class="detail-item"><div class="dl">பெயர்</div><div class="dv">${c.name}</div></div>
      <div class="detail-item"><div class="dl">கைபேசி</div><div class="dv">${c.phone}</div></div>
      <div class="detail-item"><div class="dl">மாவட்டம்</div><div class="dv">${c.district}</div></div>
      <div class="detail-item"><div class="dl">துறை</div><div class="dv">${c.department}</div></div>
      <div class="detail-item"><div class="dl">பதிவு தேதி</div><div class="dv">${formatDate(c.createdAt)}</div></div>
      <div class="detail-item"><div class="dl">கடைசி புதுப்பிப்பு</div><div class="dv">${formatDate(c.updatedAt)}</div></div>
      ${locHtml}
      <div class="detail-item"><div class="dl">முகவரி</div><div class="dv">${c.address}</div></div>
    </div>

    <div class="desc-block">${c.description}</div>

    ${photoHtml}

    <div class="timeline">
      <h4>📅 நிலை வரலாறு</h4>
      ${timeline}
    </div>
  </div>`;
}

function renderRecent() {
  const list = loadComplaints().slice(0, 8);
  const div  = document.getElementById('recentList');
  if (!list.length) {
    div.innerHTML = '<div class="empty-msg">இன்னும் புகார்கள் பதிவாகவில்லை</div>';
    return;
  }
  div.innerHTML = list.map(c => `
    <div class="complaint-row" onclick="quickTrack('${c.id}')">
      <span class="cr-id">${c.id}</span>
      <span class="cr-title">${c.title}</span>
      <span class="badge ${STATUS_CLASS[c.status] || ''}" style="font-size:.72rem">${c.status}</span>
      <span class="cr-dept">${c.department}</span>
    </div>
  `).join('');
}

function quickTrack(id) {
  document.getElementById('trackInput').value = id;
  trackComplaint();
  document.getElementById('trackResult').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/* ══════════════════════════════════════════════════════════
   ADMIN PAGE
══════════════════════════════════════════════════════════ */
function renderAdmin() {
  const deptFilter   = document.getElementById('filterDept').value;
  const statusFilter = document.getElementById('filterStatus').value;

  let list = loadComplaints();
  if (deptFilter)   list = list.filter(c => c.department === deptFilter);
  if (statusFilter) list = list.filter(c => c.status === statusFilter);

  // Admin stats
  const all = loadComplaints();
  document.getElementById('adminStats').innerHTML = `
    <div class="a-stat"><span class="a-stat-n">${all.length}</span><span class="a-stat-l">மொத்தம்</span></div>
    <div class="a-stat"><span class="a-stat-n">${all.filter(c=>c.status==='பதிவு செய்யப்பட்டது').length}</span><span class="a-stat-l">நிலுவையில்</span></div>
    <div class="a-stat"><span class="a-stat-n">${all.filter(c=>c.status==='செயல்பாட்டில் உள்ளது').length}</span><span class="a-stat-l">செயல்பாட்டில்</span></div>
    <div class="a-stat"><span class="a-stat-n">${all.filter(c=>c.status==='தீர்க்கப்பட்டது').length}</span><span class="a-stat-l">தீர்க்கப்பட்டது</span></div>
  `;

  document.getElementById('adminSummaryText').textContent =
    `${list.length} புகார்கள் காட்டப்படுகின்றன`;

  if (!list.length) {
    document.getElementById('adminTableWrap').innerHTML =
      '<div class="empty-msg" style="padding:40px;text-align:center;color:var(--muted)">புகார்கள் இல்லை</div>';
    return;
  }

  const rows = list.map(c => `
    <tr>
      <td><strong>${c.id}</strong></td>
      <td>${c.title}</td>
      <td>${c.name}<br><small style="color:var(--muted)">${c.phone}</small></td>
      <td>${c.district}</td>
      <td>${c.department}</td>
      <td><span class="badge ${STATUS_CLASS[c.status]||''}">${c.status}</span></td>
      <td><span class="badge ${PRIO_CLASS[c.priority]||''}">${PRIORITY_LABEL[c.priority]||c.priority}</span></td>
      <td>${formatDateShort(c.createdAt)}</td>
      <td>
        <button class="btn-upd" onclick="openStatusModal('${c.id}','${c.status}')">✏️ நிலை மாற்று</button>
      </td>
    </tr>
  `).join('');

  document.getElementById('adminTableWrap').innerHTML = `
    <div class="admin-tbl-wrap">
      <table>
        <thead>
          <tr>
            <th>டிராக் எண்</th><th>தலைப்பு</th><th>பயனர்</th>
            <th>மாவட்டம்</th><th>துறை</th><th>நிலை</th>
            <th>முன்னுரிமை</th><th>தேதி</th><th>நடவடிக்கை</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

/* ─── Status Update Modal ─────────────────────────────── */
function openStatusModal(id, currentStatus) {
  currentEditId = id;
  document.getElementById('statusModalId').textContent = `புகார் எண்: ${id}`;
  document.getElementById('statusSelect').value = currentStatus;
  document.getElementById('statusNote').value   = '';
  document.getElementById('statusModal').style.display = 'flex';
}

function closeStatusModal(e) {
  if (e && e.target !== document.getElementById('statusModal')) return;
  document.getElementById('statusModal').style.display = 'none';
  currentEditId = null;
}

function confirmStatusUpdate() {
  if (!currentEditId) return;
  const newStatus = document.getElementById('statusSelect').value;
  const note      = document.getElementById('statusNote').value.trim();

  const list = loadComplaints();
  const idx  = list.findIndex(c => c.id === currentEditId);
  if (idx === -1) return;

  const now = new Date().toISOString();
  list[idx].status    = newStatus;
  list[idx].updatedAt = now;
  list[idx].timeline  = list[idx].timeline || [];
  list[idx].timeline.push({ event: `நிலை மாற்றம்: ${newStatus}`, time: now, note });
  saveComplaints(list);

  document.getElementById('statusModal').style.display = 'none';
  currentEditId = null;
  renderAdmin();
}

/* ══════════════════════════════════════════════════════════
   PWA INSTALL
══════════════════════════════════════════════════════════ */
function installPWA() {
  if (window._pwaPrompt) {
    window._pwaPrompt.prompt();
    window._pwaPrompt.userChoice.then(() => {
      window._pwaPrompt = null;
      document.getElementById('pwaBanner').style.display = 'none';
    });
  }
}

/* ══════════════════════════════════════════════════════════
   HELPERS
══════════════════════════════════════════════════════════ */
function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('ta-IN', {
    day:'2-digit', month:'long', year:'numeric',
    hour:'2-digit', minute:'2-digit'
  });
}

function formatDateShort(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('ta-IN', { day:'2-digit', month:'short', year:'numeric' });
}
