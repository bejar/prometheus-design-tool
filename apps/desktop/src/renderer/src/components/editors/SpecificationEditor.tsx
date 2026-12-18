import { useState } from 'react'
import { useTranslation } from 'react-i18next'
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
  type ScenarioExecutionStep,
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
  const { t } = useTranslation()
  const update = useProjectStore((state) => state.updateArtifact)
  const blocked = goalDescendants(project.specification.goals, goal.id)
  const parentOptions = [
    { value: '', label: t('common.noParent') },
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
        <h2>{t('editors.identity')}</h2>
        <TextField
          label={t('fields.name')}
          value={goal.name}
          onChange={(name) => update('goal', goal.id, { name })}
        />
        <TextAreaField
          label={t('fields.description')}
          value={goal.description}
          onChange={(description) => update('goal', goal.id, { description })}
        />
      </section>

      <section className="editor-section">
        <h2>{t('editors.structure')}</h2>
        <SelectField
          label={t('fields.parentGoal')}
          value={goal.parentId ?? ''}
          options={parentOptions}
          onChange={(parentId) => update('goal', goal.id, { parentId: parentId || null })}
        />
        <SelectField
          label={t('fields.goalType')}
          value={goal.type}
          options={[
            { value: 'achieve', label: t('enums.goalType.achieve') },
            { value: 'maintain', label: t('enums.goalType.maintain') },
            { value: 'query', label: t('enums.goalType.query') },
            { value: 'softgoal', label: t('enums.goalType.softgoal') }
          ]}
          onChange={(type) => update('goal', goal.id, { type })}
        />
        <SelectField
          label={t('fields.priority')}
          value={goal.priority}
          options={[
            { value: 'low', label: t('enums.priority.low') },
            { value: 'medium', label: t('enums.priority.medium') },
            { value: 'high', label: t('enums.priority.high') }
          ]}
          onChange={(priority) => update('goal', goal.id, { priority })}
        />
      </section>
    </div>
  )
}

interface StepOption {
  value: string
  label: string
}

function parseStepValue(value: string): ScenarioExecutionStep | null {
  const separator = value.indexOf(':')
  if (separator < 0) return null
  const kind = value.slice(0, separator)
  const artifactId = value.slice(separator + 1)
  if (
    (kind === 'goal' || kind === 'action' || kind === 'perception') &&
    artifactId
  ) {
    return { kind, artifactId }
  }
  return null
}

function ExecutionStepSelect({
  value,
  onChange,
  goals,
  actions,
  perceptions,
  placeholder
}: {
  value: string
  onChange: (value: string) => void
  goals: StepOption[]
  actions: StepOption[]
  perceptions: StepOption[]
  placeholder?: string
}) {
  const { t } = useTranslation()
  return (
    <select
      className="step-select"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">{placeholder ?? t('editors.selectArtifact')}</option>
      {goals.length > 0 && (
        <optgroup label={t('artifacts.goal.many')}>
          {goals.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </optgroup>
      )}
      {actions.length > 0 && (
        <optgroup label={t('artifacts.action.many')}>
          {actions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </optgroup>
      )}
      {perceptions.length > 0 && (
        <optgroup label={t('artifacts.perception.many')}>
          {perceptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </optgroup>
      )}
    </select>
  )
}

function ScenarioForm({ project, scenario }: { project: Project; scenario: UseCaseScenario }) {
  const { t } = useTranslation()
  const update = useProjectStore((state) => state.updateArtifact)
  const openArtifact = useProjectStore((state) => state.openArtifact)
  const createSubScenario = useProjectStore((state) => state.createSubScenario)

  const scenarios = project.specification.scenarios
  const ancestors = scenarioAncestors(scenarios, scenario.id)
  const blocked = scenarioDescendants(scenarios, scenario.id)
  const children = scenarios.filter((item) => item.parentId === scenario.id)

  const [pendingStep, setPendingStep] = useState('')

  const goalOptions: StepOption[] = [
    ...new Set([
      ...(scenario.goalId ? [scenario.goalId] : []),
      ...scenario.relatedGoalIds
    ])
  ].map((id) => ({
    value: `goal:${id}`,
    label: `${t('artifacts.goal.one')} ${id} · ${
      project.specification.goals.find((goal) => goal.id === id)?.name ?? id
    }`
  }))
  const actionOptions: StepOption[] = scenario.actionIds.map((id) => ({
    value: `action:${id}`,
    label: `${t('artifacts.action.one')} ${id} · ${
      project.specification.actions.find((action) => action.id === id)?.name ?? id
    }`
  }))
  const perceptionOptions: StepOption[] = scenario.perceptionIds.map((id) => ({
    value: `perception:${id}`,
    label: `${t('artifacts.perception.one')} ${id} · ${
      project.specification.perceptions.find((perception) => perception.id === id)
        ?.name ?? id
    }`
  }))
  const hasAvailableSteps =
    goalOptions.length + actionOptions.length + perceptionOptions.length > 0

  const updateLinks = (patch: Partial<UseCaseScenario>): void => {
    const next = { ...scenario, ...patch }
    const available = new Set([
      ...(next.goalId ? [`goal:${next.goalId}`] : []),
      ...next.relatedGoalIds.map((id) => `goal:${id}`),
      ...next.actionIds.map((id) => `action:${id}`),
      ...next.perceptionIds.map((id) => `perception:${id}`)
    ])
    const executionSteps = next.executionSteps.filter((step) =>
      available.has(`${step.kind}:${step.artifactId}`)
    )
    update('scenario', scenario.id, { ...patch, executionSteps })
  }

  const moveStep = (index: number, delta: number): void => {
    const target = index + delta
    if (target < 0 || target >= scenario.executionSteps.length) return
    const next = [...scenario.executionSteps]
    const [item] = next.splice(index, 1)
    if (!item) return
    next.splice(target, 0, item)
    update('scenario', scenario.id, { executionSteps: next })
  }

  const addStep = (): void => {
    const step = parseStepValue(pendingStep)
    if (!step) return
    update('scenario', scenario.id, {
      executionSteps: [...scenario.executionSteps, step]
    })
    setPendingStep('')
  }

  const setAlternatePath = (index: number, path: AlternatePath): void => {
    const alternatePaths = scenario.alternatePaths.map((item, itemIndex) =>
      itemIndex === index ? path : item
    )
    update('scenario', scenario.id, { alternatePaths })
  }

  return (
    <div className="form-grid">
      <div className="scenario-breadcrumb">
        <span className="crumb-muted">{t('common.scenario')}</span>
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
        <h2>{t('editors.identity')}</h2>
        <TextField
          label={t('fields.name')}
          value={scenario.name}
          onChange={(name) => update('scenario', scenario.id, { name })}
        />
        <TextAreaField
          label={t('fields.description')}
          value={scenario.description}
          onChange={(description) => update('scenario', scenario.id, { description })}
        />
        <SelectField
          label={t('artifacts.goal.one')}
          value={scenario.goalId ?? ''}
          options={withNoneOption(optionsFor(project, ['goal']), t('common.none'))}
          onChange={(goalId) => updateLinks({ goalId: goalId || null })}
        />
        <SelectField
          label={t('fields.parentScenario')}
          value={scenario.parentId ?? ''}
          options={[
            { value: '', label: t('common.noParent') },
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
        <h2>{t('editors.actorsAndStimuli')}</h2>
        <MultiSelectField
          label={t('artifacts.actor.many')}
          options={optionsFor(project, ['actor'])}
          value={scenario.actorIds}
          onChange={(actorIds) => update('scenario', scenario.id, { actorIds })}
        />
        <MultiSelectField
          label={t('artifacts.perception.many')}
          options={optionsFor(project, ['perception'])}
          value={scenario.perceptionIds}
          onChange={(perceptionIds) => updateLinks({ perceptionIds })}
        />
        <MultiSelectField
          label={t('artifacts.action.many')}
          options={optionsFor(project, ['action'])}
          value={scenario.actionIds}
          onChange={(actionIds) => updateLinks({ actionIds })}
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
        <h2>{t('editors.dataAndResponsibilities')}</h2>
        <MultiSelectField
          label={t('fields.inputData')}
          options={optionsFor(project, ['data'])}
          value={scenario.inputDataIds}
          onChange={(inputDataIds) => update('scenario', scenario.id, { inputDataIds })}
        />
        <MultiSelectField
          label={t('fields.outputData')}
          options={optionsFor(project, ['data'])}
          value={scenario.outputDataIds}
          onChange={(outputDataIds) => update('scenario', scenario.id, { outputDataIds })}
        />
        <MultiSelectField
          label={t('artifacts.agentType.many')}
          options={optionsFor(project, ['agentType'])}
          value={scenario.agentTypeIds}
          onChange={(agentTypeIds) => update('scenario', scenario.id, { agentTypeIds })}
        />
        <MultiSelectField
          label={t('artifacts.agent.many')}
          options={optionsFor(project, ['agent'])}
          value={scenario.agentIds}
          onChange={(agentIds) => update('scenario', scenario.id, { agentIds })}
        />
        <MultiSelectField
          label={t('fields.relatedGoals')}
          options={optionsFor(project, ['goal']).filter(
            (option) => option.id !== scenario.goalId
          )}
          value={scenario.relatedGoalIds}
          onChange={(relatedGoalIds) => updateLinks({ relatedGoalIds })}
        />
      </section>

      <section className="editor-section editor-section-wide">
        <h2>{t('editors.paths')}</h2>
        <StepsEditor
          label={t('editors.normalPath')}
          steps={scenario.normalPath}
          onChange={(normalPath) => update('scenario', scenario.id, { normalPath })}
        />

        {scenario.alternatePaths.map((path, index) => (
          <div className="subcard" key={index}>
            <div className="subcard-header">
              <strong>{t('editors.alternatePath', { index: index + 1 })}</strong>
              <button
                type="button"
                className="icon-button"
                aria-label={t('editors.removeAlternatePath')}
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
              label={t('fields.name')}
              value={path.name}
              onChange={(name) => setAlternatePath(index, { ...path, name })}
            />
            <StepsEditor
              label={t('editors.steps')}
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
                { name: t('editors.newAlternatePath'), steps: [] }
              ]
            })
          }
        >
          {t('editors.addAlternatePath')}
        </button>
      </section>

      <section className="editor-section editor-section-wide">
        <h2>{t('editors.executionSteps')}</h2>
        {scenario.executionSteps.length === 0 ? (
          <p className="hint">{t('editors.noStepsYet')}</p>
        ) : (
          <div className="execution-steps">
            {scenario.executionSteps.map((step, index) => (
              <div
                className="list-row"
                key={`${index}-${step.kind}-${step.artifactId}`}
              >
                <span className="step-number">{index + 1}</span>
                <ExecutionStepSelect
                  value={`${step.kind}:${step.artifactId}`}
                  onChange={(value) => {
                    const parsed = parseStepValue(value)
                    if (!parsed) return
                    const executionSteps = scenario.executionSteps.map(
                      (item, itemIndex) => (itemIndex === index ? parsed : item)
                    )
                    update('scenario', scenario.id, { executionSteps })
                  }}
                  goals={goalOptions}
                  actions={actionOptions}
                  perceptions={perceptionOptions}
                />
                <button
                  type="button"
                  className="icon-button"
                  aria-label={t('common.moveUp')}
                  disabled={index === 0}
                  onClick={() => moveStep(index, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={t('common.moveDown')}
                  disabled={index === scenario.executionSteps.length - 1}
                  onClick={() => moveStep(index, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={t('common.removeStep')}
                  onClick={() =>
                    update('scenario', scenario.id, {
                      executionSteps: scenario.executionSteps.filter(
                        (_, itemIndex) => itemIndex !== index
                      )
                    })
                  }
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="list-row execution-add-row">
          <ExecutionStepSelect
            value={pendingStep}
            onChange={setPendingStep}
            goals={goalOptions}
            actions={actionOptions}
            perceptions={perceptionOptions}
            placeholder={
              hasAvailableSteps
                ? t('editors.selectArtifact')
                : t('editors.noStepsAvailable')
            }
          />
          <button
            type="button"
            className="button button-outline button-small"
            onClick={addStep}
            disabled={!pendingStep || !hasAvailableSteps}
          >
            {t('editors.addStep')}
          </button>
        </div>
        <p className="hint">{t('editors.stepsHint')}</p>
      </section>

      <section className="editor-section editor-section-wide">
        <h2>{t('editors.subScenarios')}</h2>
        {children.length === 0 ? (
          <p className="hint">{t('editors.noSubScenarios')}</p>
        ) : (
          <ul className="subscenario-list">
            {children.map((child) => (
              <li key={child.id}>
                <div className="subscenario-info">
                  <code>{child.id}</code>
                  <strong>{child.name}</strong>
                  <span className="muted-text">{child.goalId ?? t('editors.noGoal')}</span>
                </div>
                <button
                  type="button"
                  className="button button-outline button-small"
                  onClick={() => openArtifact(child.id)}
                >
                  {t('common.open')}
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
          {t('editors.addSubScenario')}
        </button>
      </section>
    </div>
  )
}

function RoleForm({ project, role }: { project: Project; role: Role }) {
  const { t } = useTranslation()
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
        <h2>{t('editors.identity')}</h2>
        <TextField
          label={t('fields.name')}
          value={role.name}
          onChange={(name) => update('role', role.id, { name })}
        />
        <TextAreaField
          label={t('fields.description')}
          value={role.description}
          onChange={(description) => update('role', role.id, { description })}
        />
      </section>

      <section className="editor-section">
        <h2>{t('editors.associations')}</h2>
        <MultiSelectField
          label={t('artifacts.goal.many')}
          options={optionsFor(project, ['goal'])}
          value={role.goalIds}
          onChange={(goalIds) => update('role', role.id, { goalIds })}
        />
        <MultiSelectField
          label={t('artifacts.perception.many')}
          options={optionsFor(project, ['perception'])}
          value={role.perceptionIds}
          onChange={(perceptionIds) => update('role', role.id, { perceptionIds })}
        />
        <MultiSelectField
          label={t('artifacts.action.many')}
          options={optionsFor(project, ['action'])}
          value={role.actionIds}
          onChange={(actionIds) => update('role', role.id, { actionIds })}
        />
        <MultiSelectField
          label={t('artifacts.dataSource.many')}
          options={optionsFor(project, ['dataSource'])}
          value={role.dataSourceIds}
          onChange={(dataSourceIds) => update('role', role.id, { dataSourceIds })}
        />
        <MultiSelectField
          label={t('artifacts.scenario.many')}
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
          {t('editors.importAssociations')}
        </button>
        <p className="hint">
          {t('editors.importAssociationsHint')}
        </p>
      </section>

      <section className="editor-section editor-section-wide">
        <h2>{t('fields.responsibilities')}</h2>
        <StringListEditor
          label={t('fields.responsibilities')}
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
  const { t } = useTranslation()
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
        <h2>{t('editors.identity')}</h2>
        <TextField
          label={t('fields.name')}
          value={actor.name}
          onChange={(name) => update('actor', actor.id, { name })}
        />
        <TextAreaField
          label={t('fields.description')}
          value={actor.description}
          onChange={(description) => update('actor', actor.id, { description })}
        />
        <SelectField
          label={t('fields.kind')}
          value={actor.kind}
          options={[
            { value: 'person', label: t('enums.actorKind.person') },
            { value: 'organization', label: t('enums.actorKind.organization') },
            { value: 'externalSystem', label: t('enums.actorKind.externalSystem') },
            { value: 'other', label: t('enums.actorKind.other') }
          ]}
          onChange={(kind) => update('actor', actor.id, { kind })}
        />
      </section>

      <section className="editor-section">
        <h2>{t('editors.generatesPerceptions')}</h2>
        {perceptions.length === 0 ? (
          <p className="hint">{t('editors.noGeneratedPerceptions')}</p>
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
        <h2>{t('editors.receivesActions')}</h2>
        {actions.length === 0 ? (
          <p className="hint">{t('editors.noReceivedActions')}</p>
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
  const { t } = useTranslation()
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
      label:
        actorOptions.length > 0
          ? t('editors.selectActor')
          : t('editors.noActorsDefined')
    },
    ...actorOptions.map((option) => ({
      value: option.id,
      label: `${option.id} · ${option.label}`
    }))
  ]

  return (
    <div className="form-grid">
      <section className="editor-section">
        <h2>{t('editors.identity')}</h2>
        <TextField
          label={t('fields.name')}
          value={descriptor.name}
          onChange={(name) => set({ name })}
        />
        <TextAreaField
          label={t('fields.description')}
          value={descriptor.description}
          onChange={(description) => set({ description })}
        />
        <TextField
          label={t('fields.externalSystem')}
          value={descriptor.externalSystem}
          onChange={(externalSystem) => set({ externalSystem })}
        />
        <SelectField
          label={t(isPerception ? 'fields.generatedByActor' : 'fields.receivedByActor')}
          value={descriptor.actorId ?? ''}
          options={actorChoices}
          onChange={(actorId) => set({ actorId: actorId || null })}
        />
      </section>
      <section className="editor-section">
        <h2>{isPerception ? t('editors.perceivedData') : t('editors.sentData')}</h2>
        <MultiSelectField
          label={t('fields.dataDescriptors')}
          options={optionsFor(project, ['data'])}
          value={descriptor.dataIds}
          onChange={(dataIds) => set({ dataIds })}
        />
        <p className="card-note">
          {isPerception
            ? t('editors.perceptionDataHint')
            : t('editors.actionDataHint')}
        </p>
      </section>

      <section className="editor-section editor-section-wide">
        <h2>{isPerception ? t('editors.receivedByPlans') : t('editors.performedByPlans')}</h2>
        {relatedPlans.length === 0 ? (
          <p className="hint">
            {isPerception
              ? t('editors.noPlanReceives')
              : t('editors.noPlanPerforms')}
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
  const { t } = useTranslation()
  const update = useProjectStore((state) => state.updateArtifact)

  return (
    <div className="form-grid">
      <section className="editor-section">
        <h2>{t('editors.identity')}</h2>
        <TextField
          label={t('fields.name')}
          value={descriptor.name}
          onChange={(name) => update('data', descriptor.id, { name })}
        />
        <TextAreaField
          label={t('fields.description')}
          value={descriptor.description}
          onChange={(description) => update('data', descriptor.id, { description })}
        />
        <SelectField
          label={t('fields.kind')}
          value={descriptor.kind}
          options={[
            { value: 'entity', label: t('enums.dataKind.entity') },
            { value: 'value', label: t('enums.dataKind.value') },
            { value: 'message', label: t('enums.dataKind.message') },
            { value: 'collection', label: t('enums.dataKind.collection') }
          ]}
          onChange={(kind) => update('data', descriptor.id, { kind })}
        />
      </section>

      <section className="editor-section editor-section-wide">
        <h2>{t('editors.fields')}</h2>
        {descriptor.fields.length === 0 && <p className="hint">{t('editors.noFieldsYet')}</p>}
        {descriptor.fields.map((field, index) => (
          <div className="subcard" key={index}>
            <div className="subcard-header">
              <strong>Field {index + 1}</strong>
              <button
                type="button"
                className="icon-button"
                aria-label={t('common.removeField')}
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
                label={t('fields.name')}
                value={field.name}
                onChange={(name) => {
                  const fields = descriptor.fields.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, name } : item
                  )
                  update('data', descriptor.id, { fields })
                }}
              />
              <TextField
                label={t('common.type')}
                value={field.type}
                onChange={(type) => {
                  const fields = descriptor.fields.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, type } : item
                  )
                  update('data', descriptor.id, { fields })
                }}
              />
              <TextField
                label={t('fields.description')}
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
          {t('editors.addField')}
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
  const { t } = useTranslation()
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
      return <p className="hint">{t('editors.unavailable')}</p>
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
  const { t } = useTranslation()
  const kind = artifact.kind as SpecificationKind

  if (!project) return null

  return (
    <article className="editor">
      <div className="editor-topbar">
        <button type="button" className="back-button" onClick={onBack}>
          ← {t('phases.specification.label')}
        </button>
        <button
          type="button"
          className="button button-danger"
          onClick={() => deleteArtifact(kind, artifact.id)}
        >
          {t('editors.deleteArtifact')}
        </button>
      </div>

      <header className="editor-header">
        <div>
          <p className="eyebrow">{ARTIFACT_LABELS[artifact.kind].singular}</p>
          <h1>{artifact.name || t('editors.untitledArtifact')}</h1>
          <p className="editor-meta">
            {artifact.id} · {t('editors.changesValidatedOnSave')}
          </p>
        </div>
      </header>

      <ArtifactForm project={project} artifact={artifact} />
    </article>
  )
}
