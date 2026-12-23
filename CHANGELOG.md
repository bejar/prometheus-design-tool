# Changelog

## [0.5.0] - 2026-12-23

### Added

- Light, dark and system themes selectable from the toolbar and persisted across sessions. The native window chrome and background follow the selected theme, and diagram canvases keep the light palette in dark mode.
- Creating a root use case scenario also creates a linked goal named "New goal" that can be renamed afterwards.

### Changed

- Architecture views are ordered: artifacts, data coupling, agent-role grouping, agent acquaintance, system overview.
- The scenario hierarchy no longer shows a duplicate "use case scenario" button next to "root scenario".

## [0.4.0] - 2026-12-21

### Added

- Layout selector (Hierarchical, Compact, Spread) for every ELK-backed diagram, with tuned crossing minimization; the goal diagram now uses ELK's tree algorithm.
- Context menus in the Role, Data coupling, Agent–role and Plan diagrams for creating, renaming and deleting artifacts, plus connector dragging to add or remove their associations. Edges can be selected and removed with Delete/Backspace.
- The main window restores its position, size and maximized state, and file dialogs reopen in the last used directory.
- The application version is shown next to the toolbar brand and in the About dialog.
- Plan nodes are tinted with their capability agent's colour (all agent colours are listed in the tooltip), data nodes render as cubes, belief nodes as open books, and goal nodes as circles consistent with the goal diagram.
- `npm run i18n:audit` now also scans the reporting package and detects multiline JSX text and label literals.

### Changed

- The System overview is read-only again; derived agent–data source edges are labelled with the connecting role IDs.
- The Problems panel shows artifact names instead of internal schema paths, keeping the path as a tooltip.
- Hovering or selecting an edge highlights it with a colour and thickness change.

## [0.3.1] - 2026-12-18

### Added

- The application version is shown next to the toolbar brand and in the About dialog.

### Fixed

- Remaining untranslated strings in the scenario editor, form controls, scenario hierarchy, diagram legends, PDF page footer, detail-view enum values and core problem messages.
- The i18n audit now also checks `packages/reporting` and detects multiline JSX text and label literals.

## [0.3.0] - 2026-12-18

### Added

- Complete English, Spanish and Catalan localization of the application: shell, navigators, overviews, editors, diagrams, form controls, Problems panel and artifact detail property labels.
- Translated Electron application menu (File, Edit, View, Window, Help) that follows the selected language, including the About dialog.
- Localized native dialog titles and filter names for opening, saving and exporting, plus translated export notices.
- Enum option labels for goal types, priorities and actor, data, data-source and event kinds.
- Full localization of the HTML and LaTeX report bodies: table headers, figure captions, cover fields, empty states and footers, plus report-kind selector labels.
- `npm run i18n:audit` script that flags unwrapped UI strings, run in CI.
- Problems panel now shows the artifact name instead of the internal schema path, keeping the path as a tooltip.
- New `enums`, `properties`, `menu`, `dialogs`, `notices` and `reportBody` locale namespaces.

### Changed

- The Electron main process no longer loads locale resources; the renderer sends the translated menu labels over IPC.

## [0.2.0] - 2026-12-17

### Added

- LaTeX export of the full design report: a folder with a pdflatex-compatible `report.tex`, every diagram rasterised to 2× PNG, and the traceability matrix included.

### Changed

- Schema v20: use case scenarios gain ordered execution steps referencing their goals, actions or perceptions, with an editable numbered list. Projects from v1–v19 migrate automatically.
- Linux packaging now also produces an RPM installer (Fedora/RHEL/openSUSE), published by CI alongside the AppImage and DEB.
- Goal diagram edges now render as straight lines instead of stepped orthogonal segments.
- Schema v19: actions reference the actor that receives them (`actorId`, required by validation), and the actor editor lists received actions. Migration reuses or creates actors from each action’s external system. Projects from v1–v18 migrate automatically.
- Schema v18: perceptions can reference the actor that generates them (`actorId`), shown in the perception editor and the actor editor. Projects from v1–v17 migrate automatically.
- Schema v17: new `AR-###` actor artifacts in the system specification, with scenario actor participation selected from them instead of free text. Migration auto-creates actors from legacy actor strings (resolving role IDs/names) and links the scenarios. Projects from v1–v16 migrate automatically.
- Agent nodes in the System overview and Agent acquaintance diagrams now render as 200 × 120 actor rectangles with a stick figure; Data coupling roles are unchanged.
- Plan diagram event nodes now render as 200 × 110 envelopes with a white fill, amber outline and flap, keeping a two-line title and one-line subtitle.
- Goal nodes in the Goal and Role diagrams now use light-yellow circles (`#fef3c7`) while keeping their existing border colours.
- Role nodes in the Role, Data coupling and Agent–role grouping diagrams now render as 200 × 80 cyan rectangles (`#a5f3fc` fill, `#0e7490` outline) with a one-line subtitle.
- Agent nodes in the Agent–role grouping diagram now use the same 200 × 120 actor rectangle as the System overview; role nodes remain cards.
- Role diagram now includes actor nodes as violet stick-man figures, connected to the perceptions they generate and the actions they receive. The diagram uses a four-column Actors → Boundary → Roles → Goals layout.
- All diagrams support multi-node selection (Shift/Ctrl/Cmd+click or Shift+drag marquee) and group dragging. Group moves are persisted in every diagram with a saved layout.
- Schema v16: the Agent acquaintance layout is persisted in `layout.acquaintanceDiagram`; all seven diagrams now remember node positions. Dragging and group moves save, Auto-arrange asks before overwriting custom positions, and projects from v1–v15 migrate automatically.
- Schema v15: plans now select the perceptions they receive (`perceptionIds`). Perceptions appear as pink starbursts in the Plan diagram’s input column, in plan report blocks, and as a Plans column in perception traceability. Projects from v1–v14 migrate automatically.
- Plan diagram edges now render as straight lines between node anchors, matching the other diagrams instead of snapping to orthogonal segments.
- Plan diagram action nodes now use the green banner shape and mixed node sizes, matching the System overview, with ELK layout spacing tuned for the larger nodes.
- Schema v14: plans now select the actions they perform (`actionIds`). Actions appear as nodes in the Plan diagram, in plan report blocks, and as a Plans column in action traceability. Projects from v1–v13 migrate automatically.
- Schema v13: new `PM-###` plan-message artifacts describe communication between plans (sender, receiver, content, data and order). The plan editor lists incoming/outgoing messages, the plan diagram shows dashed toggleable message edges, and projects from v1–v12 migrate automatically.
- System overview perceptions and actions now use the same starburst and banner shapes as the Role diagram, with mixed node sizes and per-node SVG dimensions. Protocols use the original purple double-arrow shape and data sources use a cyan database cylinder; agents remain cards. The Data coupling diagram also uses the database cylinder for data sources.
- Goal diagram nodes render as circles. Role diagram nodes use methodology shapes: rounded squares for roles, pink 12-spike starbursts for perceptions, light-green banners for actions and circles for goals, all with a uniform 160 px bounding box. The old diamond shape was removed. Card diagrams are unchanged.
- Schema v12: capabilities can be assigned to multiple agents (`agentIds`), and plans are owned only through their capability (`plan.agentId` removed). Migration reconciles plan ownership into capabilities, creating migrated capabilities for orphan plan agents. Projects from v1–v11 migrate automatically.
- Schema v11: the Plan diagram is now rearrangeable with ELK layout, draggable nodes, Auto-arrange and persisted positions (`layout.planDiagram`), keeping the agent filter. Projects from v1–v10 migrate automatically.
- Schema v10: the System overview becomes a complete system map with agents, perceptions, actions, protocols and data sources, category toggles, draggable nodes and persisted positions. External systems and data descriptors appear as subtitles. Projects from v1–v9 migrate automatically.
- Schema v9: agents can group roles (`roleIds`), inherit their perceptions and actions, and a persisted **Agent–role grouping** diagram shows Roles → Agents with an agent-type filter. Projects from v1–v8 migrate automatically.
- Schema v8: internal data-source artifacts were added to the architectural design, roles can reference data sources, and a persisted **Data coupling** diagram shows Roles → Data sources → Data descriptors. Projects from v1–v7 migrate automatically.
- Schema v7: functionalities are merged into use case scenarios. Scenarios now carry input/output data, responsible agent types and agents, and extra goals in `relatedGoalIds`. Plans reference scenarios instead of functionalities, and the traceability matrix is Goal → Scenarios → Agent types/Agents → Plans. Projects from v1–v6 migrate automatically.

- Schema v2: interface descriptors are replaced by **Perceptions** (`PER-###`) and
  **Actions** (`ACT-###`) in the system specification.
- Scenario and agent descriptors now reference perceptions and actions by ID.
- Projects created with schema v1 are migrated automatically when opened. Legacy
  percept/action text is preserved for manual re-linking and can be cleared in the editor.
- Reports and the system overview diagram use the new perception/action descriptors.
- Schema v3: roles now reference goals, perceptions and actions. Projects migrated from v2
  derive these associations from the role's existing scenarios, and the Roles view can edit
  them or import them again.
- Role diagram in the system specification, with an optional role filter, plus SVG/PDF report
  integration.
- Goal diagram now uses ELK for a crossing-minimized layered layout, supports dragging nodes,
  and persists positions in the project (`layout.goalDiagram`). Schema v4 adds the persisted
  layout and migrates older projects automatically.
- Role diagram now uses ELK with draggable nodes, Auto-arrange and persisted positions
  (`layout.roleDiagram`). Schema v5 adds the role layout and migrates older projects.
- Use case scenarios can be refined into hierarchical sub-scenarios. The scenario editor
  gains parent navigation, sub-scenario creation and a breadcrumb; the navigator shows the
  scenario tree and a dedicated Scenario hierarchy tab was added. Deleting a parent
  re-attaches its children. Schema v6 adds `parentId` and migrates older projects.

## [0.1.0] - 2026-12-16

First course-pilot release of the Prometheus Design Tool.

### Added

- Electron desktop application for Windows and Linux.
- Project file format (`.pdproj`) with schema versioning and validation.
- System specification editors for goals, use case scenarios, roles, interfaces,
  functionalities and data descriptors, plus the goal diagram.
- Architectural design editors for agent types, agents, protocols and messages, plus the
  system overview, agent acquaintance and protocol sequence diagrams.
- Detailed design editors for capabilities, beliefs, events and plans, plus the plan
  diagram.
- Cross-phase consistency and traceability validation with a navigable Problems panel.
- English PDF reports and SVG diagram export.
- Teaching example: Smart Library MAS.
- electron-builder packaging (NSIS, AppImage, DEB) and a GitHub Actions matrix build.

### Known limitations

- No undo/redo.
- Single user, local files only.
- macOS and the web build are not supported.
- Design only: no agent code generation or simulation.
- Installers are unsigned.
