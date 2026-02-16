/* ═══════════════════════════════════════
   IdeaMentor  — Full Application Engine
   Auth · Routing · Guidance · Submissions
   ═══════════════════════════════════════ */
(function () {
    'use strict';

    /* ─── Storage keys ─── */
    var SK_USERS = 'im-users', SK_SESS = 'im-sess', SK_IDEAS = 'im-ideas',
        SK_PROG = 'im-prog', SK_SUBS = 'im-subs';

    /* ─── State ─── */
    var user = null, ideas = [], progress = {}, submissions = {};
    var curIdea = null, curTab = 'overview', curPage = 'dashboard';

    /* ─── Utils ─── */
    function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
    function esc(s) { var d = document.createElement('div'); d.appendChild(document.createTextNode(s || '')); return d.innerHTML; }
    function $(id) { return document.getElementById(id); }
    function loadJ(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
    function saveJ(k, v) { localStorage.setItem(k, JSON.stringify(v)); }

    /* ════════════════ AUTH ════════════════ */
    function getUsers() { return loadJ(SK_USERS, []); }
    function saveUsers(u) { saveJ(SK_USERS, u); }

    function doSignup(name, email, pw) {
        var users = getUsers();
        if (users.find(function (u) { return u.email === email; })) return 'An account with this email already exists.';
        var u = { id: uid(), name: name, email: email, password: pw };
        users.push(u); saveUsers(users); setSession(u); return null;
    }
    function doLogin(email, pw) {
        var u = getUsers().find(function (u) { return u.email === email && u.password === pw; });
        if (!u) return 'Invalid email or password.';
        setSession(u); return null;
    }
    function setSession(u) { user = u; saveJ(SK_SESS, { id: u.id, name: u.name, email: u.email }); loadData(); }
    function restoreSession() { var s = loadJ(SK_SESS, null); if (!s) return false; user = s; loadData(); return true; }
    function logout() { user = null; localStorage.removeItem(SK_SESS); ideas = []; progress = {}; submissions = {}; showView('landing'); }
    function loadData() {
        ideas = loadJ(SK_IDEAS + '-' + user.id, []);
        progress = loadJ(SK_PROG + '-' + user.id, {});
        submissions = loadJ(SK_SUBS + '-' + user.id, {});
    }
    function saveIdeas() { saveJ(SK_IDEAS + '-' + user.id, ideas); }
    function saveProgress() { saveJ(SK_PROG + '-' + user.id, progress); }
    function saveSubs() { saveJ(SK_SUBS + '-' + user.id, submissions); }

    /* ════════════════ VIEW ROUTER ════════════════ */
    function showView(name) {
        ['landing', 'login', 'signup'].forEach(function (v) {
            var el = $('view-' + v); if (el) { el.classList.remove('active'); el.classList.add('hidden'); }
        });
        var shell = $('app-shell');
        if (name === 'landing' || name === 'login' || name === 'signup') {
            shell.classList.add('hidden'); shell.classList.remove('active');
            var el = $('view-' + name);
            if (el) { el.classList.add('active'); el.classList.remove('hidden'); }
        } else {
            shell.classList.remove('hidden'); shell.classList.add('active');
            showPage(name);
        }
        window.scrollTo(0, 0);
    }

    function showPage(name) {
        curPage = name;
        document.querySelectorAll('.page').forEach(function (p) { p.classList.add('hidden'); });
        var pg = $('page-' + name);
        if (pg) pg.classList.remove('hidden');
        // Active nav
        document.querySelectorAll('.nav-item[data-page]').forEach(function (n) {
            n.classList.toggle('active', n.dataset.page === name);
        });
        // Mobile title
        var titles = { dashboard: 'Dashboard', submit: 'Submit Idea', hackathons: 'Hackathons', progress: 'My Progress', profile: 'Profile', detail: 'Idea Detail' };
        $('mobile-title').textContent = titles[name] || 'IdeaMentor';
        // Lifecycle
        if (name === 'dashboard') renderDashboard();
        if (name === 'hackathons') renderHackathons();
        if (name === 'progress') renderProgress();
        if (name === 'profile') renderProfile();
        // Close mobile sidebar
        closeSidebar();
    }

    /* ════════════════ EVENT WIRING ════════════════ */

    /* Landing */
    $('nav-login').onclick = function () { showView('login'); };
    $('nav-signup').onclick = function () { showView('signup'); };
    $('hero-start').onclick = function () { showView('signup'); };
    $('hero-login').onclick = function () { showView('login'); };
    $('logo-landing').onclick = function (e) { e.preventDefault(); };

    /* Auth nav */
    $('goto-signup').onclick = function (e) { e.preventDefault(); showView('signup'); };
    $('goto-login').onclick = function (e) { e.preventDefault(); showView('login'); };
    $('logo-login').onclick = function (e) { e.preventDefault(); showView('landing'); };
    $('logo-signup').onclick = function (e) { e.preventDefault(); showView('landing'); };

    /* Login */
    $('login-form').onsubmit = function (e) {
        e.preventDefault();
        var err = doLogin($('login-email').value.trim(), $('login-pass').value);
        if (err) { $('login-err').textContent = err; $('login-err').classList.remove('hidden'); return; }
        $('login-err').classList.add('hidden'); $('login-form').reset();
        showView('dashboard'); toast('Welcome back, ' + user.name + '! 👋');
    };
    /* Signup */
    $('signup-form').onsubmit = function (e) {
        e.preventDefault();
        var err = doSignup($('signup-name').value.trim(), $('signup-email').value.trim(), $('signup-pass').value);
        if (err) { $('signup-err').textContent = err; $('signup-err').classList.remove('hidden'); return; }
        $('signup-err').classList.add('hidden'); $('signup-form').reset();
        showView('dashboard'); toast('Welcome to IdeaMentor, ' + user.name + '! 🎉');
    };

    /* Sidebar nav */
    document.querySelectorAll('.nav-item[data-page]').forEach(function (btn) {
        btn.onclick = function () { showPage(btn.dataset.page); };
    });
    $('btn-logout').onclick = logout;
    $('logo-app').onclick = function (e) { e.preventDefault(); showPage('dashboard'); };

    /* Mobile sidebar */
    $('btn-menu').onclick = function () { $('sidebar').classList.add('open'); $('sidebar-overlay').classList.remove('hidden'); };
    $('sidebar-overlay').onclick = closeSidebar;
    function closeSidebar() { $('sidebar').classList.remove('open'); $('sidebar-overlay').classList.add('hidden'); }

    /* Dashboard */
    $('btn-new-idea').onclick = function () { openForm(null); };
    $('btn-empty-new').onclick = function () { openForm(null); };

    /* Submit form */
    $('idea-form').onsubmit = function (e) {
        e.preventDefault();
        var d = {
            id: $('idea-id').value || uid(),
            title: $('idea-title').value.trim(),
            problem: $('idea-problem').value.trim(),
            domain: $('idea-domain').value,
            goal: $('idea-goal').value,
            skill: $('idea-skill').value,
            created: new Date().toISOString()
        };
        if (!d.title || !d.problem || !d.domain || !d.goal || !d.skill) return;
        if ($('idea-id').value) {
            ideas = ideas.map(function (i) { return i.id === d.id ? Object.assign({}, i, d) : i; });
            toast('Idea updated! ✅');
        } else {
            ideas.unshift(d);
            toast('Idea submitted! Your guidance is ready 🚀');
        }
        saveIdeas(); $('idea-form').reset(); $('idea-id').value = '';
        showPage('dashboard');
    };

    /* Detail page */
    $('detail-back').onclick = function () { showPage('dashboard'); };
    $('detail-edit').onclick = function () { var idea = findIdea(curIdea); if (idea) openForm(idea); };
    $('detail-delete').onclick = function () {
        if (!confirm('Delete this idea? This cannot be undone.')) return;
        ideas = ideas.filter(function (i) { return i.id !== curIdea; });
        delete progress[curIdea]; delete submissions[curIdea];
        saveIdeas(); saveProgress(); saveSubs();
        toast('Idea deleted.');
        showPage('dashboard');
    };
    $('detail-tabs').onclick = function (e) {
        var btn = e.target.closest('.tab'); if (!btn) return;
        var idea = findIdea(curIdea); if (!idea) return;
        switchTab(btn.dataset.tab, idea);
    };

    /* ════════════════ FORM ════════════════ */
    function openForm(idea) {
        if (idea) {
            $('idea-id').value = idea.id;
            $('idea-title').value = idea.title;
            $('idea-problem').value = idea.problem;
            $('idea-domain').value = idea.domain;
            $('idea-goal').value = idea.goal;
            $('idea-skill').value = idea.skill;
            $('submit-title').textContent = 'Edit Idea ✏️';
            $('btn-submit-text').textContent = 'Update Idea';
        } else {
            $('idea-form').reset(); $('idea-id').value = '';
            $('submit-title').textContent = 'Submit New Idea ✍️';
            $('btn-submit-text').textContent = 'Submit & Generate Guidance';
        }
        showPage('submit');
    }

    /* ════════════════ DASHBOARD ════════════════ */
    function renderDashboard() {
        if (!user) return;
        var h = new Date().getHours();
        var greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
        $('dash-greeting').textContent = greet + ', ' + user.name + '! 🌟';
        $('user-avatar').textContent = (user.name || 'S')[0].toUpperCase();
        updateStats();
        var grid = $('idea-grid');
        grid.innerHTML = '';
        if (ideas.length === 0) { $('empty-dash').classList.remove('hidden'); return; }
        $('empty-dash').classList.add('hidden');
        ideas.forEach(function (idea, i) {
            var pct = getPct(idea.id), stage = getStage(pct);
            var domCls = 'dom-' + idea.domain.replace(/ /g, '');
            var card = document.createElement('div');
            card.className = 'idea-card ' + domCls;
            card.style.animationDelay = (i * .04) + 's';
            card.innerHTML =
                '<div class="card-top"><span class="card-title">' + esc(idea.title) + '</span>' +
                '<span class="badge badge-' + stage.cls + '"><span class="dot"></span>' + stage.label + '</span></div>' +
                '<p class="card-problem">' + esc(idea.problem) + '</p>' +
                '<div class="card-footer"><span class="domain-chip">' + esc(idea.domain) + '</span>' +
                '<div class="progress-wrap"><div class="progress-label">' + pct + '% complete</div>' +
                '<div class="progress-bar"><div class="progress-fill" style="width:' + pct + '%"></div></div></div>' +
                '<svg class="card-arrow" viewBox="0 0 18 18" fill="none"><path d="M7 5l4 4-4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>';
            card.onclick = function () { showDetail(idea.id); };
            grid.appendChild(card);
        });
    }
    function updateStats() {
        var t = ideas.length, l = 0, b = 0, d = 0;
        ideas.forEach(function (i) { var s = getStage(getPct(i.id)); if (s.cls === 'learning') l++; if (s.cls === 'building') b++; if (s.cls === 'completed') d++; });
        $('st-total').textContent = t; $('st-learning').textContent = l; $('st-building').textContent = b; $('st-done').textContent = d;
    }

    /* ════════════════ PROGRESS ════════════════ */
    function getPct(id) {
        var idea = findIdea(id); if (!idea) return 0;
        var phases = genPhases(idea), total = 0, done = 0;
        phases.forEach(function (p, pi) { p.tasks.forEach(function (t, ti) { total++; if (progress[id] && progress[id][pi + '-' + ti]) done++; }); });
        return total === 0 ? 0 : Math.round((done / total) * 100);
    }
    function getStage(pct) {
        if (pct >= 100) return { label: 'Completed', cls: 'completed' };
        if (pct >= 50) return { label: 'Building', cls: 'building' };
        if (pct > 0) return { label: 'Learning', cls: 'learning' };
        return { label: 'Submitted', cls: 'submitted' };
    }
    function findIdea(id) { return ideas.find(function (i) { return i.id === id; }); }

    /* ════════════════ DETAIL PAGE ════════════════ */
    function showDetail(id) {
        var idea = findIdea(id); if (!idea) return;
        curIdea = id; curTab = 'overview';
        var pct = getPct(id), stage = getStage(pct);
        var domCls = 'dom-' + idea.domain.replace(/ /g, '');
        var hero = $('detail-hero');
        hero.className = 'detail-hero ' + domCls;
        hero.innerHTML =
            '<h2 class="detail-title">' + esc(idea.title) + '</h2>' +
            '<div class="detail-badges">' +
            '<span class="badge badge-' + stage.cls + '"><span class="dot"></span>' + stage.label + '</span>' +
            '<span class="domain-chip">' + esc(idea.domain) + '</span>' +
            '<span class="badge badge-submitted">' + esc(idea.goal) + '</span>' +
            '<span class="badge badge-submitted">' + esc(idea.skill) + '</span>' +
            '</div>' +
            '<p class="detail-problem">' + esc(idea.problem) + '</p>' +
            (pct >= 100 ? '<div style="margin-top:14px"><span class="comp-badge"><svg viewBox="0 0 20 20" fill="none"><path d="M5 10l4 4 6-8" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>Project Completed! 🎉</span></div>' : '');

        renderJourney(pct);
        switchTab('overview', idea);
        showPage('detail');
    }

    function renderJourney(pct) {
        var steps = [
            { l: 'Submitted', t: 0 }, { l: 'Learning', t: 1 }, { l: 'Building', t: 50 }, { l: 'Prototype', t: 75 }, { l: 'Completed', t: 100 }
        ];
        var h = '';
        steps.forEach(function (s, i) {
            var done = (i < steps.length - 1) ? pct >= steps[i + 1].t : pct >= 100;
            var active = !done && pct >= s.t;
            var cls = done ? 'done' : active ? 'active' : '';
            h += '<div class="journey-step ' + cls + '">' +
                (i < steps.length - 1 ? '<div class="j-line"></div>' : '') +
                '<div class="j-dot">' +
                (done ? '<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 6l2.5 2.5 4.5-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' : (i + 1)) +
                '</div><span class="j-label">' + s.l + '</span></div>';
        });
        $('journey-track').innerHTML = h;
    }

    function switchTab(tab, idea) {
        curTab = tab;
        $('detail-tabs').querySelectorAll('.tab').forEach(function (t) { t.classList.toggle('active', t.dataset.tab === tab); });
        document.querySelectorAll('.tpanel').forEach(function (p) { p.classList.add('hidden'); });
        $('panel-' + tab).classList.remove('hidden');
        var p = $('panel-' + tab);
        switch (tab) {
            case 'overview': p.innerHTML = genOverview(idea); break;
            case 'techmap': p.innerHTML = genTechMap(idea); break;
            case 'course': p.innerHTML = genCourse(idea); wireTasks(idea); break;
            case 'hackathon': p.innerHTML = genHackMatch(idea); break;
            case 'submission': p.innerHTML = genSubmission(idea); wireSubmission(idea); break;
        }
    }

    /* ════════════════ OVERVIEW TAB ════════════════ */
    function genOverview(idea) {
        return '<div class="callout"><strong>Idea Overview</strong> — A clear summary of what you\'re building and why it matters. Let\'s turn this into reality! 💪</div>' +
            '<div class="psec"><h3 class="psec-title">' + ico('bulb') + 'The Problem</h3><p style="font-size:.875rem;color:var(--text2);line-height:1.65">' + esc(idea.problem) + '</p></div>' +
            '<div class="psec"><h3 class="psec-title">' + ico('users') + 'Who Benefits</h3><ul class="plist">' + beneficiaries(idea.domain) + '</ul></div>' +
            '<div class="psec"><h3 class="psec-title">' + ico('target') + 'Your Goal: ' + esc(idea.goal) + '</h3><p style="font-size:.875rem;color:var(--text2)">' + goalDesc(idea.goal) + '</p></div>' +
            '<div class="psec"><h3 class="psec-title">' + ico('star') + 'Skill Level: ' + esc(idea.skill) + '</h3><p style="font-size:.875rem;color:var(--text2)">' + skillDesc(idea.skill) + '</p></div>';
    }

    /* ════════════════ TECH ROADMAP TAB ════════════════ */
    function genTechMap(idea) {
        var map = techRoadmaps[idea.domain] || techRoadmaps['Web'];
        var html = '<div class="callout"><strong>Technology Roadmap</strong> — Here are the technologies you need, what to learn in each, and the recommended order. Start from the top! 📖</div>';
        map.forEach(function (tech, i) {
            html += '<div class="tech-card">' +
                '<div class="tech-name"><span style="font-size:.8rem;font-weight:700;color:var(--pri);margin-right:4px">' + (i + 1) + '.</span>' + esc(tech.name) + '<span class="tech-level">' + esc(tech.level) + '</span></div>' +
                '<ul class="plist tech-topics">' +
                tech.topics.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') +
                '</ul></div>';
        });
        return html;
    }

    var techRoadmaps = {
        'AI': [
            { name: 'Python Basics', level: 'Beginner', topics: ['Variables, loops, functions', 'File I/O and error handling', 'Installing packages with pip'] },
            { name: 'Data Handling (Pandas & NumPy)', level: 'Beginner', topics: ['DataFrames and Series', 'Cleaning and transforming data', 'CSV/JSON reading and writing'] },
            { name: 'Machine Learning Concepts', level: 'Intermediate', topics: ['Supervised vs unsupervised learning', 'Train/test split, evaluation metrics', 'Scikit-learn basics (classifiers, regressors)'] },
            { name: 'Deep Learning (TensorFlow / PyTorch)', level: 'Intermediate', topics: ['Neural network architecture', 'Training loops and optimization', 'Model evaluation and saving'] },
            { name: 'API & Deployment', level: 'Advanced', topics: ['Flask / FastAPI for serving models', 'Streamlit for quick dashboards', 'Docker basics for deployment'] }
        ],
        'IoT': [
            { name: 'Arduino / ESP32 Basics', level: 'Beginner', topics: ['Setting up Arduino IDE', 'Digital/analog I/O', 'Reading sensors (temperature, humidity, motion)'] },
            { name: 'Networking & MQTT', level: 'Beginner', topics: ['Wi-Fi connectivity on ESP32', 'MQTT protocol basics', 'Publishing and subscribing to topics'] },
            { name: 'Backend (Node.js)', level: 'Intermediate', topics: ['Express server setup', 'REST API endpoints', 'Receiving and storing sensor data'] },
            { name: 'Cloud & Dashboard', level: 'Intermediate', topics: ['Firebase / ThingSpeak integration', 'Real-time data visualization', 'Alert and notification systems'] },
            { name: 'React Dashboard', level: 'Advanced', topics: ['React component architecture', 'Chart.js / Recharts for live graphs', 'WebSocket for real-time updates'] }
        ],
        'Web': [
            { name: 'HTML & CSS', level: 'Beginner', topics: ['Semantic HTML structure', 'CSS Flexbox & Grid layout', 'Responsive design with media queries'] },
            { name: 'JavaScript Fundamentals', level: 'Beginner', topics: ['DOM manipulation', 'Event handling', 'Fetch API and async/await'] },
            { name: 'React / Next.js', level: 'Intermediate', topics: ['Component-based architecture', 'State management (useState, useEffect)', 'Routing and navigation'] },
            { name: 'Backend (Node.js + Express)', level: 'Intermediate', topics: ['REST API design', 'Database integration (MongoDB / PostgreSQL)', 'Authentication with JWT'] },
            { name: 'Deployment', level: 'Advanced', topics: ['Vercel / Netlify deployment', 'Environment variables and CI/CD', 'Performance optimization'] }
        ],
        'RPA': [
            { name: 'Python Basics', level: 'Beginner', topics: ['Variables, loops, functions', 'Working with files', 'Installing libraries'] },
            { name: 'Web Scraping (BeautifulSoup)', level: 'Beginner', topics: ['HTTP requests with requests library', 'Parsing HTML with BeautifulSoup', 'Extracting structured data'] },
            { name: 'Browser Automation (Selenium)', level: 'Intermediate', topics: ['Setting up WebDriver', 'Locating elements (XPath, CSS selectors)', 'Form filling and clicking workflows'] },
            { name: 'Task Scheduling', level: 'Intermediate', topics: ['Cron jobs or Windows Task Scheduler', 'Python schedule library', 'Error handling and logging'] },
            { name: 'Orchestration & Reporting', level: 'Advanced', topics: ['Building a task management dashboard', 'Email notifications on completion', 'Audit trail and logging'] }
        ],
        'Mobile': [
            { name: 'React Native / Flutter Basics', level: 'Beginner', topics: ['Project setup with Expo or Flutter CLI', 'Core components (View, Text, Image)', 'Navigation between screens'] },
            { name: 'State & Data', level: 'Intermediate', topics: ['State management patterns', 'Local storage (AsyncStorage / SharedPreferences)', 'API integration with fetch/dio'] },
            { name: 'Firebase Integration', level: 'Intermediate', topics: ['Firebase Auth setup', 'Firestore for database', 'Cloud Functions'] },
            { name: 'UI / UX Polish', level: 'Intermediate', topics: ['Animations and transitions', 'Responsive layouts', 'Custom components'] },
            { name: 'Publishing', level: 'Advanced', topics: ['Building APK / IPA', 'Play Store & App Store guidelines', 'Crash reporting and analytics'] }
        ],
        'Social Impact': [
            { name: 'HTML, CSS, JavaScript', level: 'Beginner', topics: ['Accessible HTML markup', 'Mobile-first CSS design', 'Progressive enhancement'] },
            { name: 'Progressive Web App (PWA)', level: 'Beginner', topics: ['Service workers for offline support', 'Manifest file configuration', 'Installable web app setup'] },
            { name: 'Backend (Node.js + MongoDB)', level: 'Intermediate', topics: ['REST API for user data', 'MongoDB CRUD operations', 'Data validation and security'] },
            { name: 'Twilio / SMS Integration', level: 'Intermediate', topics: ['Twilio account setup', 'Sending SMS notifications', 'WhatsApp API basics'] },
            { name: 'Impact Measurement', level: 'Advanced', topics: ['Data collection for impact metrics', 'Dashboard for visualizing reach', 'Reporting and storytelling'] }
        ]
    };

    /* ════════════════ COURSE TAB (Learning & Building) ════════════════ */
    function genCourse(idea) {
        var phases = genPhases(idea);
        var pct = getPct(idea.id);
        var todayTask = findToday(idea, phases);

        var html = '<div class="callout"><strong>Your Learning & Implementation Path</strong> — Follow this like a course. Check off tasks day by day. You\'re doing great, keep going! 🔥</div>';
        if (todayTask && pct < 100) {
            html += '<div class="today-box"><span class="today-badge">📌 Today</span><span class="today-text">' + esc(todayTask) + '</span></div>';
        }
        phases.forEach(function (phase, pi) {
            html += '<div class="phase-card"><div class="phase-hdr"><span class="phase-num">Phase ' + (pi + 1) + '</span><span class="phase-time">📅 ' + esc(phase.time) + '</span></div>' +
                '<div class="phase-title">' + esc(phase.title) + '</div><div class="task-list">';
            phase.tasks.forEach(function (task, ti) {
                var key = pi + '-' + ti;
                var chk = progress[idea.id] && progress[idea.id][key];
                html += '<div class="task-item ' + (chk ? 'done' : '') + '">' +
                    '<input type="checkbox" id="chk-' + key + '" data-idea="' + idea.id + '" data-key="' + key + '"' + (chk ? ' checked' : '') + '/>' +
                    '<label for="chk-' + key + '">' + esc(task) + '</label></div>';
            });
            html += '</div></div>';
        });
        return html;
    }

    function wireTasks(idea) {
        $('panel-course').querySelectorAll('input[type="checkbox"]').forEach(function (chk) {
            chk.onchange = function () {
                var id = chk.dataset.idea, key = chk.dataset.key;
                if (!progress[id]) progress[id] = {};
                if (chk.checked) progress[id][key] = true; else delete progress[id][key];
                saveProgress();
                chk.closest('.task-item').classList.toggle('done', chk.checked);
                var pct = getPct(id);
                renderJourney(pct);
                if (pct >= 100) { toast('🎉 All phases complete! Submit your project!'); showDetail(id); }
            };
        });
    }

    function findToday(idea, phases) {
        for (var pi = 0; pi < phases.length; pi++)
            for (var ti = 0; ti < phases[pi].tasks.length; ti++)
                if (!(progress[idea.id] && progress[idea.id][pi + '-' + ti]))
                    return phases[pi].tasks[ti];
        return null;
    }

    function genPhases(idea) {
        var d = idea.domain, sk = idea.skill;
        var isBeg = sk === 'Beginner', isAdv = sk === 'Advanced';
        var stk = techStacks[d] || techStacks['Web'];
        var mods = modules[d] || modules['Web'];
        return [
            {
                title: 'Understanding the Problem', time: isBeg ? 'Day 1–3' : 'Day 1–2', tasks: [
                    'Read & deeply understand: ' + (idea.problem.split('.')[0] || idea.problem),
                    'Research 3 existing solutions and note gaps',
                    'Define your target users and their pain points',
                    'Write a one-paragraph project vision statement',
                    isBeg ? 'Watch 2 intro videos about ' + d + ' projects' : 'Study advanced case studies in ' + d,
                    'Document your unique value proposition'
                ]
            },
            {
                title: 'Designing the Solution', time: isBeg ? 'Day 4–6' : isAdv ? 'Day 3' : 'Day 3–4', tasks: [
                    'Choose tech stack: ' + stk.slice(0, 3).join(', '),
                    'Draw a high-level system architecture diagram',
                    'Define core modules: ' + mods.slice(0, 3).join(', '),
                    'Plan your database or data model structure',
                    'Create wireframes / UI sketches for key screens',
                    isBeg ? 'Set up dev environment with guided tutorials' : 'Set up dev environment and CI/CD'
                ]
            },
            {
                title: 'Building the Project', time: isBeg ? 'Day 7–14' : isAdv ? 'Day 4–8' : 'Day 5–10', tasks: [
                    'Initialize repository and folder structure',
                    'Build Module 1: ' + (mods[0] || 'Core logic'),
                    'Build Module 2: ' + (mods[1] || 'Data layer'),
                    'Build Module 3: ' + (mods[2] || 'User interface'),
                    'Integrate all modules and test basic flow',
                    'Add error handling and edge cases',
                    isBeg ? 'Follow tutorial for connecting modules' : 'Optimize performance and code quality',
                    'Write README and project documentation'
                ]
            },
            {
                title: 'Testing & Improvement', time: isBeg ? 'Day 15–17' : isAdv ? 'Day 9–10' : 'Day 11–14', tasks: [
                    'Test all core features manually',
                    'Fix bugs and UI issues found',
                    'Get feedback from 3–5 peers or target users',
                    'Implement top 3 improvement suggestions',
                    'Prepare a demo video or live prototype',
                    'Deploy to hosting platform (Vercel, Netlify, etc.)',
                    idea.goal === 'Hackathon' ? 'Prepare 3-minute pitch deck' : 'Write project report or blog post'
                ]
            }
        ];
    }
    var techStacks = {
        'AI': ['Python', 'TensorFlow / PyTorch', 'Flask / FastAPI', 'Streamlit', 'Pandas & NumPy'],
        'IoT': ['Arduino / ESP32', 'MQTT', 'Node.js backend', 'ThingSpeak / Firebase', 'React Dashboard'],
        'Web': ['React.js / Next.js', 'Node.js + Express', 'MongoDB / PostgreSQL', 'Vercel'],
        'RPA': ['Python + Selenium', 'BeautifulSoup', 'UiPath Community', 'Cron scheduler'],
        'Mobile': ['React Native / Flutter', 'Firebase', 'REST API', 'Expo'],
        'Social Impact': ['PWA', 'Node.js + MongoDB', 'Offline-first design', 'Twilio SMS']
    };
    var modules = {
        'AI': ['Data preprocessing pipeline', 'ML model training', 'Prediction API', 'Visualization dashboard'],
        'IoT': ['Sensor data acquisition', 'Communication layer', 'Cloud processor', 'Real-time dashboard'],
        'Web': ['User authentication', 'Core API layer', 'Database models', 'Frontend UI'],
        'RPA': ['Task scanner', 'Bot execution engine', 'Scheduling service', 'Audit & reporting'],
        'Mobile': ['Auth & onboarding', 'Core feature screens', 'Local storage & sync', 'Push notifications'],
        'Social Impact': ['User registration', 'Core service module', 'Offline data store', 'Impact tracker']
    };

    /* ════════════════ HACKATHON MATCH TAB ════════════════ */
    function genHackMatch(idea) {
        var types = hackTypes(idea.domain);
        var examples = hackExamples(idea.domain);
        return '<div class="callout"><strong>Hackathon Match</strong> — We matched your idea to the best hackathons. Go compete! 🏆</div>' +
            '<div class="psec"><h3 class="psec-title">' + ico('target') + 'Best Use Case</h3><p style="font-size:.875rem;color:var(--text2)">' + esc(hackUse(idea.goal)) + '</p></div>' +
            '<div class="psec"><h3 class="psec-title">' + ico('cat') + 'Matched Categories</h3><div style="display:flex;flex-wrap:wrap;gap:8px">' +
            types.map(function (t) { return '<span class="domain-chip">' + esc(t) + '</span>'; }).join('') +
            '</div></div>' +
            '<div class="psec"><h3 class="psec-title">' + ico('trophy') + 'Best Hackathons for This Idea</h3>' +
            examples.map(function (h) {
                return '<div class="hack-card"><div class="hack-top"><span class="hack-name">' + esc(h.name) + '</span>' +
                    '<span class="hack-cat hack-cat-' + (h.cat || 'open').toLowerCase().replace(/ /g, '') + '">' + esc(h.cat || 'Open') + '</span></div>' +
                    '<p class="hack-desc">' + esc(h.desc) + '</p>' +
                    '<div class="hack-fit">✅ ' + esc(h.fit) + '</div>' +
                    (h.link ? '<a href="' + esc(h.link) + '" target="_blank" class="hack-link">View Hackathon →</a>' : '') +
                    '</div>';
            }).join('') +
            '</div>';
    }

    /* ════════════════ PROJECT SUBMISSION TAB ════════════════ */
    function genSubmission(idea) {
        var sub = submissions[idea.id];
        if (sub && sub.submitted) {
            return '<div class="sub-success"><div class="success-emoji">🎊</div><h3>Project Submitted Successfully!</h3><p>You\'ve successfully submitted your project. Amazing work!</p>' +
                (sub.github ? '<p style="margin-top:12px"><strong>GitHub:</strong> <a href="' + esc(sub.github) + '" target="_blank" style="color:var(--pri)">' + esc(sub.github) + '</a></p>' : '') +
                (sub.demo ? '<p><strong>Live Demo:</strong> <a href="' + esc(sub.demo) + '" target="_blank" style="color:var(--pri)">' + esc(sub.demo) + '</a></p>' : '') +
                (sub.description ? '<p style="margin-top:8px;font-size:.8125rem;color:var(--text2)">' + esc(sub.description) + '</p>' : '') +
                '</div>';
        }
        var pct = getPct(idea.id);
        if (pct < 100) {
            return '<div class="callout"><strong>Project Submission</strong> — Complete all learning and building tasks first, then come back here to submit your finished project! 🚀</div>' +
                '<div style="text-align:center;padding:40px 20px">' +
                '<div style="font-size:2.5rem;margin-bottom:12px">🔒</div>' +
                '<h3 style="font-size:1rem;font-weight:700;margin-bottom:6px">Not Ready Yet</h3>' +
                '<p style="font-size:.8125rem;color:var(--text3);max-width:360px;margin:0 auto">Complete all 4 phases in the "Learning & Building" tab first. You\'re at ' + pct + '% — keep going!</p>' +
                '</div>';
        }
        return '<div class="callout"><strong>🎉 Congratulations!</strong> — You\'ve completed all phases! Submit your project details below.</div>' +
            '<div class="sub-form">' +
            '<div class="fg"><label>GitHub Repository Link</label><input type="url" id="sub-github" placeholder="https://github.com/you/project"/></div>' +
            '<div class="fg"><label>Deployed / Demo Link</label><input type="url" id="sub-demo" placeholder="https://your-project.vercel.app"/></div>' +
            '<div class="fg"><label>Short Description</label><textarea id="sub-desc" rows="3" placeholder="Briefly describe what you built and what you learned."></textarea></div>' +
            '<button class="btn btn-primary btn-full" id="btn-project-submit">🚀 Submit Project</button>' +
            '</div>';
    }
    function wireSubmission(idea) {
        var btn = $('btn-project-submit');
        if (!btn) return;
        btn.onclick = function () {
            submissions[idea.id] = {
                submitted: true,
                github: ($('sub-github') || {}).value || '',
                demo: ($('sub-demo') || {}).value || '',
                description: ($('sub-desc') || {}).value || ''
            };
            saveSubs();
            toast('🎊 Project submitted! You\'re amazing!');
            switchTab('submission', idea);
        };
    }

    /* ════════════════ HACKATHONS PAGE ════════════════ */
    function renderHackathons() {
        var html = '';
        var sections = [
            { key: 'upcoming', label: '🟢 Upcoming Hackathons', cls: 'hk-upcoming', data: hackathonData.upcoming },
            { key: 'ongoing', label: '🔵 Ongoing Hackathons', cls: 'hk-ongoing', data: hackathonData.ongoing },
            { key: 'past', label: '⚫ Past Hackathons', cls: 'hk-past', data: hackathonData.past }
        ];
        sections.forEach(function (sec) {
            html += '<div class="hack-section ' + sec.cls + '"><h3 class="hack-section-title"><span class="hack-dot"></span>' + sec.label + '</h3>';
            sec.data.forEach(function (h) {
                html += '<div class="hack-card"><div class="hack-top"><span class="hack-name">' + esc(h.name) + '</span>' +
                    '<span class="hack-cat hack-cat-' + catCls(h.cat) + '">' + esc(h.cat) + '</span></div>' +
                    '<p class="hack-desc">' + esc(h.desc) + '</p>' +
                    (h.link ? '<a href="' + esc(h.link) + '" target="_blank" class="hack-link">View Hackathon →</a>' : '') +
                    '</div>';
            });
            html += '</div>';
        });
        $('hackathon-content').innerHTML = html;
    }
    function catCls(c) { return (c || 'open').toLowerCase().replace(/ /g, '').replace(/\//g, ''); }

    var hackathonData = {
        upcoming: [
            { name: 'Smart India Hackathon 2026', cat: 'Open', desc: 'India\'s largest government-backed hackathon. Teams solve ministry problem statements across AI, IoT, Web, and more.', link: 'https://sih.gov.in' },
            { name: 'Google Solution Challenge 2026', cat: 'Social', desc: 'Build solutions using Google technologies to address UN Sustainable Development Goals.', link: 'https://developers.google.com/community/gdsc-solution-challenge' },
            { name: 'HackMIT', cat: 'Open', desc: 'MIT\'s annual hackathon — build anything innovative in 24 hours with mentors and workshops.', link: 'https://hackmit.org' }
        ],
        ongoing: [
            { name: 'MLH Season 2026', cat: 'Open', desc: 'Major League Hacking runs weekend hackathons globally. Join any event throughout the year.', link: 'https://mlh.io' },
            { name: 'Kaggle Competitions', cat: 'AI', desc: 'World\'s largest machine learning competition platform. Solve datasets, win prizes.', link: 'https://kaggle.com/competitions' },
            { name: 'DevPost Open Innovation', cat: 'Web', desc: 'Browse hundreds of online hackathons on DevPost. Find one matching your skills.', link: 'https://devpost.com/hackathons' }
        ],
        past: [
            { name: 'NASA Space Apps 2025', cat: 'Social', desc: 'Used open data to solve challenges related to Earth and space. Great for social impact.', link: 'https://spaceappschallenge.org' },
            { name: 'ETHGlobal 2025', cat: 'Web', desc: 'Web3 and blockchain-focused hackathons with massive prize pools and mentorship.', link: 'https://ethglobal.com' },
            { name: 'Intel IoT Innovation Challenge', cat: 'IoT', desc: 'Build IoT solutions using edge computing platforms. Strong hardware focus.', link: '#' }
        ]
    };

    /* ════════════════ PROGRESS PAGE ════════════════ */
    function renderProgress() {
        if (ideas.length === 0) {
            $('progress-content').innerHTML = '<div class="empty-box"><div class="empty-emoji">📊</div><h3>No progress to show yet</h3><p>Submit your first idea and start your learning journey!</p></div>';
            return;
        }
        var html = '';
        ideas.forEach(function (idea) {
            var pct = getPct(idea.id), stage = getStage(pct);
            html += '<div class="prog-card">' +
                '<div class="prog-pct">' + pct + '%</div>' +
                '<div class="prog-info"><div class="prog-title">' + esc(idea.title) + '</div>' +
                '<span class="badge badge-' + stage.cls + '" style="font-size:.6rem"><span class="dot"></span>' + stage.label + '</span>' +
                '<div class="prog-bar"><div class="prog-fill" style="width:' + pct + '%"></div></div>' +
                '</div></div>';
        });
        $('progress-content').innerHTML = html;
    }

    /* ════════════════ PROFILE PAGE ════════════════ */
    function renderProfile() {
        if (!user) return;
        var total = ideas.length, done = 0;
        ideas.forEach(function (i) { if (getPct(i.id) >= 100) done++; });
        $('profile-content').innerHTML =
            '<div class="profile-card">' +
            '<div class="profile-avatar">' + (user.name || 'S')[0].toUpperCase() + '</div>' +
            '<div class="profile-name">' + esc(user.name) + '</div>' +
            '<div class="profile-email">' + esc(user.email) + '</div>' +
            '<div class="profile-stat">' +
            '<div class="profile-stat-item"><div class="ps-num">' + total + '</div><div class="ps-label">Ideas</div></div>' +
            '<div class="profile-stat-item"><div class="ps-num">' + done + '</div><div class="ps-label">Completed</div></div>' +
            '<div class="profile-stat-item"><div class="ps-num">' + (total - done) + '</div><div class="ps-label">In Progress</div></div>' +
            '</div>' +
            '</div>';
    }

    /* ════════════════ HELPERS ════════════════ */
    function hackUse(g) {
        var m = { 'Hackathon': 'Perfect for competitive hackathons. Focus on a compelling MVP and a strong pitch.', 'Academic Project': 'Best for academic evaluation. Emphasize methodology and documentation.', 'Startup': 'Strong commercial potential. Target startup pitch competitions.', 'Learning': 'Great for beginner-friendly hackathons. Focus on growth over winning.' };
        return m[g] || 'Suitable for multiple contexts.';
    }
    function hackTypes(d) {
        var m = { 'AI': ['AI/ML Hackathons', 'Data Science Challenges', 'Innovation Summits'], 'IoT': ['IoT Hackathons', 'Smart City Challenges', 'Hardware Hacks'], 'Web': ['Web Dev Hackathons', 'Full Stack Challenges', 'SaaS Innovation'], 'RPA': ['Automation Hackathons', 'Enterprise Innovation'], 'Mobile': ['Mobile App Challenges', 'Cross-Platform Hacks', 'UX Sprints'], 'Social Impact': ['Social Impact Hackathons', 'Sustainability Challenges', 'Civic Tech'] };
        return m[d] || ['General Hackathons'];
    }
    function hackExamples(d) {
        var common = [
            { name: 'Smart India Hackathon', cat: 'Open', desc: 'India\'s largest govt hackathon.', fit: 'High visibility, ideal for impactful ideas.', link: 'https://sih.gov.in' },
            { name: 'MLH Events', cat: 'Open', desc: 'Global student hackathon league.', fit: 'Great community, beginner-friendly.', link: 'https://mlh.io' }
        ];
        var sp = {
            'AI': [{ name: 'Kaggle Competitions', cat: 'AI', desc: 'World\'s largest ML platform.', fit: 'Validate AI ideas with real datasets.', link: 'https://kaggle.com' }],
            'IoT': [{ name: 'Intel IoT Challenge', cat: 'IoT', desc: 'Build IoT with edge computing.', fit: 'Perfect for connected device projects.', link: '#' }],
            'Web': [{ name: 'DevPost Hackathons', cat: 'Web', desc: 'Online hackathon platform.', fit: 'Web projects thrive here.', link: 'https://devpost.com/hackathons' }],
            'RPA': [{ name: 'UiPath Challenges', cat: 'Open', desc: 'Enterprise automation hackathons.', fit: 'RPA projects show clear value.', link: '#' }],
            'Mobile': [{ name: 'Google Solution Challenge', cat: 'Social', desc: 'Build using Google tech for SDGs.', fit: 'Mobile apps solving social problems excel here.', link: 'https://developers.google.com/community/gdsc-solution-challenge' }],
            'Social Impact': [{ name: 'NASA Space Apps', cat: 'Social', desc: 'Solve global challenges with data.', fit: 'Social projects with data-driven approach win.', link: 'https://spaceappschallenge.org' }]
        };
        return (sp[d] || []).concat(common);
    }
    function beneficiaries(d) {
        var m = { 'AI': ['Data scientists & ML engineers', 'Researchers & institutions', 'End-users seeking automation'], 'IoT': ['Smart home & city users', 'Industrial teams', 'Environmental agencies'], 'Web': ['Online consumers', 'Content creators', 'SaaS teams'], 'RPA': ['Business process teams', 'Finance & HR departments', 'Enterprises'], 'Mobile': ['Mobile-first consumers', 'Field workers', 'App users'], 'Social Impact': ['Underserved communities', 'Non-profits', 'Public health agencies'] };
        return (m[d] || ['Students', 'Tech enthusiasts']).map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('');
    }
    function goalDesc(g) {
        var m = { 'Hackathon': 'Optimized for hackathons — focus on a compelling prototype within 24–48 hours.', 'Academic Project': 'Suited for academic evaluation — emphasize methodology and documentation.', 'Startup': 'Startup potential — validate market need, build MVP, iterate.', 'Learning': 'Learning project — focus on understanding tech, building skills, documenting journey.' };
        return m[g] || '';
    }
    function skillDesc(s) {
        var m = { 'Beginner': 'Your guidance includes extra tutorials, video links, and gentle pacing. No prior experience needed — we\'ve got you! 😊', 'Intermediate': 'Your plan assumes working knowledge of basics. Focus on architecture and best practices.', 'Advanced': 'Compressed timeline, advanced patterns, performance optimization. Let\'s build fast! ⚡' };
        return m[s] || '';
    }
    function ico(n) {
        var i = {
            bulb: '<svg viewBox="0 0 18 18" fill="none"><path d="M9 2a5 5 0 013 9v2a1 1 0 01-1 1H7a1 1 0 01-1-1v-2a5 5 0 013-9z" stroke="currentColor" stroke-width="1.5"/><path d="M7 16h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
            users: '<svg viewBox="0 0 18 18" fill="none"><circle cx="7" cy="6" r="3" stroke="currentColor" stroke-width="1.5"/><path d="M1 16c0-3 2.5-5 6-5s6 2 6 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
            target: '<svg viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="7" stroke="currentColor" stroke-width="1.5"/><circle cx="9" cy="9" r="3" stroke="currentColor" stroke-width="1.5"/><circle cx="9" cy="9" r="1" fill="currentColor"/></svg>',
            star: '<svg viewBox="0 0 18 18" fill="none"><path d="M9 2l2 4h4l-3 3 1 4-4-2-4 2 1-4-3-3h4z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
            cat: '<svg viewBox="0 0 18 18" fill="none"><rect x="2" y="2" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="11" y="2" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="2" y="11" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="11" y="11" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/></svg>',
            trophy: '<svg viewBox="0 0 18 18" fill="none"><path d="M5 3h8v5a4 4 0 01-8 0V3z" stroke="currentColor" stroke-width="1.5"/><path d="M9 12v3M6 15h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M5 5H3a1 1 0 00-1 1v1a3 3 0 003 3" stroke="currentColor" stroke-width="1.5"/><path d="M13 5h2a1 1 0 011 1v1a3 3 0 01-3 3" stroke="currentColor" stroke-width="1.5"/></svg>'
        };
        return i[n] || '';
    }
    var toastT;
    function toast(m) {
        $('toast').textContent = m;
        $('toast').classList.remove('hidden');
        void $('toast').offsetWidth;
        $('toast').classList.add('show');
        clearTimeout(toastT);
        toastT = setTimeout(function () { $('toast').classList.remove('show'); setTimeout(function () { $('toast').classList.add('hidden'); }, 300); }, 2600);
    }

    /* ════════════════ INIT ════════════════ */
    if (restoreSession()) { showView('dashboard'); } else { showView('landing'); }
})();
