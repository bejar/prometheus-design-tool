import { useTranslation } from 'react-i18next'
import {
  ARTIFACT_LABELS,
  agentsForPlan,
  type ArtifactRef,
  type Belief,
  type Capability,
  type DetailedKind,
  type Event,
  type Plan,
  type PlanMessage,
  type Project
} from '@prometheus/core'
import { useProjectStore } from '../../store/projectStore'
import {
  CodeField,
  MultiSelectField,
  NumberField,
  SelectField,
  TextAreaField,
  TextField
} from './FormControls'
import { optionsFor, withNoneOption } from './artifactOptions'

function CapabilityForm({
  project,
  capability
}: {
  project: Project
  capability: Capability
}) {
  const { t } = useTranslation()
  const update = useProjectStore((state) => state.updateArtifact)

  return (
    <div className="form-grid">
      <section className="editor-section">
        <h2>{t('editors.identity')}</h2>
        <TextField
          label={t('fields.name')}
          value={capability.name}
          onChange={(name) => update('capability', capability.id, { name })}
        />
        <TextAreaField
          label={t('fields.description')}
          value={capability.description}
          onChange={(description) => update('capability', capability.id, { description })}
        />
        <MultiSelectField
          label={t('artifacts.agent.many')}
          options={optionsFor(project, ['agent'])}
          value={capability.agentIds}
          onChange={(agentIds) => update('capability', capability.id, { agentIds })}
        />
      </section>

      <section className="editor-section editor-section-wide">
        <h2>{t('editors.members')}</h2>
        <div className="form-columns form-columns-3">
          <MultiSelectField
            label={t('artifacts.plan.many')}
            options={optionsFor(project, ['plan'])}
            value={capability.planIds}
            onChange={(planIds) => update('capability', capability.id, { planIds })}
          />
          <MultiSelectField
            label={t('artifacts.belief.many')}
            options={optionsFor(project, ['belief'])}
            value={capability.beliefIds}
            onChange={(beliefIds) => update('capability', capability.id, { beliefIds })}
          />
          <MultiSelectField
            label={t('artifacts.event.many')}
            options={optionsFor(project, ['event'])}
            value={capability.eventIds}
            onChange={(eventIds) => update('capability', capability.id, { eventIds })}
          />
        </div>
      </section>
    </div>
  )
}

function BeliefForm({ project, belief }: { project: Project; belief: Belief }) {
  const { t } = useTranslation()
  const update = useProjectStore((state) => state.updateArtifact)

  return (
    <div className="form-grid">
      <section className="editor-section">
        <h2>{t('editors.identity')}</h2>
        <TextField
          label={t('fields.name')}
          value={belief.name}
          onChange={(name) => update('belief', belief.id, { name })}
        />
        <TextAreaField
          label={t('fields.description')}
          value={belief.description}
          onChange={(description) => update('belief', belief.id, { description })}
        />
      </section>

      <section className="editor-section">
        <h2>{t('editors.owner')}</h2>
        <SelectField
          label={t('artifacts.agent.one')}
          value={belief.ownerAgentId ?? ''}
          options={withNoneOption(optionsFor(project, ['agent']), t('common.none'))}
          onChange={(ownerAgentId) =>
            update('belief', belief.id, { ownerAgentId: ownerAgentId || null })
          }
        />
        <TextField
          label={t('fields.dataType')}
          value={belief.dataType}
          onChange={(dataType) => update('belief', belief.id, { dataType })}
        />
      </section>

      <section className="editor-section editor-section-wide">
        <h2>{t('editors.usage')}</h2>
        <div className="form-columns">
          <MultiSelectField
            label={t('editors.writtenByPlans')}
            options={optionsFor(project, ['plan'])}
            value={belief.writtenByPlanIds}
            onChange={(writtenByPlanIds) =>
              update('belief', belief.id, { writtenByPlanIds })
            }
          />
          <MultiSelectField
            label={t('editors.readByPlans')}
            options={optionsFor(project, ['plan'])}
            value={belief.readByPlanIds}
            onChange={(readByPlanIds) => update('belief', belief.id, { readByPlanIds })}
          />
        </div>
      </section>
    </div>
  )
}

function EventForm({ project, event }: { project: Project; event: Event }) {
  const { t } = useTranslation()
  const update = useProjectStore((state) => state.updateArtifact)

  return (
    <div className="form-grid">
      <section className="editor-section">
        <h2>{t('editors.identity')}</h2>
        <TextField
          label={t('fields.name')}
          value={event.name}
          onChange={(name) => update('event', event.id, { name })}
        />
        <TextAreaField
          label={t('fields.description')}
          value={event.description}
          onChange={(description) => update('event', event.id, { description })}
        />
        <SelectField
          label={t('fields.kind')}
          value={event.kind}
          options={[
            { value: 'percept', label: t('enums.eventKind.percept') },
            { value: 'message', label: t('enums.eventKind.message') },
            { value: 'internal', label: t('enums.eventKind.internal') },
            { value: 'goal', label: t('enums.eventKind.goal') }
          ]}
          onChange={(kind) => update('event', event.id, { kind })}
        />
      </section>

      <section className="editor-section">
        <h2>{t('editors.routing')}</h2>
        <SelectField
          label={t('fields.producerAgent')}
          value={event.producerAgentId ?? ''}
          options={withNoneOption(optionsFor(project, ['agent']), t('common.none'))}
          onChange={(producerAgentId) =>
            update('event', event.id, { producerAgentId: producerAgentId || null })
          }
        />
        <MultiSelectField
          label={t('editors.consumedByPlans')}
          options={optionsFor(project, ['plan'])}
          value={event.consumerPlanIds}
          onChange={(consumerPlanIds) =>
            update('event', event.id, { consumerPlanIds })
          }
        />
        <MultiSelectField
          label={t('fields.payloadData')}
          options={optionsFor(project, ['data'])}
          value={event.payloadDataIds}
          onChange={(payloadDataIds) => update('event', event.id, { payloadDataIds })}
        />
      </section>
    </div>
  )
}

function PlanForm({ project, plan }: { project: Project; plan: Plan }) {
  const { t } = useTranslation()
  const update = useProjectStore((state) => state.updateArtifact)
  const openArtifact = useProjectStore((state) => state.openArtifact)
  const owners = agentsForPlan(project, plan)
  const outgoing = project.detailedDesign.planMessages.filter(
    (message) => message.senderPlanId === plan.id
  )
  const incoming = project.detailedDesign.planMessages.filter(
    (message) => message.receiverPlanId === plan.id
  )

  return (
    <div className="form-grid">
      <section className="editor-section">
        <h2>{t('editors.identity')}</h2>
        <TextField
          label={t('fields.name')}
          value={plan.name}
          onChange={(name) => update('plan', plan.id, { name })}
        />
        <TextAreaField
          label={t('fields.description')}
          value={plan.description}
          onChange={(description) => update('plan', plan.id, { description })}
        />
      </section>

      <section className="editor-section">
        <h2>{t('editors.ownershipAndTrigger')}</h2>
        <SelectField
          label={t('fields.capability')}
          value={plan.capabilityId ?? ''}
          options={withNoneOption(optionsFor(project, ['capability']), t('common.none'))}
          onChange={(capabilityId) =>
            update('plan', plan.id, { capabilityId: capabilityId || null })
          }
        />
        <div className="field">
          <span className="field-label">{t('editors.ownedViaCapabilityBy')}</span>
          {owners.length === 0 ? (
            <p className="hint">{t('editors.noOwningAgents')}</p>
          ) : (
            <ul className="reference-chips">
              {owners.map((agent) => (
                <li key={agent.id}>
                  <code>{agent.id}</code> {agent.name}
                </li>
              ))}
            </ul>
          )}
        </div>
        <SelectField
          label={t('fields.triggerEvent')}
          value={plan.triggerEventId ?? ''}
          options={withNoneOption(optionsFor(project, ['event']), t('common.none'))}
          onChange={(triggerEventId) =>
            update('plan', plan.id, { triggerEventId: triggerEventId || null })
          }
        />
      </section>

      <section className="editor-section editor-section-wide">
        <h2>{t('editors.planBody')}</h2>
        <CodeField
          label={t('editors.context')}
          value={plan.context}
          rows={3}
          placeholder={t('editors.contextPlaceholder')}
          onChange={(context) => update('plan', plan.id, { context })}
        />
        <CodeField
          label={t('editors.body')}
          value={plan.body}
          rows={10}
          placeholder={t('editors.bodyPlaceholder')}
          onChange={(body) => update('plan', plan.id, { body })}
        />
      </section>

      <section className="editor-section editor-section-wide">
        <h2>{t('editors.traceability')}</h2>
        <div className="form-columns">
          <MultiSelectField
            label={t('editors.realizesScenarios')}
            options={optionsFor(project, ['scenario'])}
            value={plan.scenarioIds}
            onChange={(scenarioIds) => update('plan', plan.id, { scenarioIds })}
          />
          <MultiSelectField
            label={t('editors.performsActions')}
            options={optionsFor(project, ['action'])}
            value={plan.actionIds}
            onChange={(actionIds) => update('plan', plan.id, { actionIds })}
          />
          <MultiSelectField
            label={t('editors.receivesPerceptions')}
            options={optionsFor(project, ['perception'])}
            value={plan.perceptionIds}
            onChange={(perceptionIds) => update('plan', plan.id, { perceptionIds })}
          />
          <MultiSelectField
            label={t('editors.subgoals')}
            options={optionsFor(project, ['goal'])}
            value={plan.subgoalIds}
            onChange={(subgoalIds) => update('plan', plan.id, { subgoalIds })}
          />
          <MultiSelectField
            label={t('editors.invokedPlans')}
            options={optionsFor(project, ['plan'])}
            value={plan.invokedPlanIds}
            onChange={(invokedPlanIds) => update('plan', plan.id, { invokedPlanIds })}
          />
          <MultiSelectField
            label={t('editors.dataUsed')}
            options={optionsFor(project, ['data'])}
            value={plan.dataIds}
            onChange={(dataIds) => update('plan', plan.id, { dataIds })}
          />
        </div>
      </section>

      <section className="editor-section editor-section-wide">
        <h2>{t('editors.messages')}</h2>
        <h3>{t('editors.outgoing')}</h3>
        {outgoing.length === 0 ? (
          <p className="hint">{t('editors.noOutgoingMessages')}</p>
        ) : (
          <ul className="subscenario-list">
            {outgoing.map((message) => (
              <li key={message.id}>
                <div className="subscenario-info">
                  <code>{message.id}</code>
                  <strong>{message.name}</strong>
                  <span className="muted-text">
                    → {message.receiverPlanId ?? 'no receiver'}
                  </span>
                </div>
                <button
                  type="button"
                  className="button button-outline button-small"
                  onClick={() => openArtifact(message.id)}
                >
                  {t('common.open')}
                </button>
              </li>
            ))}
          </ul>
        )}

        <h3>{t('editors.incoming')}</h3>
        {incoming.length === 0 ? (
          <p className="hint">{t('editors.noIncomingMessages')}</p>
        ) : (
          <ul className="subscenario-list">
            {incoming.map((message) => (
              <li key={message.id}>
                <div className="subscenario-info">
                  <code>{message.id}</code>
                  <strong>{message.name}</strong>
                  <span className="muted-text">
                    ← {message.senderPlanId ?? 'no sender'}
                  </span>
                </div>
                <button
                  type="button"
                  className="button button-outline button-small"
                  onClick={() => openArtifact(message.id)}
                >
                  {t('common.open')}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function PlanMessageForm({
  project,
  message
}: {
  project: Project
  message: PlanMessage
}) {
  const { t } = useTranslation()
  const update = useProjectStore((state) => state.updateArtifact)

  return (
    <div className="form-grid">
      <section className="editor-section">
        <h2>{t('editors.identity')}</h2>
        <TextField
          label={t('fields.name')}
          value={message.name}
          onChange={(name) => update('planMessage', message.id, { name })}
        />
        <TextAreaField
          label={t('fields.description')}
          value={message.description}
          onChange={(description) =>
            update('planMessage', message.id, { description })
          }
        />
        <NumberField
          label={t('fields.order')}
          value={message.order}
          onChange={(order) => update('planMessage', message.id, { order })}
        />
      </section>

      <section className="editor-section">
        <h2>{t('editors.communication')}</h2>
        <SelectField
          label={t('editors.senderPlan')}
          value={message.senderPlanId ?? ''}
          options={withNoneOption(optionsFor(project, ['plan']), t('common.none'))}
          onChange={(senderPlanId) =>
            update('planMessage', message.id, {
              senderPlanId: senderPlanId || null
            })
          }
        />
        <SelectField
          label={t('editors.receiverPlan')}
          value={message.receiverPlanId ?? ''}
          options={withNoneOption(optionsFor(project, ['plan']), t('common.none'))}
          onChange={(receiverPlanId) =>
            update('planMessage', message.id, {
              receiverPlanId: receiverPlanId || null
            })
          }
        />
        <TextField
          label={t('fields.content')}
          value={message.content}
          onChange={(content) => update('planMessage', message.id, { content })}
        />
        <MultiSelectField
          label={t('fields.dataInMessage')}
          options={optionsFor(project, ['data'])}
          value={message.dataIds}
          onChange={(dataIds) => update('planMessage', message.id, { dataIds })}
        />
      </section>
    </div>
  )
}

function ArtifactForm({ project, artifact }: { project: Project; artifact: ArtifactRef }) {
  const { t } = useTranslation()
  switch (artifact.kind) {
    case 'capability':
      return <CapabilityForm project={project} capability={artifact.data as Capability} />
    case 'belief':
      return <BeliefForm project={project} belief={artifact.data as Belief} />
    case 'event':
      return <EventForm project={project} event={artifact.data as Event} />
    case 'plan':
      return <PlanForm project={project} plan={artifact.data as Plan} />
    case 'planMessage':
      return (
        <PlanMessageForm
          project={project}
          message={artifact.data as PlanMessage}
        />
      )
    default:
      return <p className="hint">{t('editors.unavailable')}</p>
  }
}

export function DetailedDesignEditor({
  artifact,
  onBack
}: {
  artifact: ArtifactRef
  onBack: () => void
}) {
  const project = useProjectStore((state) => state.project)
  const deleteArtifact = useProjectStore((state) => state.deleteArtifact)
  const { t } = useTranslation()

  if (!project) return null

  return (
    <article className="editor">
      <div className="editor-topbar">
        <button type="button" className="back-button" onClick={onBack}>
          ← {t('phases.detailedDesign.label')}
        </button>
        <button
          type="button"
          className="button button-danger"
          onClick={() => deleteArtifact(artifact.kind as DetailedKind, artifact.id)}
        >
          {t('editors.deleteArtifact')}
        </button>
      </div>

      <header className="editor-header">
        <p className="eyebrow">{ARTIFACT_LABELS[artifact.kind].singular}</p>
        <h1>{artifact.name || t('editors.untitledArtifact')}</h1>
        <p className="editor-meta">
          {artifact.id} · {t('editors.changesValidatedOnSave')}
        </p>
      </header>

      <ArtifactForm project={project} artifact={artifact} />
    </article>
  )
}
