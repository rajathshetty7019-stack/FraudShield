const API_BASE = "http://127.0.0.1:8000";

const navigation = [
    {
        name: "Home",
        file: "index.html",
        icon: "house"
    },
    {
        name: "Dashboard",
        file: "dashboard.html",
        icon: "layout-dashboard"
    },
    {
        name: "Detect Fraud",
        file: "detect.html",
        icon: "shield-check"
    },
    {
        name: "Transaction History",
        file: "history.html",
        icon: "history"
    },
    {
        name: "URL Checker",
        file: "url-checker.html",
        icon: "link"
    },
    {
        name: "Model Performance",
        file: "performance.html",
        icon: "chart-no-axes-combined"
    },
    
];


function createSidebar() {

    const sidebar = document.getElementById("sidebar");

    if (!sidebar) return;

    const currentPage =
        window.location.pathname.split("/").pop()
        || "index.html";

    const links = navigation.map(item => `

        <a href="${item.file}"
           class="nav-link ${
               currentPage === item.file ? "active" : ""
           }">

            <i data-lucide="${item.icon}"></i>

            <span>${item.name}</span>

        </a>

    `).join("");

    sidebar.innerHTML = `

        <div class="brand">

            <div class="brand-icon">
                <i data-lucide="shield-check"></i>
            </div>

            <div>
                <h2>FraudShield</h2>
                <p>AI FINANCIAL SECURITY</p>
            </div>

        </div>

        <div class="nav-heading">MAIN MENU</div>

        <nav>
            ${links}
        </nav>

        <div class="sidebar-footer">

            <div class="system-status">

                <span
                    class="status-dot"
                    id="statusDot">
                </span>

                <span id="systemStatus">
                    Checking backend...
                </span>

            </div>

            <p>FraudShield v1.0</p>
            <p>Deep Learning Security System</p>

        </div>

    `;
}


async function apiRequest(endpoint, options = {}) {

    const response = await fetch(
        `${API_BASE}${endpoint}`,
        options
    );

    if (!response.ok) {

        const error = await response.json()
            .catch(() => ({}));

        throw new Error(
            error.detail || "API request failed."
        );
    }

    return response.json();
}


async function checkBackend() {

    const status = document.getElementById(
        "systemStatus"
    );

    const dot = document.getElementById(
        "statusDot"
    );

    if (!status || !dot) return;

    try {

        await apiRequest("/");

        status.textContent = "System Online";

        dot.className = "status-dot online";

    } catch (error) {

        status.textContent = "Backend Offline";

        dot.className = "status-dot offline";
    }
}


function formatNumber(value) {

    return Number(value).toLocaleString("en-US");
}


function formatPercent(value) {

    return (Number(value) * 100).toFixed(2) + "%";
}


async function loadHomeMetrics() {

    const accuracy = document.getElementById(
        "homeAccuracy"
    );

    if (!accuracy) return;

    try {

        const metrics = await apiRequest(
            "/model-performance"
        );

        accuracy.textContent =
            formatPercent(metrics.accuracy);

        document.getElementById(
            "homePrecision"
        ).textContent =
            formatPercent(metrics.precision);

        document.getElementById(
            "homeAuc"
        ).textContent =
            formatPercent(metrics.roc_auc);

    } catch (error) {

        console.error(
            "Unable to load model metrics:",
            error
        );
    }
}


document.addEventListener("DOMContentLoaded", () => {

    createSidebar();

    if (window.lucide) {
        lucide.createIcons();
    }

    checkBackend();

    loadHomeMetrics();

    setInterval(checkBackend, 30000);

    const menuToggle = document.getElementById(
        "menuToggle"
    );

    if (menuToggle) {

        menuToggle.addEventListener("click", () => {

            document.getElementById("sidebar")
                .classList.toggle("open");

        });

    }

});