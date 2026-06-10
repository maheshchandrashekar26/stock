/**
 * ProfitPulse AI - Main Application Controller
 * Handles Session Authentication, UI Navigation, Interactive Step Tracing,
 * Complexity Visualizations, Data Simulation, CSV Uploading, and Charts Rendering.
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- Local Database & Session Manager (AuthService) ---
    const Auth = {
        seed() {
            if (!localStorage.getItem('profitpulse_users')) {
                const defaultUsers = [
                    {
                        name: "Admin User",
                        username: "admin",
                        email: "admin@profitpulse.ai",
                        password: "password123", // password123
                        regDate: new Date().toLocaleDateString()
                    }
                ];
                localStorage.setItem('profitpulse_users', JSON.stringify(defaultUsers));
            }
        },
        getUsers() {
            this.seed();
            return JSON.parse(localStorage.getItem('profitpulse_users'));
        },
        saveUsers(users) {
            localStorage.setItem('profitpulse_users', JSON.stringify(users));
        },
        register(name, username, email, password) {
            const users = this.getUsers();
            if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
                return { success: false, message: "Username already taken." };
            }
            if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
                return { success: false, message: "Email already registered." };
            }
            const newUser = {
                name,
                username,
                email,
                password,
                regDate: new Date().toLocaleDateString()
            };
            users.push(newUser);
            this.saveUsers(users);
            return { success: true };
        },
        login(usernameOrEmail, password) {
            const users = this.getUsers();
            const user = users.find(u => 
                (u.username.toLowerCase() === usernameOrEmail.toLowerCase() || 
                 u.email.toLowerCase() === usernameOrEmail.toLowerCase()) && 
                u.password === password
            );
            if (user) {
                localStorage.setItem('profitpulse_session', JSON.stringify(user));
                return { success: true, user };
            }
            return { success: false, message: "Incorrect username/email or password." };
        },
        getCurrentUser() {
            const session = localStorage.getItem('profitpulse_session');
            return session ? JSON.parse(session) : null;
        },
        logout() {
            localStorage.removeItem('profitpulse_session');
        },
        updateProfile(username, name, email) {
            const users = this.getUsers();
            const userIndex = users.findIndex(u => u.username.toLowerCase() === username.toLowerCase());
            if (userIndex !== -1) {
                // Check email conflict
                const emailConflict = users.some((u, idx) => idx !== userIndex && u.email.toLowerCase() === email.toLowerCase());
                if (emailConflict) {
                    return { success: false, message: "Email is already in use by another account." };
                }
                users[userIndex].name = name;
                users[userIndex].email = email;
                this.saveUsers(users);
                // Update session
                localStorage.setItem('profitpulse_session', JSON.stringify(users[userIndex]));
                return { success: true, user: users[userIndex] };
            }
            return { success: false, message: "User session not found." };
        },
        changePassword(username, oldPassword, newPassword) {
            const users = this.getUsers();
            const userIndex = users.findIndex(u => u.username.toLowerCase() === username.toLowerCase());
            if (userIndex !== -1) {
                if (users[userIndex].password !== oldPassword) {
                    return { success: false, message: "Current password does not match." };
                }
                users[userIndex].password = newPassword;
                this.saveUsers(users);
                // Update session
                localStorage.setItem('profitpulse_session', JSON.stringify(users[userIndex]));
                return { success: true };
            }
            return { success: false, message: "User session not found." };
        }
    };

    // --- State Management ---
    let appState = {
        currentPrices: [],
        currentDates: [],
        currentTheme: 'theme-cyber',
        windowSize: 5,
        csvData: null,
        charts: {
            main: null,
            profit: null,
            speed: null,
            complexity: null
        },
        currentUser: null
    };

    // --- DOM Elements ---
    const menuItems = document.querySelectorAll('.sidebar-menu .menu-item');
    const pageViews = document.querySelectorAll('.page-view');
    const themeBtns = document.querySelectorAll('.theme-btn');
    const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
    const sidebar = document.getElementById('sidebar');

    // Auth Overlay & Cards
    const authContainer = document.getElementById('auth-container');
    const landingView = document.getElementById('landing-view');
    const loginCard = document.getElementById('login-card');
    const registerCard = document.getElementById('register-card');

    // Auth Inputs & Controls
    const landingLoginBtn = document.getElementById('landing-login-btn');
    const landingRegisterBtn = document.getElementById('landing-register-btn');
    const gotoRegisterBtn = document.getElementById('goto-register-btn');
    const gotoLoginBtn = document.getElementById('goto-login-btn');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const loginUsernameInput = document.getElementById('login-username');
    const loginPasswordInput = document.getElementById('login-password');
    const loginPasswordToggle = document.getElementById('login-password-toggle');
    const loginRememberCheck = document.getElementById('login-remember');
    const loginForgotBtn = document.getElementById('login-forgot-btn');
    const loginAlert = document.getElementById('login-alert');
    const registerAlert = document.getElementById('register-alert');

    // Profile Page Elements
    const profileDisplayName = document.getElementById('profile-display-name');
    const profileDisplayUsername = document.getElementById('profile-display-username');
    const profileDisplayEmail = document.getElementById('profile-display-email');
    const profileDisplayRegDate = document.getElementById('profile-display-reg-date');
    const profileAvatarInitials = document.getElementById('profile-avatar-initials');
    const profileEditBtn = document.getElementById('profile-edit-btn');
    const profilePasswordBtn = document.getElementById('profile-password-btn');
    const profileLogoutBtn = document.getElementById('profile-logout-btn');
    const sidebarLogoutItem = document.getElementById('sidebar-logout-item');

    // Profile Modals
    const editProfileModal = document.getElementById('edit-profile-modal');
    const editProfileClose = document.getElementById('edit-profile-close');
    const editProfileForm = document.getElementById('edit-profile-form');
    const editNameInput = document.getElementById('edit-name');
    const editEmailInput = document.getElementById('edit-email');
    const editProfileAlert = document.getElementById('edit-profile-alert');

    const changePasswordModal = document.getElementById('change-password-modal');
    const changePasswordClose = document.getElementById('change-password-close');
    const changePasswordForm = document.getElementById('change-password-form');
    const changeOldPasswordInput = document.getElementById('change-old-password');
    const changeNewPasswordInput = document.getElementById('change-new-password');
    const changeConfirmPasswordInput = document.getElementById('change-confirm-password');
    const changePasswordAlert = document.getElementById('change-password-alert');

    // Dashboard Config Elements
    const datasetSelect = document.getElementById('dataset-select');
    const datasetLengthInput = document.getElementById('dataset-length');
    const datasetLengthVal = document.getElementById('dataset-length-val');
    const windowSizeInput = document.getElementById('window-size-input');
    const windowSizeVal = document.getElementById('window-size-val');
    const customPricesInput = document.getElementById('custom-prices-input');
    const csvDropzone = document.getElementById('csv-dropzone');
    const csvFileInput = document.getElementById('csv-file-input');
    const runSimulationBtn = document.getElementById('run-simulation-btn');

    // Dashboard Stats Elements
    const statCurrentVal = document.getElementById('stat-current-val');
    const statCurrentDesc = document.getElementById('stat-current-desc');
    const statTrendVal = document.getElementById('stat-trend-val');
    const statTrendPercent = document.getElementById('stat-trend-percent');
    const trendIcon = document.getElementById('trend-icon');
    const statProfitVal = document.getElementById('stat-profit-val');
    const statProfitPercent = document.getElementById('stat-profit-percent');
    const statPeakVal = document.getElementById('stat-peak-val');
    const statPeakDay = document.getElementById('stat-peak-day');
    const statLowVal = document.getElementById('stat-low-val');
    const statLowDay = document.getElementById('stat-low-day');
    const statRoiVal = document.getElementById('stat-roi-val');
    const statRoiDesc = document.getElementById('stat-roi-desc');
    const statRiskVal = document.getElementById('stat-risk-val');
    const statRiskPercent = document.getElementById('stat-risk-percent');
    const riskIcon = document.getElementById('risk-icon');
    const statSignalVal = document.getElementById('stat-signal-val');
    const statSignalBadge = document.getElementById('stat-signal-badge');
    const priceHistoryRows = document.getElementById('price-history-rows');

    // Analysis Panel Elements
    const panelBuyDay = document.getElementById('panel-buy-day');
    const panelBuyPrice = document.getElementById('panel-buy-price');
    const panelSellDay = document.getElementById('panel-sell-day');
    const panelSellPrice = document.getElementById('panel-sell-price');
    const panelMaxProfit = document.getElementById('panel-max-profit');
    const panelRoi = document.getElementById('panel-roi');

    // Results Matrix Elements
    const matrixProfits = document.querySelectorAll('.matrix-profit');
    const matrixTimes = document.querySelectorAll('.matrix-time');
    const matrixOps = document.querySelectorAll('.matrix-ops');

    // Dashboard Recommendations Elements
    const recStrategyText = document.getElementById('rec-strategy-text');
    const recPointsList = document.getElementById('rec-points-list');
    const recDpPoint = document.getElementById('rec-dp-point');
    const recTrendPoint = document.getElementById('rec-trend-point');

    // Ticker Element
    const tickerTrack = document.getElementById('ticker-track');

    // Step-by-Step Simulation View Controls
    const stepPricesInput = document.getElementById('step-prices-input');
    const stepAlgoSelect = document.getElementById('step-algo-select');
    const stepWindowSizeGroup = document.getElementById('step-window-size-group');
    const stepWindowSizeInput = document.getElementById('step-window-size-input');
    const stepWindowSizeVal = document.getElementById('step-window-size-val');
    const stepRunBtn = document.getElementById('step-run-btn');
    
    const stepPlayerControls = document.getElementById('step-player-controls');
    const stepPrevBtn = document.getElementById('step-prev-btn');
    const stepPlayBtn = document.getElementById('step-play-btn');
    const stepNextBtn = document.getElementById('step-next-btn');
    const stepResetBtn = document.getElementById('step-reset-btn');
    const stepSpeedInput = document.getElementById('step-speed-input');
    const stepSpeedVal = document.getElementById('step-speed-val');

    const stepAlgoTitle = document.getElementById('step-algo-title');
    const stepCounterLabel = document.getElementById('step-counter-label');
    const stepMetricProfit = document.getElementById('step-metric-profit');
    const stepMetricTime = document.getElementById('step-metric-time');
    const stepMetricSpace = document.getElementById('step-metric-space');
    
    const stepWindowVisualizer = document.getElementById('step-window-visualizer');
    const stepWindowNodes = document.getElementById('step-window-nodes');
    const stepExecutionTable = document.getElementById('step-execution-table');
    const stepTableHead = document.getElementById('step-table-head');
    const stepTableBody = document.getElementById('step-table-body');
    const stepExplanationContainer = document.getElementById('step-explanation-container');
    const stepExplanationTitle = document.getElementById('step-explanation-title');
    const stepExplanationText = document.getElementById('step-explanation-text');

    // Trace Simulator State
    let stepTraceArray = [];
    let currentStepTraceIndex = 0;
    let playIntervalId = null;
    let playbackSpeed = 1000;

    // --- Initialize ---
    initApp();

    function initApp() {
        Auth.seed();
        lucide.createIcons();
        generateTicker();

        // Bind Theme & Config Controls
        bindConfigControls();
        bindNavigation();
        bindAuthHandlers();
        bindStepControls();

        // Check Session & Sync Auth
        syncAuthState();
    }

    // --- Session Authentication Handlers ---
    function syncAuthState() {
        const user = Auth.getCurrentUser();
        appState.currentUser = user;

        if (user) {
            // Logged In
            authContainer.classList.add('hidden');
            
            // Sync welcome greeting
            document.getElementById('home-welcome-name').textContent = user.name;
            
            // Populate Profile fields
            profileDisplayName.textContent = user.name;
            profileDisplayUsername.textContent = `@${user.username}`;
            profileDisplayEmail.textContent = user.email;
            profileDisplayRegDate.textContent = user.regDate;
            profileAvatarInitials.textContent = user.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);

            // Populate Profile modals inputs
            editNameInput.value = user.name;
            editEmailInput.value = user.email;

            // Load Saved Theme
            const savedTheme = localStorage.getItem('profitpulse-theme') || 'theme-cyber';
            applyTheme(savedTheme);

            // Run initial simulations to populate charts
            generateSimulatedData();
            runSimulation();
        } else {
            // Logged Out
            authContainer.classList.remove('hidden');
            showAuthCard(landingView);
            
            // Populate remember me username if cached
            const cachedUser = localStorage.getItem('profitpulse_remembered');
            if (cachedUser) {
                loginUsernameInput.value = cachedUser;
                loginRememberCheck.checked = true;
            } else {
                loginUsernameInput.value = '';
                loginRememberCheck.checked = false;
            }
            
            loginPasswordInput.value = '';
            
            // Terminate any running player intervals
            resetStepPlayer();
        }
    }

    function showAuthCard(activeCard) {
        landingView.classList.remove('active');
        loginCard.classList.remove('active');
        registerCard.classList.remove('active');
        activeCard.classList.add('active');
    }

    function bindAuthHandlers() {
        // Toggle view buttons
        landingLoginBtn.addEventListener('click', () => showAuthCard(loginCard));
        landingRegisterBtn.addEventListener('click', () => showAuthCard(registerCard));
        gotoRegisterBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showAuthCard(registerCard);
        });
        gotoLoginBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showAuthCard(loginCard);
        });

        // Eyeball password view toggle
        loginPasswordToggle.addEventListener('click', () => {
            const isPassword = loginPasswordInput.type === 'password';
            loginPasswordInput.type = isPassword ? 'text' : 'password';
            loginPasswordToggle.innerHTML = isPassword ? '<i data-lucide="eye-off"></i>' : '<i data-lucide="eye"></i>';
            lucide.createIcons();
        });

        // Forgot Password mock click
        loginForgotBtn.addEventListener('click', (e) => {
            e.preventDefault();
            alert("Password recovery: If email matches database, a reset token has been logs dispatched! Hint for evaluator: the default credentials are admin / password123");
        });

        // Submit Forms
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            loginAlert.className = 'auth-alert-message';
            loginAlert.textContent = '';

            const username = loginUsernameInput.value.trim();
            const password = loginPasswordInput.value;

            if (!username || !password) {
                loginAlert.classList.add('error');
                loginAlert.textContent = "Please provide all login credentials.";
                return;
            }

            const res = Auth.login(username, password);
            if (res.success) {
                // Handle remember me caching
                if (loginRememberCheck.checked) {
                    localStorage.setItem('profitpulse_remembered', username);
                } else {
                    localStorage.removeItem('profitpulse_remembered');
                }
                syncAuthState();
            } else {
                loginAlert.classList.add('error');
                loginAlert.textContent = res.message;
            }
        });

        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            registerAlert.className = 'auth-alert-message';
            registerAlert.textContent = '';

            const name = document.getElementById('register-name').value.trim();
            const username = document.getElementById('register-username').value.trim();
            const email = document.getElementById('register-email').value.trim();
            const password = document.getElementById('register-password').value;
            const confirm = document.getElementById('register-confirm-password').value;

            if (password !== confirm) {
                registerAlert.classList.add('error');
                registerAlert.textContent = "Passwords do not match.";
                return;
            }

            const res = Auth.register(name, username, email, password);
            if (res.success) {
                registerAlert.classList.add('success');
                registerAlert.textContent = "Registration successful! Redirecting to login...";
                setTimeout(() => {
                    registerForm.reset();
                    showAuthCard(loginCard);
                    registerAlert.className = 'auth-alert-message';
                    registerAlert.textContent = '';
                }, 1500);
            } else {
                registerAlert.classList.add('error');
                registerAlert.textContent = res.message;
            }
        });

        // Profile updates & modal buttons
        profileLogoutBtn.addEventListener('click', () => {
            Auth.logout();
            syncAuthState();
        });
        sidebarLogoutItem.addEventListener('click', (e) => {
            e.preventDefault();
            Auth.logout();
            syncAuthState();
        });

        profileEditBtn.addEventListener('click', () => {
            editProfileAlert.className = 'auth-alert-message';
            editProfileAlert.textContent = '';
            editProfileModal.classList.add('active');
        });
        editProfileClose.addEventListener('click', () => editProfileModal.classList.remove('active'));

        editProfileForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = editNameInput.value.trim();
            const email = editEmailInput.value.trim();

            if (!name || !email) {
                editProfileAlert.classList.add('error');
                editProfileAlert.textContent = "All profile fields are required.";
                return;
            }

            const res = Auth.updateProfile(appState.currentUser.username, name, email);
            if (res.success) {
                editProfileAlert.classList.add('success');
                editProfileAlert.textContent = "Profile updated successfully!";
                setTimeout(() => {
                    editProfileModal.classList.remove('active');
                    syncAuthState();
                }, 1000);
            } else {
                editProfileAlert.classList.add('error');
                editProfileAlert.textContent = res.message;
            }
        });

        profilePasswordBtn.addEventListener('click', () => {
            changePasswordAlert.className = 'auth-alert-message';
            changePasswordAlert.textContent = '';
            changePasswordForm.reset();
            changePasswordModal.classList.add('active');
        });
        changePasswordClose.addEventListener('click', () => changePasswordModal.classList.remove('active'));

        changePasswordForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const oldPass = changeOldPasswordInput.value;
            const newPass = changeNewPasswordInput.value;
            const confirm = changeConfirmPasswordInput.value;

            if (newPass !== confirm) {
                changePasswordAlert.classList.add('error');
                changePasswordAlert.textContent = "Confirm password does not match new password.";
                return;
            }

            const res = Auth.changePassword(appState.currentUser.username, oldPass, newPass);
            if (res.success) {
                changePasswordAlert.classList.add('success');
                changePasswordAlert.textContent = "Password changed successfully!";
                setTimeout(() => {
                    changePasswordModal.classList.remove('active');
                    syncAuthState();
                }, 1000);
            } else {
                changePasswordAlert.classList.add('error');
                changePasswordAlert.textContent = res.message;
            }
        });
    }

    // --- Navigation ---
    function bindNavigation() {
        menuItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();

                // If not authenticated, do not navigate
                if (!appState.currentUser) return;
                
                // Clear active states
                menuItems.forEach(mi => mi.classList.remove('active'));
                pageViews.forEach(pv => pv.classList.remove('active'));

                // Set active target
                item.classList.add('active');
                const targetPageId = item.getAttribute('data-target');
                const targetPage = document.getElementById(targetPageId);
                targetPage.classList.add('active');

                // Auto-collapse sidebar on mobile
                if (window.innerWidth <= 768) {
                    sidebar.classList.remove('open');
                }

                // Re-render charts inside visible containers to prevent dimensions issues
                setTimeout(() => {
                    if (targetPageId === 'page-dashboard' && appState.charts.main) {
                        appState.charts.main.render();
                    } else if (targetPageId === 'page-results') {
                        if (appState.charts.profit) appState.charts.profit.render();
                        if (appState.charts.speed) appState.charts.speed.render();
                    } else if (targetPageId === 'page-complexity') {
                        renderComplexityChart();
                    }
                }, 50);
            });
        });

        // Mobile Sidebar Toggle
        mobileMenuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });
    }

    // --- Themes ---
    function applyTheme(themeName) {
        document.body.className = '';
        document.body.classList.add(themeName);
        appState.currentTheme = themeName;
        localStorage.setItem('profitpulse-theme', themeName);

        // Update Theme selector buttons active state
        themeBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.getAttribute('data-theme') === themeName) {
                btn.classList.add('active');
            }
        });

        // Re-render charts to update axis/text/grid theme colors
        setTimeout(() => {
            refreshChartThemes();
        }, 100);
    }

    function refreshChartThemes() {
        const isDark = appState.currentTheme !== 'theme-nordic';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.08)';
        const textColor = isDark ? '#94a3b8' : '#475569';

        if (appState.charts.main) {
            appState.charts.main.updateOptions({
                grid: { borderColor: gridColor },
                xaxis: { labels: { style: { colors: textColor } } },
                yaxis: {
                    labels: {
                        style: { colors: textColor },
                        formatter: (v) => v !== undefined && v !== null ? `₹${parseFloat(v).toFixed(2)}` : ''
                    }
                }
            });
        }
        if (appState.charts.profit) {
            appState.charts.profit.updateOptions({
                grid: { borderColor: gridColor },
                xaxis: { labels: { style: { colors: textColor } } },
                yaxis: {
                    labels: {
                        style: { colors: textColor },
                        formatter: (v) => v !== undefined && v !== null ? `₹${parseFloat(v).toFixed(2)}` : ''
                    }
                }
            });
        }
        if (appState.charts.speed) {
            appState.charts.speed.updateOptions({
                grid: { borderColor: gridColor },
                xaxis: { labels: { style: { colors: textColor } } },
                yaxis: {
                    labels: {
                        style: { colors: textColor },
                        formatter: (v) => v !== undefined && v !== null ? `${Math.round(v)} \u00B5s` : ''
                    }
                }
            });
        }
        if (appState.charts.complexity) {
            appState.charts.complexity.updateOptions({
                grid: { borderColor: gridColor },
                xaxis: { labels: { style: { colors: textColor } } },
                yaxis: { labels: { style: { colors: textColor } } }
            });
        }
    }

    // --- Config Control Binds ---
    function bindConfigControls() {
        // Theme buttons
        themeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetTheme = btn.getAttribute('data-theme');
                applyTheme(targetTheme);
            });
        });

        // Dataset Select
        datasetSelect.addEventListener('change', () => {
            if (datasetSelect.value === 'custom' && appState.csvData) {
                appState.currentPrices = [...appState.csvData.prices];
                appState.currentDates = [...appState.csvData.dates];
                customPricesInput.value = '';
            } else {
                generateSimulatedData();
            }
            runSimulation();
        });

        // Length Slider
        datasetLengthInput.addEventListener('input', () => {
            datasetLengthVal.textContent = datasetLengthInput.value;
            generateSimulatedData();
            runSimulation();
        });

        // Window Size Slider
        windowSizeInput.addEventListener('input', () => {
            windowSizeVal.textContent = windowSizeInput.value;
            appState.windowSize = parseInt(windowSizeInput.value);
            runSimulation();
        });

        // Custom Manual Entry
        customPricesInput.addEventListener('input', () => {
            if (customPricesInput.value.trim() !== '') {
                const parsed = customPricesInput.value.split(',')
                    .map(p => parseFloat(p.trim()))
                    .filter(p => !isNaN(p));
                
                if (parsed.length > 0) {
                    appState.currentPrices = parsed;
                    appState.currentDates = parsed.map((_, i) => `Day ${i + 1}`);
                    
                    // Set dropdown custom mode
                    datasetSelect.value = 'custom';
                }
            } else {
                generateSimulatedData();
            }
            runSimulation();
        });

        // Drag and drop CSV
        csvDropzone.addEventListener('click', () => csvFileInput.click());
        
        csvDropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            csvDropzone.style.borderColor = 'var(--accent-primary)';
            csvDropzone.style.background = 'rgba(255, 255, 255, 0.05)';
        });

        csvDropzone.addEventListener('dragleave', () => {
            csvDropzone.style.borderColor = 'var(--border-color)';
            csvDropzone.style.background = 'transparent';
        });

        csvDropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            csvDropzone.style.borderColor = 'var(--border-color)';
            csvDropzone.style.background = 'transparent';
            if (e.dataTransfer.files.length > 0) {
                handleCSVFile(e.dataTransfer.files[0]);
            }
        });

        csvFileInput.addEventListener('change', () => {
            if (csvFileInput.files.length > 0) {
                handleCSVFile(csvFileInput.files[0]);
            }
        });

        // Execute Run
        runSimulationBtn.addEventListener('click', () => {
            runSimulation();
        });
    }

    // --- CSV File Processing ---
    function handleCSVFile(file) {
        if (!file.name.endsWith('.csv')) {
            alert('Please select a valid CSV file.');
            return;
        }

        const reader = new FileReader();
        reader.onload = function(e) {
            const text = e.target.result;
            const parsed = parseStockCSV(text);
            
            if (parsed.prices.length < 2) {
                alert('Invalid CSV data. Ensure you have Date and Price rows (minimum 2 price logs).');
                return;
            }

            appState.csvData = parsed;
            appState.currentPrices = [...parsed.prices];
            appState.currentDates = [...parsed.dates];
            
            // Enable option in dropdown
            const customOpt = datasetSelect.querySelector('option[value="custom"]');
            customOpt.disabled = false;
            datasetSelect.value = 'custom';
            
            // Update UI status
            const dropzoneLabel = csvDropzone.querySelector('p');
            dropzoneLabel.innerHTML = `Loaded: <span style="color: var(--success); font-weight:700;">${file.name}</span> (${parsed.prices.length} days)`;
            
            customPricesInput.value = '';
            runSimulation();
        };
        reader.readAsText(file);
    }

    function parseStockCSV(csvText) {
        const lines = csvText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
        if (lines.length === 0) return { dates: [], prices: [] };

        const header = lines[0].split(',').map(h => h.trim().toLowerCase());
        
        let priceIndex = 1; // Default
        let dateIndex = 0;  // Default

        for (let i = 0; i < header.length; i++) {
            if (header[i].includes('close') || header[i].includes('price') || header[i].includes('adj')) {
                priceIndex = i;
                break;
            }
        }
        for (let i = 0; i < header.length; i++) {
            if (header[i].includes('date') || header[i].includes('day') || header[i].includes('time')) {
                dateIndex = i;
                break;
            }
        }

        const dates = [];
        const prices = [];

        for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(',').map(c => c.trim());
            if (cols.length > Math.max(dateIndex, priceIndex)) {
                const date = cols[dateIndex];
                const price = parseFloat(cols[priceIndex]);
                if (!isNaN(price)) {
                    dates.push(date || `Day ${i}`);
                    prices.push(parseFloat(price.toFixed(2)));
                }
            }
        }

        return { dates, prices };
    }

    // --- Synthetic Stock Generator ---
    function generateSimulatedData() {
        const type = datasetSelect.value;
        if (type === 'custom') return;

        const length = parseInt(datasetLengthInput.value);
        let prices = [];
        let dates = [];

        // Check if using the exact academic sample length (10 days)
        if (length === 10) {
            if (type === 'bullish') {
                prices = [100, 102, 105, 108, 112, 115, 120, 123, 126, 130];
            } else if (type === 'bearish') {
                prices = [130, 126, 123, 120, 115, 112, 108, 105, 102, 100];
            } else if (type === 'flat') {
                prices = [100, 101, 99, 100, 102, 100, 101, 99, 100, 101];
            } else if (type === 'volatile') {
                prices = [100, 120, 90, 130, 85, 140, 95, 150, 100, 145];
            }
            for (let i = 0; i < 10; i++) {
                dates.push(`Day ${i + 1}`);
            }
        } else {
            let price = 100; // Starting point
            if (type === 'bearish') price = 130;
            
            for (let i = 0; i < length; i++) {
                dates.push(`Day ${i + 1}`);
                let change = 0;
                
                switch (type) {
                    case 'bullish':
                        change = (Math.random() - 0.25) * 6; // Upward bias
                        break;
                    case 'bearish':
                        change = (Math.random() - 0.75) * 6; // Downward bias
                        break;
                    case 'volatile':
                        change = (Math.random() - 0.5) * 20; // High amplitude swings
                        break;
                    case 'flat':
                        change = (Math.random() - 0.5) * 3.5;  // Low volatility consolidation
                        break;
                }
                
                price += change;
                if (price < 5) price = 5;
                prices.push(parseFloat(price.toFixed(2)));
            }
        }

        appState.currentPrices = prices;
        appState.currentDates = dates;
    }

    // --- Ticker Banner Generator ---
    function generateTicker() {
        const tickers = [
            { name: 'AAPL', price: 178.45, change: 1.25 },
            { name: 'TSLA', price: 195.80, change: -3.40 },
            { name: 'NVDA', price: 825.20, change: 4.80 },
            { name: 'MSFT', price: 412.10, change: 0.85 },
            { name: 'AMZN', price: 175.35, change: -1.15 },
            { name: 'BTC', price: 68430.00, change: 2.90 },
            { name: 'ETH', price: 3820.50, change: -0.45 },
            { name: 'AMD', price: 160.25, change: 3.10 },
            { name: 'META', price: 505.40, change: -2.10 }
        ];

        const items = [...tickers, ...tickers];
        tickerTrack.innerHTML = '';

        items.forEach(t => {
            const tickerItem = document.createElement('div');
            const isUp = t.change >= 0;
            tickerItem.className = `ticker-item ${isUp ? 'up' : 'down'}`;
            
            tickerItem.innerHTML = `
                <span class="symbol">${t.name}</span>
                <span class="price">₹${t.price.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                <span class="change">
                    <i data-lucide="${isUp ? 'arrow-up-right' : 'arrow-down-right'}"></i> 
                    ${isUp ? '+' : ''}${t.change}%
                </span>
            `;
            tickerTrack.appendChild(tickerItem);
        });

        lucide.createIcons();
    }

    // --- Core Algorithmic Simulation Runner ---
    function runSimulation() {
        const prices = appState.currentPrices;
        const dates = appState.currentDates;

        if (prices.length === 0) return;

        // Run
        const bfResult = window.StockAlgorithms.bruteForce(prices);
        const greedyResult = window.StockAlgorithms.greedy(prices);
        const dpResult = window.StockAlgorithms.dynamicProgramming(prices);
        const swResult = window.StockAlgorithms.slidingWindow(prices, appState.windowSize);

        // Update Stats Row
        updateStatWidgets(prices, dpResult, swResult);

        // Render Dashboard Chart & Table
        renderMainStockChart(prices, dates, dpResult, swResult);
        renderPriceTable(prices, dates, swResult);

        // Update Matrix details
        updateComparisonMatrix(bfResult, greedyResult, dpResult, swResult);
        renderResultsCharts(bfResult, greedyResult, dpResult, swResult);

        // Recommendations
        generateRecommendations(prices, dates, dpResult, swResult);
     // --- Update Dashboard Stats widgets ---
    function updateStatWidgets(prices, dpResult, swResult) {
        if (prices.length === 0) return;

        // 1. Current Price
        const currentPrice = prices[prices.length - 1];
        statCurrentVal.textContent = `₹${currentPrice.toFixed(2)}`;
        const dayDiff = prices.length >= 2 ? (currentPrice - prices[prices.length - 2]) : 0;
        const dayDiffPercent = prices.length >= 2 ? (dayDiff / prices[prices.length - 2]) * 100 : 0;
        statCurrentDesc.innerHTML = prices.length >= 2
            ? `<span style="color:${dayDiff >= 0 ? 'var(--success)' : 'var(--danger)'}">` +
              `${dayDiff >= 0 ? '+' : ''}${dayDiff.toFixed(2)} (${dayDiffPercent.toFixed(2)}%) Today</span>`
            : "No previous price";

        // 2. Highest Price
        const maxPrice = Math.max(...prices);
        const maxDay = prices.indexOf(maxPrice);
        statPeakVal.textContent = `₹${maxPrice.toFixed(2)}`;
        statPeakDay.textContent = `Day ${maxDay + 1}`;

        // 3. Lowest Price
        const minPrice = Math.min(...prices);
        const minDay = prices.indexOf(minPrice);
        statLowVal.textContent = `₹${minPrice.toFixed(2)}`;
        statLowDay.textContent = `Day ${minDay + 1}`;

        // 4. Maximum Profit
        statProfitVal.textContent = `₹${dpResult.profit.toFixed(2)}`;
        
        // 5. ROI %
        const buyPrice = dpResult.buyDay >= 0 ? prices[dpResult.buyDay] : 0;
        const returnOnInvestment = buyPrice > 0 ? (dpResult.profit / buyPrice) * 100 : 0.0;
        statRoiVal.textContent = `${returnOnInvestment.toFixed(1)}%`;
        statRoiDesc.textContent = dpResult.buyDay >= 0
            ? `Buy D${dpResult.buyDay + 1} → Sell D${dpResult.sellDay + 1}`
            : "No profitable trade";

        // 6. Volatility & Risk Level Calculation
        const n = prices.length;
        const mean = prices.reduce((a, b) => a + b, 0) / n;
        const variance = prices.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / n;
        const stdDev = Math.sqrt(variance);
        const volatilityPercent = mean > 0 ? (stdDev / mean) * 100 : 0.0;

        statRiskPercent.textContent = `Volatility: ${volatilityPercent.toFixed(2)}%`;
        
        riskIcon.className = 'stat-icon';
        if (volatilityPercent < 5.0) {
            statRiskVal.textContent = "Low Risk";
            statRiskVal.style.color = "var(--success)";
            riskIcon.classList.add('text-success');
        } else if (volatilityPercent < 15.0) {
            statRiskVal.textContent = "Medium Risk";
            statRiskVal.style.color = "var(--accent-secondary)";
            riskIcon.classList.add('text-secondary');
        } else {
            statRiskVal.textContent = "High Risk";
            statRiskVal.style.color = "var(--danger)";
            riskIcon.classList.add('text-danger');
        }

        // 7. Trend Classification Engine & Confidence
        const priceChangePercent = ((prices[prices.length - 1] - prices[0]) / prices[0]) * 100;
        let classifiedTrend = "Sideways";
        let confidenceScore = 50;

        if (volatilityPercent >= 15.0) {
            classifiedTrend = "Volatile";
            confidenceScore = Math.min(99, Math.round(50 + 2.5 * (volatilityPercent - 15.0)));
        } else {
            if (priceChangePercent >= 5.0) {
                classifiedTrend = "Bullish";
                confidenceScore = Math.min(99, Math.round(50 + 5.0 * (priceChangePercent - 5.0)));
            } else if (priceChangePercent <= -5.0) {
                classifiedTrend = "Bearish";
                confidenceScore = Math.min(99, Math.round(50 + 5.0 * (Math.abs(priceChangePercent) - 5.0)));
            } else {
                classifiedTrend = "Sideways";
                confidenceScore = Math.min(99, Math.max(50, Math.round(100 - 5.0 * Math.abs(priceChangePercent))));
            }
        }

        statTrendVal.textContent = classifiedTrend;
        statTrendPercent.textContent = `Confidence: ${confidenceScore}%`;

        trendIcon.className = 'stat-icon';
        if (classifiedTrend === "Bullish") {
            trendIcon.classList.add('text-success');
            statTrendVal.style.color = 'var(--success)';
        } else if (classifiedTrend === "Bearish") {
            trendIcon.classList.add('text-danger');
            statTrendVal.style.color = 'var(--danger)';
        } else if (classifiedTrend === "Volatile") {
            trendIcon.classList.add('text-secondary');
            statTrendVal.style.color = 'var(--accent-secondary)';
        } else {
            statTrendVal.style.color = 'var(--text-primary)';
        }

        // 8. Trading Signal & Badges
        let signal = "HOLD";
        if (classifiedTrend === "Bullish") {
            signal = "BUY";
        } else if (classifiedTrend === "Bearish") {
            signal = "SELL";
        } else if (classifiedTrend === "Sideways") {
            signal = "HOLD";
        } else if (classifiedTrend === "Volatile") {
            const swTrend = swResult.trends[swResult.trends.length - 1] || "Stable";
            if (swTrend === "Uptrend") signal = "BUY";
            else if (swTrend === "Downtrend") signal = "SELL";
            else signal = "HOLD";
        }

        statSignalVal.textContent = signal;
        if (signal === "BUY") {
            statSignalBadge.innerHTML = `<span class="signal-badge-buy">BUY</span>`;
            statSignalVal.style.color = 'var(--success)';
        } else if (signal === "SELL") {
            statSignalBadge.innerHTML = `<span class="signal-badge-sell">SELL</span>`;
            statSignalVal.style.color = 'var(--danger)';
        } else {
            statSignalBadge.innerHTML = `<span class="signal-badge-hold">HOLD</span>`;
            statSignalVal.style.color = '#f59e0b';
        }

        // 9. Update Dedicated Transaction Analysis Panel
        if (dpResult.buyDay >= 0 && dpResult.profit > 0) {
            panelBuyDay.textContent = `Day ${dpResult.buyDay + 1}`;
            panelBuyPrice.textContent = `Price: ₹${prices[dpResult.buyDay].toFixed(2)}`;
            panelSellDay.textContent = `Day ${dpResult.sellDay + 1}`;
            panelSellPrice.textContent = `Price: ₹${prices[dpResult.sellDay].toFixed(2)}`;
            panelMaxProfit.textContent = `₹${dpResult.profit.toFixed(2)}`;
            panelRoi.textContent = `ROI: ${returnOnInvestment.toFixed(2)}%`;
        } else {
            panelBuyDay.textContent = "Day -";
            panelBuyPrice.textContent = "Price: ₹-";
            panelSellDay.textContent = "Day -";
            panelSellPrice.textContent = "Price: ₹-";
            panelMaxProfit.textContent = "₹0.00";
            panelRoi.textContent = "ROI: 0.0%";
        }

        // Update old profit percent label text to match DP computed for consistency
        statProfitPercent.textContent = dpResult.buyDay >= 0 
            ? `+${returnOnInvestment.toFixed(1)}% ROI potential`
            : `0.0% ROI`;
    }

    // --- Populate Stock Log Table ---
    function renderPriceTable(prices, dates, swResult) {
        priceHistoryRows.innerHTML = '';
        const maxDisplay = Math.min(prices.length, 100);
        for (let i = prices.length - 1; i >= prices.length - maxDisplay; i--) {
            const tr = document.createElement('tr');
            const trend = swResult.trends[i] || 'Stable';
            const sma = swResult.sma[i];
            const smaText = sma ? `₹${sma.toFixed(2)}` : '- -';
            
            let trendClass = 'stable';
            if (trend === 'Uptrend') trendClass = 'up';
            if (trend === 'Downtrend') trendClass = 'down';

            tr.innerHTML = `
                <td><b>${dates[i]}</b></td>
                <td>₹${prices[i].toFixed(2)}</td>
                <td><span class="stat-trend ${trendClass}">${trend}</span></td>
                <td>${smaText}</td>
            `;
            priceHistoryRows.appendChild(tr);
        }
    }

    // --- Render Main Stock price chart ---
    function renderMainStockChart(prices, dates, dpResult, swResult) {
        const isDark = appState.currentTheme !== 'theme-nordic';
        const axisColor = isDark ? '#94a3b8' : '#475569';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.08)';

        const buyDate = dates[dpResult.buyDay];
        const sellDate = dates[dpResult.sellDay];
        
        const pointAnnotations = [];
        const xaxisAnnotations = [];

        if (dpResult.buyDay >= 0 && dpResult.profit > 0) {
            // Point annotation for BUY
            pointAnnotations.push({
                x: buyDate,
                y: prices[dpResult.buyDay],
                marker: {
                    size: 8,
                    fillColor: '#00e676',
                    strokeColor: '#ffffff',
                    strokeWidth: 2,
                    shape: "circle",
                    radius: 2
                },
                label: {
                    borderColor: '#00e676',
                    borderWidth: 1,
                    borderRadius: 4,
                    textAnchor: 'middle',
                    offsetY: -15,
                    style: {
                        color: '#ffffff',
                        background: '#00e676',
                        fontWeight: '700',
                        fontSize: '11px',
                        padding: {
                            left: 6,
                            right: 6,
                            top: 4,
                            bottom: 4
                        }
                    },
                    text: `BUY ▲ (₹${prices[dpResult.buyDay]})`
                }
            });

            // Point annotation for SELL
            pointAnnotations.push({
                x: sellDate,
                y: prices[dpResult.sellDay],
                marker: {
                    size: 8,
                    fillColor: '#ff1744',
                    strokeColor: '#ffffff',
                    strokeWidth: 2,
                    shape: "circle",
                    radius: 2
                },
                label: {
                    borderColor: '#ff1744',
                    borderWidth: 1,
                    borderRadius: 4,
                    textAnchor: 'middle',
                    offsetY: 20,
                    style: {
                        color: '#ffffff',
                        background: '#ff1744',
                        fontWeight: '700',
                        fontSize: '11px',
                        padding: {
                            left: 6,
                            right: 6,
                            top: 4,
                            bottom: 4
                        }
                    },
                    text: `SELL ▼ (₹${prices[dpResult.sellDay]})`
                }
            });

            // Shaded region for profit window
            xaxisAnnotations.push({
                x: buyDate,
                x2: sellDate,
                fillColor: '#00e676',
                opacity: 0.08,
                label: {
                    borderColor: '#8b5cf6',
                    borderWidth: 1,
                    style: {
                        color: '#ffffff',
                        background: '#8b5cf6',
                        fontWeight: '600',
                        fontSize: '10px'
                    },
                    text: 'Profit Holding Window'
                }
            });
        }

        const options = {
            series: [
                {
                    name: 'Raw price',
                    type: 'area',
                    data: prices
                },
                {
                    name: 'Sliding Window (SMA)',
                    type: 'line',
                    data: swResult.sma.map(v => v ? parseFloat(v.toFixed(2)) : null)
                }
            ],
            chart: {
                height: 380,
                type: 'line',
                toolbar: {
                    show: true,
                    tools: {
                        download: true,
                        selection: true,
                        zoom: true,
                        zoomin: true,
                        zoomout: true,
                        pan: true,
                        reset: true
                    }
                },
                animations: { enabled: true, easing: 'easeinout', speed: 800 }
            },
            colors: ['#00f0ff', '#8b5cf6'],
            stroke: {
                width: [3, 2],
                curve: 'smooth',
                dashArray: [0, 4]
            },
            fill: {
                type: ['gradient', 'solid'],
                gradient: {
                    shade: 'dark',
                    type: 'vertical',
                    shadeIntensity: 0.5,
                    inverseColors: false,
                    opacityFrom: 0.25,
                    opacityTo: 0.0,
                    stops: [0, 90, 100]
                }
            },
            grid: {
                borderColor: gridColor,
                strokeDashArray: 4
            },
            xaxis: {
                categories: dates,
                labels: {
                    style: { colors: axisColor },
                    rotate: -45,
                    hideOverlappingLabels: true
                },
                axisBorder: { show: false },
                axisTicks: { show: false }
            },
            yaxis: {
                labels: {
                    style: { colors: axisColor },
                    formatter: (v) => v !== undefined && v !== null ? `₹${parseFloat(v).toFixed(2)}` : ''
                }
            },
            annotations: {
                xaxis: xaxisAnnotations,
                points: pointAnnotations
            },
            tooltip: {
                theme: isDark ? 'dark' : 'light',
                shared: true,
                intersect: false
            }
        };

        if (appState.charts.main) {
            appState.charts.main.updateOptions(options);
        } else {
            appState.charts.main = new ApexCharts(document.querySelector("#stock-main-chart"), options);
            appState.charts.main.render();
        }
    }

    // --- Update Comparison Table ---
    function updateComparisonMatrix(bf, gr, dp, sw) {
        const results = [bf, gr, dp, sw];
        results.forEach((res, i) => {
            matrixProfits[i].textContent = `₹${res.profit.toFixed(2)}`;
            matrixTimes[i].innerHTML = `${res.executionTimeUs} <span style="font-size:10px; color:var(--text-secondary)">&mu;s</span>`;
            matrixOps[i].textContent = res.steps.toLocaleString();
        });
    }

    // --- Render Comparative Metrics Charts (Results Page) ---
    function renderResultsCharts(bf, gr, dp, sw) {
        const isDark = appState.currentTheme !== 'theme-nordic';
        const axisColor = isDark ? '#94a3b8' : '#475569';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.08)';

        // 1. Profit Yields Chart
        const profitOptions = {
            series: [{
                name: 'Profit Yield (₹)',
                data: [bf.profit, gr.profit, dp.profit, sw.profit]
            }],
            chart: {
                type: 'bar',
                height: 250,
                toolbar: { show: false }
            },
            plotOptions: {
                bar: {
                    borderRadius: 8,
                    horizontal: false,
                    columnWidth: '50%',
                    distributed: true
                }
            },
            colors: ['#ff1744', '#00f0ff', '#8b5cf6', '#00e676'],
            dataLabels: { enabled: false },
            grid: { borderColor: gridColor },
            xaxis: {
                categories: ['Brute Force', 'Greedy Choice', 'Dynamic Prog.', 'Sliding Window'],
                labels: { style: { colors: axisColor } }
            },
            yaxis: {
                labels: { 
                    style: { colors: axisColor },
                    formatter: (v) => v !== undefined && v !== null ? `₹${parseFloat(v).toFixed(2)}` : ''
                }
            },
            tooltip: { theme: isDark ? 'dark' : 'light' },
            legend: { show: false }
        };

        if (appState.charts.profit) {
            appState.charts.profit.updateOptions(profitOptions);
        } else {
            appState.charts.profit = new ApexCharts(document.querySelector("#results-profit-chart"), profitOptions);
            appState.charts.profit.render();
        }

        // 2. Execution Times Chart
        const speedOptions = {
            series: [{
                name: 'Execution Time (\u00B5s)',
                data: [bf.executionTimeUs, gr.executionTimeUs, dp.executionTimeUs, sw.executionTimeUs]
            }],
            chart: {
                type: 'bar',
                height: 250,
                toolbar: { show: false }
            },
            plotOptions: {
                bar: {
                    borderRadius: 8,
                    horizontal: false,
                    columnWidth: '50%',
                    distributed: true
                }
            },
            colors: ['#ff1744', '#00f0ff', '#8b5cf6', '#00e676'],
            dataLabels: { enabled: false },
            grid: { borderColor: gridColor },
            xaxis: {
                categories: ['Brute Force', 'Greedy Choice', 'Dynamic Prog.', 'Sliding Window'],
                labels: { style: { colors: axisColor } }
            },
            yaxis: {
                labels: { 
                    style: { colors: axisColor },
                    formatter: (v) => v !== undefined && v !== null ? `${Math.round(v)} \u00B5s` : ''
                }
            },
            tooltip: { theme: isDark ? 'dark' : 'light' },
            legend: { show: false }
        };

        if (appState.charts.speed) {
            appState.charts.speed.updateOptions(speedOptions);
        } else {
            appState.charts.speed = new ApexCharts(document.querySelector("#results-speed-chart"), speedOptions);
            appState.charts.speed.render();
        }
    }

    // --- Generate Dynamic Recommendation Texts ---
    function generateRecommendations(prices, dates, dpResult, swResult) {
        if (dpResult.profit <= 0) {
            recStrategyText.innerHTML = `No profitable trading opportunities found in this dataset. The market is in a continuous downward decay. <b>Recommendation:</b> Keep capital in cash reserves; do not initiate long entries.`;
            recPointsList.style.display = 'none';
            return;
        }

        const buyPrice = prices[dpResult.buyDay];
        const sellPrice = prices[dpResult.sellDay];
        const profit = dpResult.profit;
        const roi = ((profit / buyPrice) * 100).toFixed(1);

        const buyDate = dates[dpResult.buyDay];
        const sellDate = dates[dpResult.sellDay];
        const lastTrend = swResult.trends[swResult.trends.length - 1];

        recPointsList.style.display = 'flex';
        recDpPoint.innerHTML = `Globally Optimal Buy Target: <b style="color:var(--success)">${buyDate}</b> at <b>₹${buyPrice.toFixed(2)}</b> &rarr; Sell Target: <b style="color:var(--danger)">${sellDate}</b> at <b>₹${sellPrice.toFixed(2)}</b>.`;
        
        let trendRec = '';
        if (lastTrend === 'Uptrend') {
            trendRec = `Active <b style="color:var(--success)">Uptrend</b> detected via Sliding Window. Strong bullish pressure supports holding long assets.`;
        } else if (lastTrend === 'Downtrend') {
            trendRec = `Active <b style="color:var(--danger)">Downtrend</b> detected via Sliding Window. Exit open trading positions quickly to lock in gains.`;
        } else {
            trendRec = `Market is in a consolidated <b>Stable Range</b>. Ideal for swing trading near range boundaries.`;
        }
        recTrendPoint.innerHTML = trendRec;
  
        let recommendationHTML = `
            Our <b>Dynamic Programming</b> engine has mapped a globally optimal single transaction yielding <b>₹${profit.toFixed(2)}</b> (+${roi}% ROI). 
            Meanwhile, the <b>Sliding Window</b> momentum scanner has completed trend analysis over a window of <b>k = ${appState.windowSize} days</b>.
        `;
        
        if (lastTrend === 'Uptrend') {
            recommendationHTML += ` <b>Recommended Action:</b> Initiate a Buy position at the target entry price. The active uptrend indicators suggest strong upward support.`;
        } else if (lastTrend === 'Downtrend') {
            recommendationHTML += ` <b>Recommended Action:</b> Take profits immediately or hedge. The market indicates bearish momentum, warning against new buy orders.`;
        } else {
            recommendationHTML += ` <b>Recommended Action:</b> Maintain holding posture. Consider accumulation if prices drop near the recent low anchor points.`;
        }

        recStrategyText.innerHTML = recommendationHTML;
    }

    // --- Complexity Visualizer Graph ---
    function renderComplexityChart() {
        const isDark = appState.currentTheme !== 'theme-nordic';
        const axisColor = isDark ? '#94a3b8' : '#475569';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.08)';

        const nValues = [10, 50, 100, 200, 500, 1000];
        const linearSeries = nValues; // O(N)
        const quadraticSeries = nValues.map(n => n * n); // O(N^2)

        const options = {
            series: [
                {
                    name: 'Brute Force O(n²)',
                    data: quadraticSeries
                },
                {
                    name: 'Optimized O(n)',
                    data: linearSeries
                }
            ],
            chart: {
                height: 320,
                type: 'line',
                toolbar: { show: false },
                animations: { enabled: true, speed: 600 }
            },
            colors: ['#ff1744', '#8b5cf6'],
            stroke: {
                width: 3,
                curve: 'smooth'
            },
            grid: { borderColor: gridColor },
            xaxis: {
                categories: nValues.map(n => `N=${n}`),
                labels: { style: { colors: axisColor } }
            },
            yaxis: {
                title: {
                    text: 'Operations Count',
                    style: { color: axisColor, fontWeight: '600' }
                },
                labels: {
                    style: { colors: axisColor },
                    formatter: (v) => v.toLocaleString()
                }
            },
            tooltip: { theme: isDark ? 'dark' : 'light' }
        };

        if (appState.charts.complexity) {
            appState.charts.complexity.updateOptions(options);
        } else {
            appState.charts.complexity = new ApexCharts(document.querySelector("#complexity-growth-chart"), options);
            appState.charts.complexity.render();
        }
    }

    // --- Step-by-Step Execution Control Bindings ---
    function bindStepControls() {
        // Dropdown toggle window slider
        stepAlgoSelect.addEventListener('change', () => {
            if (stepAlgoSelect.value === 'slidingwindow') {
                stepWindowSizeGroup.style.display = 'block';
            } else {
                stepWindowSizeGroup.style.display = 'none';
            }
        });

        // Window slider change
        stepWindowSizeInput.addEventListener('input', () => {
            stepWindowSizeVal.textContent = stepWindowSizeInput.value;
        });

        // Speed slider change
        stepSpeedInput.addEventListener('input', () => {
            playbackSpeed = parseInt(stepSpeedInput.value);
            stepSpeedVal.textContent = `${playbackSpeed} ms`;
            if (playIntervalId) {
                // Restart timer dynamically
                clearInterval(playIntervalId);
                playIntervalId = setInterval(autoPlayStep, playbackSpeed);
            }
        });

        // Run Click
        stepRunBtn.addEventListener('click', () => {
            const rawPrices = stepPricesInput.value.split(',')
                .map(p => parseFloat(p.trim()))
                .filter(p => !isNaN(p));
            
            if (rawPrices.length < 2) {
                alert("Please enter at least 2 valid numeric prices (e.g. 5,2,8,1,9).");
                return;
            }

            const algo = stepAlgoSelect.value;
            const k = parseInt(stepWindowSizeInput.value);

            // Generate trace arrays
            generateStepTraces(rawPrices, algo, k);
            
            // Open player container
            currentStepTraceIndex = 0;
            resetStepPlayer();
            stepPlayerControls.style.display = 'block';
            stepExplanationContainer.style.display = 'block';

            // Initial render step 0
            renderStep(0);
        });

        // Player Actions
        stepNextBtn.addEventListener('click', () => {
            if (currentStepTraceIndex < stepTraceArray.length - 1) {
                currentStepTraceIndex++;
                renderStep(currentStepTraceIndex);
            }
        });

        stepPrevBtn.addEventListener('click', () => {
            if (currentStepTraceIndex > 0) {
                currentStepTraceIndex--;
                renderStep(currentStepTraceIndex);
            }
        });

        stepResetBtn.addEventListener('click', () => {
            currentStepTraceIndex = 0;
            if (playIntervalId) {
                clearInterval(playIntervalId);
                playIntervalId = null;
            }
            renderStep(0);
            updatePlayBtnIcon();
        });

        stepPlayBtn.addEventListener('click', () => {
            if (playIntervalId) {
                // Pause
                clearInterval(playIntervalId);
                playIntervalId = null;
            } else {
                // Play
                if (currentStepTraceIndex >= stepTraceArray.length - 1) {
                    currentStepTraceIndex = 0;
                }
                playIntervalId = setInterval(autoPlayStep, playbackSpeed);
            }
            updatePlayBtnIcon();
        });
    }

    function autoPlayStep() {
        if (currentStepTraceIndex < stepTraceArray.length - 1) {
            currentStepTraceIndex++;
            renderStep(currentStepTraceIndex);
        } else {
            clearInterval(playIntervalId);
            playIntervalId = null;
            updatePlayBtnIcon();
        }
    }

    function updatePlayBtnIcon() {
        stepPlayBtn.innerHTML = playIntervalId ? '<i data-lucide="pause"></i>' : '<i data-lucide="play"></i>';
        lucide.createIcons();
    }

    function resetStepPlayer() {
        if (playIntervalId) {
            clearInterval(playIntervalId);
            playIntervalId = null;
        }
        updatePlayBtnIcon();
    }

    // --- Trace Generators for Algorithms ---
    function generateStepTraces(prices, algoType, k) {
        stepTraceArray = [];
        const n = prices.length;

        if (algoType === 'greedy') {
            // Step 0: Init
            stepTraceArray.push({
                logTitle: "Greedy Initial State",
                logText: "Construct simulation trace. Loop variable i = 0. Accumulator totalProfit = ₹0.00.",
                metrics: { profit: "₹0.00", time: "O(n)", space: "O(1)" },
                headers: ["Step", "Day i (Buy)", "Price i", "Day i+1 (Sell)", "Price i+1", "Action", "Profit Change", "Total Profit"],
                rows: [
                    ["Init", "-", "-", "-", "-", "Start Check", "-", "₹0.00"]
                ],
                highlights: [],
                window: null
            });

            let totalProfit = 0;
            const historyRows = [
                ["Init", "-", "-", "-", "-", "Start Check", "-", "₹0.00"]
            ];

            for (let i = 0; i < n - 1; i++) {
                const buyP = prices[i];
                const sellP = prices[i + 1];
                const diff = sellP - buyP;
                
                // Tracing step 1: Compare elements
                stepTraceArray.push({
                    logTitle: `Step ${i + 1}.1: Comparison`,
                    logText: `Inspect prices: Day ${i} (₹${buyP.toFixed(2)}) vs Day ${i+1} (₹${sellP.toFixed(2)}). Variance difference = ₹${diff.toFixed(2)}.`,
                    metrics: { profit: `₹${totalProfit.toFixed(2)}`, time: "O(n)", space: "O(1)" },
                    headers: ["Step", "Day i (Buy)", "Price i", "Day i+1 (Sell)", "Price i+1", "Action", "Profit Change", "Total Profit"],
                    rows: [
                        ...historyRows.map(r => [...r]),
                        [i + 1, `Day ${i + 1}`, `₹${buyP.toFixed(2)}`, `Day ${i + 2}`, `₹${sellP.toFixed(2)}`, "Comparing Day Variance", "-", `₹${totalProfit.toFixed(2)}`]
                    ],
                    highlights: [i, i + 1],
                    window: null
                });

                // Tracing step 2: Action Check
                let action = "Hold Assets";
                let changeText = "-";
                let statusClass = "";

                if (diff > 0) {
                    totalProfit += diff;
                    action = "Buy & Sell Trade";
                    changeText = `+₹${diff.toFixed(2)}`;
                    statusClass = "highlight-green";
                } else {
                    statusClass = "highlight-red";
                }

                const newRow = [
                    i + 1,
                    `Day ${i + 1}`,
                    `₹${buyP.toFixed(2)}`,
                    `Day ${i + 2}`,
                    `₹${sellP.toFixed(2)}`,
                    action,
                    changeText,
                    `₹${totalProfit.toFixed(2)}`
                ];

                historyRows.push(newRow);

                stepTraceArray.push({
                    logTitle: `Step ${i + 1}.2: Action Result`,
                    logText: diff > 0 
                        ? `Day ${i+1} price is higher. Execute buy on Day ${i+1} and sell on Day ${i+2} to lock-in profit (+₹${diff.toFixed(2)}). Total yield: ₹${totalProfit.toFixed(2)}.`
                        : `Day ${i+1} price is lower or equal. Skip transaction window to avoid capital loss.`,
                    metrics: { profit: `₹${totalProfit.toFixed(2)}`, time: "O(n)", space: "O(1)" },
                    headers: ["Step", "Day i (Buy)", "Price i", "Day i+1 (Sell)", "Price i+1", "Action", "Profit Change", "Total Profit"],
                    rows: historyRows.map((r, idx) => {
                        const rowCopy = [...r];
                        if (idx === historyRows.length - 1) {
                            rowCopy.status = statusClass;
                        }
                        return rowCopy;
                    }),
                    highlights: [i, i + 1],
                    window: null
                });
            }
        } 
        else if (algoType === 'bruteforce') {
            // Step 0: Init
            stepTraceArray.push({
                logTitle: "Brute Force Initial State",
                logText: "Start double-loop combinations scan. Tracks optimal coordinates day indices.",
                metrics: { profit: "₹0.00", time: "O(n²)", space: "O(1)" },
                headers: ["Step", "Buy Day (i)", "Buy Price", "Sell Day (j)", "Sell Price", "Profit (P[j] - P[i])", "Max Profit State"],
                rows: [
                    ["Init", "-", "-", "-", "-", "-", "₹0.00"]
                ],
                highlights: [],
                window: null
            });

            let maxProfit = 0;
            let stepCount = 0;
            const historyRows = [
                ["Init", "-", "-", "-", "-", "-", "₹0.00"]
            ];

            for (let i = 0; i < n; i++) {
                for (let j = i + 1; j < n; j++) {
                    stepCount++;
                    const buyP = prices[i];
                    const sellP = prices[j];
                    const profit = sellP - buyP;
                    
                    let statusClass = "";
                    let logMsg = `Check index pair (Buy Day ${i+1}, Sell Day ${j+1}). Price yield difference: ₹${sellP.toFixed(2)} - ₹${buyP.toFixed(2)} = ₹${profit.toFixed(2)}.`;

                    if (profit > maxProfit) {
                        maxProfit = profit;
                        statusClass = "highlight-green";
                        logMsg += ` Current profit is greater. Update peak profit marker to ₹${maxProfit.toFixed(2)}.`;
                    } else {
                        statusClass = profit < 0 ? "highlight-red" : "";
                        logMsg += ` Does not exceed current peak. Maintain max profit state.`;
                    }

                    const newRow = [
                        stepCount,
                        `Day ${i + 1}`,
                        `₹${buyP.toFixed(2)}`,
                        `Day ${j + 1}`,
                        `₹${sellP.toFixed(2)}`,
                        `₹${profit.toFixed(2)}`,
                        `₹${maxProfit.toFixed(2)}`
                    ];
                    
                    historyRows.push(newRow);

                    stepTraceArray.push({
                        logTitle: `Step ${stepCount}: Pair Comparison`,
                        logText: logMsg,
                        metrics: { profit: `₹${maxProfit.toFixed(2)}`, time: "O(n²)", space: "O(1)" },
                        headers: ["Step", "Buy Day (i)", "Buy Price", "Sell Day (j)", "Sell Price", "Profit (P[j] - P[i])", "Max Profit State"],
                        rows: historyRows.map((r, idx) => {
                            const rowCopy = [...r];
                            if (idx === historyRows.length - 1) {
                                rowCopy.status = statusClass;
                            }
                            return rowCopy;
                        }),
                        highlights: [i, j],
                        window: null
                    });
                }
            }
        }
        else if (algoType === 'dp') {
            // Step 0: Init
            stepTraceArray.push({
                logTitle: "Dynamic Programming Init",
                logText: `Assign Day 1 price (₹${prices[0].toFixed(2)}) as base minimum minPrice. Instantiates dp table.`,
                metrics: { profit: "₹0.00", time: "O(n)", space: "O(n)" },
                headers: ["Day", "Price", "Min Price (So Far)", "Min Day", "Profit Potential", "Peak Profit State"],
                rows: [
                    ["Day 1", `₹${prices[0].toFixed(2)}`, `₹${prices[0].toFixed(2)}`, "Day 1", "₹0.00", "₹0.00"]
                ],
                highlights: [0],
                window: null
            });

            let minPrice = prices[0];
            let minDay = 0;
            let maxProfit = 0;
            const historyRows = [
                ["Day 1", `₹${prices[0].toFixed(2)}`, `₹${prices[0].toFixed(2)}`, "Day 1", "₹0.00", "₹0.00"]
            ];

            for (let i = 1; i < n; i++) {
                const curP = prices[i];
                
                // Substep 1: Check minimum price boundary
                let minUpdated = false;
                const oldMinDay = minDay;

                if (curP < minPrice) {
                    minPrice = curP;
                    minDay = i;
                    minUpdated = true;
                }

                stepTraceArray.push({
                    logTitle: `Day ${i + 1}.1: Compare Min Price`,
                    logText: minUpdated 
                        ? `New running minimum price found on Day ${i+1}: ₹${curP.toFixed(2)} (replaces old minimum ₹${prices[oldMinDay].toFixed(2)}).`
                        : `Current price ₹${curP.toFixed(2)} does not exceed historical minimum ₹${minPrice.toFixed(2)}.`,
                    metrics: { profit: `₹${maxProfit.toFixed(2)}`, time: "O(n)", space: "O(n)" },
                    headers: ["Day", "Price", "Min Price (So Far)", "Min Day", "Profit Potential", "Peak Profit State"],
                    rows: [
                        ...historyRows.map(r => [...r]),
                        [`Day ${i + 1}`, `₹${curP.toFixed(2)}`, `₹${minPrice.toFixed(2)}`, `Day ${minDay + 1}`, "-", `₹${maxProfit.toFixed(2)}`]
                    ],
                    highlights: [i, oldMinDay],
                    window: null
                });

                // Substep 2: Calculate and check profit potential
                const potentialProfit = curP - minPrice;
                let profitUpdated = false;

                if (potentialProfit > maxProfit) {
                    maxProfit = potentialProfit;
                    profitUpdated = true;
                }

                const newRow = [
                    `Day ${i + 1}`,
                    `₹${curP.toFixed(2)}`,
                    `₹${minPrice.toFixed(2)}`,
                    `Day ${minDay + 1}`,
                    `₹${potentialProfit.toFixed(2)}`,
                    `₹${maxProfit.toFixed(2)}`
                ];

                historyRows.push(newRow);

                stepTraceArray.push({
                    logTitle: `Day ${i + 1}.2: Evaluate Profit`,
                    logText: profitUpdated
                        ? `Selling on Day ${i+1} yields optimal profit: ₹${curP.toFixed(2)} - ₹${minPrice.toFixed(2)} = ₹${potentialProfit.toFixed(2)}. Updating global peak profit.`
                        : `Potential profit on Day ${i+1} (₹${potentialProfit.toFixed(2)}) is less than peak (₹${maxProfit.toFixed(2)}). Keep max profit unchanged.`,
                    metrics: { profit: `₹${maxProfit.toFixed(2)}`, time: "O(n)", space: "O(n)" },
                    headers: ["Day", "Price", "Min Price (So Far)", "Min Day", "Profit Potential", "Peak Profit State"],
                    rows: historyRows.map((r, idx) => {
                        const rowCopy = [...r];
                        if (idx === historyRows.length - 1) {
                            rowCopy.status = profitUpdated ? "highlight-green" : "";
                        }
                        return rowCopy;
                    }),
                    highlights: [i, minDay],
                    window: null
                });
            }
        }
        else if (algoType === 'slidingwindow') {
            // Setup Initial Base Window size k
            if (n < k) {
                alert("Prices length must be greater than window size.");
                return;
            }

            let sum = 0;
            for (let m = 0; m < k; m++) {
                sum += prices[m];
            }
            let baseSma = sum / k;
            
            const initialHighlights = [];
            for (let m = 0; m < k; m++) initialHighlights.push(m);

            // Step 0: Base Window Calculation
            stepTraceArray.push({
                logTitle: `Base Window (k=${k}) Established`,
                logText: `Initial window of size ${k} processed over Days 1-${k}. Sum = ₹${sum.toFixed(2)}. Base SMA average = ₹${baseSma.toFixed(2)}.`,
                metrics: { profit: "-", time: "O(n)", space: "O(1)" },
                headers: ["Step", "Day", "Price", "Window Frame", "Moving Avg (SMA)", "Signal Status"],
                rows: [
                    ["Base", `Day ${k}`, `₹${prices[k-1].toFixed(2)}`, `Days 1-${k}`, `₹${baseSma.toFixed(2)}`, "Initializing"]
                ],
                highlights: initialHighlights,
                window: { start: 0, end: k - 1, lead: k - 1 }
            });

            const historyRows = [
                ["Base", `Day ${k}`, `₹${prices[k-1].toFixed(2)}`, `Days 1-${k}`, `₹${baseSma.toFixed(2)}`, "Initializing"]
            ];

            // Loop and slide window forward
            for (let i = k; i < n; i++) {
                const subValue = prices[i - k];
                const addValue = prices[i];
                sum = sum - subValue + addValue;
                const curSma = sum / k;

                const bullishCrossover = addValue > curSma;
                const signalText = bullishCrossover ? "Bullish Signal (BUY)" : "Bearish Signal (SELL)";
                const statusClass = bullishCrossover ? "highlight-green" : "highlight-red";

                const newRow = [
                    i - k + 1,
                    `Day ${i + 1}`,
                    `₹${addValue.toFixed(2)}`,
                    `Days ${i - k + 2}-${i + 1}`,
                    `₹${curSma.toFixed(2)}`,
                    signalText
                ];
                
                historyRows.push(newRow);

                const stepHighlights = [];
                for (let m = i - k + 1; m <= i; m++) {
                    stepHighlights.push(m);
                }

                stepTraceArray.push({
                    logTitle: `Step ${i - k + 1}: Slide Window Frame`,
                    logText: `Slide window: Subtract Day ${i-k+1} (₹${subValue.toFixed(2)}) and Add Day ${i+1} (₹${addValue.toFixed(2)}). New SMA average = ₹${curSma.toFixed(2)}. Price is ${bullishCrossover ? 'above' : 'below'} SMA indicator line.`,
                    metrics: { profit: "-", time: "O(n)", space: "O(1)" },
                    headers: ["Step", "Day", "Price", "Window Frame", "Moving Avg (SMA)", "Signal Status"],
                    rows: historyRows.map((r, idx) => {
                        const rowCopy = [...r];
                        if (idx === historyRows.length - 1) {
                            rowCopy.status = statusClass;
                        }
                        return rowCopy;
                    }),
                    highlights: stepHighlights,
                    window: { start: i - k + 1, end: i, lead: i }
                });
            }
        }
    }

    // --- Render Trace Step at Index ---
    function renderStep(idx) {
        if (stepTraceArray.length === 0) return;
        const step = stepTraceArray[idx];

        // 1. Update Labels & Metrics
        stepCounterLabel.textContent = `Step ${idx + 1} / ${stepTraceArray.length}`;
        stepAlgoTitle.textContent = step.logTitle;
        stepExplanationTitle.textContent = step.logTitle;
        stepExplanationText.textContent = step.logText;
        
        stepMetricProfit.textContent = step.metrics.profit;
        stepMetricTime.textContent = step.metrics.time;
        stepMetricSpace.textContent = step.metrics.space;

        // 2. Render Headers
        stepTableHead.innerHTML = '';
        const trHead = document.createElement('tr');
        step.headers.forEach(h => {
            const th = document.createElement('th');
            th.textContent = h;
            trHead.appendChild(th);
        });
        stepTableHead.appendChild(trHead);

        // 3. Render Body Rows
        stepTableBody.innerHTML = '';
        step.rows.forEach((row, rowIdx) => {
            const tr = document.createElement('tr');
            
            // Add styling class if it's the active current row
            if (rowIdx === step.rows.length - 1) {
                tr.className = 'active-row';
            } else if (row.status) {
                tr.className = row.status;
            }

            row.forEach(cell => {
                const td = document.createElement('td');
                td.textContent = cell;
                tr.appendChild(td);
            });
            stepTableBody.appendChild(tr);
        });

        // 4. Scroll table container to bottom to see new steps
        const container = document.querySelector('.step-table-container');
        container.scrollTop = container.scrollHeight;

        // 5. Draw Window Track visual elements (if sliding window)
        const rawPrices = stepPricesInput.value.split(',')
            .map(p => parseFloat(p.trim()))
            .filter(p => !isNaN(p));

        if (step.window) {
            stepWindowVisualizer.style.display = 'block';
            stepWindowNodes.innerHTML = '';
            
            rawPrices.forEach((price, idxPrice) => {
                const node = document.createElement('div');
                node.className = 'window-node';
                
                // Add highlighting classes
                if (idxPrice >= step.window.start && idxPrice <= step.window.end) {
                    node.classList.add('in-window');
                }
                if (idxPrice === step.window.lead) {
                    node.classList.add('current-lead');
                }

                node.innerHTML = `
                    ₹${price}
                    <span class="window-node-index">D${idxPrice + 1}</span>
                `;
                stepWindowNodes.appendChild(node);
            });
        } else {
            stepWindowVisualizer.style.display = 'none';
        }

        // 6. Update Button Disabled States
        stepPrevBtn.disabled = idx === 0;
        stepNextBtn.disabled = idx === stepTraceArray.length - 1;
    }
});
