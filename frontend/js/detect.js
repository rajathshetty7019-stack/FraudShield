let selectedCSV = null;
let resultChart = null;
let analyzing = false;


const fileInput = document.getElementById("csvFile");

const dropZone = document.getElementById("dropZone");

const analyzeButton = document.getElementById(
    "analyzeButton"
);

const errorBox = document.getElementById(
    "uploadError"
);


function showError(message) {

    errorBox.textContent = message;

    errorBox.hidden = false;

}


function hideError() {

    errorBox.hidden = true;

}


function formatFileSize(bytes) {

    if (bytes < 1024) {

        return bytes + " B";

    }

    if (bytes < 1024 * 1024) {

        return (bytes / 1024).toFixed(2) + " KB";

    }

    return (bytes / (1024 * 1024)).toFixed(2) + " MB";

}


function clearFile() {

    selectedCSV = null;

    fileInput.value = "";

    document.getElementById(
        "selectedFile"
    ).hidden = true;

    analyzeButton.disabled = true;

}


function selectFile(file) {

    if (!file || analyzing) return;

    hideError();

    clearFile();

    if (!file.name.toLowerCase().endsWith(".csv")) {

        showError("Please select a valid CSV file.");

        return;

    }

    if (file.size > 200 * 1024 * 1024) {

        showError("File exceeds the 200 MB limit.");

        return;

    }

    if (file.size === 0) {

        showError("The selected CSV file is empty.");

        return;

    }

    selectedCSV = file;

    document.getElementById(
        "fileName"
    ).textContent = file.name;

    document.getElementById(
        "fileSize"
    ).textContent =
        formatFileSize(file.size) + " | Ready for analysis";

    document.getElementById(
        "selectedFile"
    ).hidden = false;

    analyzeButton.disabled = false;

}


function renderResultChart(data) {

    if (!window.Chart) return;

    if (resultChart) {

        resultChart.destroy();

    }

    resultChart = new Chart(

        document.getElementById("resultChart"),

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

                    hoverOffset: 10

                }]

            },

            options: {

                responsive: true,

                maintainAspectRatio: false,

                cutout: "70%",

                plugins: {

                    legend: {

                        position: "bottom",

                        labels: {

                            color: "#94a3b8",

                            padding: 25,

                            usePointStyle: true

                        }

                    }

                }

            }

        }

    );

}


function renderResultTable(results) {

    const table = document.getElementById(
        "resultTable"
    );

    table.replaceChildren();

    results.forEach((item, index) => {

        const row = document.createElement("tr");

        const isFraud = item.prediction === 1;

        const score = Math.max(
            0,
            Math.min(
                100,
                Number(item.fraud_probability) * 100
            )
        );


        // Transaction number

        row.insertCell().textContent =
            "Row " + (index + 1);


        // Transaction amount

        row.insertCell().textContent =
            Number(item.amount).toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });


        // Fraud score

        const scoreCell = row.insertCell();

        const scoreText = document.createElement("span");

        scoreText.textContent =
            score.toFixed(2) + "%";

        scoreCell.appendChild(scoreText);

        const track = document.createElement("div");

        track.className = "score-track";

        const fill = document.createElement("div");

        fill.className =
            "score-fill" + (isFraud ? " danger" : "");

        fill.style.width = score + "%";

        track.appendChild(fill);

        scoreCell.appendChild(track);


        // Classification

        const badge = document.createElement("span");

        badge.className =
            "result-badge " +
            (isFraud ? "result-fraud" : "result-genuine");

        badge.textContent =
            isFraud ? "Fraud" : "Genuine";

        row.insertCell().appendChild(badge);

        table.appendChild(row);

    });

}


function displayResults(data) {

    document.getElementById(
        "resultTotal"
    ).textContent =
        formatNumber(data.total_transactions);

    document.getElementById(
        "resultGenuine"
    ).textContent =
        formatNumber(data.genuine_transactions);

    document.getElementById(
        "resultFraud"
    ).textContent =
        formatNumber(data.fraud_transactions);

    document.getElementById(
        "resultRate"
    ).textContent =
        Number(data.fraud_rate).toFixed(2) + "%";

    document.getElementById(
        "successMessage"
    ).textContent =
        "Analysis completed successfully! " +
        formatNumber(data.total_transactions) +
        " transactions analyzed and saved to history.";

    document.getElementById(
        "resultTableNote"
    ).textContent =
        "Showing " + data.results.length +
        " of " + data.total_transactions +
        " analyzed transactions.";

    renderResultTable(data.results);

    const resultSection = document.getElementById(
        "resultSection"
    );

    resultSection.hidden = false;

    renderResultChart(data);

    resultSection.scrollIntoView({
        behavior: "smooth"
    });

}


async function analyzeTransactions() {

    if (!selectedCSV || analyzing) return;

    analyzing = true;

    hideError();

    analyzeButton.disabled = true;

    document.getElementById(
        "chooseFile"
    ).disabled = true;

    document.getElementById(
        "removeFile"
    ).disabled = true;

    document.getElementById(
        "loadingPanel"
    ).hidden = false;

    document.getElementById(
        "resultSection"
    ).hidden = true;

    const formData = new FormData();

    formData.append("file", selectedCSV);

    try {

        const data = await apiRequest(
            "/predict-csv",
            {
                method: "POST",
                body: formData
            }
        );

        displayResults(data);

        clearFile();

    } catch (error) {

        showError(
            "Analysis failed: " + error.message
        );

    } finally {

        analyzing = false;

        analyzeButton.disabled = !selectedCSV;

        document.getElementById(
            "chooseFile"
        ).disabled = false;

        document.getElementById(
            "removeFile"
        ).disabled = false;

        document.getElementById(
            "loadingPanel"
        ).hidden = true;

    }

}


// Choose file button

document.getElementById("chooseFile")
    .addEventListener("click", () => {

        fileInput.click();

    });


// File selection

fileInput.addEventListener("change", () => {

    selectFile(fileInput.files[0]);

});


// Remove selected file

document.getElementById("removeFile")
    .addEventListener("click", () => {

        clearFile();

        hideError();

    });


// Drag and drop events

dropZone.addEventListener("dragover", event => {

    event.preventDefault();

    if (!analyzing) {

        dropZone.classList.add("dragging");

    }

});


dropZone.addEventListener("dragleave", () => {

    dropZone.classList.remove("dragging");

});


dropZone.addEventListener("drop", event => {

    event.preventDefault();

    dropZone.classList.remove("dragging");

    if (!analyzing) {

        selectFile(event.dataTransfer.files[0]);

    }

});


// Analyze button

analyzeButton.addEventListener(
    "click",
    analyzeTransactions
);