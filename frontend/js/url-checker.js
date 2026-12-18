const urlForm = document.getElementById("urlForm");
const urlInput = document.getElementById("urlInput");

const analyzeUrlButton = document.getElementById(
    "analyzeUrlButton"
);

let urlAnalyzing = false;


function renderSecurityItems(containerId, items, warning) {

    const container = document.getElementById(
        containerId
    );

    container.replaceChildren();

    if (items.length === 0) {

        const message = document.createElement("p");

        message.className = "empty-state";

        message.textContent = warning
            ? "No configured warning indicators detected."
            : "No passed checks reported.";

        container.appendChild(message);

        return;

    }

    items.forEach(item => {

        const row = document.createElement("div");

        row.className = "security-item";

        const icon = document.createElement("i");

        icon.setAttribute(
            "data-lucide",
            warning ? "triangle-alert" : "circle-check"
        );

        icon.className = warning
            ? "security-warning"
            : "security-passed";

        const text = document.createElement("span");

        text.textContent = item;

        row.appendChild(icon);
        row.appendChild(text);

        container.appendChild(row);

    });

}


function displayUrlResult(data) {

    const score = Math.max(
        0,
        Math.min(100, Number(data.risk_score))
    );

    let riskClass = "risk-low";

    if (score >= 60) {

        riskClass = "risk-high";

    } else if (score >= 30) {

        riskClass = "risk-medium";

    }

    const riskLevel = document.getElementById(
        "riskLevel"
    );

    riskLevel.textContent = data.risk_level;

    riskLevel.className = riskClass;


    const riskScore = document.getElementById(
        "riskScore"
    );

    riskScore.textContent = score + "/100";

    riskScore.className =
        "risk-score " + riskClass;


    document.getElementById(
        "checkedUrl"
    ).textContent = data.url;

    document.getElementById(
        "checkedDomain"
    ).textContent = data.domain;


    const connection = document.getElementById(
        "connectionType"
    );

    connection.textContent = data.https
        ? "HTTPS"
        : "HTTP (Unencrypted)";

    connection.className = data.https
        ? "text-green"
        : "text-red";


    document.getElementById(
        "recommendation"
    ).textContent = data.recommendation;


    renderSecurityItems(
        "warningList",
        data.indicators || [],
        true
    );

    renderSecurityItems(
        "passedList",
        data.passed_checks || [],
        false
    );


    const result = document.getElementById(
        "urlResult"
    );

    result.hidden = false;


    // Rotate the risk meter needle

    const needle = document.getElementById(
        "riskNeedle"
    );

    needle.style.transform = "rotate(0deg)";

    requestAnimationFrame(() => {

        requestAnimationFrame(() => {

            needle.style.transform =
                `rotate(${score * 1.8}deg)`;

        });

    });


    if (window.lucide) {

        lucide.createIcons();

    }

    result.scrollIntoView({
        behavior: "smooth"
    });

}


async function analyzeUrl(event) {

    event.preventDefault();

    if (urlAnalyzing) return;

    const url = urlInput.value.trim();

    if (!url) return;

    const errorBox = document.getElementById(
        "urlError"
    );

    const loading = document.getElementById(
        "urlLoading"
    );

    urlAnalyzing = true;

    analyzeUrlButton.disabled = true;

    errorBox.hidden = true;

    loading.hidden = false;

    document.getElementById(
        "urlResult"
    ).hidden = true;


    try {

        const data = await apiRequest(
            "/check-url",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    url: url
                })
            }
        );

        displayUrlResult(data);

    } catch (error) {

        errorBox.textContent =
            "URL analysis failed: " + error.message;

        errorBox.hidden = false;

    } finally {

        urlAnalyzing = false;

        analyzeUrlButton.disabled = false;

        loading.hidden = true;

    }

}


urlForm.addEventListener(
    "submit",
    analyzeUrl
);


// Example URL buttons

document.querySelectorAll(".example-btn")
    .forEach(button => {

        button.addEventListener("click", () => {

            urlInput.value = button.dataset.url;

            urlInput.focus();

        });

    });