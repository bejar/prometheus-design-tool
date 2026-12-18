import { useTranslation } from 'react-i18next'
import {
  ARTIFACT_LABELS,
  effectiveActionIds,
  effectivePerceptionIds,
  findMessageProtocol,
  inheritedActionIds,
  inheritedPerceptionIds,
  rolesForAgent,
  type AgentDescriptor,
  type AgentType,
  type ArchitectureKind,
  type ArtifactRef,
  type DataSourceDescriptor,
  type MessageDescriptor,
  type Project,
  type Protocol
} from '@prometheus/core'
import { useProjectStore } from '../../store/projectStore'
import { ProtocolSequenceDiagram } from '../diagrams/ProtocolSequenceDiagram'
import {
  MultiSelectField,
  NumberField,
  SelectField,
  StringListEditor,
  TextAreaField,
  TextField
} from './FormControls'
import { optionsFor, withNoneOption } from './artifactOptions'
import { LegacyInterfaceNotice } from './LegacyInterfaceNotice'

function AgentTypeForm({ agentType }: { agentType: AgentType }) {
  const { t } = useTranslation()
  const update = useProjectStore((state) => state.updateArtifact)

  return (
    <div className="form-grid">
      <section className="editor-section">
        <h2>{t('editors.identity')}</h2>
        <TextField
          label={t('fields.name')}
          value={agentType.name}
          onChange={(name) => update('agentType', agentType.id, { name })}
        />
        <TextAreaField
          label={t('fields.description')}
          value={agentType.description}
          onChange={(description) => update('agentType', agentType.id, { description })}
        />
      </section>
    </div>
  )
}

function AgentForm({ project, agent }: { project: Project; agent: AgentDescriptor }) {
  const { t } = useTranslation()
  const update = useProjectStore((state) => state.updateArtifact)
  const roles = rolesForAgent(project, agent)
  const inheritedPerceptions = inheritedPerceptionIds(project, agent)
  const inheritedActions = inheritedActionIds(project, agent)
  const effectivePerceptions = effectivePerceptionIds(project, agent)
  const effectiveActions = effectiveActionIds(project, agent)

  return (
    <div className="form-grid">
      <section className="editor-section">
        <h2>{t('editors.identity')}</h2>
        <TextField
          label={t('fields.name')}
          value={agent.name}
          onChange={(name) => update('agent', agent.id, { name })}
        />
        <TextAreaField
          label={t('fields.description')}
          value={agent.description}
          onChange={(description) => update('agent', agent.id, { description })}
        />
        <SelectField
          label={t('fields.agentType')}
          value={agent.agentTypeId ?? ''}
          options={withNoneOption(optionsFor(project, ['agentType']), t('common.none'))}
          onChange={(agentTypeId) =>
            update('agent', agent.id, { agentTypeId: agentTypeId || null })
          }
        />
      </section>

      <section className="editor-section">
        <h2>{t('editors.interface')}</h2>
        <MultiSelectField
          label={t('fields.roles')}
          options={optionsFor(project, ['role'])}
          value={agent.roleIds}
          onChange={(roleIds) => update('agent', agent.id, { roleIds })}
        />
        <MultiSelectField
          label={t('fields.directPerceptions')}
          options={optionsFor(project, ['perception'])}
          value={agent.perceptionIds}
          onChange={(perceptionIds) => update('agent', agent.id, { perceptionIds })}
        />
        <MultiSelectField
          label={t('fields.directActions')}
          options={optionsFor(project, ['action'])}
          value={agent.actionIds}
          onChange={(actionIds) => update('agent', agent.id, { actionIds })}
        />
        <div className="field">
          <span className="field-label">{t('editors.inheritedFromRoles')}</span>
          {roles.length === 0 ? (
            <p className="hint">{t('editors.noRolesLinked')}</p>
          ) : (
            <ul className="reference-chips">
              {roles.map((role) => (
                <li key={role.id}>
                  <code>{role.id}</code> {role.name} · {role.perceptionIds.length}{' '}
                  perceptions, {role.actionIds.length} actions
                </li>
              ))}
            </ul>
          )}
          <p className="hint">
            {t('editors.inherited')}:{' '}
            {inheritedPerceptions.join(', ') || t('common.none')} ·{' '}
            {inheritedActions.join(', ') || t('common.none')}
          </p>
          <p className="hint">
            {t('editors.effectiveInterface', {
              perceptions: effectivePerceptions.length,
              actions: effectiveActions.length
            })}
          </p>
        </div>
        <LegacyInterfaceNotice
          legacyPercepts={agent.legacyPercepts}
          legacyActions={agent.legacyActions}
          onClear={() =>
            update('agent', agent.id, { legacyPercepts: [], legacyActions: [] })
          }
        />
      </section>
    </div>
  )
}

function DataSourceForm({
  project,
  dataSource
}: {
  project: Project
  dataSource: DataSourceDescriptor
}) {
  const { t } = useTranslation()
  const update = useProjectStore((state) => state.updateArtifact)
  const roles = project.specification.roles.filter((role) =>
    role.dataSourceIds.includes(dataSource.id)
  )

  return (
    <div className="form-grid">
      <section className="editor-section">
        <h2>{t('editors.identity')}</h2>
        <TextField
          label={t('fields.name')}
          value={dataSource.name}
          onChange={(name) => update('dataSource', dataSource.id, { name })}
        />
        <TextAreaField
          label={t('fields.description')}
          value={dataSource.description}
          onChange={(description) =>
            update('dataSource', dataSource.id, { description })
          }
        />
        <SelectField
          label={t('fields.kind')}
          value={dataSource.kind}
          options={[
            { value: 'database', label: t('enums.dataSourceKind.database') },
            { value: 'repository', label: t('enums.dataSourceKind.repository') },
            { value: 'file', label: t('enums.dataSourceKind.file') },
            { value: 'service', label: t('enums.dataSourceKind.service') },
            { value: 'cache', label: t('enums.dataSourceKind.cache') },
            { value: 'messageBroker', label: t('enums.dataSourceKind.messageBroker') },
            { value: 'other', label: t('enums.dataSourceKind.other') }
          ]}
          onChange={(kind) => update('dataSource', dataSource.id, { kind })}
        />
        <TextField
          label={t('fields.technology')}
          value={dataSource.technology}
          onChange={(technology) =>
            update('dataSource', dataSource.id, { technology })
          }
        />
      </section>

      <section className="editor-section">
        <h2>{t('editors.dataAndRoles')}</h2>
        <MultiSelectField
          label={t('fields.dataDescriptors')}
          options={optionsFor(project, ['data'])}
          value={dataSource.dataIds}
          onChange={(dataIds) => update('dataSource', dataSource.id, { dataIds })}
        />
        <div className="field">
          <span className="field-label">{t('editors.rolesUsingSource')}</span>
          {roles.length === 0 ? (
            <p className="hint">{t('editors.noRoleLinked')}</p>
          ) : (
            <ul className="reference-chips">
              {roles.map((role) => (
                <li key={role.id}>
                  <code>{role.id}</code> {role.name}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}

function MessageFields({
  project,
  message
}: {
  project: Project
  message: MessageDescriptor
}) {
  const { t } = useTranslation()
  const update = useProjectStore((state) => state.updateArtifact)
  const agentOptions = withNoneOption(optionsFor(project, ['agent']), t('common.none'))

  return (
    <>
      <div className="form-columns">
        <TextField
          label={t('fields.name')}
          value={message.name}
          onChange={(name) => update('message', message.id, { name })}
        />
        <NumberField
          label={t('fields.order')}
          value={message.order}
          onChange={(order) => update('message', message.id, { order })}
        />
      </div>

      <TextAreaField
        label={t('fields.description')}
        value={message.description}
        rows={2}
        onChange={(description) => update('message', message.id, { description })}
      />

      <div className="form-columns">
        <SelectField
          label={t('fields.sender')}
          value={message.senderAgentId ?? ''}
          options={agentOptions}
          onChange={(senderAgentId) =>
            update('message', message.id, { senderAgentId: senderAgentId || null })
          }
        />
        <SelectField
          label={t('fields.receiver')}
          value={message.receiverAgentId ?? ''}
          options={agentOptions}
          onChange={(receiverAgentId) =>
            update('message', message.id, { receiverAgentId: receiverAgentId || null })
          }
        />
      </div>

      <TextField
        label={t('fields.content')}
        value={message.content}
        onChange={(content) => update('message', message.id, { content })}
      />

      <MultiSelectField
        label={t('fields.dataInMessage')}
        options={optionsFor(project, ['data'])}
        value={message.dataIds}
        onChange={(dataIds) => update('message', message.id, { dataIds })}
      />
    </>
  )
}

function ProtocolForm({ project, protocol }: { project: Project; protocol: Protocol }) {
  const { t } = useTranslation()
  const update = useProjectStore((state) => state.updateArtifact)
  const createArtifact = useProjectStore((state) => state.createArtifact)
  const deleteArtifact = useProjectStore((state) => state.deleteArtifact)
  const messages = protocol.messages

  return (
    <div className="form-grid">
      <section className="editor-section">
        <h2>{t('editors.identity')}</h2>
        <TextField
          label={t('fields.name')}
          value={protocol.name}
          onChange={(name) => update('protocol', protocol.id, { name })}
        />
        <TextAreaField
          label={t('fields.description')}
          value={protocol.description}
          onChange={(description) => update('protocol', protocol.id, { description })}
        />
      </section>

      <section className="editor-section">
        <h2>{t('editors.participants')}</h2>
        <StringListEditor
          label={t('editors.roleNames')}
          values={protocol.roleNames}
          onChange={(roleNames) => update('protocol', protocol.id, { roleNames })}
          placeholder={t('editors.rolePlayedInProtocol')}
        />
        <MultiSelectField
          label={t('artifacts.agent.many')}
          options={optionsFor(project, ['agent'])}
          value={protocol.agentIds}
          onChange={(agentIds) => update('protocol', protocol.id, { agentIds })}
        />
      </section>

      <section className="editor-section editor-section-wide">
        <h2>{t('editors.messages')}</h2>
        {messages.length === 0 && <p className="hint">{t('editors.noMessagesYet')}</p>}
        {messages.map((message) => (
          <div className="subcard" key={message.id}>
            <div className="subcard-header">
              <strong>
                {message.id} · {message.name}
              </strong>
              <button
                type="button"
                className="icon-button"
                aria-label={`Remove ${message.id}`}
                onClick={() => deleteArtifact('message', message.id)}
              >
                ×
              </button>
            </div>
            <MessageFields project={project} message={message} />
          </div>
        ))}
        <button
          type="button"
          className="button button-outline button-small"
          onClick={() => createArtifact('message', protocol.id)}
        >
          {t('editors.addMessage')}
        </button>
      </section>

      <section className="editor-section editor-section-wide">
        <h2>{t('editors.messageSequence')}</h2>
        <ProtocolSequenceDiagram protocol={protocol} agents={project.architecture.agents} />
      </section>
    </div>
  )
}

function MessageForm({ project, message }: { project: Project; message: MessageDescriptor }) {
  const { t } = useTranslation()
  const protocol = findMessageProtocol(project, message.id)

  return (
    <div className="form-grid">
      <section className="editor-section">
        <h2>{t('editors.parentProtocol')}</h2>
        <p className="file-path">
          {protocol ? `${protocol.id} · ${protocol.name}` : 'Not attached to a protocol'}
        </p>
        <p className="card-note">
          {t('editors.messageEditorHint')}
        </p>
      </section>

      <section className="editor-section editor-section-wide">
        <h2>{t('editors.message')}</h2>
        <MessageFields project={project} message={message} />
      </section>
    </div>
  )
}

function ArtifactForm({ project, artifact }: { project: Project; artifact: ArtifactRef }) {
  const { t } = useTranslation()
  switch (artifact.kind) {
    case 'agentType':
      return <AgentTypeForm agentType={artifact.data as AgentType} />
    case 'agent':
      return <AgentForm project={project} agent={artifact.data as AgentDescriptor} />
    case 'protocol':
      return <ProtocolForm project={project} protocol={artifact.data as Protocol} />
    case 'message':
      return <MessageForm project={project} message={artifact.data as MessageDescriptor} />
    case 'dataSource':
      return (
        <DataSourceForm
          project={project}
          dataSource={artifact.data as DataSourceDescriptor}
        />
      )
    default:
      return <p className="hint">{t('editors.unavailable')}</p>
  }
}

export function ArchitectureEditor({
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
          ← {t('phases.architecture.label')}
        </button>
        <button
          type="button"
          className="button button-danger"
          onClick={() => deleteArtifact(artifact.kind as ArchitectureKind, artifact.id)}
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
