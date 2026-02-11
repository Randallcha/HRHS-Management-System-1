// --- GLOBAL STATE ---
let currentUser = null;
let currentAuthMode = 'LOGIN'; 
let generatedOTP = null; 

// --- DEFAULT DATA (Simulated Database) ---
const DEFAULT_LOCATIONS = {
    1: { name: 'Jurong West', address: 'Jurong West', coords: [103.7000, 1.3500], sessions: [{ date: 'Saturday, Jan 17, 2026', time: '8.00 AM - 11.00 AM', current: 11, total: 35 }, { date: 'Saturday, Jan 3, 2026', time: '2.00 PM - 5.00 PM', current: 9, total: 35 }] },
    2: { name: 'Bukit Timah', address: 'Bukit Timah', coords: [103.8100, 1.3300], sessions: [{ date: 'Saturday, Jan 3, 2026', time: '2.00 PM - 5.00 PM', current: 25, total: 35 }] },
    3: { name: 'Tampines', address: 'Tampines', coords: [103.9500, 1.3550], sessions: [{ date: 'Saturday, Jan 31, 2026', time: '5.00 PM - 8.00 PM', current: 35, total: 35 }] }
};

// --- INITIALIZATION ---
const currentPath = window.location.pathname.split('/').pop() || 'Home.html';

window.addEventListener('load', () => {
    // 1. Inject Common Layout Elements
    renderHeader();
    renderFooter();

    // 2. Check Login Status
    checkUserSession();

    // 3. Highlight Active Link
    setTimeout(() => {
        const navLinks = document.querySelectorAll('.nav-links a');
        navLinks.forEach(link => {
            if (link.getAttribute('href') === currentPath) link.classList.add('active');
        });
    }, 50);

    // 4. Page Specific Renders
    if(document.getElementById('map-container')) renderMap();
    if(document.getElementById('leaderboard-body')) renderLeaderboard();
    if(document.getElementById('session-table-body')) renderSessionTable();
    if(document.getElementById('feedback-grid')) renderFeedback();

    // 5. Global Event Listeners
    window.addEventListener('click', (e) => {
        if (!e.target.closest('.nav-profile-container')) {
            const dropdown = document.querySelector('.profile-dropdown');
            if (dropdown) dropdown.classList.remove('show');
        }
    });
});

// --- LAYOUT INJECTION ---
function renderHeader() {
    const header = document.querySelector('header');
    if (!header) return;

    // Default Navigation
    let navHTML = `
        <nav>
            <div class="logo">HAO REN HAO SHI</div>
            <ul class="nav-links">
                <li><a href="Home.html">Home</a></li>
                <li><a href="AboutUs.html">About us</a></li>
                <li><a href="Home.html#volunteer-map-section">Sign up</a></li>
                <li><a href="Leaderboard.html">Leaderboard</a></li>
                <li><a href="FAQ.html">FAQ</a></li>
            </ul>
        </nav>`;

    header.innerHTML = navHTML;
}

function renderFooter() {
    // Injects footer if a <footer> tag exists, or appends it to body if missing
    let footer = document.querySelector('footer');
    if (!footer) {
        footer = document.createElement('footer');
        document.body.appendChild(footer);
    }

    footer.innerHTML = `
        <div class="footer-content">
            <div class="footer-section">
                <h3>Contact Us</h3>
                <p>Email: volunteer@haorenhaoshi.org</p>
                <p>Phone: +65 6789 1234</p>
            </div>
            <div class="footer-section">
                <h3>Community</h3>
                <p>Building a stronger, more inclusive society together.</p>
            </div>
        </div>
    `;
}

// --- DATA MANAGEMENT ---
function getLocations() {
    const stored = localStorage.getItem('hrhs_locations');
    if (stored) return JSON.parse(stored);
    return DEFAULT_LOCATIONS;
}

function saveLocations(data) {
    localStorage.setItem('hrhs_locations', JSON.stringify(data));
    if(document.getElementById('map-container')) renderMap();
    if(document.getElementById('session-table-body')) renderSessionTable();
}

// --- STAFF DASHBOARD LOGIC ---
function renderSessionTable() {
    const tbody = document.getElementById('session-table-body');
    if (!tbody) return;
    const locations = getLocations();
    let html = '';

    Object.keys(locations).forEach(locId => {
        const loc = locations[locId];
        loc.sessions.forEach((session, index) => {
            const isFull = session.current >= session.total;
            html += `
                <tr>
                    <td>${loc.name}</td>
                    <td>${session.date}</td>
                    <td>${session.time}</td>
                    <td>${session.current} / ${session.total}</td>
                    <td><span class="status-badge ${isFull ? 'status-full' : 'status-open'}">${isFull ? 'FULL' : 'OPEN'}</span></td>
                    <td><button class="action-btn" onclick="openEditModal('${locId}', ${index})">✏️ Edit</button></td>
                </tr>`;
        });
    });
    tbody.innerHTML = html;
}

function openEditModal(locId = null, sessionIndex = null) {
    document.getElementById('edit-session-overlay').style.display = 'flex';
    if (locId && sessionIndex !== null) {
        const locations = getLocations();
        const session = locations[locId].sessions[sessionIndex];
        document.getElementById('edit-loc-id').value = locId;
        document.getElementById('edit-session-index').value = sessionIndex;
        document.getElementById('edit-location-select').value = locId;
        document.getElementById('edit-location-select').disabled = true;
        document.getElementById('edit-date').value = session.date;
        document.getElementById('edit-time').value = session.time;
        document.getElementById('edit-total').value = session.total;
        document.getElementById('edit-current').value = session.current;
    } else {
        document.getElementById('edit-loc-id').value = "NEW";
        document.getElementById('edit-session-index').value = "";
        document.getElementById('edit-location-select').disabled = false;
        document.getElementById('edit-date').value = "";
        document.getElementById('edit-time').value = "";
        document.getElementById('edit-total').value = "35";
        document.getElementById('edit-current').value = "0";
    }
}

function closeEditModal() { document.getElementById('edit-session-overlay').style.display = 'none'; }

function handleSessionSave(e) {
    e.preventDefault();
    const locId = document.getElementById('edit-location-select').value;
    const isNew = document.getElementById('edit-loc-id').value === "NEW";
    const sessionIndex = document.getElementById('edit-session-index').value;
    const locations = getLocations();
    
    const newSessionData = {
        date: document.getElementById('edit-date').value,
        time: document.getElementById('edit-time').value,
        total: parseInt(document.getElementById('edit-total').value),
        current: parseInt(document.getElementById('edit-current').value)
    };

    if (isNew) locations[locId].sessions.push(newSessionData);
    else locations[locId].sessions[sessionIndex] = newSessionData;

    saveLocations(locations);
    closeEditModal();
    alert("Session saved successfully!");
}

// --- LEADERBOARD LOGIC ---
function renderLeaderboard() {
    const tableBody = document.getElementById('leaderboard-body');
    if (!tableBody) return;
    let leaderboardData = [
        { name: "Sarah Tan", hours: 145.5 }, { name: "Ahmad Bin Yusof", hours: 132.0 }, { name: "John Lim", hours: 128.5 },
        { name: "Priya K.", hours: 115.0 }, { name: "Chen Wei", hours: 98.5 }, { name: "Siti Nurhaliza", hours: 85.0 },
        { name: "David Teo", hours: 72.0 }, { name: "Grace Lee", hours: 64.5 }, { name: "Ravi Muthusamy", hours: 55.0 },
        { name: "Michelle Goh", hours: 48.0 }
    ];
    if (currentUser && currentUser.type !== 'STAFF') {
        const exists = leaderboardData.find(u => u.name === (currentUser.fullName || currentUser.orgName));
        if (!exists) leaderboardData.push({ name: currentUser.fullName || currentUser.orgName, hours: currentUser.volunteerHours, isMe: true });
    }
    leaderboardData.sort((a, b) => b.hours - a.hours);
    tableBody.innerHTML = leaderboardData.map((user, index) => {
        let rank = index + 1;
        let rowClass = rank === 1 ? 'rank-1' : rank === 2 ? 'rank-2' : rank === 3 ? 'rank-3' : '';
        if (user.isMe) rowClass += ' is-me';
        return `<tr class="${rowClass}"><td>${rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : rank}</td><td>${user.name} ${user.isMe ? '(You)' : ''}</td><td>${user.hours.toFixed(1)} hrs</td></tr>`;
    }).join('');
}

// --- FEEDBACK RENDER LOGIC ---
function renderFeedback() {
    const grid = document.getElementById('feedback-grid');
    if (!grid) return;

    const feedbackData = [
        { name: "Alice Tan", date: "Jan 15, 2026", rating: 5, tag: "Appreciation", type: "tag-appreciation", text: "The Jurong West session was incredibly organized. The beneficiaries were so sweet, and I felt really supported by the team leaders." },
        { name: "John Lim", date: "Jan 14, 2026", rating: 4, tag: "Logistics", type: "tag-logistics", text: "Great initiative. However, we ran out of plastic bags halfway through the distribution. Maybe prepare more next time?" },
        { name: "Siti Sarah", date: "Jan 10, 2026", rating: 5, tag: "Event", type: "tag-event", text: "Loved the energy at Bukit Timah! It was my first time volunteering and the briefing was very clear." },
        { name: "David Chen", date: "Jan 08, 2026", rating: 3, tag: "Logistics", type: "tag-logistics", text: "The meeting point was a bit hard to find. A map screenshot in the confirmation email would be helpful." },
        { name: "Priya K.", date: "Jan 05, 2026", rating: 5, tag: "Appreciation", type: "tag-appreciation", text: "Heartwarming experience. Thank you for giving us the opportunity to serve." },
        { name: "Mike Ross", date: "Jan 02, 2026", rating: 4, tag: "Event", type: "tag-event", text: "Good session, but ending time dragged on a bit longer than expected." }
    ];

    let html = '';
    feedbackData.forEach(item => {
        html += `
            <div class="feedback-card">
                <div class="fb-header">
                    <span class="fb-tag ${item.type}">${item.tag}</span>
                    <span class="fb-rating">★ ${item.rating}.0</span>
                </div>
                <p class="fb-text">"${item.text}"</p>
                <div class="fb-footer">
                    <span class="fb-author">${item.name}</span>
                    <span>${item.date}</span>
                </div>
            </div>
        `;
    });
    grid.innerHTML = html;
}

// --- AUTHENTICATION & PROFILE ---
function checkUserSession() {
    const savedUser = localStorage.getItem('hrhs_user');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        if (typeof currentUser.volunteerHours === 'undefined') { currentUser.volunteerHours = 0; localStorage.setItem('hrhs_user', JSON.stringify(currentUser)); }
        updateNavForUser();
    }
}

function updateNavForUser() {
    const navList = document.querySelector('.nav-links');
    if (!navList) return;

    if (currentUser && currentUser.type === 'STAFF') {
        navList.innerHTML = `
            <li><a href="Home.html">Home</a></li>
            <li><a href="AboutUs.html">About us</a></li>
            <li><a href="ManageSessions.html">Manage Sessions</a></li>
            <li><a href="VolunteerFeedback.html">Volunteer Feedback</a></li>
        `;
    } else {
        // Individual/Org View
        navList.innerHTML = `
            <li><a href="Home.html">Home</a></li>
            <li><a href="AboutUs.html">About us</a></li>
            <li><a href="Home.html#volunteer-map-section">Sign up</a></li>
            <li><a href="Leaderboard.html">Leaderboard</a></li>
            <li><a href="FAQ.html">FAQ</a></li>
        `;
    }

    if (currentUser) {
        const li = document.createElement('li');
        li.id = 'nav-profile'; li.className = 'nav-profile-container';
        li.innerHTML = `<div class="nav-profile-trigger" onclick="toggleProfileDropdown()"><span>${currentUser.type === 'STAFF' ? 'Staff: ' : 'Hi, '}${currentUser.fullName || currentUser.orgName}</span><svg width="12" height="12" viewBox="0 0 24 24" fill="white"><path d="M7 10l5 5 5-5z"/></svg></div>
            <div class="profile-dropdown" id="user-dropdown"><button class="dropdown-item" onclick="openProfileModal()">View Profile</button><button class="dropdown-item logout" onclick="logout()">Logout</button></div>`;
        navList.appendChild(li);
    }
}

function toggleProfileDropdown() { document.getElementById('user-dropdown').classList.toggle('show'); }

function openProfileModal() {
    const overlay = document.getElementById('profile-overlay');
    const content = document.getElementById('profile-details-content');
    const hoursCard = document.querySelector('.profile-stat-card');
    
    if(currentUser.type === 'STAFF') { if(hoursCard) hoursCard.style.display = 'none'; } 
    else { if(hoursCard) hoursCard.style.display = 'block'; const hoursDisplay = document.getElementById('profile-hours-display'); if (hoursDisplay) hoursDisplay.textContent = currentUser.volunteerHours.toFixed(1); }

    let html = createDetailRow('Email Address', currentUser.email);
    if (currentUser.type === 'STAFF') {
        html += createDetailRow('Staff Name', currentUser.fullName);
        html += createDetailRow('Staff ID', currentUser.staffID);
        html += createDetailRow('Contact', currentUser.contactNumber);
    } else if (currentUser.type === 'INDIVIDUAL') {
        html += createDetailRow('Full Name', currentUser.fullName);
        html += createDetailRow('Contact', currentUser.contactNumber || 'N/A'); 
    } else {
        html += createDetailRow('Organization', currentUser.orgName);
        html += createDetailRow('Address', currentUser.orgAddress || 'N/A');
    }
    content.innerHTML = html;
    overlay.style.display = 'flex';
    document.getElementById('user-dropdown').classList.remove('show');
}

function createDetailRow(label, value) { return `<div class="detail-row"><div class="detail-label">${label}</div><div class="detail-value" style="word-break: break-all;">${value}</div></div>`; }
function closeProfileModal() { document.getElementById('profile-overlay').style.display = 'none'; }
function logout() { localStorage.removeItem('hrhs_user'); currentUser = null; window.location.href = 'Home.html'; }

// --- AUTH MODALS ---
function openAuthModal(mode) { currentAuthMode = mode; document.getElementById('auth-overlay').style.display = 'flex'; document.body.className = mode === 'LOGIN' ? 'auth-mode-login' : 'auth-mode-register'; renderAuthForm(); }
function closeAuthModal() { document.getElementById('auth-overlay').style.display = 'none'; document.body.className = ''; }
function toggleAuthMode() { currentAuthMode = currentAuthMode === 'LOGIN' ? 'REGISTER' : 'LOGIN'; renderAuthForm(); }

function renderAuthForm() {
    const container = document.getElementById('auth-content');
    const title = document.getElementById('auth-title');
    const subtitle = document.getElementById('auth-subtitle');
    if (currentAuthMode === 'LOGIN') {
        title.textContent = 'Welcome Back'; subtitle.textContent = 'Sign in to join our community efforts';
        container.innerHTML = `<form onsubmit="handleLogin(event)"><div class="auth-form-group"><label class="auth-label">Email Address</label><input type="email" id="login-email" class="auth-input" required></div><div class="auth-form-group"><label class="auth-label">Password</label><input type="password" id="login-password" class="auth-input" required></div><button type="submit" class="auth-btn-primary">Sign In</button></form>`;
    } else {
        title.textContent = 'Create Account'; subtitle.textContent = 'Join our mission';
        container.innerHTML = `
            <div class="toggle-container">
                <button type="button" class="toggle-btn active" id="btn-type-ind" onclick="setRegType('INDIVIDUAL')">Individual</button>
                <button type="button" class="toggle-btn" id="btn-type-org" onclick="setRegType('ORGANIZATION')">Organization</button>
                <button type="button" class="toggle-btn" id="btn-type-staff" onclick="setRegType('STAFF')">Staff</button>
            </div>
            <form onsubmit="handleRegister(event)">
                <input type="hidden" id="reg-type" value="INDIVIDUAL">
                <div class="auth-form-group"><label class="auth-label">Email Address</label><input type="email" id="reg-email" class="auth-input" required></div>
                
                <div id="fields-individual">
                    <div class="auth-form-group"><label class="auth-label">Full Name</label><input type="text" id="reg-fullname" class="auth-input"></div>
                    <div class="auth-form-group"><label class="auth-label">Contact Number</label><input type="tel" id="reg-contact-number" class="auth-input"></div>
                    <div class="auth-form-group"><label class="auth-label">Verification OTP</label><div style="display:flex; gap:10px;"><input type="text" id="reg-otp" class="auth-input"><button type="button" onclick="sendSimulatedOTP('reg-contact-number')" style="padding:0 20px; background:#333; color:white; border:none; border-radius:12px; cursor:pointer;">Get OTP</button></div></div>
                </div>

                <div id="fields-org" style="display:none;"><div class="auth-form-group"><label class="auth-label">Organization Name</label><input type="text" id="reg-orgname" class="auth-input"></div><div class="auth-form-group"><label class="auth-label">Address</label><input type="text" id="reg-org-address" class="auth-input"></div></div>
                
                <div id="fields-staff" style="display:none;">
                    <div class="auth-form-group"><label class="auth-label">Staff Name</label><input type="text" id="reg-staff-name" class="auth-input"></div>
                    <div class="auth-form-group"><label class="auth-label">Staff ID</label><input type="text" id="reg-staff-id" class="auth-input"></div>
                    <div class="auth-form-group"><label class="auth-label">Contact Number</label><input type="tel" id="reg-staff-contact" class="auth-input"></div>
                    <div class="auth-form-group"><label class="auth-label">Verification OTP</label><div style="display:flex; gap:10px;"><input type="text" id="reg-staff-otp" class="auth-input"><button type="button" onclick="sendSimulatedOTP('reg-staff-contact')" style="padding:0 20px; background:#333; color:white; border:none; border-radius:12px; cursor:pointer;">Get OTP</button></div></div>
                </div>

                <div class="auth-form-group"><label class="auth-label">Password</label><input type="password" id="reg-password" class="auth-input" required></div><button type="submit" class="auth-btn-primary">Complete Registration</button></form>`;
    }
}

function setRegType(type) {
    document.getElementById('reg-type').value = type;
    ['ind', 'org', 'staff'].forEach(t => {
        document.getElementById(`btn-type-${t}`).className = `toggle-btn ${type === t.toUpperCase().replace('IND','INDIVIDUAL').replace('ORG','ORGANIZATION') ? 'active' : ''}`;
    });
    document.getElementById('fields-individual').style.display = type === 'INDIVIDUAL' ? 'block' : 'none';
    document.getElementById('fields-org').style.display = type === 'ORGANIZATION' ? 'block' : 'none';
    document.getElementById('fields-staff').style.display = type === 'STAFF' ? 'block' : 'none';
}

function sendSimulatedOTP(id) {
    const c = document.getElementById(id).value;
    if(!c) { alert("Please enter your contact number first."); return; }
    generatedOTP = "54637"; 
    alert(`[SIMULATION] Code: ${generatedOTP}`);
}

function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const users = JSON.parse(localStorage.getItem('hrhs_mock_users') || '[]');
    const user = users.find(u => u.email === email);
    if (user) {
        localStorage.setItem('hrhs_user', JSON.stringify(user));
        currentUser = user;
        closeAuthModal();
        updateNavForUser();
        if(user.type === 'STAFF') window.location.href = 'ManageSessions.html';
        else alert(`Welcome back, ${user.fullName || user.orgName}!`);
    } else { alert("Account not found."); }
}

function handleRegister(e) {
    e.preventDefault();
    const type = document.getElementById('reg-type').value;
    const email = document.getElementById('reg-email').value;
    const users = JSON.parse(localStorage.getItem('hrhs_mock_users') || '[]');

    const duplicate = users.find(u => u.email === email);
    if (duplicate) { alert("Email already exists."); return; }

    if (type !== 'ORGANIZATION') {
        const otp = document.getElementById(type === 'INDIVIDUAL' ? 'reg-otp' : 'reg-staff-otp').value;
        if (!generatedOTP || otp !== generatedOTP) { alert("Invalid or missing OTP"); return; }
    }

    const newUser = {
        id: 'user_' + Math.random().toString(36).substr(2, 9),
        type: type,
        email: email,
        volunteerHours: 0,
        fullName: type==='ORGANIZATION'?null:document.getElementById(type==='STAFF'?'reg-staff-name':'reg-fullname').value,
        contactNumber: type==='ORGANIZATION'?null:document.getElementById(type==='STAFF'?'reg-staff-contact':'reg-contact-number').value,
        staffID: type==='STAFF'?document.getElementById('reg-staff-id').value:null,
        orgName: type==='ORGANIZATION'?document.getElementById('reg-orgname').value:null,
        orgAddress: type==='ORGANIZATION'?document.getElementById('reg-org-address').value:null
    };

    users.push(newUser);
    localStorage.setItem('hrhs_mock_users', JSON.stringify(users));
    localStorage.setItem('hrhs_user', JSON.stringify(newUser));
    currentUser = newUser;
    closeAuthModal();
    updateNavForUser();
    if(type==='STAFF') window.location.href='ManageSessions.html';
    else alert("Account created successfully!");
}

// --- MAP & UTILS ---
const ID_LOCATION = "rb0da2a4123b549fcaa292cd90856f770"; const ID_SLOTS = "r745a7fd2cb0741d59668daa386d5f7fa"; const IND_FORM = "https://forms.office.com/Pages/ResponsePage.aspx?id=8JupJXKOKkeuUK373w328dh9UJp6q6xJrKZal-VdyipUMDQxVFJSVFhXSTJTVlZQNFVNREhBMUhHQi4u"; const ORG_FORM = "https://forms.office.com/Pages/ResponsePage.aspx?id=8JupJXKOKkeuUK373w328dh9UJp6q6xJrKZal-VdyipUMloyVDdWMUg5V1hBTk8xWFBYUTFINzBZMC4u";
const weatherIcons = { sun: `<svg viewBox="0 0 64 64" fill="orange"><circle cx="32" cy="32" r="14"/><path stroke="orange" stroke-width="4" d="M32 4V12 M32 52V60 M4 32H12 M52 32H60 M12.2 12.2L17.8 17.8 M46.2 46.2L51.8 51.8 M12.2 51.8L17.8 46.2 M46.2 17.8L51.8 12.2"/></svg>`, cloud: `<svg viewBox="0 0 64 64" fill="#a0a0a0"><path d="M46 24a14 14 0 00-26 5 10 10 0 00-3 19h32a9 9 0 00-3-24z"/></svg>`, rain: `<svg viewBox="0 0 64 64"><path d="M46 24a14 14 0 00-26 5 10 10 0 00-3 19h32a9 9 0 00-3-24z" fill="#a0a0a0"/><path stroke="#4aaef7" stroke-width="3" d="M24 52l-4 8 M32 52l-4 8 M40 52l-4 8" fill="none"/></svg>`, storm: `<svg viewBox="0 0 64 64" fill="#555"><path d="M46 24a14 14 0 00-26 5 10 10 0 00-3 19h32a9 9 0 00-3-24z"/><path fill="yellow" d="M30 48l6-10h-6l4-8-10 12h6l-4 8z"/></svg>` };
const placeholder = document.getElementById('placeholder'); const contentArea = document.getElementById('details-content');
function getColor(current, total) { const ratio = current / total; if (ratio >= 1) return '#ff0000'; if (ratio > 0.7) return '#ffcc00'; return '#00ff40'; }
async function fetchWeather() { try { const response = await fetch('https://api.data.gov.sg/v1/environment/2-hour-weather-forecast'); const data = await response.json(); return data.items[0].forecasts; } catch (error) { return []; } }
function getIconForForecast(forecast) { const text = forecast.toLowerCase(); if (text.includes('thunder')) return weatherIcons.storm; if (text.includes('rain') || text.includes('shower')) return weatherIcons.rain; if (text.includes('cloud')) return weatherIcons.cloud; return weatherIcons.sun; }
async function renderMap() { const mapContainer = document.getElementById('map-container'); if (!mapContainer) return; const width = mapContainer.clientWidth; const height = mapContainer.clientHeight; d3.select("#map-container svg").remove(); d3.selectAll(".pin").remove(); d3.selectAll(".weather-icon").remove(); const weatherData = await fetchWeather(); const svg = d3.select("#map-container").insert("svg", ":first-child").attr("class", "map-svg").attr("viewBox", `0 0 ${width} ${height}`); try { const geoData = await d3.json("./singapore-boundary.geojson"); const projection = d3.geoMercator().fitSize([width, height], geoData); const pathGenerator = d3.geoPath().projection(projection); svg.selectAll("path").data(geoData.features ? geoData.features : [geoData]).join("path").attr("d", pathGenerator).attr("class", "map-path"); const locations = getLocations(); Object.keys(locations).forEach(id => { const loc = locations[id]; const [x, y] = projection(loc.coords); const statusColor = getColor(loc.sessions[0].current, loc.sessions[0].total); const pin = document.createElement('div'); pin.className = 'pin'; pin.style.left = `${x}px`; pin.style.top = `${y}px`; pin.style.color = statusColor; pin.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>`; pin.addEventListener('click', () => showDetails(id)); mapContainer.appendChild(pin); const forecastObj = weatherData.find(item => item.area === loc.name); if (forecastObj) { const weatherDiv = document.createElement('div'); weatherDiv.className = 'weather-icon'; weatherDiv.style.top = `${y - 70}px`; weatherDiv.style.left = `${x}px`; weatherDiv.style.position = 'absolute'; weatherDiv.style.width = '40px'; weatherDiv.style.height = '40px'; weatherDiv.style.transform = 'translateX(-50%)'; weatherDiv.style.zIndex = '40'; weatherDiv.style.pointerEvents = 'none'; weatherDiv.title = forecastObj.forecast; weatherDiv.innerHTML = getIconForForecast(forecastObj.forecast); mapContainer.appendChild(weatherDiv); } }); } catch (e) { console.error("Map Data Load Error", e); } }
function showDetails(id) { const locations = getLocations(); const loc = locations[id]; placeholder.style.display = 'none'; contentArea.style.display = 'flex'; let cardsHtml = ''; let anyAvailable = false; loc.sessions.forEach(session => { const slotsLeft = session.total - session.current; const percent = (session.current / session.total) * 100; const sessionColor = getColor(session.current, session.total); const slotValue = `${session.date} (${session.time})`; if (slotsLeft > 0) anyAvailable = true; cardsHtml += `<div class="event-card"><div class="info-row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg><span class="info-text">${session.date}</span></div><div class="info-row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg><span class="info-text">${session.time}</span></div><div class="info-row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle></svg><span class="info-text">${session.current} / ${session.total} (${slotsLeft} slots left)</span></div><div class="progress-container"><div class="progress-bar" style="width: ${percent}%; background-color: ${sessionColor}"></div></div>${slotsLeft > 0 ? `<button class="slot-signup-btn" onclick="trySignUp('${id}', '${slotValue}')">Sign Up</button>` : ''}</div>`; }); contentArea.innerHTML = `<div class="location-header">${loc.name}</div><div class="cards-list">${cardsHtml}</div>${anyAvailable?'':'<div class="full-msg">All slots full.</div>'}`; }
function trySignUp(locId, slotValue) { if (!currentUser) { alert("Please login."); openAuthModal('LOGIN'); return; } const locations = getLocations(); const loc = locations[locId]; const locationData = loc.address.replace(/ /g, "+"); const slotData = encodeURIComponent(slotValue); let targetUrl = IND_FORM; if (currentUser.type === 'ORGANIZATION') targetUrl = ORG_FORM; window.open(`${targetUrl}&${ID_LOCATION}=${locationData}&${ID_SLOTS}=${slotData}`, '_blank'); }
const accordions = document.getElementsByClassName("accordion"); for (let i = 0; i < accordions.length; i++) { accordions[i].addEventListener("click", function() { this.classList.toggle("active"); const panel = this.nextElementSibling; if (panel.style.maxHeight) panel.style.maxHeight = null; else panel.style.maxHeight = panel.scrollHeight + "px"; }); }
window.addEventListener('resize', renderMap);