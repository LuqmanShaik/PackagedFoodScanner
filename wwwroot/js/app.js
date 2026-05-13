const API = '/api';
let scanHistory = JSON.parse(localStorage.getItem('pfs_history') || '[]');
let selectedStar = 0;

// ── Risk Level ─────────────────────────────────────────────────
function getRisk(score) {
    if (score >= 80) return { level:1, color:'#4ade80', label:'Very Safe – Eat freely',       status:'healthy'  };
    if (score >= 60) return { level:2, color:'#86efac', label:'Safe – Generally fine',        status:'healthy'  };
    if (score >= 40) return { level:3, color:'#fbbf24', label:'Moderate – Limit intake',      status:'moderate' };
    if (score >= 20) return { level:4, color:'#fb923c', label:'Unhealthy – Avoid frequently', status:'unhealthy'};
    return             { level:5, color:'#f87171', label:'Dangerous – Avoid always',      status:'unhealthy'};
}

function getEmoji(name) {
    const n = (name||'').toLowerCase();
    if (n.includes('maggi')||n.includes('noodle')) return '🍜';
    if (n.includes('butter'))  return '🧈';
    if (n.includes('oat'))     return '🌾';
    if (n.includes('lay')||n.includes('chip')) return '🥔';
    if (n.includes('yogurt'))  return '🥛';
    if (n.includes('kitkat')||n.includes('choc')) return '🍫';
    if (n.includes('biscuit')||n.includes('marie')) return '🍪';
    if (n.includes('juice')||n.includes('tropicana')) return '🧃';
    return '🥫';
}

// ── Toast ───────────────────────────────────────────────────────
function toast(msg, type='success') {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id='toast'; t.className='toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.className = `toast ${type} show`;
    setTimeout(() => t.classList.remove('show'), 3000);
}

// ── Page Navigation ─────────────────────────────────────────────
function setPage(name, el) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-icon').forEach(n => n.classList.remove('active'));
    document.getElementById('page-' + name).classList.add('active');
    el.classList.add('active');
    if (name === 'admin') loadAdminFoods();
    if (name === 'home')  loadFoodsGrid();
    if (name === 'feedback') loadFeedback();
}

// ── Auth ────────────────────────────────────────────────────────
function openModal(id)  { document.getElementById(id)?.classList.add('open'); }
function closeModal(id) { document.getElementById(id)?.classList.remove('open'); }
function switchModal(a, b) { closeModal(a); setTimeout(() => openModal(b), 150); }
document.addEventListener('click', e => { if (e.target.classList.contains('modal-overlay')) e.target.classList.remove('open'); });

function updateAuthUI() {
    const user = JSON.parse(localStorage.getItem('pfs_user') || '{}');
    const authBtn  = document.getElementById('authBtn');
    const adminNav = document.getElementById('adminNav');
    if (user.name) {
        authBtn.title = `Logout (${user.name})`;
        authBtn.onclick = logout;
        authBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`;
        if (user.role === 'Admin') adminNav.style.display = 'flex';
    } else {
        authBtn.title = 'Login';
        authBtn.onclick = () => openModal('loginModal');
        adminNav.style.display = 'none';
    }
}

function logout() {
    localStorage.removeItem('pfs_token');
    localStorage.removeItem('pfs_user');
    updateAuthUI();
    toast('Logged out successfully');
}

async function login() {
    const email    = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errEl    = document.getElementById('loginError');
    errEl.style.display = 'none';
    try {
        const res  = await fetch(`${API}/auth/login`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({email,password}) });
        const data = await res.json();
        if (data.success) {
            localStorage.setItem('pfs_token', data.data.token);
            localStorage.setItem('pfs_user', JSON.stringify({ name:data.data.name, email:data.data.email, role:data.data.role }));
            closeModal('loginModal');
            updateAuthUI();
            toast(`Welcome back, ${data.data.name}! 👋`);
        } else { errEl.style.display='block'; errEl.textContent='⚠ '+data.message; }
    } catch { errEl.style.display='block'; errEl.textContent='⚠ API not available.'; }
}

async function register() {
    const name     = document.getElementById('regName').value.trim();
    const email    = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const errEl    = document.getElementById('registerError');
    errEl.style.display = 'none';
    try {
        const res  = await fetch(`${API}/auth/register`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({name,email,password}) });
        const data = await res.json();
        if (data.success) {
            localStorage.setItem('pfs_token', data.data.token);
            localStorage.setItem('pfs_user', JSON.stringify({ name:data.data.name, email:data.data.email, role:data.data.role }));
            closeModal('registerModal');
            updateAuthUI();
            toast(`Account created! Welcome, ${data.data.name}! 🎉`);
        } else { errEl.style.display='block'; errEl.textContent='⚠ '+data.message; }
    } catch { errEl.style.display='block'; errEl.textContent='⚠ API not available.'; }
}

// ── Scan / Analysis ─────────────────────────────────────────────
function updateCircle(score, risk) {
    const circle = document.getElementById('progressCircle');
    const grade  = document.getElementById('gradeText');
    if (!circle) return;
    circle.style.strokeDashoffset = 490 - (490 * score / 100);
    circle.style.stroke = risk.color;
    circle.style.filter = `drop-shadow(0 0 8px ${risk.color})`;
    grade.textContent   = score;
    grade.style.color   = risk.color;
}

function updateRiskMeter(level, risk) {
    for (let i=1;i<=5;i++) { const s=document.getElementById('rs'+i); if(s) s.classList.toggle('lit',i<=level); }
    const lbl = document.getElementById('riskIndicator');
    if (lbl) { lbl.textContent=`Risk Level ${level}/5 — ${risk.label}`; lbl.style.color=risk.color; }
}

function renderNutrients(f, risk) {
    const nutrients = [
        {icon:'🔥',name:'Calories',      val:`${f.calories} kcal`, raw:f.calories,      max:800,  color:'#f59e0b', tag:f.calories>500?'risk':'safe'},
        {icon:'💪',name:'Protein',       val:`${f.protein}g`,      raw:f.protein,        max:50,   color:'#22d3ee', tag:f.protein>10?'safe':'warn'},
        {icon:'🫀',name:'Fat',           val:`${f.fat}g`,          raw:f.fat,            max:80,   color:'#a78bfa', tag:f.fat>30?'risk':'safe'},
        {icon:'🌾',name:'Carbohydrates', val:`${f.carbohydrates}g`,raw:f.carbohydrates,  max:100,  color:'#fb923c', tag:'safe'},
        {icon:'🍬',name:'Sugar',         val:`${f.sugar}g`,        raw:f.sugar,          max:50,   color:'#f472b6', tag:f.sugar>10?'risk':f.sugar>5?'warn':'safe'},
        {icon:'🧂',name:'Salt',          val:`${f.salt}g`,         raw:f.salt,           max:6,    color:'#f87171', tag:f.salt>2?'risk':f.salt>1?'warn':'safe'},
    ];
    const tl = {safe:'Safe',risk:'High',warn:'Moderate'};
    document.getElementById('nutrientBreakdown').innerHTML = nutrients.map(n=>`
        <div class="nutrient-row">
            <div class="icon-bg">${n.icon}</div>
            <div class="nut-info"><h5>${n.name}</h5>
                <div class="nut-bar-wrap"><div class="nut-bar"><div class="nut-bar-fill" style="width:${Math.min(n.raw/n.max*100,100)}%;background:${n.color}"></div></div>
                <span class="nut-val">${n.val}</span></div>
            </div>
            <span class="status-tag ${n.tag}">${tl[n.tag]}</span>
        </div>`).join('');
    const st = document.getElementById('overallStatus');
    st.textContent = risk.status==='healthy'?'Healthy':risk.status==='moderate'?'Moderate':'Unhealthy';
    st.className   = 'status-indicator '+risk.status;
    document.getElementById('productTitle').textContent    = f.productName+' · '+f.brand;
    document.getElementById('analysisSummary').textContent = f.recommendation||risk.label;
}

function addHistory(f, risk) {
    scanHistory.unshift({name:f.productName, score:f.healthScore, color:risk.color, level:risk.level});
    if (scanHistory.length>20) scanHistory.pop();
    localStorage.setItem('pfs_history', JSON.stringify(scanHistory));
    renderHistory();
}

function renderHistory() {
    const el = document.getElementById('historyLog');
    if (!el) return;
    if (!scanHistory.length) { el.innerHTML='<div class="history-empty">No scans yet</div>'; return; }
    el.innerHTML = scanHistory.map(h=>`
        <div class="history-item" onclick="quickScan('${h.name}')">
            <span>${h.name}</span>
            <span class="history-item-score" style="color:${h.color}">${h.score}/100 · L${h.level}</span>
        </div>`).join('');
}

function clearHistory() { scanHistory=[]; localStorage.removeItem('pfs_history'); renderHistory(); }
async function quickScan(name) { document.getElementById('barcodeInput').value=name; processScan(); }

async function processScan() {
    const val = document.getElementById('barcodeInput').value.trim();
    if (!val) return;
    const btn = document.getElementById('scanBtnText');
    btn.textContent = '...';
    try {
        const isBarcode = /^\d+$/.test(val);
        const res  = await fetch(`${API}/analysis/analyze`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(isBarcode?{barcode:val}:{productName:val}) });
        const data = await res.json();
        btn.textContent = 'Analyze';
        if (!data.success) { document.getElementById('analysisSummary').textContent='⚠ '+data.message; return; }
        const f=data.data, risk=getRisk(f.healthScore);
        updateCircle(f.healthScore, risk);
        updateRiskMeter(risk.level, risk);
        renderNutrients(f, risk);
        addHistory(f, risk);
    } catch { btn.textContent='Analyze'; document.getElementById('analysisSummary').textContent='⚠ API error'; }
}

async function analyzeFromPage() {
    const val = document.getElementById('analysisInput').value.trim();
    if (!val) return;
    const result = document.getElementById('analysisResult');
    result.innerHTML = '<div class="card"><div class="placeholder-state"><div class="placeholder-icon">⏳</div><p>Analyzing...</p></div></div>';
    try {
        const isBarcode = /^\d+$/.test(val);
        const res  = await fetch(`${API}/analysis/analyze`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(isBarcode?{barcode:val}:{productName:val}) });
        const data = await res.json();
        if (!data.success) { result.innerHTML=`<div class="card"><div class="placeholder-state"><div class="placeholder-icon">⚠</div><p>${data.message}</p></div></div>`; return; }
        const f=data.data, risk=getRisk(f.healthScore);
        const circ=314, off=circ-(circ*f.healthScore/100);
        result.innerHTML = `
        <div class="card result-card">
            <div class="result-top">
                <div class="result-product">
                    <div class="result-emoji">${getEmoji(f.productName)}</div>
                    <div><div class="result-name">${f.productName}</div><div class="result-brand">${f.brand}</div></div>
                </div>
                <div class="result-score-ring">
                    <svg width="100" height="100" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="42" fill="none" stroke="#1e2235" stroke-width="8"/>
                        <circle cx="50" cy="50" r="42" fill="none" stroke="${risk.color}" stroke-width="8"
                            stroke-dasharray="${circ}" stroke-dashoffset="${off}" stroke-linecap="round"
                            transform="rotate(-90 50 50)" style="filter:drop-shadow(0 0 6px ${risk.color})"/>
                    </svg>
                    <div class="ring-inner"><span style="color:${risk.color}">${f.healthScore}</span><small>/100</small></div>
                </div>
            </div>
            <div class="result-verdict" style="background:${risk.color}15;border-color:${risk.color};color:${risk.color}">
                Risk Level ${risk.level}/5 — ${risk.label}
            </div>
            <div class="result-bars">
                ${[{l:'Calories',v:f.calories,max:800,u:'kcal',c:'#f59e0b'},{l:'Protein',v:f.protein,max:50,u:'g',c:'#22d3ee'},
                   {l:'Fat',v:f.fat,max:80,u:'g',c:'#a78bfa'},{l:'Carbs',v:f.carbohydrates,max:100,u:'g',c:'#fb923c'},
                   {l:'Sugar',v:f.sugar,max:50,u:'g',c:'#f472b6'},{l:'Salt',v:f.salt,max:6,u:'g',c:'#f87171'}
                ].map(b=>`<div class="res-bar-row"><span class="res-bar-lbl">${b.l}</span>
                    <div class="res-bar-track"><div class="res-bar-fill" style="width:${Math.min(b.v/b.max*100,100)}%;background:${b.c}"></div></div>
                    <span class="res-bar-val">${b.v}${b.u}</span></div>`).join('')}
            </div>
            ${f.warnings?.length?`<div class="result-warnings">${f.warnings.map(w=>`<div class="warn-item">${w}</div>`).join('')}</div>`:''}
        </div>`;
    } catch { result.innerHTML='<div class="card"><div class="placeholder-state"><div class="placeholder-icon">⚠</div><p>API error</p></div></div>'; }
}

function quickAnalyze(name) { document.getElementById('analysisInput').value=name; analyzeFromPage(); }

// ── Foods Grid ──────────────────────────────────────────────────
async function loadFoodsGrid() {
    const grid = document.getElementById('foodsGrid');
    if (!grid) return;
    try {
        const res  = await fetch(`${API}/foods`);
        const data = await res.json();
        if (!data.data?.length) { grid.innerHTML='<p style="color:var(--muted)">No foods found</p>'; return; }
        grid.innerHTML = data.data.map(f => {
            const risk = getRisk(f.healthScore);
            return `<div class="food-card" onclick="quickScan('${f.productName}')">
                <div class="food-card-top"><div class="food-emoji">${getEmoji(f.productName)}</div>
                <div class="risk-badge rb-${risk.level}">${risk.level}</div></div>
                <div class="food-name">${f.productName}</div>
                <div class="food-brand">${f.brand}</div>
                <div class="food-score-row">
                    <div class="food-score-bar"><div class="food-score-fill" style="width:${f.healthScore}%;background:${risk.color}"></div></div>
                    <span class="food-score-val">${f.healthScore}</span>
                </div>
                <div class="food-macros">🔥${f.calories}kcal · 💪${f.protein}g · 🍬${f.sugar}g</div>
            </div>`;
        }).join('');
    } catch { grid.innerHTML='<p style="color:var(--muted)">Could not load foods</p>'; }
}

// ── Feedback ────────────────────────────────────────────────────
function setStar(val) { selectedStar=val; document.querySelectorAll('.star').forEach((s,i)=>s.classList.toggle('active',i<val)); }

async function submitFeedback() {
    const token = localStorage.getItem('pfs_token');
    const msg   = document.getElementById('fbMessage').value.trim();
    const errEl = document.getElementById('fbErr');
    const msgEl = document.getElementById('fbMsg');
    errEl.style.display='none'; msgEl.style.display='none';
    if (!token) { errEl.style.display='block'; errEl.textContent='⚠ Please login first.'; openModal('loginModal'); return; }
    if (!selectedStar||!msg) { errEl.style.display='block'; errEl.textContent='⚠ Please fill all fields and select a rating.'; return; }
    try {
        const res  = await fetch(`${API}/feedback`, { method:'POST', headers:{'Content-Type':'application/json','Authorization':'Bearer '+token}, body:JSON.stringify({message:msg,rating:selectedStar}) });
        const data = await res.json();
        if (data.success) { msgEl.style.display='block'; msgEl.textContent='✅ Feedback submitted! Thank you.'; document.getElementById('fbMessage').value=''; setStar(0); }
        else { errEl.style.display='block'; errEl.textContent='⚠ '+data.message; }
    } catch { errEl.style.display='block'; errEl.textContent='⚠ API error.'; }
}

async function loadFeedback() {
    const token = localStorage.getItem('pfs_token');
    const user  = JSON.parse(localStorage.getItem('pfs_user')||'{}');
    const list  = document.getElementById('fbList');
    if (!token||user.role!=='Admin') { list.innerHTML='<div class="placeholder-state"><div class="placeholder-icon">💬</div><p>Login as admin to view reviews</p></div>'; return; }
    try {
        const res  = await fetch(`${API}/feedback`, { headers:{'Authorization':'Bearer '+token} });
        const data = await res.json();
        if (!data.data?.length) { list.innerHTML='<div class="placeholder-state"><div class="placeholder-icon">💬</div><p>No feedback yet</p></div>'; return; }
        list.innerHTML = data.data.map(f=>`
            <div class="fb-card">
                <div class="fb-card-top">
                    <div class="fb-user"><div class="fb-avatar">${f.userName[0].toUpperCase()}</div>
                    <div><div class="fb-name">${f.userName}</div><div class="fb-date">${new Date(f.createdAt).toLocaleDateString()}</div></div></div>
                    <div>
                        <span class="fb-stars">${'★'.repeat(f.rating)}${'☆'.repeat(5-f.rating)}</span>
                        <button class="btn-danger" style="margin-left:0.5rem" onclick="deleteFeedback(${f.id})">Delete</button>
                    </div>
                </div>
                <div class="fb-msg">${f.message}</div>
            </div>`).join('');
    } catch { list.innerHTML='<div class="placeholder-state"><p>Error loading feedback</p></div>'; }
}

async function deleteFeedback(id) {
    const token = localStorage.getItem('pfs_token');
    await fetch(`${API}/feedback/${id}`, { method:'DELETE', headers:{'Authorization':'Bearer '+token} });
    toast('Feedback deleted'); loadFeedback();
}

// ── Admin ───────────────────────────────────────────────────────
async function loadAdminFoods() {
    const user = JSON.parse(localStorage.getItem('pfs_user')||'{}');
    if (user.role!=='Admin') { document.getElementById('adminFoodList').innerHTML='<p style="color:var(--muted)">Admin access required</p>'; return; }
    try {
        const res  = await fetch(`${API}/foods`);
        const data = await res.json();
        if (!data.data?.length) { document.getElementById('adminFoodList').innerHTML='<p>No foods</p>'; return; }
        document.getElementById('adminFoodList').innerHTML = `
            <table class="admin-table">
                <thead><tr><th>PRODUCT</th><th>BRAND</th><th>CALORIES</th><th>SCORE</th><th>RISK</th><th>ACTION</th></tr></thead>
                <tbody>${data.data.map(f=>{const risk=getRisk(f.healthScore); return `
                    <tr>
                        <td>${getEmoji(f.productName)} ${f.productName}</td>
                        <td style="color:var(--muted)">${f.brand}</td>
                        <td style="font-family:'JetBrains Mono',monospace">${f.calories}</td>
                        <td><span style="color:${risk.color};font-family:'JetBrains Mono',monospace">${f.healthScore}</span></td>
                        <td><span class="risk-badge rb-${risk.level}" style="width:auto;padding:0.2rem 0.5rem;border-radius:4px">L${risk.level}</span></td>
                        <td><button class="btn-danger" onclick="deleteFood(${f.id})">Delete</button></td>
                    </tr>`;}).join('')}</tbody>
            </table>`;
    } catch { document.getElementById('adminFoodList').innerHTML='<p style="color:var(--muted)">Error loading foods</p>'; }
}

async function addFood() {
    const token = localStorage.getItem('pfs_token');
    const dto = {
        productName:   document.getElementById('af_name').value.trim(),
        brand:         document.getElementById('af_brand').value.trim(),
        barcode:       document.getElementById('af_barcode').value.trim(),
        category:      document.getElementById('af_category').value.trim(),
        calories:      parseFloat(document.getElementById('af_calories').value)||0,
        protein:       parseFloat(document.getElementById('af_protein').value)||0,
        fat:           parseFloat(document.getElementById('af_fat').value)||0,
        carbohydrates: parseFloat(document.getElementById('af_carbs').value)||0,
        sugar:         parseFloat(document.getElementById('af_sugar').value)||0,
        salt:          parseFloat(document.getElementById('af_salt').value)||0,
    };
    const errEl = document.getElementById('addFoodErr');
    if (!dto.productName||!dto.brand) { errEl.style.display='block'; errEl.textContent='⚠ Product name and brand are required.'; return; }
    try {
        const res  = await fetch(`${API}/foods`, { method:'POST', headers:{'Content-Type':'application/json','Authorization':'Bearer '+token}, body:JSON.stringify(dto) });
        const data = await res.json();
        if (data.success) { closeModal('addFoodModal'); toast('Food added successfully! 🎉'); loadAdminFoods(); loadFoodsGrid(); }
        else { errEl.style.display='block'; errEl.textContent='⚠ '+data.message; }
    } catch { errEl.style.display='block'; errEl.textContent='⚠ API error.'; }
}

async function deleteFood(id) {
    const token = localStorage.getItem('pfs_token');
    if (!confirm('Delete this food?')) return;
    await fetch(`${API}/foods/${id}`, { method:'DELETE', headers:{'Authorization':'Bearer '+token} });
    toast('Food deleted'); loadAdminFoods(); loadFoodsGrid();
}

// ── Init ────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('barcodeInput')?.addEventListener('keydown', e => { if(e.key==='Enter') processScan(); });
    document.getElementById('analysisInput')?.addEventListener('keydown', e => { if(e.key==='Enter') analyzeFromPage(); });
    updateAuthUI();
    renderHistory();
    loadFoodsGrid();
});