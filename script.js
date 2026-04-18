// ─── STATE (حالة التطبيق) ────────────────────────────────
let state = {
  name: '',
  photo: null,
  flame: 0,
  missed: 0,
  subjects: [],
  diary: [],
  lastFollowUp: null,
  lang: 'ar',
  theme: 'dark'
};

// ─── LOAD / SAVE (الحفظ التلقائي) ────────────────────────
function load() {
  try {
    const saved = localStorage.getItem('student_app_v2');
    if (saved) state = { ...state, ...JSON.parse(saved) };
  } catch(e) { console.error("Error loading data", e); }
}

function save() {
  localStorage.setItem('student_app_v2', JSON.stringify(state));
}

// ─── BACKUP & RESET (إدارة البيانات) ─────────────────────
function exportData() {
  const dataStr = JSON.stringify(state);
  const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
  const linkElement = document.createElement('a');
  linkElement.setAttribute('href', dataUri);
  linkElement.setAttribute('download', 'my_achievements_backup.json');
  linkElement.click();
}

function importData(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      state = JSON.parse(e.target.result);
      save();
      location.reload();
    } catch(err) { alert(state.lang === 'ar' ? "ملف غير صالح!" : "Invalid File!"); }
  };
  reader.readAsText(file);
}

function fullReset() {
  const msg = state.lang === 'ar' 
    ? "⚠️ تحذير: سيتم حذف كل بياناتك نهائياً والعودة للصفر. هل أنت متأكد؟" 
    : "⚠️ Warning: This will delete all your data permanently. Are you sure?";
  if (confirm(msg)) {
    localStorage.removeItem('student_app_v2');
    location.reload();
  }
}

// ─── THEME & LANG (المظهر واللغة) ────────────────────────
function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  applyTheme();
  save();
}

function applyTheme() {
  const r = document.documentElement.style;
  const isLight = state.theme === 'light';
  
  if (isLight) {
    r.setProperty('--bg', '#f5f3ef');
    r.setProperty('--surface', '#ffffff');
    r.setProperty('--surface2', '#e8e5e0');
    r.setProperty('--border', '#d1cdc7');
    r.setProperty('--text', '#1a1a1a');      // لون خط أسود للوضوح التام
    r.setProperty('--text-muted', '#555555');
    r.setProperty('--accent', '#c47d21');    // برتقالي أغمق للتباين
    document.getElementById('theme-btn').textContent = '🌙';
  } else {
    r.setProperty('--bg', '#0f0f0f');
    r.setProperty('--surface', '#1a1a1a');
    r.setProperty('--surface2', '#222222');
    r.setProperty('--border', '#2e2e2e');
    r.setProperty('--text', '#f0ede8');      // العودة للون الفاتح
    r.setProperty('--text-muted', '#888888');
    r.setProperty('--accent', '#e8a045');
    document.getElementById('theme-btn').textContent = '☀️';
  }
}

function toggleLang() {
  state.lang = state.lang === 'ar' ? 'en' : 'ar';
  applyLang();
  save();
}

function applyLang() {
  const ar = state.lang === 'ar';
  document.documentElement.lang = state.lang;
  document.documentElement.dir = ar ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-ar]').forEach(el => {
    el.textContent = ar ? el.dataset.ar : el.dataset.en;
  });
  document.getElementById('lang-btn').textContent = ar ? 'EN' : 'AR';
  updateNameDisplay(); renderSubjects(); renderDiary(); renderFollowUp();
}

// ─── PROFILE & PHOTO ─────────────────────────────────────
function handlePhoto(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const MAX_WIDTH = 200;
      const scaleSize = MAX_WIDTH / img.width;
      canvas.width = MAX_WIDTH;
      canvas.height = img.height * scaleSize;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      state.photo = canvas.toDataURL('image/jpeg', 0.8);
      updateAvatar();
      save();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function updateAvatar() {
  const img = document.getElementById('avatar-img');
  const initial = document.getElementById('avatar-initial');
  if (state.photo) { img.src = state.photo; img.style.display = 'block'; initial.style.display = 'none'; }
  else { img.style.display = 'none'; initial.style.display = 'block'; }
}

function updateNameDisplay() {
  const nameText = document.getElementById('name-text');
  const initial = document.getElementById('avatar-initial');
  if (state.name && state.name.trim() !== "") {
    nameText.textContent = state.name;
    initial.textContent = state.name.charAt(0).toUpperCase();
  } else {
    nameText.textContent = state.lang === 'ar' ? 'اضغط لإضافة اسمك' : 'Click to add name';
    initial.textContent = '؟';
  }
}

function editName() {
  const inp = document.getElementById('student-name-input');
  const disp = document.getElementById('student-name-display');
  inp.value = state.name;
  disp.style.display = 'none';
  inp.style.display = 'block';
  inp.focus();
}

function saveName() {
  const inp = document.getElementById('student-name-input');
  const disp = document.getElementById('student-name-display');
  state.name = inp.value.trim();
  inp.style.display = 'none';
  disp.style.display = 'block';
  updateNameDisplay();
  save();
}

// ─── SUBJECTS (نظام الدرجات - جمع فقط) ───────────────────
function toggleSubjectForm() { document.getElementById('subject-form').classList.toggle('open'); }

function calcTotal(first, final, daily) {
  return first + final + daily; // عملية جمع بحتة
}

function addSubject() {
  const name = document.getElementById('sub-name').value.trim();
  if (!name) return;
  const s1 = parseFloat(document.getElementById('sub-first').value) || 0;
  const s2 = parseFloat(document.getElementById('sub-final').value) || 0;
  const s3 = parseFloat(document.getElementById('sub-daily').value) || 0;

  state.subjects.push({ id: Date.now(), name, first: s1, final: s2, daily: s3, total: calcTotal(s1, s2, s3) });
  save(); renderSubjects(); toggleSubjectForm();
  
  document.getElementById('sub-name').value = '';
  document.getElementById('sub-first').value = '0';
  document.getElementById('sub-final').value = '0';
  document.getElementById('sub-daily').value = '0';
}

function updateGrade(id, field, val) {
  const sub = state.subjects.find(s => s.id === id);
  if (!sub) return;
  sub[field] = parseFloat(val) || 0;
  sub.total = calcTotal(sub.first, sub.final, sub.daily);
  const totalEl = document.getElementById('total-' + id);
  if (totalEl) totalEl.textContent = sub.total;
  save();
}

function deleteSubject(id) {
  if(!confirm(state.lang === 'ar' ? "حذف المادة؟" : "Delete Subject?")) return;
  state.subjects = state.subjects.filter(s => s.id !== id);
  save(); renderSubjects();
}

function renderSubjects() {
  const list = document.getElementById('subjects-list');
  if (!state.subjects.length) {
    list.innerHTML = `<div style="text-align:center; padding:30px; color:var(--text-muted)">📖 ${state.lang==='ar'?'لا توجد مواد':'No subjects'}</div>`;
    return;
  }
  const ar = state.lang === 'ar';
  const lbl = ar ? {f:'الأول', n:'النهائي', d:'يومي', t:'المجموع'} : {f:'1st', n:'Final', d:'Daily', t:'Total'};
  
  list.innerHTML = state.subjects.map(s => `
    <div class="subject-row">
      <div class="subject-top">
        <strong>${s.name}</strong> 
        <button class="btn btn-danger" style="padding:4px 10px" onclick="deleteSubject(${s.id})">🗑</button>
      </div>
      <div class="grades-grid">
        <div class="grade-cell"><label class="form-label">${lbl.f}</label><input class="grade-input" type="number" value="${s.first}" oninput="updateGrade(${s.id},'first',this.value)"></div>
        <div class="grade-cell"><label class="form-label">${lbl.n}</label><input class="grade-input" type="number" value="${s.final}" oninput="updateGrade(${s.id},'final',this.value)"></div>
        <div class="grade-cell"><label class="form-label">${lbl.d}</label><input class="grade-input" type="number" value="${s.daily}" oninput="updateGrade(${s.id},'daily',this.value)"></div>
        <div class="grade-cell"><label class="form-label">${lbl.t}</label><div class="grade-total" id="total-${s.id}">${s.total}</div></div>
      </div>
    </div>
  `).join('');
}

// ─── DIARY (اليوميات) ────────────────────────────────────
function toggleDiaryForm() { document.getElementById('diary-form').classList.toggle('open'); }

function addDiaryEntry() {
  const t = document.getElementById('diary-title').value.trim();
  const c = document.getElementById('diary-content').value.trim();
  if (!t || !c) return;
  state.diary.unshift({ id: Date.now(), title: t, content: c, date: new Date().toLocaleDateString() });
  save(); renderDiary(); toggleDiaryForm();
  document.getElementById('diary-title').value = ''; document.getElementById('diary-content').value = '';
}

function deleteDiaryEntry(id) {
  state.diary = state.diary.filter(e => e.id !== id);
  save(); renderDiary();
}

function renderDiary() {
  const list = document.getElementById('diary-list');
  list.innerHTML = state.diary.map(e => `
    <div class="diary-entry">
      <div class="diary-entry-top">
        <b>${e.title}</b> <button class="btn btn-ghost" style="padding:2px 8px; border:none" onclick="deleteDiaryEntry(${e.id})">🗑</button>
      </div>
      <p>${e.content}</p><small>${e.date}</small>
    </div>
  `).join('');
}

// ─── FOLLOW-UP (المتابعة) ────────────────────────────────
function getToday() { return new Date().toLocaleDateString('en-CA'); }

function renderFollowUp() {
  const el = document.getElementById('followup-content');
  const ar = state.lang === 'ar';
  if (state.lastFollowUp === getToday()) { 
    el.innerHTML = `<div style="text-align:center; padding:50px"><h2>🔥</h2><p style="color:var(--text-muted)">${ar?'أنجزت المهمة اليوم!':'Done for today!'}</p></div>`; 
    return; 
  }
  el.innerHTML = `
    <div class="followup-center">
      <h3>${ar?'هل درست اليوم؟':'Did you study today?'}</h3>
      <div class="followup-btns">
        <button class="btn btn-success" onclick="answerFollowUp(true)">نعم</button>
        <button class="btn btn-danger" onclick="answerFollowUp(false)">لا</button>
      </div>
    </div>`;
}

function answerFollowUp(yes) { 
  if(yes) state.flame++; else state.missed++; 
  state.lastFollowUp = getToday(); 
  save(); updateStats(); renderFollowUp(); 
}

function updateStats() {
  document.getElementById('flame-count').textContent = state.flame;
  document.getElementById('missed-count').textContent = state.missed;
}

// ─── FOCUS TIMER (بومودورو) ──────────────────────────────
let timerLeft = 25 * 60; 
let timerInterval = null;

function updateTimerUI() {
  const m = Math.floor(timerLeft/60); const s = timerLeft%60;
  document.getElementById('timer-display').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  document.getElementById('ring').style.strokeDashoffset = 565 * (1 - (timerLeft/(25*60)));
}

function toggleTimer() {
  if(timerInterval) { 
    clearInterval(timerInterval); timerInterval = null; 
    document.getElementById('timer-btn-icon').textContent = '▶'; 
  } else { 
    timerInterval = setInterval(() => { 
      timerLeft--; updateTimerUI(); 
      if(timerLeft<=0) { clearInterval(timerInterval); alert(state.lang==='ar'?"انتهى وقت التركيز!":"Focus time is up!"); } 
    }, 1000); 
    document.getElementById('timer-btn-icon').textContent = '⏸'; 
  }
}

function resetTimer() { 
  clearInterval(timerInterval); timerInterval = null; 
  timerLeft = 25 * 60; updateTimerUI(); 
  document.getElementById('timer-btn-icon').textContent = '▶'; 
}

// ─── NAVIGATION (التنقل) ─────────────────────────────────
function goTab(t) {
  document.querySelectorAll('.section, .nav-btn').forEach(el => el.classList.remove('active'));
  document.getElementById('sec-'+t).classList.add('active'); 
  document.getElementById('nav-'+t).classList.add('active');
  if(t==='followup') renderFollowUp(); 
  closeSidebar();
}

function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); document.getElementById('overlay').classList.toggle('show'); }
function closeSidebar() { document.getElementById('sidebar').classList.remove('open'); document.getElementById('overlay').classList.remove('show'); }

// ─── INITIALIZE (بدء التشغيل) ────────────────────────────
load(); 
applyTheme(); 
applyLang();