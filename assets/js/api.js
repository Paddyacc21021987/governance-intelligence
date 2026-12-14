
"use strict";

window.GovernanceAPI = (() => {

    const config = window.GOVERNANCE_CONFIG;

    async function fetchPortfolio() {

        const controller = new AbortController();

        const timeout = setTimeout(
            () => controller.abort(),
            config.requestTimeoutMs
        );

        const started = performance.now();

        try {

            const response = await fetch(
                config.apiBaseUrl +
                config.portfolioEndpoint,
                {
                    method: "GET",
                    cache: "no-store",
                    signal: controller.signal,
                    headers: {
                        "Accept": "application/json"
                    }
                }
            );

            if (!response.ok) {

                if (response.status === 429) {
                    throw new Error(
                        "Request limit reached. " +
                        "Please wait before refreshing."
                    );
                }

                throw new Error(
                    "API returned HTTP " +
                    response.status
                );
            }

            const payload = await response.json();

            validatePortfolio(payload);

            return {
                payload: payload,
                responseSeconds:
                    (performance.now() - started) / 1000
            };

        } catch (error) {

            if (error.name === "AbortError") {

                throw new Error(
                    "Assessment timed out. " +
                    "The hosting service may be starting."
                );
            }

            throw error;

        } finally {

            clearTimeout(timeout);

        }
    }

    function validatePortfolio(payload) {

        if (!payload || payload.status !== "success") {

            throw new Error(
                "The API did not return a successful assessment."
            );
        }

        if (!payload.summary ||
            !Array.isArray(payload.projects) ||
            !payload.source_metadata) {

            throw new Error(
                "Unexpected API response structure."
            );
        }

        const summary = payload.summary;

        const numericFields = [
            "projects",
            "required_hours",
            "allocated_hours",
            "unfunded_hours",
            "funded_projects",
            "financial_exposure_reviewed_eur",
            "total_potential_spend_deferral_eur",
            "annual_completion_exposures"
        ];

        numericFields.forEach(field => {

            if (!Number.isFinite(summary[field])) {

                throw new Error(
                    "Missing or invalid metric: " + field
                );
            }
        });

        if (summary.projects !== payload.projects.length) {

            throw new Error(
                "Project population does not reconcile."
            );
        }

        if (
            summary.required_hours !==
            summary.allocated_hours +
            summary.unfunded_hours
        ) {

            throw new Error(
                "Assurance resource allocation does not reconcile."
            );
        }

        const ids = payload.projects.map(
            project => project.project_id
        );

        if (
            ids.some(id => !id) ||
            new Set(ids).size !== ids.length
        ) {

            throw new Error(
                "Invalid or duplicate project identifiers."
            );
        }

        if (
            payload.source_metadata.live_source
                ?.source_revalidated !== true
        ) {

            throw new Error(
                "Live source verification was not confirmed."
            );
        }

        return true;
    }

    return Object.freeze({
        fetchPortfolio,
        validatePortfolio
    });

})();
