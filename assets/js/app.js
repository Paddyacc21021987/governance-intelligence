
"use strict";

const buttons = document.querySelectorAll(
    "#navigation button"
);

const title = document.getElementById("page-title");
const content = document.getElementById("page-content");
const status = document.getElementById("status");
const refresh = document.getElementById("refresh-button");

let currentPayload = null;
let currentPage = "overview";
let loading = false;
let lastError = null;

function renderPage() {

    if (currentPage === "evidence") {

        window.GovernanceEvidence.render(
            currentPayload, content
        );

        return;
    }



    if (currentPage === "assistant") {

        window.GovernanceAssistant.render(
            currentPayload, content
        );

        return;
    }



    if (currentPayload) {

        const analyticsRoutes = {

            historical:
                window.GovernanceAnalytics.renderHistorical,

            impact:
                window.GovernanceAnalytics.renderImpact,

            assurance:
                window.GovernanceAnalytics.renderAssurance

        };

        if (
            Object.prototype.hasOwnProperty.call(
                analyticsRoutes, currentPage
            )
        ) {

            analyticsRoutes[currentPage](
                currentPayload, content
            );

            return;
        }

    }



    if (
        currentPage === "credibility" &&
        currentPayload
    ) {

        window.GovernanceCredibility.render(
            currentPayload,
            content
        );

        return;
    }



    if (
        currentPage === "approvals" &&
        currentPayload
    ) {

        window.GovernanceApprovals.render(
            currentPayload,
            content
        );

        return;
    }



    if (currentPage === "overview" && currentPayload) {

        window.GovernanceOverview.render(
            currentPayload,
            content
        );

        return;
    }

    const panel = document.createElement("div");
    panel.className = "panel";

    if (currentPage === "overview") {

        panel.textContent = loading
            ? "Retrieving and assessing live evidence..."
            : lastError
                ? "Assessment unavailable. Select Refresh Assessment."
                : "Waiting for a verified portfolio assessment.";

    } else {

        panel.textContent =
            title.textContent +
            " — module under development.";

    }

    content.replaceChildren(panel);
}

buttons.forEach(button => {

    button.addEventListener("click", () => {

        buttons.forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        currentPage = button.dataset.page;

        title.textContent = button.textContent.trim();

        renderPage();

    });

});

async function refreshAssessment() {

    if (loading) return;

    loading = true;
    lastError = null;
    refresh.disabled = true;

    refresh.textContent = "Assessing...";

    status.textContent =
        "Retrieving live evidence. " +
        "Initial assessments may take up to three minutes.";

    status.className = "status-loading";

    if (!currentPayload) renderPage();

    try {

        const result =
            await window.GovernanceAPI.fetchPortfolio();

        currentPayload = result.payload;

        status.textContent =
            "Verified assessment: " +
            new Date(
                currentPayload.assessment_timestamp
            ).toLocaleString("en-IE") +
            " | Response: " +
            result.responseSeconds.toFixed(2) +
            " seconds";

        status.className = "status-success";

        renderPage();

    } catch (error) {

        lastError = error.message;

        status.textContent =
            "Refresh failed: " + error.message +
            (currentPayload
                ? " Showing previous assessment — not refreshed."
                : "");

        status.className = "status-error";

    } finally {

        loading = false;
        refresh.disabled = false;
        refresh.textContent = "Refresh Assessment";

        if (!currentPayload) renderPage();

    }
}

refresh.addEventListener(
    "click",
    refreshAssessment
);

refreshAssessment();
