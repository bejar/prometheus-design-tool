import {
  ARTIFACT_LABELS,
  scenarioAncestors,
  scenarioDescendants,
  type ActionDescriptor,
  type ActorDescriptor,
  type AlternatePath,
  type ArtifactRef,
  type DataDescriptor,
  type Goal,
  type PerceptionDescriptor,
  type Project,
  type Role,
  type SpecificationKind,
  type UseCaseScenario
} from '@prometheus/core'
import { useProjectStore } from '../../store/projectStore'
import {
  MultiSelectField,
  SelectField,
  StepsEditor,
  StringListEditor,
  TextAreaField,
  TextField
} from './FormControls'
import { optionsFor, withNoneOption } from './artifactOptions'
import { LegacyInterfaceNotice } from './LegacyInterfaceNotice'

function goalDescendants(goals: Goal[], goalId: string): Set<string> {
  const blocked = new Set<string>([goalId])
  let changed = true
  while (changed) {
    changed = false
    for (const goal of goals) {
      if (goal.parentId && blocked.has(goal.parentId) && !blocked.has(goal.id)) {
        blocked.add(goal.id)
        changed = true
      }
    }
  }
  return blocked
}

function GoalForm({ project, goal }: { project: Project; goal: Goal }) {
  const update = useProjectStore((state) => state.updateArtifact)
  const blocked = goalDescendants(project.specification.goals, goal.id)
  const parentOptions = [
    { value: '', label: 'No parent' },
    ...project.specification.goals
      .filter((candidate) => !blocked.has(candidate.id))
      .map((candidate) => ({
        value: candidate.id,
        label: `${candidate.id} · ${candidate.name}`
      }))
  ]

  return (
    <div className="form-grid">
      <section className="editor-section">
        <h2>Identity</h2>
        <TextField
          label="Name"
          value={goal.name}
          onChange={(name) => update('goal', goal.id, { name })}
        />
        <TextAreaField
          label="Description"
          value={goal.description}
          onChange={(description) => update('goal', goal.id, { description })}
        />
      </section>

      <section className="editor-section">
        <h2>Structure</h2>
        <SelectField
          label="Parent goal"
          value={goal.parentId ?? ''}
          options={parentOptions}
          onChange={(parentId) => update('goal', goal.id, { parentId: parentId || null })}
        />
        <SelectField
          label="Goal type"
          value={goal.type}
          options={[
            { value: 'achieve', label: 'Achieve' },
            { value: 'maintain', label: 'Maintain' },
            { value: 'query', label: 'Query' },
            { value: 'softgoal', label: 'Softgoal' }
          ]}
          onChange={(type) => update('goal', goal.id, { type })}
        />
        <SelectField
          label="Priority"
          value={goal.priority}
          options={[
            { value: 'low', label: 'Low' },
            { value: 'medium', label: 'Medium' },
            { value: 'high', label: 'High' }
          ]}
          onChange={(priority) => update('goal', goal.id, { priority })}
        />
      </section>
    </div>
  )
}

function ScenarioForm({ project, scenario }: { project: Project; scenario: UseCaseScenario }) {
  const update = useProjectStore((state) => state.updateArtifact)
  const openArtifact = useProjectStore((state) => state.openArtifact)
  const createSubScenario = useProjectStore((state) => state.createSubScenario)

  const scenarios = project.specification.scenarios
  const ancestors = scenarioAncestors(scenarios, scenario.id)
  const blocked = scenarioDescendants(scenarios, scenario.id)
  const children = scenarios.filter((item) => item.parentId === scenario.id)

  const setAlternatePath = (index: number, path: AlternatePath): void => {
    const alternatePaths = scenario.alternatePaths.map((item, itemIndex) =>
      itemIndex === index ? path : item
    )
    update('scenario', scenario.id, { alternatePaths })
  }

  return (
    <div className="form-grid">
      <div className="scenario-breadcrumb">
        <span className="crumb-muted">Scenario</span>
        {ancestors.map((ancestor) => (
          <span key={ancestor.id}>
            <button
              type="button"
              className="crumb-link"
              onClick={() => openArtifact(ancestor.id)}
            >
              {ancestor.id}
            </button>
            <span className="crumb-separator">›</span>
          </span>
        ))}
        <strong>{scenario.id}</strong>
      </div>

      <section className="editor-section">
        <h2>Identity</h2>
        <TextField
          label="Name"
          value={scenario.name}
          onChange={(name) => update('scenario', scenario.id, { name })}
        />
        <TextAreaField
          label="Description"
          value={scenario.description}
          onChange={(description) => update('scenario', scenario.id, { description })}
        />
        <SelectField
          label="Goal"
          value={scenario.goalId ?? ''}
          options={withNoneOption(optionsFor(project, ['goal']))}
          onChange={(goalId) => update('scenario', scenario.id, { goalId: goalId || null })}
        />
        <SelectField
          label="Parent scenario"
          value={scenario.parentId ?? ''}
          options={[
            { value: '', label: 'No parent' },
            ...scenarios
              .filter((candidate) => !blocked.has(candidate.id))
              .map((candidate) => ({
                value: candidate.id,
                label: `${candidate.id} · ${candidate.name}`
              }))
          ]}
          onChange={(parentId) =>
            update('scenario', scenario.id, { parentId: parentId || null })
          }
        />
      </section>

      <section className="editor-section">
        <h2>Actors and stimuli</h2>
        <MultiSelectField
          label="Actors"
          options={optionsFor(project, ['actor'])}
          value={scenario.actorIds}
          onChange={(actorIds) => update('scenario', scenario.id, { actorIds })}
        />
        <MultiSelectField
          label="Perceptions"
          options={optionsFor(project, ['perception'])}
          value={scenario.perceptionIds}
          onChange={(perceptionIds) =>
            update('scenario', scenario.id, { perceptionIds })
          }
        />
        <MultiSelectField
          label="Actions"
          options={optionsFor(project, ['action'])}
          value={scenario.actionIds}
          onChange={(actionIds) => update('scenario', scenario.id, { actionIds })}
        />
        <LegacyInterfaceNotice
          legacyPercepts={scenario.legacyPercepts}
          legacyActions={scenario.legacyActions}
          onClear={() =>
            update('scenario', scenario.id, {
              legacyPercepts: [],
              legacyActions: []
            })
          }
        />
      </section>

      <section className="editor-section">
        <h2>Data and responsibilities</h2>
        <MultiSelectField
          label="Input data"
          options={optionsFor(project, ['data'])}
          value={scenario.inputDataIds}
          onChange={(inputDataIds) => update('scenario', scenario.id, { inputDataIds })}
        />
        <MultiSelectField
          label="Output data"
          options={optionsFor(project, ['data'])}
          value={scenario.outputDataIds}
          onChange={(outputDataIds) => update('scenario', scenario.id, { outputDataIds })}
        />
        <MultiSelectField
          label="Agent types"
          options={optionsFor(project, ['agentType'])}
          value={scenario.agentTypeIds}
          onChange={(agentTypeIds) => update('scenario', scenario.id, { agentTypeIds })}
        />
        <MultiSelectField
          label="Agents"
          options={optionsFor(project, ['agent'])}
          value={scenario.agentIds}
          onChange={(agentIds) => update('scenario', scenario.id, { agentIds })}
        />
        <MultiSelectField
          label="Related goals"
          options={optionsFor(project, ['goal']).filter(
            (option) => option.id !== scenario.goalId
          )}
          value={scenario.relatedGoalIds}
          onChange={(relatedGoalIds) =>
            update('scenario', scenario.id, { relatedGoalIds })
          }
        />
      </section>

      <section className="editor-section editor-section-wide">
        <h2>Paths</h2>
        <StepsEditor
          label="Normal path"
          steps={scenario.normalPath}
          onChange={(normalPath) => update('scenario', scenario.id, { normalPath })}
        />

        {scenario.alternatePaths.map((path, index) => (
          <div className="subcard" key={index}>
            <div className="subcard-header">
              <strong>Alternate path {index + 1}</strong>
              <button
                type="button"
                className="icon-button"
                aria-label="Remove alternate path"
                onClick={() =>
                  update('scenario', scenario.id, {
                    alternatePaths: scenario.alternatePaths.filter(
                      (_, itemIndex) => itemIndex !== index
                    )
                  })
                }
              >
                ×
              </button>
            </div>
            <TextField
              label="Name"
              value={path.name}
              onChange={(name) => setAlternatePath(index, { ...path, name })}
            />
            <StepsEditor
              label="Steps"
              steps={path.steps}
              onChange={(steps) => setAlternatePath(index, { ...path, steps })}
            />
          </div>
        ))}

        <button
          type="button"
          className="button button-outline button-small"
          onClick={() =>
            update('scenario', scenario.id, {
              alternatePaths: [
                ...scenario.alternatePaths,
                { name: 'New alternate path', steps: [] }
              ]
            })
          }
        >
          Add alternate path
        </button>
      </section>

      <section className="editor-section editor-section-wide">
        <h2>Sub-scenarios</h2>
        {children.length === 0 ? (
          <p className="hint">No sub-scenarios yet.</p>
        ) : (
          <ul className="subscenario-list">
            {children.map((child) => (
              <li key={child.id}>
                <div className="subscenario-info">
                  <code>{child.id}</code>
                  <strong>{child.name}</strong>
                  <span className="muted-text">{child.goalId ?? 'No goal'}</span>
                </div>
                <button
                  type="button"
                  className="button button-outline button-small"
                  onClick={() => openArtifact(child.id)}
                >
                  Open
                </button>
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          className="button button-outline button-small"
          onClick={() => createSubScenario(scenario.id)}
        >
          Add sub-scenario
        </button>
      </section>
    </div>
  )
}

function RoleForm({ project, role }: { project: Project; role: Role }) {
  const update = useProjectStore((state) => state.updateArtifact)

  const importFromScenarios = (): void => {
    const linked = project.specification.scenarios.filter((scenario) =>
      role.scenarioIds.includes(scenario.id)
    )
    const goalIds = [
      ...new Set([
        ...role.goalIds,
        ...linked.flatMap((scenario) =>
          [scenario.goalId, ...scenario.relatedGoalIds].filter(
            (id): id is string => Boolean(id)
          )
        )
      ])
    ]
    const perceptionIds = [
      ...new Set([...role.perceptionIds, ...linked.flatMap((scenario) => scenario.perceptionIds)])
    ]
    const actionIds = [
      ...new Set([...role.actionIds, ...linked.flatMap((scenario) => scenario.actionIds)])
    ]
    update('role', role.id, { goalIds, perceptionIds, actionIds })
  }

  return (
    <div className="form-grid">
      <section className="editor-section">
        <h2>Identity</h2>
        <TextField
          label="Name"
          value={role.name}
          onChange={(name) => update('role', role.id, { name })}
        />
        <TextAreaField
          label="Description"
          value={role.description}
          onChange={(description) => update('role', role.id, { description })}
        />
      </section>

      <section className="editor-section">
        <h2>Associations</h2>
        <MultiSelectField
          label="Goals"
          options={optionsFor(project, ['goal'])}
          value={role.goalIds}
          onChange={(goalIds) => update('role', role.id, { goalIds })}
        />
        <MultiSelectField
          label="Perceptions"
          options={optionsFor(project, ['perception'])}
          value={role.perceptionIds}
          onChange={(perceptionIds) => update('role', role.id, { perceptionIds })}
        />
        <MultiSelectField
          label="Actions"
          options={optionsFor(project, ['action'])}
          value={role.actionIds}
          onChange={(actionIds) => update('role', role.id, { actionIds })}
        />
        <MultiSelectField
          label="Data sources"
          options={optionsFor(project, ['dataSource'])}
          value={role.dataSourceIds}
          onChange={(dataSourceIds) => update('role', role.id, { dataSourceIds })}
        />
        <MultiSelectField
          label="Participates in scenarios"
          options={optionsFor(project, ['scenario'])}
          value={role.scenarioIds}
          onChange={(scenarioIds) => update('role', role.id, { scenarioIds })}
        />
        <button
          type="button"
          className="button button-outline button-small"
          onClick={importFromScenarios}
          disabled={role.scenarioIds.length === 0}
        >
          Import associations from scenarios
        </button>
        <p className="hint">
          Merges the goals, perceptions and actions of the selected scenarios into this role.
        </p>
      </section>

      <section className="editor-section editor-section-wide">
        <h2>Responsibilities</h2>
        <StringListEditor
          label="Responsibilities"
          values={role.responsibilities}
          onChange={(responsibilities) => update('role', role.id, { responsibilities })}
        />
      </section>
    </div>
  )
}

function ActorForm({
  project,
  actor
}: {
  project: Project
  actor: ActorDescriptor
}) {
  const update = useProjectStore((state) => state.updateArtifact)
  const perceptions = project.specification.perceptions.filter(
    (perception) => perception.actorId === actor.id
  )
  const actions = project.specification.actions.filter(
    (action) => action.actorId === actor.id
  )

  return (
    <div className="form-grid">
      <section className="editor-section">
        <h2>Identity</h2>
        <TextField
          label="Name"
          value={actor.name}
          onChange={(name) => update('actor', actor.id, { name })}
        />
        <TextAreaField
          label="Description"
          value={actor.description}
          onChange={(description) => update('actor', actor.id, { description })}
        />
        <SelectField
          label="Kind"
          value={actor.kind}
          options={[
            { value: 'person', label: 'Person' },
            { value: 'organization', label: 'Organization' },
            { value: 'externalSystem', label: 'External system' },
            { value: 'other', label: 'Other' }
          ]}
          onChange={(kind) => update('actor', actor.id, { kind })}
        />
      </section>

      <section className="editor-section">
        <h2>Generates perceptions</h2>
        {perceptions.length === 0 ? (
          <p className="hint">No perception is generated by this actor.</p>
        ) : (
          <ul className="reference-chips">
            {perceptions.map((perception) => (
              <li key={perception.id}>
                <code>{perception.id}</code> {perception.name}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="editor-section">
        <h2>Receives actions</h2>
        {actions.length === 0 ? (
          <p className="hint">No action is received by this actor.</p>
        ) : (
          <ul className="reference-chips">
            {actions.map((action) => (
              <li key={action.id}>
                <code>{action.id}</code> {action.name}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function BoundaryForm({
  project,
  kind,
  descriptor
}: {
  project: Project
  kind: 'perception' | 'action'
  descriptor: PerceptionDescriptor | ActionDescriptor
}) {
  const update = useProjectStore((state) => state.updateArtifact)
  const isPerception = kind === 'perception'
  const relatedPlans = project.detailedDesign.plans.filter((plan) =>
    isPerception
      ? plan.perceptionIds.includes(descriptor.id)
      : plan.actionIds.includes(descriptor.id)
  )

  const set = (patch: {
    name?: string
    description?: string
    externalSystem?: string
    actorId?: string | null
    dataIds?: string[]
  }): void => {
    if (kind === 'perception') update('perception', descriptor.id, patch)
    else update('action', descriptor.id, patch)
  }

  const actorOptions = optionsFor(project, ['actor'])
  const actorChoices = [
    {
      value: '',
      label: actorOptions.length > 0 ? 'Select an actor…' : 'No actors defined'
    },
    ...actorOptions.map((option) => ({
      value: option.id,
      label: `${option.id} · ${option.label}`
    }))
  ]

  return (
    <div className="form-grid">
      <section className="editor-section">
        <h2>Identity</h2>
        <TextField
          label="Name"
          value={descriptor.name}
          onChange={(name) => set({ name })}
        />
        <TextAreaField
          label="Description"
          value={descriptor.description}
          onChange={(description) => set({ description })}
        />
        <TextField
          label={isPerception ? 'Source external system' : 'Target external system'}
          value={descriptor.externalSystem}
          onChange={(externalSystem) => set({ externalSystem })}
        />
        <SelectField
          label={isPerception ? 'Generated by actor' : 'Received by actor'}
          value={descriptor.actorId ?? ''}
          options={actorChoices}
          onChange={(actorId) => set({ actorId: actorId || null })}
        />
      </section>
      <section className="editor-section">
        <h2>{isPerception ? 'Perceived data' : 'Sent data'}</h2>
        <MultiSelectField
          label="Data descriptors"
          options={optionsFor(project, ['data'])}
          value={descriptor.dataIds}
          onChange={(dataIds) => set({ dataIds })}
        />
        <p className="card-note">
          {isPerception
            ? 'Data carried by the external event into the system.'
            : 'Data sent by the system to the external actor.'}
        </p>
      </section>

      <section className="editor-section editor-section-wide">
        <h2>{isPerception ? 'Received by plans' : 'Performed by plans'}</h2>
        {relatedPlans.length === 0 ? (
          <p className="hint">
            {isPerception
              ? 'No plan receives this perception yet.'
              : 'No plan performs this action yet.'}
          </p>
        ) : (
          <ul className="reference-chips">
            {relatedPlans.map((plan) => (
              <li key={plan.id}>
                <code>{plan.id}</code> {plan.name}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function DataForm({ descriptor }: { descriptor: DataDescriptor }) {
  const update = useProjectStore((state) => state.updateArtifact)

  return (
    <div className="form-grid">
      <section className="editor-section">
        <h2>Identity</h2>
        <TextField
          label="Name"
          value={descriptor.name}
          onChange={(name) => update('data', descriptor.id, { name })}
        />
        <TextAreaField
          label="Description"
          value={descriptor.description}
          onChange={(description) => update('data', descriptor.id, { description })}
        />
        <SelectField
          label="Kind"
          value={descriptor.kind}
          options={[
            { value: 'entity', label: 'Entity' },
            { value: 'value', label: 'Value' },
            { value: 'message', label: 'Message' },
            { value: 'collection', label: 'Collection' }
          ]}
          onChange={(kind) => update('data', descriptor.id, { kind })}
        />
      </section>

      <section className="editor-section editor-section-wide">
        <h2>Fields</h2>
        {descriptor.fields.length === 0 && <p className="hint">No fields yet.</p>}
        {descriptor.fields.map((field, index) => (
          <div className="subcard" key={index}>
            <div className="subcard-header">
              <strong>Field {index + 1}</strong>
              <button
                type="button"
                className="icon-button"
                aria-label="Remove field"
                onClick={() =>
                  update('data', descriptor.id, {
                    fields: descriptor.fields.filter(
                      (_, itemIndex) => itemIndex !== index
                    )
                  })
                }
              >
                ×
              </button>
            </div>
            <div className="form-columns form-columns-3">
              <TextField
                label="Name"
                value={field.name}
                onChange={(name) => {
                  const fields = descriptor.fields.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, name } : item
                  )
                  update('data', descriptor.id, { fields })
                }}
              />
              <TextField
                label="Type"
                value={field.type}
                onChange={(type) => {
                  const fields = descriptor.fields.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, type } : item
                  )
                  update('data', descriptor.id, { fields })
                }}
              />
              <TextField
                label="Description"
                value={field.description}
                onChange={(description) => {
                  const fields = descriptor.fields.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, description } : item
                  )
                  update('data', descriptor.id, { fields })
                }}
              />
            </div>
          </div>
        ))}
        <button
          type="button"
          className="button button-outline button-small"
          onClick={() =>
            update('data', descriptor.id, {
              fields: [
                ...descriptor.fields,
                { name: 'newField', type: 'string', description: '' }
              ]
            })
          }
        >
          Add field
        </button>
      </section>
    </div>
  )
}

function ArtifactForm({
  project,
  artifact
}: {
  project: Project
  artifact: ArtifactRef
}) {
  switch (artifact.kind) {
    case 'goal':
      return <GoalForm project={project} goal={artifact.data as Goal} />
    case 'scenario':
      return <ScenarioForm project={project} scenario={artifact.data as UseCaseScenario} />
    case 'role':
      return <RoleForm project={project} role={artifact.data as Role} />
    case 'actor':
      return (
        <ActorForm project={project} actor={artifact.data as ActorDescriptor} />
      )
    case 'perception':
      return (
        <BoundaryForm
          project={project}
          kind="perception"
          descriptor={artifact.data as PerceptionDescriptor}
        />
      )
    case 'action':
      return (
        <BoundaryForm
          project={project}
          kind="action"
          descriptor={artifact.data as ActionDescriptor}
        />
      )
    case 'data':
      return <DataForm descriptor={artifact.data as DataDescriptor} />
    default:
      return <p className="hint">No editor is available for this artifact type yet.</p>
  }
}

export function SpecificationEditor({
  artifact,
  onBack
}: {
  artifact: ArtifactRef
  onBack: () => void
}) {
  const project = useProjectStore((state) => state.project)
  const deleteArtifact = useProjectStore((state) => state.deleteArtifact)
  const kind = artifact.kind as SpecificationKind

  if (!project) return null

  return (
    <article className="editor">
      <div className="editor-topbar">
        <button type="button" className="back-button" onClick={onBack}>
          ← System Specification
        </button>
        <button
          type="button"
          className="button button-danger"
          onClick={() => deleteArtifact(kind, artifact.id)}
        >
          Delete artifact
        </button>
      </div>

      <header className="editor-header">
        <div>
          <p className="eyebrow">{ARTIFACT_LABELS[artifact.kind].singular}</p>
          <h1>{artifact.name || 'Untitled artifact'}</h1>
          <p className="editor-meta">
            {artifact.id} · changes are validated when the project is saved
          </p>
        </div>
      </header>

      <ArtifactForm project={project} artifact={artifact} />
    </article>
  )
}
