
(function () {
    "use strict";

    const escapeHTML = value =>
        String(value ?? "—")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");

    const money = value => {
        if (value === null || value === undefined) {
            return "—";
        }

        const number = Number(value);

        if (!Number.isFinite(number)) {
            return "—";
        }

        return new Intl.NumberFormat("en-IE", {
            style: "currency",
            currency: "EUR",
            maximumFractionDigits: 2,
            notation: "compact"
        }).format(number);
    };

    const formatDate = value => {
        if (!value) return "Not adopted";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return escapeHTML(value);
        }

        return date.toLocaleDateString("en-IE", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            timeZone: "UTC"
        });
    };

    function render(payload, target) {

        const projects = [...payload.projects];

        let selectedId = null;

        const conflicts = projects.filter(
            p => Number(p.forecast_gap_days) !== 0
        ).length;

        const escalations = projects.filter(
            p => String(p.forecast_recommendation)
                .toUpperCase().includes("ESCALATE")
        ).length;

        const adopted = projects.filter(
            p => Boolean(p.recommended_board_date)
        ).length;

        target.innerHTML = `
            <section class="approval-tracker">

                <div class="approval-heading">
                    <h2>Board Approval Tracker</h2>
                    <p>
                        Reconcile competing forecasts,
                        investigate evidence and identify
                        management actions.
                    </p>
                    <small>
                        FICTIONAL OPERATIONAL PROJECTS
                    </small>
                </div>

                <div class="approval-kpis">

                    <div class="approval-kpi">
                        <span>Projects</span>
                        <strong>${projects.length}</strong>
                    </div>

                    <div class="approval-kpi">
                        <span>Forecast conflicts</span>
                        <strong>${conflicts}</strong>
                    </div>

                    <div class="approval-kpi">
                        <span>Require escalation</span>
                        <strong>${escalations}</strong>
                    </div>

                    <div class="approval-kpi">
                        <span>Dates recommended</span>
                        <strong>${adopted}</strong>
                    </div>

                </div>

                <div class="approval-filters">

                    <label>
                        Search projects
                        <input
                            id="approval-search"
                            type="search"
                            placeholder="Project name or ID"
                        >
                    </label>

                    <label>
                        Forecast status
                        <select id="approval-decision">
                            <option value="all">
                                All decisions
                            </option>
                        </select>
                    </label>

                    <label>
                        Forecast conflicts
                        <select id="approval-conflict">
                            <option value="all">
                                All projects
                            </option>
                            <option value="conflict">
                                Conflicts only
                            </option>
                            <option value="aligned">
                                Aligned forecasts
                            </option>
                        </select>
                    </label>

                    <label>
                        Sort by
                        <select id="approval-sort">
                            <option value="priority">
                                Assurance priority
                            </option>
                            <option value="gap">
                                Largest forecast gap
                            </option>
                            <option value="exposure">
                                Largest spend deferral
                            </option>
                            <option value="name">
                                Project name
                            </option>
                        </select>
                    </label>

                </div>

                <p id="approval-count"></p>

                <div class="approval-table-wrap">

                    <table class="approval-table">
                        <thead>
                            <tr>
                                <th>Priority</th>
                                <th>Project</th>
                                <th>Schedule date</th>
                                <th>PM date</th>
                                <th>Gap (days)</th>
                                <th>Recommended date</th>
                                <th>Decision</th>
                                <th>Evidence</th>
                                <th>Intervention</th>
                            </tr>
                        </thead>

                        <tbody id="approval-rows"></tbody>

                    </table>

                </div>

                <div id="approval-detail"></div>

            </section>
        `;

        const search = target.querySelector(
            "#approval-search"
        );

        const decision = target.querySelector(
            "#approval-decision"
        );

        const conflict = target.querySelector(
            "#approval-conflict"
        );

        const sort = target.querySelector(
            "#approval-sort"
        );

        const rows = target.querySelector(
            "#approval-rows"
        );

        const detail = target.querySelector(
            "#approval-detail"
        );

        const count = target.querySelector(
            "#approval-count"
        );

        const decisions = [...new Set(
            projects.map(
                p => p.forecast_recommendation
            ).filter(Boolean)
        )].sort();

        decisions.forEach(value => {

            const option = document.createElement(
                "option"
            );

            option.value = value;
            option.textContent = value;

            decision.appendChild(option);

        });

        function showDetail(p) {

            if (!p) {

                detail.innerHTML = `
                    <p>Select a project to investigate
                    its forecast and supporting evidence.</p>
                `;

                return;
            }

            const field = (label, value) => `
                <div class="approval-detail-field">
                    <span>${escapeHTML(label)}</span>
                    <strong>${escapeHTML(value)}</strong>
                </div>
            `;

            detail.innerHTML = `

                <article class="approval-detail-card">

                    <h3>${escapeHTML(p.project_name)}</h3>

                    <p>
                        ${escapeHTML(p.project_id)}
                        | Priority
                        ${escapeHTML(p.priority_rank)}
                    </p>

                    <div class="approval-detail-grid">

                        ${field(
                            "Forecast recommendation",
                            p.forecast_recommendation
                        )}

                        ${field(
                            "Recommended Board date",
                            formatDate(
                                p.recommended_board_date
                            )
                        )}

                        ${field(
                            "Evidence strength",
                            p.evidence_strength
                        )}

                        ${field(
                            "Forecast gap (days)",
                            p.forecast_gap_days
                        )}

                        ${field(
                            "Potential spend deferral",
                            money(
                                p.potential_spend_deferral_eur
                            )
                        )}

                        ${field(
                            "Annual completion exposure",
                            p.annual_completion_exposure
                                ? "Yes" : "No"
                        )}

                        ${field(
                            "Historical timing assessment",
                            p.historical_timing_assessment
                        )}

                        ${field(
                            "Historical benchmark",
                            p.benchmark_source
                        )}

                        ${field(
                            "Live evidence status",
                            p.live_evidence_status
                        )}

                        ${field(
                            "Intervention level",
                            p.intervention_level
                        )}

                        ${field(
                            "Required assurance hours",
                            p.required_assurance_hours
                        )}

                        ${field(
                            "Allocated assurance hours",
                            p.allocated_assurance_hours
                        )}

                        ${field(
                            "Unfunded assurance hours",
                            p.unfunded_assurance_hours
                        )}

                        ${field(
                            "Allocation status",
                            p.allocation_status
                        )}

                    </div>

                    <h4>Why this forecast recommendation?</h4>

                    <p>
                        ${escapeHTML(
                            p.recommendation_reason
                        )}
                    </p>

                    <h4>Live evidence assessment</h4>

                    <p>
                        ${escapeHTML(
                            p.live_evidence_reason
                        )}
                    </p>

                    <h4>Recommended management action</h4>

                    <p>
                        ${escapeHTML(
                            p.recommended_action
                        )}
                    </p>

                    <h4>What could change the decision?</h4>

                    <p>
                        ${escapeHTML(
                            p.reversing_condition
                        )}
                    </p>

                    <h4>Assurance allocation rationale</h4>

                    <p>
                        ${escapeHTML(
                            p.allocation_reason
                        )}
                    </p>

                </article>
            `;
        }

        function update() {

            const query = search.value
                .trim().toLowerCase();

            const filtered = projects.filter(p => {

                const text = (
                    p.project_id + " " + p.project_name
                ).toLowerCase();

                const gap = Number(
                    p.forecast_gap_days
                );

                return (
                    text.includes(query) &&

                    (
                        decision.value === "all" ||
                        p.forecast_recommendation
                            === decision.value
                    ) &&

                    (
                        conflict.value === "all" ||
                        (
                            conflict.value === "conflict"
                            && gap !== 0
                        ) ||
                        (
                            conflict.value === "aligned"
                            && gap === 0
                        )
                    )
                );
            });

            filtered.sort((a, b) => {

                if (sort.value === "gap") {

                    return Math.abs(
                        Number(b.forecast_gap_days)
                    ) - Math.abs(
                        Number(a.forecast_gap_days)
                    );
                }

                if (sort.value === "exposure") {

                    return Number(
                        b.potential_spend_deferral_eur
                    ) - Number(
                        a.potential_spend_deferral_eur
                    );
                }

                if (sort.value === "name") {

                    return String(a.project_name)
                        .localeCompare(
                            String(b.project_name)
                        );
                }

                return Number(a.priority_rank)
                    - Number(b.priority_rank);

            });

            count.textContent =
                `Showing ${filtered.length} of ` +
                `${projects.length} projects`;

            rows.innerHTML = filtered.map(p => `

                <tr>

                    <td>
                        ${escapeHTML(p.priority_rank)}
                    </td>

                    <td>
                        <button
                            type="button"
                            class="approval-project-button"
                            data-project="${escapeHTML(
                                p.project_id
                            )}"
                        >
                            ${escapeHTML(p.project_name)}
                        </button>
                    </td>

                    <td>
                        ${formatDate(p.schedule_board_date)}
                    </td>

                    <td>
                        ${formatDate(p.pm_board_date)}
                    </td>

                    <td>
                        ${escapeHTML(p.forecast_gap_days)}
                    </td>

                    <td>
                        ${formatDate(
                            p.recommended_board_date
                        )}
                    </td>

                    <td>
                        ${escapeHTML(
                            p.forecast_recommendation
                        )}
                    </td>

                    <td>
                        ${escapeHTML(p.evidence_strength)}
                    </td>

                    <td>
                        ${escapeHTML(p.intervention_level)}
                    </td>

                </tr>

            `).join("");

            if (!filtered.length) {

                rows.innerHTML = `
                    <tr>
                        <td colspan="9">
                            No matching projects.
                        </td>
                    </tr>
                `;
            }

            const selected = filtered.find(
                p => p.project_id === selectedId
            ) || filtered[0];

            selectedId = selected
                ? selected.project_id
                : null;

            showDetail(selected);

        }

        rows.addEventListener("click", event => {

            const button = event.target.closest(
                "[data-project]"
            );

            if (!button) return;

            selectedId = button.dataset.project;

            showDetail(
                projects.find(
                    p => p.project_id === selectedId
                )
            );

        });

        search.addEventListener("input", update);
        decision.addEventListener("change", update);
        conflict.addEventListener("change", update);
        sort.addEventListener("change", update);

        update();

    }

    window.GovernanceApprovals = Object.freeze({
        render
    });

})();
