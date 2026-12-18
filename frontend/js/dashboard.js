let distributionChart = null;
let amountChart = null;
let dashboardLoading = false;


function formatAmount(value) {

    return Number(value).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

}


function updateStatistics(data) {

    document.getElementById(
        "totalTransactions"
    ).textContent =
        formatNumber(data.total_transactions);

    document.getElementById(
        "genuineTransactions"
    ).textContent =
        formatNumber(data.genuine_transactions);

    document.getElementById(
        "fraudTransactions"
    ).textContent =
        formatNumber(data.fraud_transactions);

    document.getElementById(
        "fraudRate"
    ).textContent =
        Number(data.fraud_rate).toFixed(2) + "%";

    document.getElementById(
        "totalAmount"
    ).textContent =
        formatAmount(data.total_amount);

    document.getElementById(
        "fraudAmount"
    ).textContent =
        formatAmount(data.fraud_amount);

}


function updateCharts(data) {

    if (!window.Chart) {

        throw new Error(
            "Chart library could not load. Check your internet connection."
        );

    }

    Chart.defaults.color = "#94a3b8";

    Chart.defaults.font.family = "Inter, sans-serif";


    // Destroy old charts before refreshing

    if (distributionChart) {
        distributionChart.destroy();
    }

    if (amountChart) {
        amountChart.destroy();
    }


    // Doughnut chart

    distributionChart = new Chart(

        document.getElementById("distributionChart"),

        {
            type: "doughnut",

            data: {

                labels: [
                    "Genuine",
                    "Flagged Fraud"
                ],

                datasets: [{

                    data: [
                        data.genuine_transactions,
                        data.fraud_transactions
                    ],

                    backgroundColor: [
                        "#2dd4bf",
                        "#f87171"
                    ],

                    borderWidth: 0,

                    hoverOffset: 8

                }]

            },

            options: {

                responsive: true,

                maintainAspectRatio: false,

                cutout: "72%",

                plugins: {

                    legend: {

                        position: "bottom",

                        labels: {

                            padding: 25,

                            usePointStyle: true

                        }

                    }

                }

            }

        }

    );


    // Bar chart

    const genuineAmount = Math.max(
        0,
        data.total_amount - data.fraud_amount
    );

    amountChart = new Chart(

        document.getElementById("amountChart"),

        {

            type: "bar",

            data: {

                labels: [
                    "Genuine Amount",
                    "Flagged Amount"
                ],

                datasets: [{

                    label: "Transaction Amount",

                    data: [
                        genuineAmount,
                        data.fraud_amount
                    ],

                    backgroundColor: [
                        "#2dd4bf",
                        "#f87171"
                    ],

                    borderRadius: 7,

                    maxBarThickness: 75

                }]

            },

            options: {

                responsive: true,

                maintainAspectRatio: false,

                plugins: {

                    legend: {
                        display: false
                    }

                },

                scales: {

                    y: {

                        beginAtZero: true,

                        grid: {
                            color: "#233249"
                        }

                    },

                    x: {

                        grid: {
                            display: false
                        }

                    }

                }

            }

        }

    );

}


function updateRecentTransactions(transactions) {

    const table = document.getElementById(
        "recentTransactions"
    );

    table.replaceChildren();

    if (transactions.length === 0) {

        table.innerHTML = `

            <tr>
                <td colspan="5" class="empty-state">
                    No transactions analyzed yet.
                </td>
            </tr>

        `;

        return;

    }


    transactions.forEach(transaction => {

        const isFraud = transaction.prediction === 1;

        const score = Math.max(
            0,
            Math.min(
                100,
                Number(transaction.fraud_probability) * 100
            )
        );

        const row = document.createElement("tr");


        // Transaction ID

        const idCell = row.insertCell();

        idCell.textContent =
            "#TXN-" + String(transaction.id).padStart(5, "0");


        // Amount

        row.insertCell().textContent =
            formatAmount(transaction.amount);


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


        // Prediction badge

        const badgeCell = row.insertCell();

        const badge = document.createElement("span");

        badge.className =
            "result-badge " +
            (isFraud ? "result-fraud" : "result-genuine");

        badge.textContent =
            isFraud ? "Fraud" : "Genuine";

        badgeCell.appendChild(badge);


        // Date and time

        row.insertCell().textContent =
            new Date(transaction.created_at)
                .toLocaleString();


        table.appendChild(row);

    });

}


async function loadDashboard() {

    if (dashboardLoading) return;

    dashboardLoading = true;

    const errorBox = document.getElementById(
        "dashboardError"
    );

    const refreshButton = document.getElementById(
        "refreshButton"
    );

    refreshButton.disabled = true;

    errorBox.hidden = true;

    try {

        const [statistics, transactions] =
            await Promise.all([

                apiRequest("/dashboard"),

                apiRequest("/transactions?limit=10")

            ]);

        updateStatistics(statistics);

        updateRecentTransactions(transactions);

        updateCharts(statistics);

    } catch (error) {

        errorBox.textContent =
            "Unable to load dashboard: " + error.message;

        errorBox.hidden = false;

    } finally {

        dashboardLoading = false;

        refreshButton.disabled = false;

    }

}


document.addEventListener("DOMContentLoaded", () => {

    loadDashboard();

    document.getElementById("refreshButton")
        .addEventListener("click", loadDashboard);

    // Automatically refresh every 30 seconds

    setInterval(loadDashboard, 30000);

});