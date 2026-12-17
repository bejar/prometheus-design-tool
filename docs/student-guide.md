# Student guide

This guide walks through a complete Prometheus design with the tool. The example project
(`samples/example-mas.pdproj`) follows the same workflow and can be opened from the start
screen.

## 1. Create a project

- Choose **New project** for an empty design, or **Open example** to inspect a finished one.
- Fill in the project name, description and course in **Project overview**.
- Save early: **Save** creates a `.pdproj` file. Keep it in your assignment folder.

## 2. System specification

Open **System Specification** in the navigator.

1. **Goals**: add the goals the system must achieve. Use parent goals to decompose them into
   subgoals. Link each leaf goal to at least one scenario.
2. **Use case scenarios**: describe normal and alternate paths, participating actors,
   perceptions and actions. Link each scenario to its goal. A scenario can be refined into
   sub-scenarios: open its editor and use **Add sub-scenario**, or organise them in the
   **Scenario hierarchy** tab. A new sub-scenario inherits the parent’s goal and actors and
   has the same properties as any other scenario. Deleting a parent re-attaches its children
   to the grandparent. Use **Execution steps** to order the goals, actions and perceptions the
   scenario runs; steps may repeat and can be reordered or removed.
3. **Roles**: capture who interacts with the system, the goals, perceptions, actions and
   internal data sources they are associated with, and which scenarios they participate in.
   The **Import associations from scenarios** button fills the role from its selected
   scenarios. The **Role diagram** tab shows every role connected to its associated
   artifacts, with actors shown as stick figures linked to their perceptions and actions;
   use the filter to focus on one role, drag nodes to adjust the layout and use
   **Auto-arrange** to tidy it.
4. **Actors**: create the people, organisations or external systems that participate in use
   cases, then select them in each scenario instead of typing free text.
5. **Perceptions and actions**: perceptions are external events the system observes;
   actions are messages the system sends to external actors. Give each one an external
   system and the data it carries. A perception selects the actor that generates it; an
   action selects the actor that receives it (required).
6. **Data descriptors**: define the shared entities and their fields.
7. In each scenario editor, link its input/output data and the agent types and agents
   responsible for it. Use **Related goals** when a scenario supports more than one goal.

The **Goal diagram** and **Role diagram** tabs show the goal hierarchy and the role
associations. Click a node to edit it, drag nodes to improve the layout (positions are saved
in the project) and use **Auto-arrange** to recompute a tidy layout.

## 3. Architectural design

Open **Architectural Design**.

1. **Agent types**: group related agents into coherent agent types.
2. **Agents**: instantiate agent types, group the roles each agent covers, and link the
   perceptions it observes and the actions it performs. An agent inherits the perceptions and
   actions of its roles; the editor shows both inherited and effective interfaces. Assign
   agent types and agents to scenarios in the specification phase.
3. **Protocols**: define the interaction protocols, their participants and ordered messages
   with sender, receiver, content and data.
4. **Data sources**: describe the internal data stores and services (database, repository,
   file, service, cache, message broker), their technology and the data descriptors they
   hold. Link them to roles from the Roles view.
5. Inspect **System overview**, **Acquaintance**, **Data coupling** and **Agent–role
   grouping** to check the architecture visually. The system overview shows the whole
   system (agents, perceptions, actions, protocols and data sources) and lets you toggle
   each category. The protocol editor also renders the message sequence.

## 4. Detailed design

Open **Detailed Design**.

1. **Capabilities**: assign one or more agents and group the plans, beliefs and events that
   belong together. A capability can be shared by several agents.
2. **Beliefs**: define the agent's knowledge and which plans read or write each belief.
3. **Events**: describe percept events, messages, internal events and goals, their producer
   and the plans that consume them.
4. **Plans**: give each plan a capability and trigger event. Ownership comes indirectly from
   the capability’s agents. Write the context condition and plan body, and link scenarios,
   perceptions it receives, actions it performs, subgoals, invoked plans and data.
5. **Plan messages**: describe communication between plans with a sender, receiver, content
   and data descriptors. Plan editors list their incoming and outgoing messages.
6. Use the **Plan diagram** to check the relationships, filtered by agent. Toggle plan
   messages to show or hide the dashed message edges. Drag nodes to
   adjust the layout (positions are saved in the project) and use **Auto-arrange** to
   recompute it.

## 5. Validate and document

- The **Problems** panel validates continuously. Errors usually mean a broken reference or a
  duplicate ID; warnings point to incomplete design decisions. Click **Open** to jump to the
  artifact.
- Choose **Reports** in the toolbar to export the PDF report, a LaTeX bundle
  (`report.tex` plus PNG diagrams) or individual diagrams as SVG. The traceability matrix
  is a good final check before submission.

## Opening a project from an older version

Projects from schema v1–v19 open automatically and are migrated to v20. Interface descriptors
become perceptions and actions, role associations are derived from each role's scenarios,
empty diagram layouts are added, existing scenarios remain top-level, functionality data is
merged into scenarios, data-source artifacts plus the data-coupling layout are added, agents
receive an empty role grouping, the system overview, plan and acquaintance diagram layouts
are added, plan ownership is reconciled into capabilities (creating capabilities for plans
that had an agent but no capability), an empty plan-message list is added, plans receive
empty action and perception lists, free-text scenario actors become actor artifacts,
perceptions receive an empty generating-actor link, actions receive a receiving actor
(reused or created from their external system), and scenarios receive an empty execution
list. Old free-text percept/action entries are preserved in a yellow notice inside the
scenario and agent editors: choose the corresponding perceptions and actions with the
pickers, then press **Clear legacy text**. Save the project to store the v20 version.

## Tips

- Save often; the title bar and status bar show unsaved changes.
- IDs are generated automatically and are used in reports and diagrams, so do not rename
  artifacts by editing the JSON.
- Design iteratively: it is normal to return to the specification after discovering a missing
  scenario or agent responsibility during detailed design.
- The tool does not generate agent code. If your assignment asks for code, implement it
  separately in your chosen agent platform.
