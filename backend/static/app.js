document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const btnDashboard = document.getElementById('btn-dashboard');
    const btnChat = document.getElementById('btn-chat');
    const btnReset = document.getElementById('btn-reset');
    const viewDashboard = document.getElementById('view-dashboard');
    const viewChat = document.getElementById('view-chat');
    const pageTitle = document.getElementById('page-title');
    const fileInput = document.getElementById('file-upload');
    const uploadStatus = document.getElementById('upload-status');
    const statusIndicator = document.querySelector('.status-indicator');
    const chatInput = document.querySelector('#chat-input');
    const sendBtn = document.getElementById('send-btn');
    const chatHistory = document.getElementById('chat-history');
    const loaderOverlay = document.getElementById('loader-overlay');

    // Theme Elements
    const themeToggle = document.getElementById('theme-toggle');
    const themeIcon = document.getElementById('theme-icon');
    const themeText = document.getElementById('theme-text');
    const htmlElement = document.documentElement;

    // --- State ---
    let filesReady = false;
    let pollingInterval = null;

    // --- Theme Logic ---
    function setTheme(theme) {
        if (theme === 'dark') {
            htmlElement.classList.add('dark');
            if (themeIcon) themeIcon.className = 'fa-solid fa-sun';
            if (themeText) themeText.innerText = 'Light Mode';
        } else {
            htmlElement.classList.remove('dark');
            if (themeIcon) themeIcon.className = 'fa-solid fa-moon';
            if (themeText) themeText.innerText = 'Dark Mode';
        }
        localStorage.setItem('theme', theme);
    }

    // Initialize Theme
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const isDark = htmlElement.classList.contains('dark');
            setTheme(isDark ? 'light' : 'dark');
        });
    }

    // --- Charts ---
    let budgetChartInstance = null;
    let complianceChartInstance = null;

    function initCharts() {
        const budgetCtx = document.getElementById('budgetChart');
        const complianceCtx = document.getElementById('complianceChart');

        if (budgetCtx) {
            Chart.defaults.color = htmlElement.classList.contains('dark') ? '#94a3b8' : '#64748b';
            Chart.defaults.font.family = '"Plus Jakarta Sans", sans-serif';

            budgetChartInstance = new Chart(budgetCtx, {
                type: 'doughnut',
                data: {
                    labels: ['Materials', 'Labor', 'Equipment', 'Overhead'],
                    datasets: [{
                        data: [40, 30, 20, 10], // Placeholder
                        backgroundColor: ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b'],
                        borderWidth: 0,
                        hoverOffset: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'right' }
                    }
                }
            });
        }

        if (complianceCtx) {
            complianceChartInstance = new Chart(complianceCtx, {
                type: 'bar',
                data: {
                    labels: ['Technical', 'Legal', 'Financial', 'Safety'],
                    datasets: [{
                        label: 'Compliance Score',
                        data: [75, 90, 60, 85], // Placeholder
                        backgroundColor: '#3b82f6',
                        borderRadius: 8,
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: { beginAtZero: true, max: 100 }
                    }
                }
            });
        }
    }

    // Call initCharts when view switches to dashboard or on load
    if (!viewDashboard.classList.contains('hidden')) {
        setTimeout(initCharts, 100);
    }

    // --- Navigation ---
    function switchView(viewName) {
        if (viewName === 'dashboard') {
            viewDashboard.classList.remove('hidden');
            viewChat.classList.add('hidden');
            pageTitle.innerText = 'Analysis Dashboard';

            // Update active states
            btnDashboard.className = 'w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group bg-blue-50/80 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400 font-semibold shadow-sm';
            btnChat.className = 'w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-gray-600 dark:text-gray-400 hover:bg-white dark:hover:bg-gray-800 hover:shadow-md transition-all duration-200 group';

            if (filesReady) fetchDashboardData();
            if (!budgetChartInstance) setTimeout(initCharts, 100);

        } else {
            viewDashboard.classList.add('hidden');
            viewChat.classList.remove('hidden');
            pageTitle.innerText = 'Chat with Documents';

            // Update active states
            btnChat.className = 'w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group bg-blue-50/80 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400 font-semibold shadow-sm';
            btnDashboard.className = 'w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-gray-600 dark:text-gray-400 hover:bg-white dark:hover:bg-gray-800 hover:shadow-md transition-all duration-200 group';

            scrollToBottom();
        }
    }

    btnDashboard.addEventListener('click', () => switchView('dashboard'));
    btnChat.addEventListener('click', () => switchView('chat'));

    // --- Utils ---
    function showLoader(show, text = "Processing...") {
        const loaderText = document.getElementById('loader-text');
        if (loaderText) loaderText.innerText = text;
        if (show) loaderOverlay.classList.remove('hidden');
        else loaderOverlay.classList.add('hidden');
    }

    function scrollToBottom() {
        if (chatHistory) chatHistory.scrollTop = chatHistory.scrollHeight;
    }

    // --- Status Polling ---
    async function checkStatus() {
        try {
            const response = await fetch('/api/v1/check/status');
            const data = await response.json();

            if (data.status === true) {
                filesReady = true;
                if (statusIndicator) {
                    statusIndicator.classList.remove('bg-yellow-500');
                    statusIndicator.classList.add('bg-green-500');
                }
            } else {
                filesReady = false;
                if (statusIndicator) {
                    statusIndicator.classList.remove('bg-green-500');
                    statusIndicator.classList.add('bg-yellow-500');
                }
            }
        } catch (e) {
            console.error("Status check failed", e);
        }
    }

    function startPollingStatus() {
        checkStatus();
        if (pollingInterval) clearInterval(pollingInterval);
        pollingInterval = setInterval(checkStatus, 5000);
    }

    startPollingStatus();

    // --- File Upload ---
    fileInput.addEventListener('change', async (e) => {
        if (e.target.files.length === 0) return;

        const formData = new FormData();
        for (const file of e.target.files) {
            formData.append('files', file);
        }

        showLoader(true, "Uploading and processing files...");
        try {
            const response = await fetch('/api/v1/files/upload-pdfs', {
                method: 'POST',
                body: formData
            });

            if (response.ok) {
                uploadStatus.innerText = "Processing in background...";
                uploadStatus.className = "mt-2 text-xs text-center text-green-500 font-medium";
            } else {
                const errData = await response.json();
                throw new Error(errData.detail || 'Upload Error');
            }
        } catch (error) {
            console.error(error);
            uploadStatus.innerText = "Error uploading files.";
            uploadStatus.className = "mt-2 text-xs text-center text-red-500 font-medium";
        } finally {
            showLoader(false);
            fileInput.value = '';
        }
    });

    // --- Dashboard Data ---
    async function fetchDashboardData() {
        if (!filesReady) return;

        try {
            const response = await fetch('/api/v1/llm/dashboard');
            if (response.ok) {
                const data = await response.json();
                renderDashboard(data);
                updateCharts(data);
            }
        } catch (e) {
            console.error("Dashboard fetch failed", e);
        }
    }

    function renderDashboard(data) {
        // Safe get utility
        const get = (p, o) => p.reduce((xs, x) => (xs && xs[x]) ? xs[x] : null, o);

        // KPI
        const pres = get(['analisis_pliego', 'condiciones_economicas', 'presupuesto'], data);
        document.getElementById('stat-presupuesto').innerHTML = pres ? `${pres.amount} <span class="text-sm text-gray-400 font-normal">${pres.currency_code}</span>` : 'N/A';

        const plazos = get(['analisis_pliego', 'condiciones_legales', 'plazos'], data) || [];
        const dur = plazos[0]?.normalized?.duration_days;
        document.getElementById('stat-plazo').innerText = dur ? `${dur} Days` : 'N/A';

        const ant = get(['analisis_pliego', 'condiciones_economicas', 'anticipo'], data);
        document.getElementById('stat-anticipo').innerText = ant ? `${ant.percentage}%` : 'N/A';

        // Tech
        const reqs = (get(['analisis_pliego', 'requisitos_tecnicos'], data) || [])[0] || {};

        const matDiv = document.getElementById('list-materiales');
        matDiv.innerHTML = (reqs.materiales && reqs.materiales.length)
            ? `<ul class="space-y-2">${reqs.materiales.map(m => `<li class="flex items-start"><span class="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1.5 mr-2 flex-shrink-0"></span><span>${m}</span></li>`).join('')}</ul>`
            : '<span class="text-gray-400 italic">No data</span>';

        const procDiv = document.getElementById('list-procesos');
        procDiv.innerHTML = (reqs.procesos && reqs.procesos.length)
            ? `<ul class="space-y-2">${reqs.procesos.map(p => `<li class="flex items-start"><span class="w-1.5 h-1.5 rounded-full bg-purple-400 mt-1.5 mr-2 flex-shrink-0"></span><span>${p}</span></li>`).join('')}</ul>`
            : '<span class="text-gray-400 italic">No data</span>';

        // Alerts
        const alerts = get(['analisis_pliego', 'alertas_riesgos'], data) || [];
        const alertsContainer = document.getElementById('alerts-container');
        if (alerts && alerts.length > 0) {
            alertsContainer.innerHTML = alerts.map(a => `
                <div class="flex items-start p-3 bg-orange-50 dark:bg-orange-900/10 rounded-xl border border-orange-100 dark:border-orange-900/30">
                    <div class="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-full mr-3 text-orange-600">
                             <i class="fa-solid fa-triangle-exclamation text-xs"></i>
                    </div>
                    <div>
                        <p class="text-sm text-gray-800 dark:text-gray-200 font-medium">${a.descripcion || 'Risk detected'}</p>
                        <p class="text-xs text-gray-500 mt-1">Severity: ${a.nivel_riesgo || 'Medium'}</p>
                    </div>
                </div>
             `).join('');
        } else {
            alertsContainer.innerHTML = `
                <div class="flex items-center p-3 bg-green-50 dark:bg-green-900/10 rounded-xl border border-green-100 dark:border-green-900/30">
                        <div class="p-2 bg-green-100 dark:bg-green-900/30 rounded-full mr-3 text-green-600">
                             <i class="fa-solid fa-check text-xs"></i>
                        </div>
                        <p class="text-sm text-green-800 dark:text-green-300 font-medium">No critical risks detected.</p>
                </div>
             `;
        }

        // Missing
        const missing = get(['analisis_pliego', 'clausulas_faltantes'], data) || [];
        const missingTable = document.getElementById('table-faltantes');
        if (missing && missing.length > 0) {
            missingTable.innerHTML = missing.map(m => `
                <tr class="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                    <td class="px-6 py-4 text-gray-800 dark:text-gray-200 font-medium">${m.clausula || 'Unknown'}</td>
                    <td class="px-6 py-4">
                        <span class="px-2 py-1 rounded-full bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400 text-xs font-semibold">Missing</span>
                    </td>
                </tr>
             `).join('');
        } else {
            missingTable.innerHTML = `
                <tr class="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                    <td class="px-6 py-4 text-gray-500 dark:text-gray-400" colspan="2">No missing clauses detected.</td>
                </tr>
              `;
        }
    }

    function updateCharts(data) {
        const get = (p, o) => p.reduce((xs, x) => (xs && xs[x]) ? xs[x] : null, o);

        // Update Budget Chart
        if (budgetChartInstance) {
            const budgetBreakdown = get(['analisis_pliego', 'condiciones_economicas', 'desglose_presupuesto'], data);
            if (budgetBreakdown && Object.keys(budgetBreakdown).length > 0) {
                budgetChartInstance.data.labels = Object.keys(budgetBreakdown);
                budgetChartInstance.data.datasets[0].data = Object.values(budgetBreakdown);
                budgetChartInstance.update();
            }
        }

        // Update Compliance Chart
        if (complianceChartInstance) {
            const complianceScores = get(['analisis_pliego', 'cumplimiento_normativo'], data);
            if (complianceScores && Object.keys(complianceScores).length > 0) {
                complianceChartInstance.data.labels = Object.keys(complianceScores);
                complianceChartInstance.data.datasets[0].data = Object.values(complianceScores);
                complianceChartInstance.update();
            }
        }
    }

    // --- Chat ---
    async function sendMessage() {
        const text = chatInput.value.trim();
        if (!text) return;

        // Add User Message
        const userDiv = document.createElement('div');
        userDiv.className = "flex w-full justify-end mb-4 animate-fade-in";
        userDiv.innerHTML = `<div class="message-user bg-blue-600 text-white p-4 max-w-[80%] shadow-md"><p class="text-sm">${text}</p></div>`;
        chatHistory.appendChild(userDiv);

        chatInput.value = '';
        scrollToBottom();

        // Fetch Response
        try {
            // Typing Indicator
            const typingDiv = document.createElement('div');
            typingDiv.id = 'typing-indicator';
            typingDiv.className = 'flex w-full justify-start mb-4 animate-fade-in';
            typingDiv.innerHTML = `
                <div class="message-bot bg-white dark:bg-card border border-gray-100 dark:border-gray-700 p-4 shadow-md">
                    <div class="loader-dots relative w-12 h-3">
                        <div class="absolute top-0 w-2 h-2 rounded-full bg-gray-400"></div>
                        <div class="absolute top-0 w-2 h-2 rounded-full bg-gray-400"></div>
                        <div class="absolute top-0 w-2 h-2 rounded-full bg-gray-400"></div>
                        <div class="absolute top-0 w-2 h-2 rounded-full bg-gray-400"></div>
                    </div>
                </div>`;
            chatHistory.appendChild(typingDiv);
            scrollToBottom();

            const response = await fetch('/api/v1/llm/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text })
            });
            const data = await response.json();

            // Remove Typing Indicator
            document.getElementById('typing-indicator').remove();

            // Add Assistant Message
            const botDiv = document.createElement('div');
            botDiv.className = "flex w-full justify-start mb-4 animate-fade-in";
            botDiv.innerHTML = `<div class="message-bot bg-white dark:bg-card text-gray-800 dark:text-gray-200 p-4 max-w-[80%] border border-gray-100 dark:border-gray-700 shadow-md prose prose-sm dark:prose-invert">${marked.parse(data.response)}</div>`;
            chatHistory.appendChild(botDiv);

        } catch (e) {
            console.error(e);
            if (document.getElementById('typing-indicator')) document.getElementById('typing-indicator').remove();
        } finally {
            scrollToBottom();
        }
    }

    if (sendBtn) {
        sendBtn.addEventListener('click', sendMessage);
    }

    if (chatInput) {
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendMessage();
        });
    }

    if (btnReset) {
        btnReset.addEventListener('click', async () => {
            if (confirm('Clear chat history?')) {
                await fetch('/api/v1/llm/chat/reset', { method: 'POST' });
                chatHistory.innerHTML = `
                <div class="flex flex-col items-center justify-center h-full text-gray-400 dark:text-gray-600">
                    <div class="w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6 shadow-inner">
                        <i class="fa-solid fa-robot text-4xl text-blue-500/50"></i>
                    </div>
                    <h3 class="text-xl font-semibold mb-2">AI Agent Ready</h3>
                    <p class="text-sm">Ask anything about the tender documents.</p>
                </div>
                `;
            }
        });
    }
    // --- Chat Widget Logic ---
    const chatWidget = document.getElementById('chat-widget');
    const chatFab = document.getElementById('chat-fab');
    const widgetClose = document.getElementById('widget-close');
    const widgetExpand = document.getElementById('widget-expand');
    const widgetInput = document.getElementById('widget-input');
    const widgetSend = document.getElementById('widget-send');
    const widgetMessages = document.getElementById('widget-messages');

    if (chatFab) {
        chatFab.addEventListener('click', () => {
            chatWidget.classList.remove('hidden');
            chatFab.classList.add('hidden');
            setTimeout(() => widgetInput.focus(), 100);
        });
    }

    if (widgetClose) {
        widgetClose.addEventListener('click', () => {
            chatWidget.classList.add('hidden');
            chatFab.classList.remove('hidden');
        });
    }

    if (widgetExpand) {
        widgetExpand.addEventListener('click', () => {
            chatWidget.classList.add('hidden');
            chatFab.classList.remove('hidden');
            switchView('chat');
        });
    }

    async function sendWidgetMessage() {
        const text = widgetInput.value.trim();
        if (!text) return;

        // Add to Widget
        const userDiv = document.createElement('div');
        userDiv.className = "flex justify-end";
        userDiv.innerHTML = `<div class="bg-blue-600 text-white p-2 rounded-2xl rounded-tr-none max-w-[85%] text-xs">${text}</div>`;
        widgetMessages.appendChild(userDiv);

        // Add to Main Chat History as well (Sync)
        const mainUserDiv = document.createElement('div');
        mainUserDiv.className = "flex w-full justify-end mb-4 animate-fade-in";
        mainUserDiv.innerHTML = `<div class="message-user bg-blue-600 text-white p-4 max-w-[80%] shadow-md"><p class="text-sm">${text}</p></div>`;
        chatHistory.appendChild(mainUserDiv);

        widgetInput.value = '';
        widgetMessages.scrollTop = widgetMessages.scrollHeight;
        scrollToBottom(); // Scroll main chat too

        // Fetch Response
        try {
            // Widget Typing Indicator
            const typingDiv = document.createElement('div');
            typingDiv.id = 'widget-typing';
            typingDiv.className = 'flex justify-start';
            typingDiv.innerHTML = `
                <div class="bg-gray-200 dark:bg-gray-700 p-2 rounded-2xl rounded-tl-none flex space-x-1">
                    <div class="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                    <div class="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-75"></div>
                    <div class="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-150"></div>
                </div>`;
            widgetMessages.appendChild(typingDiv);
            widgetMessages.scrollTop = widgetMessages.scrollHeight;

            const response = await fetch('/api/v1/llm/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text })
            });
            const data = await response.json();

            // Remove Widget Typing
            const typingEl = document.getElementById('widget-typing');
            if (typingEl) typingEl.remove();

            // Add Assistant Message to Widget
            const botDiv = document.createElement('div');
            botDiv.className = "flex justify-start";
            botDiv.innerHTML = `<div class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200 p-2 rounded-2xl rounded-tl-none max-w-[85%] text-xs shadow-sm">${data.response}</div>`;
            widgetMessages.appendChild(botDiv);
            widgetMessages.scrollTop = widgetMessages.scrollHeight;

            // Add Assistant Message to Main Chat (Sync)
            const mainBotDiv = document.createElement('div');
            mainBotDiv.className = "flex w-full justify-start mb-4 animate-fade-in";
            mainBotDiv.innerHTML = `<div class="message-bot bg-white dark:bg-card text-gray-800 dark:text-gray-200 p-4 max-w-[80%] border border-gray-100 dark:border-gray-700 shadow-md prose prose-sm dark:prose-invert">${marked.parse(data.response)}</div>`;
            chatHistory.appendChild(mainBotDiv);

        } catch (e) {
            console.error(e);
            const typingEl = document.getElementById('widget-typing');
            if (typingEl) typingEl.remove();
        } finally {
            chatHistory.scrollTop = chatHistory.scrollHeight;
        }
    }

    if (widgetSend) {
        widgetSend.addEventListener('click', sendWidgetMessage);
    }
    if (widgetInput) {
        widgetInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendWidgetMessage();
        });
    }

});
