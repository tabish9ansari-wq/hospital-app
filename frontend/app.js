// ===================== SETUP & STATE =====================
let SERVER_URL = localStorage.getItem('server_url') || '';
let adminToken = localStorage.getItem('admin_token') || '';
let adminHospitalId = localStorage.getItem('admin_hospital_id') || '';
let currentPatientEntryId = localStorage.getItem('patient_entry_id') || '';
let adminAuthMode = 'login'; // 'login' or 'register'
let selectedSlotTime = ''; // patient ne jo time slot chuna hai

// Sabhi views ke IDs
const VIEWS = [
    'server-setup', 'home', 'patient-join', 'patient-status', 'patient-history',
    'admin-login', 'admin-dashboard'
];

function showView(name) {
    VIEWS.forEach((v) => {
        document.getElementById('view-' + v).classList.add('hidden');
    });
    document.getElementById('view-' + name).classList.remove('hidden');
}

// App shuru hote hi decide karo kaunsa view dikhaana hai
function init() {
    if (!SERVER_URL) {
        showView('server-setup');
        return;
    }
    if (adminToken) {
        showView('admin-dashboard');
        document.getElementById('dash-hospital-id').textContent = adminHospitalId;
        loadAdminDoctors();
        return;
    }
    if (currentPatientEntryId) {
        showView('patient-status');
        refreshStatus();
        return;
    }
    showView('home');
}

function saveServerUrl() {
    const url = document.getElementById('input-server-url').value.trim().replace(/\/$/, '');
    if (!url) return;
    SERVER_URL = url;
    localStorage.setItem('server_url', url);
    showView('home');
}

// ===================== HELPER: API call =====================
async function apiCall(path, options = {}) {
    const res = await fetch(SERVER_URL + path, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Kuch galat ho gaya.');
    return data;
}

// ===================== PATIENT FLOW =====================
async function loadDoctorsForPatient() {
    const hospitalId = document.getElementById('input-hospital-id').value.trim();
    const errEl = document.getElementById('patient-join-error');
    errEl.textContent = '';
    if (!hospitalId) {
        errEl.textContent = 'Hospital ID daalo.';
        return;
    }
    try {
        const doctors = await apiCall(`/api/public/hospitals/${hospitalId}/doctors`);
        const select = document.getElementById('select-doctor');
        select.innerHTML = '';
        if (doctors.length === 0) {
            errEl.textContent = 'Is hospital mein abhi koi doctor available nahi hai.';
            return;
        }
        doctors.forEach((d) => {
            const opt = document.createElement('option');
            opt.value = d.id;
            opt.textContent = d.department_name ? `${d.name} (${d.department_name})` : d.name;
            select.appendChild(opt);
        });
        document.getElementById('doctor-select-wrap').classList.remove('hidden');
        loadSlotsForPatient();
    } catch (err) {
        errEl.textContent = err.message;
    }
}

async function loadSlotsForPatient() {
    const hospitalId = document.getElementById('input-hospital-id').value.trim();
    const doctorId = document.getElementById('select-doctor').value;
    const gridEl = document.getElementById('slot-grid');
    const errEl = document.getElementById('patient-join-error');
    if (!doctorId) return;

    selectedSlotTime = '';
    document.getElementById('selected-slot-label').textContent = '';
    gridEl.innerHTML = '<p style="font-size:13px; color:var(--muted);">Loading slots...</p>';

    try {
        const slots = await apiCall(`/api/public/hospitals/${hospitalId}/doctors/${doctorId}/slots`);
        gridEl.innerHTML = '';
        if (slots.length === 0) {
            gridEl.innerHTML = '<p style="font-size:13px; color:var(--muted);">Aaj koi slot available nahi hai.</p>';
            return;
        }
        slots.forEach((slot) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = slot.time;
            btn.className = 'slot-btn' + (slot.available ? '' : ' taken');
            if (slot.available) {
                btn.onclick = () => selectSlot(slot.time, btn);
            } else {
                btn.disabled = true;
            }
            gridEl.appendChild(btn);
        });
    } catch (err) {
        errEl.textContent = err.message;
    }
}

function selectSlot(time, btnEl) {
    selectedSlotTime = time;
    document.querySelectorAll('.slot-btn').forEach((b) => b.classList.remove('selected'));
    btnEl.classList.add('selected');
    document.getElementById('selected-slot-label').textContent = 'Chuna gaya time: ' + time;
}

async function joinQueue() {
    const hospitalId = document.getElementById('input-hospital-id').value.trim();
    const doctorId = document.getElementById('select-doctor').value;
    const name = document.getElementById('input-patient-name').value.trim();
    const phone = document.getElementById('input-patient-phone').value.trim();
    const errEl = document.getElementById('patient-join-error');
    errEl.textContent = '';

    if (!selectedSlotTime) {
        errEl.textContent = 'Pehle ek time slot chuno.';
        return;
    }
    if (!name || !phone) {
        errEl.textContent = 'Naam aur phone number zaroori hai.';
        return;
    }

    try {
        const entry = await apiCall('/api/public/queue/join', {
            method: 'POST',
            body: JSON.stringify({
                hospital_id: hospitalId, doctor_id: doctorId,
                patient_name: name, patient_phone: phone, slot_time: selectedSlotTime
            })
        });
        currentPatientEntryId = entry.id;
        localStorage.setItem('patient_entry_id', entry.id);
        showView('patient-status');
        refreshStatus();
    } catch (err) {
        errEl.textContent = err.message;
    }
}

async function refreshStatus() {
    if (!currentPatientEntryId) return;
    try {
        const entry = await apiCall(`/api/public/queue/status/${currentPatientEntryId}`);
        document.getElementById('status-token').textContent = entry.token_number;
        document.getElementById('status-slot-time').textContent = entry.slot_time
            ? 'Appointment time: ' + entry.slot_time.slice(0, 5) : '';
        const badge = document.getElementById('status-badge');
        badge.textContent = entry.status;
        badge.className = 'status-badge status-' + entry.status;

        const aheadEl = document.getElementById('status-people-ahead');
        if (entry.status === 'waiting') {
            aheadEl.textContent = entry.people_ahead === 0
                ? '🎉 Aapki baari agli hai!'
                : `⏳ Aapse pehle ${entry.people_ahead} log hain`;
        } else if (entry.status === 'called') {
            aheadEl.textContent = '📢 Aapko bulaya ja raha hai, doctor ke paas jaaiye!';
        } else if (entry.status === 'completed') {
            aheadEl.textContent = '✅ Aapka checkup complete ho gaya.';
            localStorage.removeItem('patient_entry_id');
        } else {
            aheadEl.textContent = 'Ye entry cancel ho gayi hai.';
            localStorage.removeItem('patient_entry_id');
        }
    } catch (err) {
        document.getElementById('status-people-ahead').textContent = 'Status load nahi ho paaya.';
    }
}

async function loadPatientHistory() {
    const phone = document.getElementById('history-phone').value.trim();
    const listEl = document.getElementById('history-list');
    if (!phone) return;
    listEl.innerHTML = '<p style="font-size:13px; color:var(--muted);">Loading...</p>';

    try {
        const history = await apiCall(`/api/public/patient/history/${phone}`);
        listEl.innerHTML = '';
        if (history.length === 0) {
            listEl.innerHTML = '<p style="font-size:13px; color:var(--muted);">Is number se koi visit nahi mili.</p>';
            return;
        }
        history.forEach((v) => {
            const row = document.createElement('div');
            row.className = 'queue-row';
            const dateStr = new Date(v.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
            row.innerHTML = `
                <div>
                    <b>${v.hospital_name}</b> — ${v.doctor_name}
                    <div style="font-size:12px; color:var(--muted);">${dateStr}${v.slot_time ? ' · ' + v.slot_time.slice(0,5) : ''} · Token #${v.token_number}</div>
                </div>
                <div class="status-badge status-${v.status}">${v.status}</div>
            `;
            listEl.appendChild(row);
        });
    } catch (err) {
        listEl.innerHTML = `<p class="error-msg">${err.message}</p>`;
    }
}

// ===================== ADMIN: AUTH =====================
function switchAdminTab(mode) {
    adminAuthMode = mode;
    document.getElementById('tab-login').classList.toggle('active', mode === 'login');
    document.getElementById('tab-register').classList.toggle('active', mode === 'register');
    document.getElementById('admin-register-fields').classList.toggle('hidden', mode === 'login');
}

async function submitAdminAuth() {
    const email = document.getElementById('admin-email').value.trim();
    const password = document.getElementById('admin-password').value;
    const errEl = document.getElementById('admin-auth-error');
    errEl.textContent = '';

    try {
        let data;
        if (adminAuthMode === 'login') {
            data = await apiCall('/api/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password })
            });
        } else {
            const name = document.getElementById('reg-name').value.trim();
            const address = document.getElementById('reg-address').value.trim();
            const phone = document.getElementById('reg-phone').value.trim();
            data = await apiCall('/api/auth/register', {
                method: 'POST',
                body: JSON.stringify({ name, address, phone, email, password })
            });
        }
        adminToken = data.token;
        adminHospitalId = data.hospital.id;
        localStorage.setItem('admin_token', adminToken);
        localStorage.setItem('admin_hospital_id', adminHospitalId);
        document.getElementById('dash-hospital-id').textContent = adminHospitalId;
        showView('admin-dashboard');
        loadAdminDoctors();
    } catch (err) {
        errEl.textContent = err.message;
    }
}

function logoutAdmin() {
    adminToken = '';
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_hospital_id');
    showView('home');
}

// ===================== ADMIN: DASHBOARD =====================
async function loadAdminDoctors() {
    try {
        const doctors = await apiCall('/api/doctors', {
            headers: { Authorization: 'Bearer ' + adminToken }
        });
        const select = document.getElementById('admin-select-doctor');
        select.innerHTML = '';
        doctors.forEach((d) => {
            const opt = document.createElement('option');
            opt.value = d.id;
            opt.textContent = d.name + (d.is_active ? '' : ' (inactive)');
            select.appendChild(opt);
        });
        window._adminDoctors = doctors; // schedule fields bharne ke liye reuse karenge
        if (doctors.length > 0) onAdminDoctorChange();
    } catch (err) {
        if (err.message.includes('token')) logoutAdmin();
    }
}

function onAdminDoctorChange() {
    const doctorId = document.getElementById('admin-select-doctor').value;
    const doctor = (window._adminDoctors || []).find((d) => String(d.id) === String(doctorId));
    if (doctor) {
        document.getElementById('doctor-work-start').value = (doctor.work_start || '09:00').slice(0, 5);
        document.getElementById('doctor-work-end').value = (doctor.work_end || '17:00').slice(0, 5);
        document.getElementById('doctor-slot-duration').value = doctor.slot_duration_minutes || 15;
    }
    loadAdminQueue();
}

async function saveDoctorSchedule() {
    const doctorId = document.getElementById('admin-select-doctor').value;
    const work_start = document.getElementById('doctor-work-start').value;
    const work_end = document.getElementById('doctor-work-end').value;
    const slot_duration_minutes = parseInt(document.getElementById('doctor-slot-duration').value, 10);

    if (!doctorId || !work_start || !work_end || !slot_duration_minutes) {
        alert('Saari timing fields bharo.');
        return;
    }

    try {
        await apiCall(`/api/doctors/${doctorId}/schedule`, {
            method: 'PATCH',
            headers: { Authorization: 'Bearer ' + adminToken },
            body: JSON.stringify({ work_start, work_end, slot_duration_minutes })
        });
        alert('Timing save ho gayi ✅');
        loadAdminDoctors();
    } catch (err) {
        alert(err.message);
    }
}

async function addDoctor() {
    const name = document.getElementById('new-doctor-name').value.trim();
    if (!name) return;
    try {
        await apiCall('/api/doctors', {
            method: 'POST',
            headers: { Authorization: 'Bearer ' + adminToken },
            body: JSON.stringify({ name })
        });
        document.getElementById('new-doctor-name').value = '';
        loadAdminDoctors();
    } catch (err) {
        alert(err.message);
    }
}

async function loadAdminQueue() {
    const doctorId = document.getElementById('admin-select-doctor').value;
    if (!doctorId) return;
    try {
        const queue = await apiCall(`/api/queue/doctor/${doctorId}`, {
            headers: { Authorization: 'Bearer ' + adminToken }
        });
        const listEl = document.getElementById('admin-queue-list');
        listEl.innerHTML = '';
        if (queue.length === 0) {
            listEl.innerHTML = '<p style="color:var(--muted); font-size:13px;">Aaj abhi tak koi queue entry nahi hai.</p>';
            return;
        }
        queue.forEach((entry) => {
            const row = document.createElement('div');
            row.className = 'queue-row';
            row.innerHTML = `
                <div>
                    <b>#${entry.token_number}</b> ${entry.patient_name}
                    ${entry.slot_time ? `<span style="color:var(--muted); font-size:12px;"> · ${entry.slot_time.slice(0,5)}</span>` : ''}
                    <div class="status-badge status-${entry.status}">${entry.status}</div>
                </div>
                <div class="queue-row-actions">
                    ${entry.status === 'waiting' ? `<button class="small" onclick="updateQueueEntry(${entry.id}, 'call')">Call</button>` : ''}
                    ${entry.status === 'called' ? `<button class="small" onclick="updateQueueEntry(${entry.id}, 'complete')">Done</button>` : ''}
                </div>
            `;
            listEl.appendChild(row);
        });
    } catch (err) {
        console.error(err);
    }
}

async function updateQueueEntry(entryId, action) {
    try {
        await apiCall(`/api/queue/${entryId}/${action}`, {
            method: 'PATCH',
            headers: { Authorization: 'Bearer ' + adminToken }
        });
        loadAdminQueue();
    } catch (err) {
        alert(err.message);
    }
}

// ===================== PWA: Service worker register =====================
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('service-worker.js').catch((err) => console.log('SW failed:', err));
    });
}

init();
