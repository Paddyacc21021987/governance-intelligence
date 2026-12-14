
(function () {

    "use strict";

    const esc = value =>
        String(value ?? "Not available")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");

    const number = value =>
        value == null
            ? "Not available"
            : Number(value).toLocaleString("en-IE");

    const metric = (label, value, detail="") => `
        <div class="ev-metric">
            <span>${esc(label)}</span>
            <strong>${esc(value)}</strong>
            <small>${esc(detail)}</small>
        </div>
    `;

    const field = (label, value) => `
        <div class="ev-field">
            <span>${esc(label)}</span>
            <strong>${esc(value)}</strong>
        </div>
    `;

    function render(payload, target) {

        const e = window.GOVERNANCE_EVIDENCE;

        const a = e.live_ai_verification;

        const metadata = payload?.source_metadata;

        const live = metadata?.live_source;

        const initial = e.first_successful_ai_response;

        const improvement = (
            100 * (
                initial.response_seconds
                - a.response_seconds
            ) / initial.response_seconds
        ).toFixed(1);

        const preparation =
            e.historical_preparation.map(row => `
                <div class="ev-bar-row">
                    <div class="ev-bar-label">
                        <span>${esc(row.stage)}</span>
                        <strong>${number(row.records)}</strong>
                    </div>
                    <div class="ev-track">
                        <div style="width:${
                            100 * row.records / 514173
                        }%"></div>
                    </div>
                </div>
            `).join("");

        const performance = [
            [
                "Initial AI response",
                initial.response_seconds
            ],
            [
                "Latest saved AI response",
                a.response_seconds
            ],
            [
                "Initial NBCO retrieval",
                initial.source_retrieval_seconds
            ],
            [
                "Latest saved NBCO retrieval",
                a.source_retrieval_seconds
            ]
        ].map(([label, seconds]) => `
            <div class="ev-bar-row">
                <div class="ev-bar-label">
                    <span>${esc(label)}</span>
                    <strong>${seconds.toFixed(2)}s</strong>
                </div>
                <div class="ev-track">
                    <div style="width:${
                        Math.min(
                            100,
                            100 * seconds /
                            initial.response_seconds
                        )
                    }%"></div>
                </div>
            </div>
        `).join("");

        target.innerHTML = `

            <section class="ev-dashboard">

                <header class="ev-heading">
                    <h2>Evidence, Assurance & Validation</h2>
                    <p>
                        Source provenance, data preparation,
                        verification and decision limitations.
                    </p>
                </header>

                <div class="ev-notice">
                    Saved verification results are historical
                    test evidence, not new live tests.
                    Operational projects are fictional.
                </div>

                <div class="ev-grid">

                    ${metric(
                        "Original historical records",
                        "514,173",
                        "Source population"
                    )}

                    ${metric(
                        "Substantive decisions",
                        number(e.historical_records),
                        "Analytical population"
                    )}

                    ${metric(
                        "Historical segments",
                        number(e.historical_segments),
                        "Authority × application type"
                    )}

                    ${metric(
                        "Live NBCO records",
                        number(live?.records),
                        "Current loaded assessment"
                    )}

                    ${metric(
                        "AI integration checks",
                        e.ai_integration.passed
                        + "/" + e.ai_integration.total,
                        "Saved offline verification"
                    )}

                    ${metric(
                        "Live AI verification",
                        a.passed + "/" + a.total,
                        "Saved successful test"
                    )}

                </div>

                <div class="ev-two">

                    <article class="ev-panel">

                        <h3>Historical data preparation</h3>

                        ${preparation}

                        <p class="ev-small">
                            Substantive decisions include
                            granted, refused and mixed outcomes.
                            Historical planning duration is not
                            Board approval duration.
                        </p>

                    </article>

                    <article class="ev-panel">

                        <h3>Measured AI performance</h3>

                        ${performance}

                        <div class="ev-highlight">
                            ${esc(improvement)}%
                            response time reduction
                        </div>

                        <p class="ev-small">
                            Comparison of two observed requests.
                            Not a guaranteed service level.
                        </p>

                    </article>

                </div>

                <article class="ev-panel">

                    <h3>Current assessment source provenance</h3>

                    <div class="ev-fields">

                        ${field(
                            "Assessment timestamp",
                            payload?.assessment_timestamp
                        )}

                        ${field(
                            "Google Sheet retrieved",
                            metadata?.sheet_retrieved_at
                        )}

                        ${field(
                            "NBCO publisher",
                            live?.publisher
                        )}

                        ${field(
                            "NBCO source verified",
                            live?.source_verified_at
                        )}

                        ${field(
                            "Publisher last modified",
                            live?.last_modified
                        )}

                        ${field(
                            "Live HTTP status",
                            live?.http_status
                        )}

                        ${field(
                            "Source revalidated",
                            live?.source_revalidated === true
                                ? "Yes"
                                : "Not confirmed"
                        )}

                        ${field(
                            "Retrieval method",
                            live?.retrieval_method
                        )}

                        ${field(
                            "Source population",
                            number(live?.records)
                        )}

                        ${field(
                            "Relevant records retained",
                            number(live?.records_retained)
                        )}

                        ${field(
                            "Bytes downloaded",
                            number(live?.download_bytes)
                        )}

                        ${field(
                            "Historical summary version",
                            "1.0"
                        )}

                    </div>

                    <p>
                        <a href="https://data.gov.ie/dataset/national-planning-applications"
                           target="_blank"
                           rel="noopener noreferrer">
                            Historical planning source
                        </a>
                    </p>

                    <p>
                        <a href="https://data.gov.ie/dataset/bcnccc"
                           target="_blank"
                           rel="noopener noreferrer">
                            NBCO public data source
                        </a>
                    </p>

                </article>

                <article class="ev-panel">

                    <h3>AI model and operating cost</h3>

                    <div class="ev-grid">

                        ${metric(
                            "Model",
                            a.model,
                            "Latest saved test"
                        )}

                        ${metric(
                            "Input tokens",
                            number(a.input_tokens)
                        )}

                        ${metric(
                            "Output tokens",
                            number(a.output_tokens)
                        )}

                        ${metric(
                            "Estimated cost per question",
                            "$" + a.estimated_cost_usd.toFixed(6)
                        )}

                        ${metric(
                            "1,000 questions per month",
                            "$" + a.estimated_monthly_1000_usd.toFixed(2)
                        )}

                        ${metric(
                            "Latest response time",
                            a.response_seconds.toFixed(2) + "s"
                        )}

                    </div>

                    <p class="ev-small">
                        Estimates use measured token usage
                        and recorded pricing assumptions.
                        Hosting, taxes and retries excluded.
                        Actual billed cost may differ.
                    </p>

                    <p class="ev-small">
                        Test timestamp: ${esc(a.timestamp)}
                    </p>

                </article>

                <article class="ev-panel">

                    <h3>Verification and corrective action</h3>

                    <div class="ev-test">

                        <strong>Historical analysis</strong>
                        <span>
                            325,460 substantive records;
                            31 analytical segments.
                        </span>

                    </div>

                    <div class="ev-test">

                        <strong>AI integration</strong>
                        <span>
                            ${e.ai_integration.passed}
                            of ${e.ai_integration.total}
                            offline checks passed.
                        </span>

                    </div>

                    <div class="ev-test">

                        <strong>Initial live AI failure</strong>
                        <span>
                            HTTP 503; eight of nine checks
                            passed. API key replaced.
                            Subsequent requests succeeded.
                            Original provider error unknown.
                        </span>

                    </div>

                    <div class="ev-test">

                        <strong>Conditional revalidation</strong>
                        <span>
                            Latest saved test returned
                            HTTP ${esc(a.source_http_status)}
                            with ${number(
                                a.source_download_bytes
                            )} bytes downloaded.
                        </span>

                    </div>

                    <div class="ev-test">

                        <strong>Final acceptance testing</strong>
                        <span>
                            Eight-question verification
                            and public browser tests pending.
                        </span>

                    </div>

                </article>

                <article class="ev-panel">

                    <h3>Decision limitations and safeguards</h3>

                    <ul class="ev-limits">

                        ${e.limitations.map(item =>
                            `<li>${esc(item)}</li>`
                        ).join("")}

                    </ul>

                    <div class="ev-notice">
                        Python calculates. AI explains.
                        Management decides.
                    </div>

                </article>

            </section>
        `;
    }

    window.GovernanceEvidence = Object.freeze({
        render
    });

})();
