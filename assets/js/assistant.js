
(function () {

    "use strict";

    let running = false;

    const examples = [

        [
            "allocation",
            "What assurance allocation should management approve this month?"
        ],

        [
            "forecast",
            "Which Board approval forecast should management adopt for CP003 and why?"
        ],

        [
            "impact",
            "What is the potential annual capital expenditure and completion impact?"
        ],

        [
            "historical",
            "Compare historical planning P90 durations for Carlow and Cork County."
        ],

        [
            "historical",
            "Why can raw late planning decision counts be misleading?"
        ],

        [
            "scenario",
            "What happens if assurance capacity increases to 52 hours?"
        ],

        [
            "evidence",
            "What live NBCO evidence supports the current portfolio assessment?"
        ],

        [
            "general",
            "Who won the football match?"
        ]
    ];

    

    function renderFormattedAnswer(target, value) {

        target.replaceChildren();

        const lines = String(value ?? "")
            .split(/\r?\n/);

        function inline(parent, text) {

            String(text)
                .split(/(\*\*[^*]+\*\*)/g)
                .forEach(part => {

                    if (
                        part.startsWith("**") &&
                        part.endsWith("**")
                    ) {

                        const strong =
                            document.createElement("strong");

                        strong.textContent =
                            part.slice(2, -2);

                        parent.appendChild(strong);

                    } else {

                        parent.appendChild(
                            document.createTextNode(part)
                        );
                    }
                });
        }

        let list = null;

        for (let i = 0; i < lines.length; i++) {

            const line = lines[i].trim();

            if (!line) {
                list = null;
                continue;
            }

            // Markdown tables

            if (
                line.startsWith("|") &&
                i + 1 < lines.length &&
                /^\|?[\s:|-]+\|?$/
                    .test(lines[i + 1].trim())
            ) {

                const wrapper =
                    document.createElement("div");

                wrapper.className = "ai-table-wrap";

                const table =
                    document.createElement("table");

                function addRow(text, header) {

                    const row =
                        document.createElement("tr");

                    text.replace(/^\||\|$/g, "")
                        .split("|")
                        .forEach(cell => {

                            const element =
                                document.createElement(
                                    header ? "th" : "td"
                                );

                            inline(
                                element,
                                cell.trim()
                            );

                            row.appendChild(element);
                        });

                    table.appendChild(row);
                }

                addRow(line, true);

                i++;

                while (
                    i + 1 < lines.length &&
                    lines[i + 1].trim().startsWith("|")
                ) {

                    i++;

                    addRow(
                        lines[i].trim(),
                        false
                    );
                }

                wrapper.appendChild(table);
                target.appendChild(wrapper);

                list = null;
                continue;
            }

            // Headings

            if (/^#{1,6}\s/.test(line)) {

                const heading =
                    document.createElement("h3");

                inline(
                    heading,
                    line.replace(/^#{1,6}\s+/, "")
                );

                target.appendChild(heading);

                list = null;
                continue;
            }

            // Bullet lists

            if (/^[-*]\s/.test(line)) {

                if (!list) {

                    list =
                        document.createElement("ul");

                    target.appendChild(list);
                }

                const item =
                    document.createElement("li");

                inline(
                    item,
                    line.replace(/^[-*]\s+/, "")
                );

                list.appendChild(item);

                continue;
            }

            list = null;

            const paragraph =
                document.createElement("p");

            inline(paragraph, line);

            target.appendChild(paragraph);
        }
    }


    function render(payload, target) {

        target.innerHTML = `

            <section class="ai-dashboard">

                <header class="ai-heading">
                    <h2>AI Governance Assistant</h2>
                    <p>
                        Ask questions about Board approvals,
                        forecast credibility, delivery impacts
                        and assurance priorities.
                    </p>
                </header>

                <div class="ai-notice">
                    Fictional operational projects.
                    Historical and public external evidence.
                    AI explanations support human decisions.
                </div>

                <div class="ai-card">

                    <h3>Suggested management questions</h3>

                    <div id="ai-examples"
                         class="ai-examples"></div>

                    <label for="ai-topic">
                        Question category
                    </label>

                    <select id="ai-topic">

                        <option value="general">
                            General governance question
                        </option>

                        <option value="allocation">
                            Assurance allocation
                        </option>

                        <option value="forecast">
                            Forecast credibility
                        </option>

                        <option value="impact">
                            Capital delivery impact
                        </option>

                        <option value="historical">
                            Historical intelligence
                        </option>

                        <option value="scenario">
                            Capacity scenario
                        </option>

                        <option value="evidence">
                            Live evidence
                        </option>

                    </select>

                    <div id="ai-capacity-wrap" hidden>

                        <label for="ai-capacity">
                            Scenario capacity (hours)
                        </label>

                        <input id="ai-capacity"
                               type="number"
                               min="0"
                               max="200"
                               value="52">

                    </div>

                    <label for="ai-question">
                        Your question
                    </label>

                    <textarea id="ai-question"
                              maxlength="800"
                              rows="4"
                              placeholder="Ask a governance question..."></textarea>

                    <button id="ai-submit" type="button">
                        Analyse current evidence
                    </button>

                    <p class="ai-small">
                        Supported questions retrieve current
                        operational and external evidence.
                        Initial requests may take several minutes.
                    </p>

                </div>

                <div class="ai-card">

                    <h3>Management decision briefing</h3>

                    <div id="ai-status"
                         role="status"
                         aria-live="polite">
                        Ready for your question.
                    </div>

                    <div id="ai-answer"></div>

                    <pre id="ai-evidence"></pre>

                </div>

            </section>
        `;

        const get = id =>
            target.querySelector("#" + id);

        const question = get("ai-question");
        const topic = get("ai-topic");
        const capacity = get("ai-capacity");
        const submit = get("ai-submit");
        const status = get("ai-status");
        const answer = get("ai-answer");
        const evidence = get("ai-evidence");

        function updateCategory() {

            get("ai-capacity-wrap").hidden =
                topic.value !== "scenario";
        }

        topic.addEventListener(
            "change", updateCategory
        );

        examples.forEach(([category, text]) => {

            const button =
                document.createElement("button");

            button.type = "button";
            button.textContent = text;

            button.addEventListener("click", () => {

                question.value = text;
                topic.value = category;

                if (category === "scenario") {
                    capacity.value = 52;
                }

                updateCategory();
            });

            get("ai-examples").appendChild(button);
        });

        submit.addEventListener("click", async () => {

            if (running) {

                status.textContent =
                    "An AI request is already running.";

                return;
            }

            const text = question.value.trim();

            if (!text) {

                status.textContent =
                    "Please enter a question.";

                return;
            }

            const body = {
                question: text,
                topic: topic.value,
                capacity: null
            };

            if (topic.value === "scenario") {

                const value = Number(capacity.value);

                if (
                    capacity.value === "" ||
                    !Number.isInteger(value) ||
                    value < 0 ||
                    value > 200
                ) {

                    status.textContent =
                        "Enter a capacity from 0 to 200 hours.";

                    return;
                }

                body.capacity = value;
            }

            running = true;
            submit.disabled = true;

            status.textContent =
                "Retrieving evidence and preparing explanation...";

            answer.textContent = "";
            evidence.textContent = "";

            const controller = new AbortController();

            const timer = setTimeout(
                () => controller.abort(),
                240000
            );

            try {

                const response = await fetch(

                    window.GOVERNANCE_CONFIG.apiBaseUrl
                    + "/api/ask",

                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(body),
                        signal: controller.signal,
                        cache: "no-store"
                    }
                );

                const result = await response.json();

                if (!response.ok) {

                    throw new Error(
                        typeof result.detail === "string"
                            ? result.detail
                            : "Request failed."
                    );
                }

                if (
                    !["success", "out_of_scope"]
                        .includes(result.status)
                ) {
                    throw new Error(
                        "Unexpected response."
                    );
                }

                renderFormattedAnswer(answer, result.answer);

                if (result.status === "out_of_scope") {

                    status.textContent =
                        "Outside decision scope.";

                    return;
                }

                status.textContent =
                    "AI explanation generated. "
                    + "Review supporting evidence.";

                const live =
                    result.source_metadata.live_source;

                const lines = [

                    "ASSESSMENT EVIDENCE",

                    "Model: " + result.model,

                    "Assessment: "
                        + result.assessment_timestamp,

                    "Google Sheet retrieved: "
                        + result.source_metadata
                            .sheet_retrieved_at,

                    "NBCO verified: "
                        + live.source_verified_at,

                    "NBCO source: " + live.source_url,

                    "Historical records: "
                        + result.historical_records
                            .toLocaleString("en-IE"),

                    "Historical source: "
                        + result.historical_source,

                    "Input tokens: "
                        + (result.usage.input_tokens
                            ?? "Unavailable"),

                    "Output tokens: "
                        + (result.usage.output_tokens
                            ?? "Unavailable"),

                    "",

                    "VERIFIED PORTFOLIO TOTALS",

                    JSON.stringify(
                        result.summary, null, 2
                    ),

                    result.decision_notice
                ];

                if (result.scenario) {

                    lines.push(
                        "",
                        "CALCULATED SCENARIO",
                        JSON.stringify(
                            result.scenario, null, 2
                        )
                    );
                }

                evidence.textContent =
                    lines.join("\n");

            } catch (error) {

                status.textContent =
                    "Assessment unavailable: "
                    + error.message;

            } finally {

                clearTimeout(timer);
                running = false;
                submit.disabled = false;
            }
        });
    }

    window.GovernanceAssistant = Object.freeze({
        render
    });

})();
