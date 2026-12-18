let allTransactions = [];
let filteredTransactions = [];
let currentPage = 1;
let recordsPerPage = 10;


function showHistoryError(message) {

    const errorBox = document.getElementById(
        "historyError"
    );

    errorBox.textContent = message;
    errorBox.hidden = false;

}


async function loadHistory() {

    const errorBox = document.getElementById(
        "historyError"
    );

    const refreshButton = document.getElementById(
        "refreshHistory"
    );

    errorBox.hidden = true;
    refreshButton.disabled = true;

    try {

        const stats = await apiRequest("/dashboard");

        const transactions = await apiRequest(
            "/transactions?limit=" +
            Math.max(1, stats.total_transactions)
        );

        allTransactions = transactions;

        document.getElementById(
            "historyTotal"
        ).textContent =
            formatNumber(stats.total_transactions);

        document.getElementById(
            "historyGenuine"
        ).textContent =
            formatNumber(stats.genuine_transactions);

        document.getElementById(
            "historyFraud"
        ).textContent =
            formatNumber(stats.fraud_transactions);

        applyFilters();

        if (transactions.length < stats.total_transactions) {

            showHistoryError(
                "The API returned only part of the history. " +
                "Search and pagination cover the loaded records."
            );

        }

    } catch (error) {

        showHistoryError(
            "Unable to load history: " + error.message
        );

    } finally {

        refreshButton.disabled = false;

    }

}


function applyFilters() {

    const search = document.getElementById(
        "searchInput"
    ).value.toLowerCase().trim();

    const prediction = document.getElementById(
        "predictionFilter"
    ).value;

    recordsPerPage = Number(
        document.getElementById("pageSize").value
    );

    filteredTransactions = allTransactions.filter(item => {

        const transactionId =
            "#TXN-" + String(item.id).padStart(5, "0");

        const amount = Number(item.amount).toFixed(2);

        const matchesSearch =
            transactionId.toLowerCase().includes(search) ||
            String(item.id).includes(search) ||
            amount.includes(search);

        const matchesPrediction =
            prediction === "all" ||
            String(item.prediction) === prediction;

        return matchesSearch && matchesPrediction;

    });

    currentPage = 1;

    renderHistory();

}


function renderHistory() {

    const table = document.getElementById(
        "historyTable"
    );

    table.replaceChildren();

    const start = (currentPage - 1) * recordsPerPage;

    const end = Math.min(
        start + recordsPerPage,
        filteredTransactions.length
    );

    const pageRecords = filteredTransactions.slice(
        start,
        end
    );

    if (pageRecords.length === 0) {

        table.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    No matching transactions found.
                </td>
            </tr>
        `;

    }

    pageRecords.forEach(item => {

        const row = document.createElement("tr");

        const isFraud = Number(item.prediction) === 1;

        const score = Math.max(
            0,
            Math.min(
                100,
                Number(item.fraud_probability) * 100
            )
        );

        // Transaction ID

        const idCell = row.insertCell();

        idCell.className = "history-id";

        idCell.textContent =
            "#TXN-" + String(item.id).padStart(5, "0");

        // Amount

        row.insertCell().textContent =
            Number(item.amount).toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });

        // Fraud score

        const scoreCell = row.insertCell();

        const scoreText = document.createElement("span");

        scoreText.textContent = score.toFixed(2) + "%";

        scoreCell.appendChild(scoreText);

        const track = document.createElement("div");

        track.className = "score-track";

        const fill = document.createElement("div");

        fill.className =
            "score-fill" + (isFraud ? " danger" : "");

        fill.style.width = score + "%";

        track.appendChild(fill);

        scoreCell.appendChild(track);

        // Prediction

        const badge = document.createElement("span");

        badge.className =
            "result-badge " +
            (isFraud ? "result-fraud" : "result-genuine");

        badge.textContent =
            isFraud ? "Fraud" : "Genuine";

        row.insertCell().appendChild(badge);

        // Date and time

        const dateCell = row.insertCell();

        dateCell.className = "history-date";

        dateCell.textContent =
            new Date(item.created_at).toLocaleString();

        table.appendChild(row);

    });

    document.getElementById(
        "paginationInfo"
    ).textContent =
        filteredTransactions.length === 0
        ? "Showing 0 records"
        : `Showing ${start + 1}–${end} of ` +
          `${filteredTransactions.length} records`;

    renderPagination();

}


function renderPagination() {

    const controls = document.getElementById(
        "paginationControls"
    );

    controls.replaceChildren();

    const totalPages = Math.max(
        1,
        Math.ceil(
            filteredTransactions.length / recordsPerPage
        )
    );

    function addButton(label, page, disabled, active = false) {

        const button = document.createElement("button");

        button.className =
            "page-btn" + (active ? " active" : "");

        button.textContent = label;

        button.disabled = disabled;

        button.addEventListener("click", () => {

            currentPage = page;

            renderHistory();

        });

        controls.appendChild(button);

    }

    addButton(
        "Previous",
        currentPage - 1,
        currentPage === 1
    );

    const firstPage = Math.max(1, currentPage - 2);

    const lastPage = Math.min(
        totalPages,
        currentPage + 2
    );

    for (let page = firstPage; page <= lastPage; page++) {

        addButton(
            page,
            page,
            false,
            page === currentPage
        );

    }

    addButton(
        "Next",
        currentPage + 1,
        currentPage === totalPages
    );

}


async function exportHistory() {

    const button = document.getElementById(
        "exportButton"
    );

    button.disabled = true;

    try {

        const response = await fetch(
            `${API_BASE}/transactions/export`
        );

        if (!response.ok) {

            throw new Error("CSV export failed.");

        }

        const blob = await response.blob();

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download =
            "fraudshield_transaction_history.csv";

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

    } catch (error) {

        showHistoryError(error.message);

    } finally {

        button.disabled = false;

    }

}


document.addEventListener("DOMContentLoaded", () => {

    loadHistory();

    document.getElementById("searchInput")
        .addEventListener("input", applyFilters);

    document.getElementById("predictionFilter")
        .addEventListener("change", applyFilters);

    document.getElementById("pageSize")
        .addEventListener("change", applyFilters);

    document.getElementById("refreshHistory")
        .addEventListener("click", loadHistory);

    document.getElementById("exportButton")
        .addEventListener("click", exportHistory);

});