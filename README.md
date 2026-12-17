# Prometheus Design Tool

A modern desktop design tool for the **Prometheus** agent-oriented methodology. It supports
the system specification, architectural design and detailed design of a multi-agent system,
and is intended for students in an intelligent distributed systems course.

This is a design-only tool: it does not generate agent code or simulate the system. It runs
offline as an Electron desktop application on **Windows and Linux** (macOS is not supported),
stores projects as plain JSON (`.pdproj`), and produces English PDF documentation.

## Status: M6 Packaging, CI and course pilot

Delivered so far:

**M0 Foundations**

- npm-workspace monorepo with TypeScript in strict mode.
- Complete Zod domain model for every Prometheus artifact across the three phases.
- Project file format with schema versioning, parsing, validation and round-trip tests.
- Teaching example (`samples/example-mas.pdproj`, also bundled as **Open example** in the app).
- Secure Electron shell: context isolation on, Node integration off, file access only through
  a typed preload API.
- Renderer with project overview, phase navigator, artifact table and generic artifact
  inspector.
- Open, Save and Save As with validation before writing.
- Problems panel and status bar.

**M1 Specification editors**

- Create, edit and delete goals, use case scenarios, roles, perceptions, actions
  and data descriptors.
- Specialized forms for every specification artifact, including scenario paths, alternate
  paths, data fields and cross-reference pickers.
- Reference-safe deletion: removing an artifact clears its identifier from goals, agents,
  protocols, capabilities and plans across the whole project.
- Goal diagram with a tested hierarchical tree layout, rendered with React Flow.
- Artifact and diagram tabs in the specification phase.

**M2 Architectural design**

- Create, edit and delete agent types, agents, interaction protocols and messages.
- Agent and agent-type editors with perceptions, actions and protocol participation.
- Protocol editor with ordered messages, sender/receiver selection, exchanged data and an
  SVG sequence diagram.
- System overview diagram (external systems, agents and data) and agent acquaintance
  diagram derived from protocol messages.
- Architecture tabs for artifacts, system overview and acquaintance.

**M3 Detailed design**

- Create, edit and delete capabilities, beliefs, events and plans.
- Capability editor grouping plans, beliefs and events.
- Belief editor with owner agent, data type and reading/writing plans.
- Event editor with kind, producer agent, consuming plans and payload data.
- Plan editor with capability, trigger event, context, plan body and traceability to
  scenarios, subgoals, invoked plans and data. Ownership is shown through the capability’s agents.
- Plan diagram with an agent filter, showing events, plans, goals, beliefs and data
  relationships.

**M4 PDF reports and diagram export**

- English PDF reports generated from the project model: full design, system
  specification, architectural design, detailed design and traceability matrix.
- Print-ready HTML report template with cover page, table of contents, artifact tables,
  scenario and plan details, and inline SVG diagrams.
- PDF export through Electron's print engine.
- SVG export for the goal diagram, system overview, agent acquaintance, plan diagram and
  every protocol sequence.
- Reports dialog in the toolbar with report selection and per-diagram export.

**M5 Traceability and consistency validation**

- Rule-based design validation across all three phases:
  - dangling references between artifacts;
  - duplicate identifiers and goal-hierarchy cycles;
  - goals without scenarios and agents without scenarios;
  - protocols and messages without endpoints or with duplicate order numbers;
  - capabilities, beliefs, events and plans without owners, triggers or consumers;
  - beliefs read but never written and plans that invoke themselves.
- Problems panel with error/warning/info counts and **Open** navigation to the
  offending artifact.
- Live validation summary in the status bar.
- 11 validation tests and severity summaries.

**M6 Packaging, CI and course pilot**

- electron-builder packaging for Windows (NSIS) and Linux (AppImage and DEB).
- Application icon and product metadata.
- GitHub Actions workflow that verifies and packages on Windows and Linux, and publishes
  release assets for `v*` tags.
- Installation guide, student guide and course-pilot guide.
- Changelog and GitHub bug-report template.

Known limitations: undo/redo is not implemented, macOS and the web build are not supported,
and the installers are unsigned.

## Requirements

- Node.js 22 or newer
- npm 10 or newer (the repository uses npm workspaces)
- Windows or Linux for running the desktop app

## Getting started

```bash
npm install
npm run dev        # Electron + Vite development mode
npm run build      # production build into apps/desktop/out
npm start          # preview the production build
npm test           # core and reporting unit tests
npm run typecheck  # TypeScript checks for every workspace
npm run dist:linux -w @prometheus/desktop  # AppImage + DEB
npm run dist:win -w @prometheus/desktop    # NSIS installer (run on Windows or with Wine)
```

To explore the tool, start it and choose **Open example**, or open
`samples/example-mas.pdproj`.

## Workspace layout

```
apps/
  desktop/            Electron main, preload, React renderer and packaging config
packages/
  core/               Domain model, mutations, validation and tree layout
  reporting/          PDF report documents and SVG diagram generation
samples/              Teaching example project
docs/                 Installation, student and course-pilot guides
.github/workflows/    Windows/Linux verification, packaging and releases
```

The core package is deliberately free of React and Electron so that the methodology logic can
be tested and reused independently of the UI.

## Project file format

Projects are UTF-8 JSON files with a `.pdproj` extension:

```json
{
  "schemaVersion": 20,
  "metadata": { "name": "Smart Library MAS" },
  "specification": { "goals": [], "scenarios": [], "perceptions": [], "actions": [] },
  "architecture": { "agentTypes": [], "agents": [] },
  "detailedDesign": { "plans": [], "events": [] }
}
```

The authoritative schema lives in `packages/core/src/schema.ts`. Identifiers use a readable
prefix plus a number (`G-001`, `AT-002`, `PL-010`) so that generated documents and diagrams stay
easy to follow.

## Schema v2–v20: boundary artifacts, roles, layouts, sub-scenarios, traceability, data sources, agent grouping, system map, capability ownership, plan messages, plan actions and plan perceptions

Schema v2 replaces interface descriptors with two first-class specification artifacts:

- **Perceptions** (`PER-###`): external events the system observes, with their source
  external system and the data they carry.
- **Actions** (`ACT-###`): messages from the multi-agent system to external actors, with
  their target external system and data.

Scenario and agent descriptors reference them by ID. The detailed-design event kind
`percept` is unchanged.

Schema v3 adds role associations: a role can reference goals, perceptions and actions in
addition to the scenarios it participates in. When a v2 project is migrated, these
associations are derived from the role's existing scenarios. The Roles view can edit them and
offers an **Import associations from scenarios** action.

Schema v4 persists goal-diagram positions in `layout.goalDiagram`. Schema v5 adds
`layout.roleDiagram`. Both diagrams are draggable, save positions when a node is moved, and
offer **Auto-arrange** to recompute the layout with ELK.

Schema v6 makes use case scenarios hierarchical: a scenario has a `parentId` and can be
refined into sub-scenarios. The scenario view creates and edits sub-scenarios, the navigator
shows the tree, and the **Scenario hierarchy** tab gives a dedicated tree view. Deleting a
parent re-attaches its children to the grandparent.

Schema v7 merges functionalities into scenarios. A scenario now carries its input/output
data, responsible agent types and agents, and any extra goals in `relatedGoalIds`. Plans link
to scenarios instead of functionalities, and the traceability matrix follows
Goal → Scenarios → Agent types/Agents → Plans.

Schema v8 adds internal **data source** artifacts to the architectural design
(`database`, `repository`, `file`, `service`, `cache`, `message broker` or `other`, with a
technology and linked data descriptors). Roles reference the data sources they use, and a
new **Data coupling** diagram shows Roles → Data sources → Data descriptors. Its layout is
persisted in `layout.dataCouplingDiagram`.

Schema v9 lets agents group roles through `roleIds`. An agent keeps its direct perceptions
and actions, and its effective interface is the union of those and the ones inherited from
its roles. A new **Agent–role grouping** diagram shows Roles → Agents, filtered by agent type,
with its layout persisted in `layout.agentRoleDiagram`.

Schema v10 upgrades the **System overview** into a complete system map: agents, perceptions,
actions, protocols and data sources, with category toggles and persisted positions in
`layout.systemOverviewDiagram`. External systems and data descriptors appear in node
subtitles.

Schema v11 makes the **Plan diagram** rearrangeable: ELK layout, draggable nodes,
Auto-arrange and persisted positions in `layout.planDiagram`, with the existing agent filter.

Schema v12 moves plan ownership to capabilities: a capability can be assigned to several
agents (`agentIds`), and a plan is owned indirectly through its `capabilityId`. The
capability editor manages the agent list; the plan editor shows the derived owners.

Schema v13 adds **plan messages**: `PM-###` artifacts with a sender plan, receiver plan,
content and data descriptors. They appear in the detailed design, the plan editor and the
plan diagram as dashed, toggleable edges.

Schema v14 links plans to the **actions** they perform (`actionIds`). Actions appear in the
plan diagram and are traceable from plans in the reports.

Schema v15 links plans to the **perceptions** they receive (`perceptionIds`). Perceptions
appear as pink starbursts in the plan diagram, in the input column with events.

Schema v16 persists the **Agent acquaintance** layout in
`layout.acquaintanceDiagram`. All seven diagrams now remember their node positions inside
the project file.

Schema v17 adds **actor** artifacts (`AR-###`, with `kind` person, organization, external
system or other) and replaces the free-text actor list in scenarios with actor references.
Legacy actor text is converted into actor artifacts during migration.

Schema v18 lets a perception reference the actor that generates it (`actorId`). The link is
optional, and the actor editor lists the perceptions it generates.

Schema v19 adds the receiving actor to actions (`actorId`). The actor is required by
validation and the action editor; the actor editor lists the actions it receives. Migration
reuses or creates actors from each action’s external system.

Schema v20 adds ordered **execution steps** to use case scenarios. Each step references a
goal, action or perception already linked to the scenario, and the scenario editor supports
adding, reordering and removing them.

Projects created with schema v1–v19 are migrated automatically when opened. Interface
descriptors become perceptions and/or actions, old free-text percept/action entries are kept
in legacy fields, role associations are derived where possible, diagram layouts start empty,
existing scenarios remain top-level, functionality data is merged into scenarios, and plan
ownership is reconciled into capabilities. The editor shows the migration notices: re-link
legacy entries with the pickers, then clear the text. Saving always writes v20.

## Methodology phases

| Phase | Main artifacts |
| --- | --- |
| System specification | Goals, use case scenarios, roles, perceptions, actions, data descriptors |
| Architectural design | Agent types, agent descriptors, interaction protocols, messages and data sources |
| Detailed design | Capabilities, beliefs, events, plans and plan messages |

## Using the specification phase

1. Start the app and choose **Open example**, or create a new project.
2. Open **System Specification** in the navigator.
3. Use the **Artifacts** tab to add and edit artifacts, the **Scenario hierarchy** tab to
   organise sub-scenarios, the **Goal diagram** tab to inspect the goal hierarchy, or the
   **Role diagram** tab to see roles connected to their goals, perceptions and actions,
   with actors linked to the perceptions they generate and the actions they receive.
4. Clicking a node in a diagram opens its editor.
5. Deleting an artifact asks for confirmation and removes all references to it.

## Using the architectural design phase

1. Open **Architectural Design** in the navigator.
2. Create agent types to group related agents.
3. Create agents, choose their agent type and link their perceptions and actions.
   Agent types and agents are assigned to scenarios in the specification phase.
4. Create an interaction protocol, add messages and set their sender, receiver, order and
   exchanged data.
5. Create data sources (database, repository, service, cache, etc.), link their data
   descriptors, and associate them with roles in the Roles view.
6. Group roles into agents from the agent editor, then switch to **System overview**,
   **Acquaintance**, **Data coupling** or **Agent–role grouping** to inspect the
   architecture diagrams. The protocol editor also shows a message sequence diagram.

## Using the detailed design phase

1. Open **Detailed Design** in the navigator.
2. Create capabilities and group the plans, beliefs and events they contain.
3. Create beliefs, assign an owner agent and indicate which plans read or write them.
4. Create events and indicate their producer agent and consuming plans.
5. Create plans: choose the trigger event, write the context and body, and link
   scenarios, subgoals, invoked plans and data.
6. Switch to **Plan diagram** to inspect the relationships, optionally filtered by agent.

## Generating reports

1. Open a project and choose **Reports** in the toolbar.
2. Select the PDF report type and choose **Export PDF**.
3. To export a diagram, find it under **Diagram export** and choose **Save SVG**.

Reports are generated in English. The PDF is produced by Electron's Chromium print
engine with A4 pages, a cover, a table of contents, page numbers and embedded diagrams.

The Reports dialog also exports the full design report as a LaTeX bundle: a folder with
`report.tex` and a `diagrams/` directory containing every diagram as a 2× PNG. The
document is pdflatex-compatible and includes the traceability matrix.

## Distribution

Installers are written to `apps/desktop/release/`:

- `prometheus-design-tool-<version>-win-x64.exe` (NSIS)
- `prometheus-design-tool-<version>-linux-x86_64.AppImage`
- `prometheus-design-tool-<version>-linux-amd64.deb`
- `prometheus-design-tool-<version>-linux-x86_64.rpm`

The `Build` workflow verifies both operating systems and publishes the assets when a `v*`
tag is pushed. Builds are unsigned, so Windows SmartScreen and Linux FUSE warnings are
expected. See [docs/installation.md](docs/installation.md) for student instructions.

Course material lives in [docs/student-guide.md](docs/student-guide.md) and
[docs/pilot-guide.md](docs/pilot-guide.md).

## Roadmap

- **M1** Specification editors and goal diagram (done)
- **M2** Architectural design editors, system overview, acquaintance and protocol diagrams
  (done)
- **M3** Detailed design editors and plan diagrams (done)
- **M4** PDF report generation and diagram export (done)
- **M5** Traceability and consistency validation (done)
- **M6** Windows and Linux packaging, CI and course pilot (done)

## License

MIT
