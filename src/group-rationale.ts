// IMO-02: presentation-only descriptions, keyed by frozen group ID.
// These examples describe taxonomy targets, never what a particular agent supports.
export const domainRationale:Record<string,string>={
 'knowledge-management':'How an agent ingests, retrieves and cites external knowledge. Useful for trustworthy research and reuse of information. Examples: content ingestion, semantic retrieval, source citations.',
 memory:'How context is retained over different durations and types of experience. Useful for continuity and personalization across work. Examples: short-term, long-term, procedural memory.',
 reasoning:'How work is planned, decomposed and evaluated against decision rules. Useful for understanding how complex tasks are approached. Examples: task planning, task decomposition, reflection.',
 execution:'How an agent acts within concrete tools or execution environments. Useful for distinguishing advice from doing work. Examples: browser, terminal, file operations.',
 integration:'How an agent connects with external apps, APIs and protocols. Useful for assessing interoperability and dependencies. Examples: MCP client, app connectors, webhooks.',
 automation:'How work starts or repeats in response to time/events/conditions. Useful for setting up repeatable workflows. Examples: recurring, event, schedule execution.',
 orchestration:'How agents/delegated tasks are configured and coordinated. Useful for multi-agent or multi-step collaboration. Examples: agent profiles, agent delegation, parallel agents.',
 learning:'How reusable skills or procedures are authored, retained or refined. Useful for improving repeat work; not proof of autonomous learning. Examples: skill authoring, skill reuse, feedback refinement.',
 persistence:'How work continues or resumes beyond a single transient session. Useful for long-running or interrupted tasks. Examples: background execution, durable checkpoints, task resumption.',
 'system-creation':'How software or structured systems can be created as work outputs. Useful for assessing build-oriented tasks. Examples: app, workflow, database creation.',
 governance:'How access, behavior, outcomes and changes are inspected, evaluated or constrained. Useful for safe control and traceability. Examples: trace access, approvals, behavior evaluation.',
 interaction:'How users communicate with an agent and receive results. Useful for matching the work surface and delivery channel. Examples: chat, email, voice interfaces.',
 'model-provider-facet':'Which model or provider flexibility is documented under exact scope. Useful for provider choice and compatibility; separate from the 12 domains and from an explicit control action.',
};
export const canonicalRationale:Record<string,string>={
 continuity:'How prior work and context are retained or recovered. Useful for evaluating continuity. Examples: persistent memory, session context, state recovery.',
 automation:'How tasks run automatically and results are delivered. Useful for ongoing workflows. Examples: scheduled tasks, event triggers, notifications.',
 research:'How information and authorized resources are discovered/accessed. Useful for understanding input boundaries. Examples: web research, external connectors, file access.',
 execution:'How the agent performs work or delegates to other agents. Useful for execution and teamwork. Examples: tool execution, coding delegation, multi-agent coordination.',
 governance:'How human approval, security, evaluation and observability constrain or assess behavior. Useful for confidence and control, not a readiness score.',
 experience:'How model/provider choice and user-facing interfaces are exposed. Useful for fit to a chosen environment. Examples: model/provider flexibility, interface access.',
};
