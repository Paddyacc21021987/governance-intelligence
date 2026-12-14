
(function () {

    "use strict";

    const esc = v =>
        String(v ?? "Not available")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");

    const num = v =>
        v !== null &&
        v !== undefined &&
        Number.isFinite(Number(v))
            ? Number(v)
            : null;

    const fmt = (v, digits = 0) =>
        num(v) === null
            ? "Not available"
            : new Intl.NumberFormat("en-IE", {
                maximumFractionDigits: digits
            }).format(Number(v));

    const money = v =>
        num(v) === null
            ? "Not available"
            : new Intl.NumberFormat("en-IE", {
                style: "currency",
                currency: "EUR",
                notation: "compact",
                maximumFractionDigits: 2
            }).format(Number(v));

    const pct = (n, d) =>
        d > 0
            ? (100 * n / d).toFixed(1) + "%"
            : "Not available";

    const sum = (rows, field) =>
        rows.reduce(
            (total, r) =>
                total + (num(r[field]) ?? 0),
            0
        );

    const sorted = rows =>
        [...rows].sort(
            (a, b) =>
                Number(a.priority_rank) -
                Number(b.priority_rank)
        );

    const heading = (title, subtitle) => `
        <header class="an-heading">
            <h2>${esc(title)}</h2>
            <p>${esc(subtitle)}</p>
        </header>
    `;

    const kpi = (title, value, note = "") => `
        <div class="an-kpi">
            <span>${esc(title)}</span>
            <strong>${esc(value)}</strong>
            <small>${esc(note)}</small>
        </div>
    `;

    const card = (title, body) => `
        <article class="an-card">
            <h3>${esc(title)}</h3>
            ${body}
        </article>
    `;

    const note = text => `
        <div class="an-note">
            ${esc(text)}
        </div>
    `;

    function table(headers, rows) {

        return `
            <div class="an-table-wrap">
                <table class="an-table">
                    <thead>
                        <tr>
                            ${headers.map(h =>
                                `<th>${esc(h)}</th>`
                            ).join("")}
                        </tr>
                    </thead>
                    <tbody>
                        ${rows.map(row => `
                            <tr>
                                ${row.map(v =>
                                    `<td>${esc(v)}</td>`
                                ).join("")}
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;
    }

    function bars(items, formatter = fmt) {

        const max = Math.max(
            1,
            ...items.map(i => Number(i.value) || 0)
        );

        return items.map(i => {

            const value = num(i.value);

            const width = value === null
                ? 0
                : Math.max(
                    0,
                    Math.min(100, value / max * 100)
                );

            const colours = {
                teal: "#0f766e",
                navy: "#102b46",
                red: "#b91c1c",
                amber: "#d97706",
                blue: "#2563eb"
            };

            return `
                <div class="an-bar">
                    <div class="an-bar-label">
                        <span>${esc(i.name)}</span>
                        <strong>
                            ${esc(formatter(value))}
                        </strong>
                    </div>
                    <div class="an-track">
                        <div style="
                            width:${width}%;
                            background:${
                                colours[i.colour] ||
                                colours.teal
                            }
                        "></div>
                    </div>
                </div>
            `;
        }).join("");
    }

    // ==============================================
    // HISTORICAL INTELLIGENCE
    // ==============================================

    function renderHistorical(payload, target) {

        const rows = window.GOVERNANCE_HISTORY;

        const records = sum(rows, "record_count");

        const recent = sum(rows, "recent_records");

        const valid = sum(rows, "valid_comparisons");

        const late = sum(rows, "late_decisions");

        const fi = sum(rows, "records_with_fi");

        const noFi = sum(
            rows,
            "records_without_valid_fi"
        );

        target.innerHTML = `
            <section class="an-dashboard">

                ${heading(
                    "Historical Intelligence",
                    "Public planning evidence and timing benchmarks"
                )}

                <div class="an-kpis">

                    ${kpi(
                        "Substantive decisions",
                        fmt(records),
                        "Full cleaned analytical population"
                    )}

                    ${kpi(
                        "Authority segments",
                        fmt(rows.length),
                        "Permission applications"
                    )}

                    ${kpi(
                        "Recent decisions",
                        fmt(recent),
                        "2021–2025"
                    )}

                    ${kpi(
                        "Recorded late-decision rate",
                        pct(late, valid),
                        fmt(valid) + " valid comparisons"
                    )}

                </div>

                ${note(
                    "Historical planning durations are a " +
                    "proxy for external readiness and timing " +
                    "feasibility, not historical Board approval " +
                    "durations or forecast accuracy."
                )}

                <div class="an-grid">

                    ${card(
                        "Highest historical P90 durations",
                        bars(
                            [...rows]
                                .sort((a,b) =>
                                    b.p90_days-a.p90_days
                                )
                                .slice(0,10)
                                .map(r => ({
                                    name:r.planning_authority,
                                    value:r.p90_days,
                                    colour:"navy"
                                })),
                            v => fmt(v,1) + " days"
                        )
                    )}

                    ${card(
                        "Highest recorded late-decision rates",
                        bars(
                            [...rows]
                                .filter(r =>
                                    num(r.late_rate_pct) !== null
                                )
                                .sort((a,b) =>
                                    b.late_rate_pct-a.late_rate_pct
                                )
                                .slice(0,10)
                                .map(r => ({
                                    name:r.planning_authority,
                                    value:r.late_rate_pct,
                                    colour:"amber"
                                })),
                            v => fmt(v,2) + "%"
                        )
                    )}

                </div>

                ${card(
                    "Further information evidence",
                    `
                    <div class="an-kpis">
                        ${kpi(
                            "Valid recorded FI requests",
                            fmt(fi),
                            pct(fi,records)
                        )}
                        ${kpi(
                            "No valid recorded FI request",
                            fmt(noFi),
                            "Not proof that FI was unnecessary"
                        )}
                    </div>
                    ${note(
                        "Missing further information dates " +
                        "must not be interpreted as evidence " +
                        "that no further information was requested."
                    )}
                    `
                )}

                ${card(
                    "Explore authority benchmarks",
                    `
                    <label for="an-authority">
                        Select planning authority
                    </label>

                    <select id="an-authority">
                        ${rows.map(r => `
                            <option value="${esc(r.segment_id)}">
                                ${esc(r.planning_authority)}
                            </option>
                        `).join("")}
                    </select>

                    <div id="an-authority-detail"></div>
                    `
                )}

                ${card(
                    "Historical versus recent timing",
                    table(
                        [
                            "Authority",
                            "Historical records",
                            "P50 days",
                            "P75 days",
                            "P90 days",
                            "Recent records",
                            "Recent P90",
                            "P90 change"
                        ],
                        [...rows]
                            .sort((a,b) =>
                                b.p90_days-a.p90_days
                            )
                            .map(r => [
                                r.planning_authority,
                                fmt(r.record_count),
                                fmt(r.p50_days,1),
                                fmt(r.p75_days,1),
                                fmt(r.p90_days,1),
                                fmt(r.recent_records),
                                fmt(r.recent_p90_days,1),
                                fmt(r.p90_change_days,1)
                            ])
                    )
                )}

                ${card(
                    "Why normalisation matters",
                    table(
                        [
                            "Authority",
                            "Late decisions",
                            "Valid comparisons",
                            "Late rate",
                            "Recent late rate"
                        ],
                        [...rows]
                            .sort((a,b) =>
                                b.late_decisions-a.late_decisions
                            )
                            .map(r => [
                                r.planning_authority,
                                fmt(r.late_decisions),
                                fmt(r.valid_comparisons),
                                fmt(r.late_rate_pct,2) + "%",
                                fmt(r.recent_late_rate_pct,2) + "%"
                            ])
                    )
                    + note(
                        "Raw late-decision counts are influenced " +
                        "by application volume. Compare rates " +
                        "and valid denominators, while considering " +
                        "recording and due-date differences."
                    )
                )}

                <p class="an-source">
                    Source: National Planning Applications
                    Database, Department of Housing, Local
                    Government and Heritage.
                    Stored aggregate summary, version 1.0.
                    <a href="https://data.gov.ie/dataset/national-planning-applications"
                       target="_blank" rel="noopener noreferrer">
                        Public dataset
                    </a>
                </p>

            </section>
        `;

        const select = target.querySelector(
            "#an-authority"
        );

        const detail = target.querySelector(
            "#an-authority-detail"
        );

        function showAuthority() {

            const r = rows.find(
                x => x.segment_id === select.value
            );

            if (!r) return;

            detail.innerHTML = `
                <div class="an-kpis">

                    ${kpi(
                        "Median",
                        fmt(r.p50_days,1) + " days"
                    )}

                    ${kpi(
                        "P75",
                        fmt(r.p75_days,1) + " days"
                    )}

                    ${kpi(
                        "P90",
                        fmt(r.p90_days,1) + " days"
                    )}

                    ${kpi(
                        "Recent P90",
                        fmt(r.recent_p90_days,1) + " days"
                    )}

                </div>

                ${table(
                    ["Metric","Result"],
                    [
                        ["Segment",r.segment_id],
                        ["Application type",r.application_type],
                        ["Historical population",fmt(r.record_count)],
                        ["Recent population",fmt(r.recent_records)],
                        ["Recent sample status",r.recent_sample_status],
                        ["Recorded FI requests",fmt(r.records_with_fi)],
                        ["FI median days",fmt(r.p50_days_with_fi,1)],
                        ["No valid FI median days",fmt(r.p50_days_without_valid_fi,1)],
                        ["FI evidence status",r.fi_evidence_status],
                        ["Due-date coverage",fmt(r.due_date_coverage_pct,2)+"%"],
                        ["Decision-to-grant median days",fmt(r.grant_p50_days,1)]
                    ]
                )}

                ${note(
                    "Percentiles describe historical " +
                    "populations. They are not guaranteed " +
                    "future durations. Decision-to-grant " +
                    "timing is a separate stage."
                )}
            `;
        }

        select.addEventListener(
            "change", showAuthority
        );

        showAuthority();
    }

    // ==============================================
    // CAPITAL DELIVERY IMPACT
    // ==============================================

    function renderImpact(payload, target) {

        const rows = [...payload.projects];

        const total = sum(
            rows,
            "potential_spend_deferral_eur"
        );

        const exposed = rows.filter(
            p => p.annual_completion_exposure === true
        );

        const funded = rows.filter(
            p => Number(p.allocated_assurance_hours) > 0
        );

        const covered = sum(
            funded,
            "potential_spend_deferral_eur"
        );

        const ranked = [...rows].sort(
            (a,b) =>
                b.potential_spend_deferral_eur -
                a.potential_spend_deferral_eur
        );

        target.innerHTML = `
            <section class="an-dashboard">

                ${heading(
                    "Capital Delivery Impact",
                    "Illustrative consequences of Board approval forecast movements"
                )}

                <div class="an-kpis">

                    ${kpi(
                        "Potential spend deferral",
                        money(total),
                        "Illustrative annual exposure"
                    )}

                    ${kpi(
                        "Completion commitments exposed",
                        fmt(exposed.length),
                        pct(exposed.length,rows.length)
                        + " of projects"
                    )}

                    ${kpi(
                        "Exposure covered by allocated assurance",
                        money(covered),
                        pct(covered,total)
                        + " of potential spend deferral"
                    )}

                    ${kpi(
                        "Exposure outside allocated assurance",
                        money(total-covered),
                        "Includes projects without allocated hours"
                    )}

                </div>

                ${note(
                    "These are modelled scenario exposures " +
                    "for fictional projects, not actual " +
                    "financial losses or confirmed delays. " +
                    "Allocated assurance does not mean " +
                    "the exposure has been mitigated."
                )}

                ${card(
                    "Board approval dependency chain",
                    `
                    <div class="an-chain">
                        ${[
                            "Board approval",
                            "Procurement and award",
                            "Construction start",
                            "Completion",
                            "Commissioning and handover"
                        ].map((s,i) => `
                            <div>${esc(s)}</div>
                            ${i<4 ? "<span>→</span>" : ""}
                        `).join("")}
                    </div>
                    <p class="an-source">
                        Conceptual dependency chain.
                        Float, recovery and project-specific
                        dependencies influence downstream impact.
                    </p>
                    `
                )}

                ${card(
                    "Potential spend deferral by project",
                    bars(
                        ranked.map(p => ({
                            name:p.project_name,
                            value:p.potential_spend_deferral_eur,
                            colour:
                                p.allocated_assurance_hours>0
                                    ? "teal" : "amber"
                        })),
                        money
                    )
                    + note(
                        "Teal: allocated assurance. " +
                        "Amber: no allocated assurance."
                    )
                )}

                ${card(
                    "Annual completion commitments exposed",
                    table(
                        [
                            "Project",
                            "Forecast gap",
                            "Forecast decision",
                            "Potential spend deferral",
                            "Allocated hours"
                        ],
                        exposed.map(p => [
                            p.project_name,
                            fmt(p.forecast_gap_days)+" days",
                            p.forecast_recommendation,
                            money(p.potential_spend_deferral_eur),
                            p.allocated_assurance_hours
                        ])
                    )
                )}

                ${card(
                    "Capital impact register",
                    table(
                        [
                            "Project",
                            "Schedule Board date",
                            "PM Board date",
                            "Recommended date",
                            "Potential deferral",
                            "Completion exposure"
                        ],
                        ranked.map(p => [
                            p.project_name,
                            String(p.schedule_board_date ?? "").slice(0,10),
                            String(p.pm_board_date ?? "").slice(0,10),
                            p.recommended_board_date
                                ? String(p.recommended_board_date).slice(0,10)
                                : "Not adopted",
                            money(p.potential_spend_deferral_eur),
                            p.annual_completion_exposure
                                ? "Yes" : "No"
                        ])
                    )
                )}

                <p class="an-source">
                    Assessment timestamp:
                    ${esc(payload.assessment_timestamp)}
                </p>

            </section>
        `;
    }

    // ==============================================
    // ASSURANCE ALLOCATION
    // ==============================================

    function allocateScenario(projects, capacity) {

        let remaining = capacity;

        return sorted(projects).map(p => {

            const required = Number(
                p.required_assurance_hours
            );

            if (
                !Number.isFinite(required) ||
                required < 0
            ) {
                throw new Error(
                    "Invalid assurance requirement"
                );
            }

            const allocated =
                required <= remaining
                    ? required
                    : 0;

            remaining -= allocated;

            return {
                ...p,
                scenario_allocated:allocated,
                scenario_unfunded:required-allocated,
                scenario_remaining:remaining
            };
        });
    }

    function renderAssurance(payload, target) {

        const rows = sorted(payload.projects);

        const s = payload.summary;

        const actualCapacity = num(
            payload.source_metadata.capacity
        );

        // If capacity is not returned, use allocated
        // hours as the scenario starting value.
        // Do not claim this is the available budget.

        const startingCapacity =
            actualCapacity ?? s.allocated_hours;

        target.innerHTML = `
            <section class="an-dashboard">

                ${heading(
                    "Assurance Allocation",
                    "Prioritise limited governance review capacity"
                )}

                <div class="an-kpis">

                    ${kpi(
                        "Required hours",
                        fmt(s.required_hours)
                    )}

                    ${kpi(
                        "Allocated hours",
                        fmt(s.allocated_hours)
                    )}

                    ${kpi(
                        "Unfunded hours",
                        fmt(s.unfunded_hours)
                    )}

                    ${kpi(
                        "Demand funded",
                        pct(s.allocated_hours,s.required_hours)
                    )}

                </div>

                ${card(
                    "Current assurance allocation",
                    table(
                        [
                            "Priority",
                            "Project",
                            "Intervention",
                            "Required",
                            "Allocated",
                            "Unfunded",
                            "Allocation status"
                        ],
                        rows.map(p => [
                            p.priority_rank,
                            p.project_name,
                            "L"+p.intervention_level,
                            p.required_assurance_hours,
                            p.allocated_assurance_hours,
                            p.unfunded_assurance_hours,
                            p.allocation_status
                        ])
                    )
                )}

                ${card(
                    "Interactive assurance capacity scenario",
                    `
                    ${note(
                        "WHAT-IF SCENARIO ONLY. " +
                        "Uses the current assessment's priority " +
                        "order and complete-package allocation. " +
                        "Does not refresh evidence, modify the " +
                        "Google Sheet or approve resources."
                    )}

                    <label for="an-capacity">
                        Scenario capacity in hours
                    </label>

                    <div class="an-slider">

                        <input
                            id="an-capacity"
                            type="range"
                            min="0"
                            max="${Math.max(
                                100,
                                Math.ceil(s.required_hours),
                                Math.ceil(startingCapacity)
                            )}"
                            step="1"
                            value="${startingCapacity}"
                        >

                        <strong id="an-capacity-label"></strong>

                    </div>

                    <button id="an-reset" type="button">
                        Reset scenario
                    </button>

                    <div id="an-scenario-result"></div>
                    `
                )}

                ${card(
                    "Unfunded management interventions",
                    table(
                        [
                            "Project",
                            "Unfunded hours",
                            "Recommended action",
                            "Evidence required"
                        ],
                        rows
                            .filter(p =>
                                p.unfunded_assurance_hours>0
                            )
                            .map(p => [
                                p.project_name,
                                p.unfunded_assurance_hours,
                                p.recommended_action,
                                p.reversing_condition
                            ])
                    )
                )}

                ${note(
                    "Management must approve the resource " +
                    "allocation. Where a complete assurance " +
                    "package cannot be funded, the unmet " +
                    "requirement remains visible."
                )}

                <p class="an-source">
                    Assessment timestamp:
                    ${esc(payload.assessment_timestamp)}
                </p>

            </section>
        `;

        const slider = target.querySelector(
            "#an-capacity"
        );

        const output = target.querySelector(
            "#an-scenario-result"
        );

        const capacityLabel = target.querySelector(
            "#an-capacity-label"
        );

        function updateScenario() {

            const capacity = Number(slider.value);

            capacityLabel.textContent =
                capacity + " hours";

            const scenario = allocateScenario(
                rows, capacity
            );

            const allocated = sum(
                scenario,"scenario_allocated"
            );

            const unfunded = sum(
                scenario,"scenario_unfunded"
            );

            const funded = scenario.filter(
                p => p.scenario_allocated>0
            );

            output.innerHTML = `
                <div class="an-kpis">

                    ${kpi(
                        "Scenario allocated",
                        fmt(allocated)+"h"
                    )}

                    ${kpi(
                        "Scenario unfunded",
                        fmt(unfunded)+"h"
                    )}

                    ${kpi(
                        "Unused capacity",
                        fmt(capacity-allocated)+"h"
                    )}

                    ${kpi(
                        "Projects funded",
                        fmt(funded.length)
                    )}

                </div>

                ${card(
                    "Scenario exposure coverage",
                    money(sum(
                        funded,
                        "potential_spend_deferral_eur"
                    ))
                )}

                ${table(
                    [
                        "Priority",
                        "Project",
                        "Required",
                        "Current allocation",
                        "Scenario allocation",
                        "Scenario unfunded"
                    ],
                    scenario.map(p => [
                        p.priority_rank,
                        p.project_name,
                        p.required_assurance_hours,
                        p.allocated_assurance_hours,
                        p.scenario_allocated,
                        p.scenario_unfunded
                    ])
                )}
            `;
        }

        slider.addEventListener(
            "input", updateScenario
        );

        target.querySelector(
            "#an-reset"
        ).addEventListener("click", () => {

            slider.value = startingCapacity;
            updateScenario();
        });

        updateScenario();
    }

    window.GovernanceAnalytics = Object.freeze({
        renderHistorical,
        renderImpact,
        renderAssurance,
        allocateScenario
    });

})();
