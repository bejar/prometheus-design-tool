# Course pilot guide

This guide is for the instructor running the Prometheus Design Tool in an intelligent
distributed systems course. The pilot is intended to validate usability, methodology
coverage and the quality of the generated documentation.

## Pilot goals

1. Students can install the tool on their own Windows or Linux laptop.
2. Students can model a complete MAS through the three Prometheus phases.
3. The exported PDF is good enough for an assignment submission.
4. Blocking usability or modelling problems are identified before the next term.

## Before the course

- Build the Windows and Linux installers with the `Build` workflow and publish a release
  (or share the workflow artifacts).
- Test the installers on a clean Windows and a clean Linux machine.
- Decide the assignment brief and the expected artifact depth.
- Prepare a reference design, for example `samples/example-mas.pdproj`.
- Tell students that macOS is not supported.
- Decide whether students may use the tool for the final project or only for a lab.

## Suggested three-week schedule

| Week | Activity | Deliverable |
| --- | --- | --- |
| 1 | Install, open the example, model the specification | `.pdproj` with goals, scenarios, perceptions, actions and assigned agents |
| 2 | Architecture and detailed design | Agents, protocols, plans, beliefs, events |
| 3 | Validation, PDF report, reflection | PDF design document + feedback form |

## Session checklist

- [ ] Installers available for both operating systems.
- [ ] Example project distributed.
- [ ] Short demo of the three phases and the Reports dialog.
- [ ] Explanation of the Problems panel and how to act on warnings.
- [ ] Saving and backup instructions (`.pdproj` is a plain file).
- [ ] Feedback form link shared.
- [ ] Deadline and submission format (PDF plus `.pdproj`).

## Feedback collection

Ask students to submit:

- operating system and installer type;
- the `.pdproj` file and the exported PDF;
- screenshots of confusing screens or errors;
- answers to the questions below.

Suggested questions (1–5 scale plus free text):

1. Installing and launching the tool was easy.
2. The specification phase was easy to model.
3. The architecture phase was easy to model.
4. The detailed design phase was easy to model.
5. The diagrams helped me understand my design.
6. The Problems panel messages were useful.
7. The PDF report was good enough for submission.
8. What did you miss most?
9. What was the most confusing part?
10. Would you use the tool again for another project?

## Success criteria

- At least 80% of students install and launch the tool without help.
- At least 80% complete a full design and export a PDF.
- No data-loss bugs.
- No blocking bug that prevents a phase from being completed.
- Median usability rating of at least 3.5 out of 5.

## Known limitations for the pilot

- No undo/redo yet.
- Single-user, local files only; no collaboration or cloud sync.
- macOS and the web build are not supported.
- The tool designs the MAS; it does not generate agent code or simulate execution.
- Installers are unsigned, so Windows SmartScreen and some Linux warnings are expected.
- The packaging author and homepage are placeholders until the project has a public URL.

## Triage rubric

| Priority | Meaning | Example |
| --- | --- | --- |
| P0 | Data loss or app cannot start | A saved project cannot be reopened |
| P1 | A phase cannot be completed | The plan editor cannot set a trigger |
| P2 | Painful but has a workaround | A diagram is unreadable with many agents |
| P3 | Polish | A label is misspelled |

Collect P0/P1 reports immediately; defer P2/P3 to the next term.

## Privacy

The tool has no telemetry and makes no network requests. Project files stay on the student's
machine. When collecting feedback, ask students to remove any personal data from attached
project files.
