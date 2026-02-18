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

    // --- Navigation ---
    function switchView(viewName) {
        if (viewName === 'dashboard') {
            viewDashboard.classList.remove('hidden');
            viewChat.classList.add('hidden');
            pageTitle.innerText = 'Analysis Dashboard';
            btnDashboard.classList.add('bg-blue-50', 'text-blue-600', 'dark:bg-blue-900/30', 'dark:text-blue-400');
            btnDashboard.classList.remove('text-gray-600', 'dark:text-gray-400');
            btnChat.classList.remove('bg-blue-50', 'text-blue-600', 'dark:bg-blue-900/30', 'dark:text-blue-400');
            btnChat.classList.add('text-gray-600', 'dark:text-gray-400');
            if (filesReady) fetchDashboardData();
        } else {
            viewDashboard.classList.add('hidden');
            viewChat.classList.remove('hidden');
            pageTitle.innerText = 'Chat with Documents';
            btnChat.classList.add('bg-blue-50', 'text-blue-600', 'dark:bg-blue-900/30', 'dark:text-blue-400');
            btnChat.classList.remove('text-gray-600', 'dark:text-gray-400');
            btnDashboard.classList.remove('bg-blue-50', 'text-blue-600', 'dark:bg-blue-900/30', 'dark:text-blue-400');
            btnDashboard.classList.add('text-gray-600', 'dark:text-gray-400');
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
                uploadStatus.innerText = "Upload successful. Processing in background...";
                uploadStatus.className = "mt-2 text-xs text-center text-green-500";
            } else {
                const errData = await response.json();
                throw new Error(errData.detail || 'Upload Error');
            }
        } catch (error) {
            console.error(error);
            uploadStatus.innerText = "Error uploading files.";
            uploadStatus.className = "mt-2 text-xs text-center text-red-500";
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
        document.getElementById('stat-presupuesto').innerText = pres ? `${pres.amount} ${pres.currency_code}` : 'N/A';

        const plazos = get(['analisis_pliego', 'condiciones_legales', 'plazos'], data) || [];
        const dur = plazos[0]?.normalized?.duration_days;
        document.getElementById('stat-plazo').innerText = dur ? `${dur} days` : 'N/A';

        const ant = get(['analisis_pliego', 'condiciones_economicas', 'anticipo'], data);
        document.getElementById('stat-anticipo').innerText = ant ? `${ant.percentage}%` : 'N/A';

        // Tech
        const reqs = (get(['analisis_pliego', 'requisitos_tecnicos'], data) || [])[0] || {};

        const matDiv = document.getElementById('list-materiales');
        matDiv.innerHTML = (reqs.materiales && reqs.materiales.length)
            ? `<ul class="list-disc pl-4 space-y-1 mt-2">${reqs.materiales.map(m => `<li>${m}</li>`).join('')}</ul>`
            : '<span class="text-gray-400 italic">No data</span>';

        const procDiv = document.getElementById('list-procesos');
        procDiv.innerHTML = (reqs.procesos && reqs.procesos.length)
            ? `<ul class="list-disc pl-4 space-y-1 mt-2">${reqs.procesos.map(p => `<li>${p}</li>`).join('')}</ul>`
            : '<span class="text-gray-400 italic">No data</span>';

        // Alerts
        //  (simplified)
    }

    // --- Chat ---
    async function sendMessage() {
        const text = chatInput.value.trim();
        if (!text) return;

        // Add User Message
        const userDiv = document.createElement('div');
        userDiv.className = "flex w-full justify-end mb-4";
        userDiv.innerHTML = `<div class="bg-blue-500 text-white p-3 rounded-l-xl rounded-tr-xl max-w-[80%]">${text}</div>`;
        chatHistory.appendChild(userDiv);

        chatInput.value = '';
        scrollToBottom();

        // Fetch Response
        try {
            const response = await fetch('/api/v1/llm/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text })
            });
            const data = await response.json();

            // Add Assistant Message
            const botDiv = document.createElement('div');
            botDiv.className = "flex w-full justify-start mb-4";
            botDiv.innerHTML = `<div class="bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 p-3 rounded-r-xl rounded-tl-xl max-w-[80%] prose dark:prose-invert">${marked.parse(data.response)}</div>`;
            chatHistory.appendChild(botDiv);

        } catch (e) {
            console.error(e);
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

});
