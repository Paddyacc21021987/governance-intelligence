
"use strict";

window.GovernanceOverview = (() => {

    const colours = {
        navy: "#102b46",
        teal: "#0f766e",
        red: "#dc2626",
        amber: "#d97706",
        orange: "#ea580c",
        blue: "#2563eb",
        grey: "#94a3b8"
    };

    function escapeHTML(value) {

        return String(value ?? "Not available")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function money(value) {

        return new Intl.NumberFormat("en-IE", {
            style: "currency",
            currency: "EUR",
            notation: "compact",
            maximumFractionDigits: 2
        }).format(value);
    }

    function number(value) {

        return new Intl.NumberFormat("en-IE")
            .format(value);
    }

    function kpi(label, value, tone = "") {

        return `
            <div class="kpi-card">
                <div class="kpi-label">
                    ${escapeHTML(label)}
                </div>
                <div class="kpi-value ${tone}">
                    ${escapeHTML(value)}
                </div>
            </div>
        `;
    }

    function donut(items, total) {

        let offset = 0;

        const segments = items.map(item => {

            const start = offset;

            offset += total
                ? item.count / total * 100
                : 0;

            return `${item.colour} ${start}% ${offset}%`;

        });

        const gradient = total
            ? `conic-gradient(${segments.join(",")})`
            : "#e2e8f0";

        return `
            <div class="donut"
                 role="img"
                 aria-label="Forecast recommendation distribution"
                 style="background:${gradient}">
                <div class="donut-centre">
                    <strong>${total}</strong>
                    <span>Projects</span>
                </div>
            </div>

            <div class="chart-legend">
                ${items.map(item => `
                    <div class="legend-row">
                        <span class="legend-dot"
                              style="background:${item.colour}">
                        </span>
                        <span>${escapeHTML(item.label)}</span>
                        <strong>${item.count}</strong>
                    </div>
                `).join("")}
            </div>
        `;
    }

    function interventionChart(projects) {

        const levels = [
            {level: 1, label: "Routine", colour: colours.teal},
            {level: 2, label: "Targeted", colour: colours.amber},
            {level: 3, label: "Enhanced", colour: colours.orange},
            {level: 4, label: "Priority", colour: colours.red}
        ];

        const counts = levels.map(item => ({
            ...item,
            count: projects.filter(
                p => Number(p.intervention_level)
                    === item.level
            ).length
        }));

        const maximum = Math.max(
            1,
            ...counts.map(item => item.count)
        );

        return `
            <div class="column-chart">
                ${counts.map(item => `
                    <div class="column-item">
                        <div class="column-track">
                            <div class="column-bar"
                                 style="
                                 height:${item.count / maximum * 100}%;
                                 background:${item.colour}">
                                <span>${item.count}</span>
                            </div>
                        </div>
                        <strong>L${item.level}</strong>
                        <small>${item.label}</small>
                    </div>
                `).join("")}
            </div>
        `;
    }

    function exposureChart(projects) {

        const ranked = [...projects]
            .sort((a, b) =>
                b.potential_spend_deferral_eur -
                a.potential_spend_deferral_eur
            );

        const maximum = Math.max(
            1,
            ...ranked.map(
                p => p.potential_spend_deferral_eur
            )
        );

        return ranked.map(p => {

            const amount = p.potential_spend_deferral_eur;

            const width = Math.max(
                0,
                amount / maximum * 100
            );

            const funded =
                p.allocated_assurance_hours > 0;

            return `
                <div class="exposure-row">
                    <div class="exposure-label">
                        <span>
                            ${escapeHTML(p.project_name)}
                        </span>
                        <strong>${money(amount)}</strong>
                    </div>
                    <div class="horizontal-track">
                        <div class="horizontal-bar"
                             style="
                             width:${width}%;
                             background:${funded
                                ? colours.teal
                                : colours.amber}">
                        </div>
                    </div>
                </div>
            `;
        }).join("");
    }

    function priorityTable(projects) {

        const ranked = [...projects].sort(
            (a, b) => a.priority_rank - b.priority_rank
        );

        return `
            <div class="table-scroll">
                <table class="management-table">
                    <thead>
                        <tr>
                            <th>Rank</th>
                            <th>Project</th>
                            <th>Forecast decision</th>
                            <th>Level</th>
                            <th>Required</th>
                            <th>Allocated</th>
                            <th>Unfunded</th>
                            <th>Potential deferral</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${ranked.map(p => `
                            <tr>
                                <td>${escapeHTML(p.priority_rank)}</td>
                                <td>
                                    <strong>
                                        ${escapeHTML(p.project_name)}
                                    </strong>
                                    <small>
                                        ${escapeHTML(p.project_id)}
                                    </small>
                                </td>
                                <td>
                                    ${escapeHTML(p.forecast_recommendation)}
                                </td>
                                <td>
                                    <span class="level level-${Number(p.intervention_level)}">
                                        L${escapeHTML(p.intervention_level)}
                                    </span>
                                </td>
                                <td>${p.required_assurance_hours}h</td>
                                <td>${p.allocated_assurance_hours}h</td>
                                <td class="${p.unfunded_assurance_hours > 0
                                    ? "negative" : ""}">
                                    ${p.unfunded_assurance_hours}h
                                </td>
                                <td>
                                    ${money(p.potential_spend_deferral_eur)}
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;
    }

    function render(payload, target) {

        const s = payload.summary;
        const projects = payload.projects;
        const source = payload.source_metadata.live_source;

        const conflicts = projects.filter(
            p => Number(p.forecast_gap_days) !== 0
        ).length;

        const fundedPercentage = s.required_hours
            ? s.allocated_hours / s.required_hours * 100
            : 100;

        const recommendationMap = new Map();

        projects.forEach(p => {

            const label = p.forecast_recommendation;

            recommendationMap.set(
                label,
                (recommendationMap.get(label) || 0) + 1
            );

        });

        const recommendationColours = {
            "ESCALATE": colours.red,
            "ADOPT PM": colours.teal,
            "ADOPT SCHEDULE": colours.blue,
            "REVISED DATE": colours.amber
        };

        const recommendations = [
            ...recommendationMap.entries()
        ].map(([label, count]) => ({
            label,
            count,
            colour: recommendationColours[label]
                || colours.grey
        }));

        target.innerHTML = `

            <section class="decision-panel">

                <div class="eyebrow">
                    PRIMARY MANAGEMENT DECISION
                </div>

                <h2>Monthly governance assurance allocation</h2>

                <p>
                    Decision owner: Capital Programme Controls
                    Manager. Approval by noon on the first
                    working Monday of each month.
                </p>

                <strong>
                    Recommended allocation:
                    ${s.allocated_hours} hours across
                    ${s.funded_projects} projects.
                </strong>

                <p>
                    ${s.unfunded_hours > 0
                        ? `${s.unfunded_hours} hours of identified
                           assurance demand remain unfunded
                           and require management review.`
                        : "All identified assurance demand is funded."}
                </p>

            </section>

            <section class="kpi-grid">

                ${kpi("Projects assessed", s.projects)}

                ${kpi("Forecast conflicts",
                    conflicts, "warning")}

                ${kpi("Potential spend deferral",
                    money(s.total_potential_spend_deferral_eur),
                    "negative")}

                ${kpi("Annual completion exposures",
                    s.annual_completion_exposures,
                    "negative")}

                ${kpi("Funded projects",
                    s.funded_projects, "positive")}

                ${kpi("Exposure covered by allocated assurance",
                    money(s.financial_exposure_reviewed_eur),
                    "positive")}

            </section>

            <section class="panel dashboard-panel">

                <h2>Assurance resource allocation</h2>

                <div class="resource-grid">

                    ${kpi("Required", s.required_hours + "h")}

                    ${kpi("Allocated",
                        s.allocated_hours + "h", "positive")}

                    ${kpi("Unfunded",
                        s.unfunded_hours + "h", "negative")}

                </div>

                <div class="resource-track">

                    <div class="funded-bar"
                         style="width:${fundedPercentage}%">
                    </div>

                    <div class="unfunded-bar"
                         style="width:${100-fundedPercentage}%">
                    </div>

                </div>

                <p class="muted">
                    ${s.required_hours
                        ? fundedPercentage.toFixed(1) +
                          "% of identified demand funded"
                        : "No additional assurance demand identified"}
                </p>

            </section>

            <div class="chart-grid">

                <section class="panel dashboard-panel">

                    <h2>Forecast recommendations</h2>

                    ${donut(recommendations, projects.length)}

                </section>

                <section class="panel dashboard-panel">

                    <h2>Governance intervention profile</h2>

                    ${interventionChart(projects)}

                </section>

            </div>

            <section class="panel dashboard-panel">

                <h2>Potential expenditure deferral</h2>

                <p class="muted">
                    Scenario-based annual expenditure exposure,
                    not actual financial loss.
                    Teal: funded assurance.
                    Amber: no funded assurance.
                </p>

                ${exposureChart(projects)}

            </section>

            <section class="panel dashboard-panel">

                <h2>Prioritised management interventions</h2>

                ${priorityTable(projects)}

            </section>

            <section class="panel dashboard-panel">

                <h2>Evidence and source verification</h2>

                <div class="resource-grid">

                    ${kpi("Public source records",
                        number(source.records))}

                    ${kpi("Relevant records retained",
                        number(source.records_retained))}

                    ${kpi("Historical segments",
                        payload.source_metadata.historical_segments)}

                </div>

                <p>
                    Publisher:
                    ${escapeHTML(source.publisher)}
                </p>

                <p>
                    Source verified:
                    ${escapeHTML(source.source_verified_at)}
                </p>

                <p>
                    Publisher last modified:
                    ${escapeHTML(source.last_modified)}
                </p>

                <p>
                    Retrieval:
                    ${escapeHTML(source.retrieval_method)}
                    | HTTP ${escapeHTML(source.http_status)}
                </p>

                <p>
                    Backend execution:
                    ${escapeHTML(payload.source_metadata.execution_seconds)}
                    seconds
                </p>

                <p class="muted">
                    ${escapeHTML(payload.decision_notice)}
                </p>

            </section>

        `;
    }

    return Object.freeze({render});

})();
