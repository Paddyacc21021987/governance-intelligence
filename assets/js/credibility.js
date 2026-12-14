
(function () {

    "use strict";

    const esc = value =>
        String(value ?? "Not available")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");

    const label = value =>
        String(value ?? "Not available")
            .replace(/_/g, " ");

    const money = value => {

        if (
            value === null ||
            value === undefined ||
            !Number.isFinite(Number(value))
        ) return "Not available";

        return new Intl.NumberFormat("en-IE", {
            style: "currency",
            currency: "EUR",
            notation: "compact",
            maximumFractionDigits: 2
        }).format(Number(value));

    };

    const percent = (n, total) =>
        total ? (100 * n / total).toFixed(1) : "0.0";

    const isConflict = p =>
        p.forecast_gap_days !== null &&
        p.forecast_gap_days !== undefined &&
        Number.isFinite(Number(p.forecast_gap_days)) &&
        Number(p.forecast_gap_days) !== 0;

    const isEscalated = p =>
        String(p.forecast_recommendation)
            .toUpperCase().includes("ESCALATE");

    function groupBy(projects, field) {

        const counts = new Map();

        projects.forEach(p => {

            const key = String(
                p[field] ?? "Not available"
            );

            counts.set(
                key,
                (counts.get(key) || 0) + 1
            );

        });

        return [...counts.entries()]
            .sort((a, b) => b[1] - a[1]);

    }

    function colour(value) {

        const key = String(value).toUpperCase();

        if (
            key.includes("ESCALATE") ||
            key.includes("LIMITED") ||
            key.includes("CONFLICT") ||
            key.includes("SIGNIFICANT CHALLENGE") ||
            key.includes("INVALID") ||
            key.includes("UNCONFIRMED")
        ) return "#b91c1c";

        if (
            key.includes("MODERATE") ||
            key.includes("INCOMPLETE") ||
            key.includes("REVISED") ||
            key.includes("REFERENCE_NOT_FOUND")
        ) return "#d97706";

        if (
            key.includes("ADOPT PM") ||
            key.includes("STRONG") ||
            key.includes("POSITIVE")
        ) return "#0f766e";

        if (
            key.includes("ADOPT SCHEDULE")
        ) return "#2563eb";

        return "#64748b";

    }

    function kpi(name, value, note) {

        return `
            <div class="cred-kpi">
                <span>${esc(name)}</span>
                <strong>${esc(value)}</strong>
                <small>${esc(note)}</small>
            </div>
        `;

    }

    function distribution(
        projects,
        field,
        heading
    ) {

        const groups = groupBy(
            projects, field
        );

        return `
            <article class="cred-card">

                <h3>${esc(heading)}</h3>

                ${groups.map(([name, count]) => {

                    const pct = percent(
                        count, projects.length
                    );

                    return `
                        <div class="cred-bar-row">

                            <div class="cred-bar-label">

                                <span>
                                    ${esc(label(name))}
                                </span>

                                <strong>
                                    ${count} (${pct}%)
                                </strong>

                            </div>

                            <div class="cred-bar-track">

                                <div
                                    class="cred-bar-fill"
                                    style="
                                        width:${pct}%;
                                        background:${colour(name)}
                                    "
                                ></div>

                            </div>

                        </div>
                    `;

                }).join("")}

            </article>
        `;

    }

    function recommendationChart(projects) {

        const groups = groupBy(
            projects,
            "forecast_recommendation"
        );

        let offset = 0;

        const segments = groups.map(
            ([name, count]) => {

                const start = offset;

                offset += projects.length
                    ? count / projects.length * 100
                    : 0;

                return `
                    ${colour(name)}
                    ${start}% ${offset}%
                `;

            }
        );

        const gradient = segments.length
            ? "conic-gradient(" +
                segments.join(",") + ")"
            : "#e2e8f0";

        return `
            <article class="cred-card">

                <h3>Forecast recommendations</h3>

                <div class="cred-donut-layout">

                    <div
                        class="cred-donut"
                        style="background:${gradient}"
                    >

                        <div class="cred-donut-centre">

                            <strong>
                                ${projects.length}
                            </strong>

                            <span>Projects</span>

                        </div>

                    </div>

                    <div class="cred-legend">

                        ${groups.map(([name, count]) => `
                            <div class="cred-legend-row">

                                <i style="
                                    background:${colour(name)}
                                "></i>

                                <span>
                                    ${esc(label(name))}
                                </span>

                                <strong>${count}</strong>

                            </div>
                        `).join("")}

                    </div>

                </div>

            </article>
        `;

    }

    function scatterChart(projects) {

        const valid = projects.filter(p =>
            p.forecast_gap_days !== null &&
            p.forecast_gap_days !== undefined &&
            p.potential_spend_deferral_eur !== null &&
            p.potential_spend_deferral_eur !== undefined &&
            Number.isFinite(
                Number(p.forecast_gap_days)
            ) &&
            Number.isFinite(
                Number(p.potential_spend_deferral_eur)
            ) &&
            Number(p.potential_spend_deferral_eur) >= 0
        );

        const maxGap = Math.max(
            1,
            ...valid.map(p =>
                Math.abs(
                    Number(p.forecast_gap_days)
                )
            )
        );

        const maxExposure = Math.max(
            1,
            ...valid.map(p =>
                Number(
                    p.potential_spend_deferral_eur
                )
            )
        );

        const xMax = Math.max(
            10,
            Math.ceil(maxGap / 10) * 10
        );

        const yMax = Math.max(
            1000000,
            Math.ceil(
                maxExposure / 1000000
            ) * 1000000
        );

        const left = 75;
        const top = 25;
        const width = 460;
        const height = 220;

        const x = value =>
            left + value / xMax * width;

        const y = value =>
            top + height - value / yMax * height;

        let grid = "";

        for (let i = 0; i <= 4; i++) {

            const value = yMax * i / 4;

            grid += `
                <line
                    x1="${left}"
                    x2="${left + width}"
                    y1="${y(value)}"
                    y2="${y(value)}"
                    stroke="#e2e8f0"
                />

                <text
                    x="${left - 10}"
                    y="${y(value) + 4}"
                    text-anchor="end"
                    font-size="11"
                    fill="#526579"
                >
                    ${esc(money(value))}
                </text>
            `;

        }

        for (let i = 0; i <= 5; i++) {

            const value = xMax * i / 5;

            grid += `
                <text
                    x="${x(value)}"
                    y="${top + height + 20}"
                    text-anchor="middle"
                    font-size="11"
                    fill="#526579"
                >
                    ${Math.round(value)}
                </text>
            `;

        }

        return `
            <article class="cred-card">

                <h3>
                    Forecast discrepancy versus
                    financial exposure
                </h3>

                <svg
                    viewBox="0 0 560 300"
                    class="cred-scatter"
                    role="img"
                    aria-label="Forecast gap versus
                    potential annual spend deferral"
                >

                    ${grid}

                    <path
                        d="M${left} ${top}
                           V${top + height}
                           H${left + width}"
                        stroke="#94a3b8"
                        fill="none"
                    />

                    ${valid.map(p => `

                        <circle
                            cx="${x(Math.abs(
                                Number(p.forecast_gap_days)
                            ))}"
                            cy="${y(Number(
                                p.potential_spend_deferral_eur
                            ))}"
                            r="7"
                            fill="${colour(
                                p.forecast_recommendation
                            )}"
                            fill-opacity="0.75"
                            stroke="white"
                            stroke-width="1"
                        >

                            <title>
                                ${esc(p.project_name)}
                                | Gap:
                                ${esc(p.forecast_gap_days)}
                                days
                                | ${esc(money(
                                    p.potential_spend_deferral_eur
                                ))}
                            </title>

                        </circle>

                    `).join("")}

                    <text
                        x="305"
                        y="290"
                        text-anchor="middle"
                        font-size="12"
                        fill="#334e68"
                    >
                        Absolute forecast gap (days)
                    </text>

                </svg>

                <p class="cred-note">
                    Vertical axis: potential annual
                    spend deferral.
                    Hover over points for project details.
                    Overlapping projects may share a point.
                    ${valid.length} of ${projects.length}
                    projects plotted.
                </p>

            </article>
        `;

    }

    function credibilityMatrix(projects) {

        const sorted = [...projects].sort(
            (a, b) =>
                Number(a.priority_rank) -
                Number(b.priority_rank)
        );

        return `
            <article class="cred-card">

                <h3>Project credibility matrix</h3>

                <div class="cred-table-wrap">

                    <table class="cred-table">

                        <thead>
                            <tr>
                                <th>Project</th>
                                <th>Gap (days)</th>
                                <th>Evidence strength</th>
                                <th>Historical timing</th>
                                <th>Live evidence</th>
                                <th>Recommendation</th>
                            </tr>
                        </thead>

                        <tbody>

                            ${sorted.map(p => `

                                <tr>

                                    <td>
                                        ${esc(p.project_name)}
                                    </td>

                                    <td>
                                        ${esc(p.forecast_gap_days)}
                                    </td>

                                    <td>
                                        <span
                                            style="color:${colour(
                                                p.evidence_strength
                                            )}"
                                        >
                                            ${esc(label(
                                                p.evidence_strength
                                            ))}
                                        </span>
                                    </td>

                                    <td>
                                        ${esc(label(
                                            p.historical_timing_assessment
                                        ))}
                                    </td>

                                    <td>
                                        ${esc(label(
                                            p.live_evidence_status
                                        ))}
                                    </td>

                                    <td>
                                        <span
                                            style="color:${colour(
                                                p.forecast_recommendation
                                            )}"
                                        >
                                            ${esc(label(
                                                p.forecast_recommendation
                                            ))}
                                        </span>
                                    </td>

                                </tr>

                            `).join("")}

                        </tbody>

                    </table>

                </div>

            </article>
        `;

    }

    function reversalRegister(projects) {

        const sorted = [...projects].sort(
            (a, b) =>
                Number(a.priority_rank) -
                Number(b.priority_rank)
        );

        return `
            <article class="cred-card">

                <h3>Decision reversal register</h3>

                <p class="cred-note">
                    Evidence that could change the
                    current forecast recommendation.
                </p>

                ${sorted.map(p => `

                    <details class="cred-reversal">

                        <summary>

                            ${esc(p.project_name)}

                            <span style="
                                color:${colour(
                                    p.forecast_recommendation
                                )}
                            ">
                                ${esc(label(
                                    p.forecast_recommendation
                                ))}
                            </span>

                        </summary>

                        <h4>Current rationale</h4>

                        <p>
                            ${esc(p.recommendation_reason)}
                        </p>

                        <h4>Evidence required</h4>

                        <p>
                            ${esc(p.reversing_condition)}
                        </p>

                        <h4>Recommended action</h4>

                        <p>
                            ${esc(p.recommended_action)}
                        </p>

                    </details>

                `).join("")}

            </article>
        `;

    }

    function interventionRegister(projects) {

        const sorted = [...projects]
            .filter(p =>
                Number(p.required_assurance_hours) > 0
            )
            .sort((a, b) =>
                Number(a.priority_rank) -
                Number(b.priority_rank)
            );

        return `
            <article class="cred-card">

                <h3>Management intervention register</h3>

                <div class="cred-table-wrap">

                    <table class="cred-table">

                        <thead>
                            <tr>
                                <th>Priority</th>
                                <th>Project</th>
                                <th>Recommended action</th>
                                <th>Required hours</th>
                                <th>Allocated hours</th>
                                <th>Unfunded hours</th>
                            </tr>
                        </thead>

                        <tbody>

                            ${sorted.map(p => `

                                <tr>

                                    <td>
                                        ${esc(p.priority_rank)}
                                    </td>

                                    <td>
                                        ${esc(p.project_name)}
                                    </td>

                                    <td>
                                        ${esc(p.recommended_action)}
                                    </td>

                                    <td>
                                        ${esc(p.required_assurance_hours)}
                                    </td>

                                    <td>
                                        ${esc(p.allocated_assurance_hours)}
                                    </td>

                                    <td>
                                        ${esc(p.unfunded_assurance_hours)}
                                    </td>

                                </tr>

                            `).join("")}

                        </tbody>

                    </table>

                </div>

            </article>
        `;

    }

    function render(payload, target) {

        const projects = [...payload.projects];

        const total = projects.length;

        const conflicts = projects.filter(
            isConflict
        ).length;

        const escalations = projects.filter(
            isEscalated
        ).length;

        const adopted = projects.filter(
            p => Boolean(p.recommended_board_date)
        ).length;

        target.innerHTML = `

            <section class="cred-dashboard">

                <div class="cred-heading">

                    <h2>
                        Forecast Credibility Intelligence
                    </h2>

                    <p>
                        Assess forecast feasibility,
                        supporting evidence and
                        management intervention needs.
                    </p>

                    <small>
                        FICTIONAL OPERATIONAL PROJECTS
                    </small>

                </div>

                <div class="cred-kpis">

                    ${kpi(
                        "Forecast disagreement",
                        percent(conflicts, total) + "%",
                        conflicts + " of " + total +
                        " projects"
                    )}

                    ${kpi(
                        "Escalation rate",
                        percent(escalations, total) + "%",
                        escalations +
                        " projects require escalation"
                    )}

                    ${kpi(
                        "Dates recommended",
                        percent(adopted, total) + "%",
                        adopted +
                        " projects have recommended dates"
                    )}

                    ${kpi(
                        "Potential spend deferral",
                        money(
                            payload.summary
                            .total_potential_spend_deferral_eur
                        ),
                        "Illustrative annual exposure"
                    )}

                </div>

                <div class="cred-method-note">

                    <strong>
                        Interpretation and limitations
                    </strong>

                    <p>
                        Evidence strength is a rule-based
                        assessment, not a calibrated
                        probability of forecast accuracy.

                        Historical planning benchmarks
                        challenge timing feasibility but
                        do not establish whether project
                        manager or schedule forecasts
                        are historically more accurate.

                        Management retains decision
                        authority.
                    </p>

                </div>

                <div class="cred-grid">

                    ${recommendationChart(projects)}

                    ${distribution(
                        projects,
                        "evidence_strength",
                        "Evidence strength distribution"
                    )}

                    ${scatterChart(projects)}

                    ${distribution(
                        projects,
                        "historical_timing_assessment",
                        "Historical timing assessment"
                    )}

                </div>

                ${credibilityMatrix(projects)}

                ${distribution(
                    projects,
                    "live_evidence_status",
                    "Live external evidence assessment"
                )}

                ${reversalRegister(projects)}

                ${interventionRegister(projects)}

                <p class="cred-note">

                    Assessment timestamp:
                    ${esc(payload.assessment_timestamp)}

                    | Source: governance decision engine

                    | Historical planning proxy and
                    public external evidence

                </p>

            </section>
        `;

    }

    window.GovernanceCredibility = Object.freeze({
        render
    });

})();
