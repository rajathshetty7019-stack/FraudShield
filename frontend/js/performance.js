function percentage(value) {

    return (Number(value) * 100).toFixed(2) + "%";

}


function setMetric(id, value) {

    document.getElementById(id).textContent = value;

}


async function loadPerformance() {

    const refreshButton = document.getElementById(
        "refreshPerformance"
    );

    const errorBox = document.getElementById(
        "performanceError"
    );

    const status = document.getElementById(
        "modelStatus"
    );

    refreshButton.disabled = true;

    errorBox.hidden = true;

    status.textContent = "Checking...";

    status.className = "";

    try {

        const data = await apiRequest(
            "/model-performance"
        );

        // Performance metrics

        setMetric(
            "modelAccuracy",
            percentage(data.accuracy)
        );

        setMetric(
            "modelPrecision",
            percentage(data.precision)
        );

        setMetric(
            "modelRecall",
            percentage(data.recall)
        );

        setMetric(
            "modelF1",
            percentage(data.f1_score)
        );

        setMetric(
            "modelAuc",
            Number(data.roc_auc).toFixed(4)
        );

        setMetric(
            "testTransactions",
            formatNumber(data.test_transactions)
        );


        // Classification results

        setMetric(
            "trueNegative",
            formatNumber(data.true_negative)
        );

        setMetric(
            "falsePositive",
            formatNumber(data.false_positive)
        );

        setMetric(
            "falseNegative",
            formatNumber(data.false_negative)
        );

        setMetric(
            "truePositive",
            formatNumber(data.true_positive)
        );


        // Model information

        setMetric(
            "modelThreshold",
            Number(data.threshold).toFixed(4)
        );

        setMetric(
            "actualFraud",
            formatNumber(data.actual_fraud)
        );

        setMetric(
            "actualGenuine",
            formatNumber(data.actual_genuine)
        );

        setMetric(
            "averagePrecision",
            percentage(data.average_precision)
        );


        // Metrics availability

        status.textContent = "Available";

        status.className = "text-green";

    } catch (error) {

        status.textContent = "Unavailable";

        status.className = "text-red";

        errorBox.textContent =
            "Unable to load model performance: " +
            error.message;

        errorBox.hidden = false;

    } finally {

        refreshButton.disabled = false;

    }

}


document.addEventListener("DOMContentLoaded", () => {

    loadPerformance();

    document.getElementById("refreshPerformance")
        .addEventListener("click", loadPerformance);

});