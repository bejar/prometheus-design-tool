import { create } from 'zustand'
import {
  createArtifact as createProjectArtifact,
  createEmptyProject,
  createSubScenario as createProjectSubScenario,
  findArtifact,
  makeIssue,
  parseProject,
  removeArtifact as removeProjectArtifact,
  serializeProject,
  updateArtifact as updateProjectArtifact,
  updateMetadata as applyMetadata,
  validateProject,
  type DiagramLayout,
  type DiagramPosition,
  type EditableArtifactMap,
  type EditableKind,
  type Phase,
  type Project,
  type ProjectIssue,
  type ProjectMetadata
} from '@prometheus/core'
import { exampleProjectSource } from '../sample'
import { i18n } from '../i18n'
import { errorMessage } from '../lib/errorMessage'

export type ViewKey = 'project' | Phase
export type SpecificationTab =
  | 'artifacts'
  | 'goalDiagram'
  | 'roleDiagram'
  | 'scenarioHierarchy'
export type ArchitectureTab =
  | 'artifacts'
  | 'systemOverview'
  | 'acquaintance'
  | 'dataCoupling'
  | 'agentRole'
export type DetailedDesignTab = 'artifacts' | 'planDiagram'

function phaseForKind(kind: EditableKind): Phase {
  switch (kind) {
    case 'agentType':
    case 'agent':
    case 'protocol':
    case 'message':
      return 'architecture'
    case 'capability':
    case 'belief':
    case 'event':
    case 'plan':
      return 'detailedDesign'
    default:
      return 'specification'
  }
}

interface ProjectStore {
  project: Project | null
  filePath: string | null
  dirty: boolean
  issues: ProjectIssue[]
  view: ViewKey
  selectedArtifactId: string | null
  specificationTab: SpecificationTab
  architectureTab: ArchitectureTab
  detailedDesignTab: DetailedDesignTab
  busy: boolean
  newProject: () => void
  loadExample: () => void
  openProject: () => Promise<void>
  saveProject: (saveAs?: boolean) => Promise<void>
  setView: (view: ViewKey) => void
  openArtifact: (id: string) => void
  setSpecificationTab: (tab: SpecificationTab) => void
  setArchitectureTab: (tab: ArchitectureTab) => void
  setDetailedDesignTab: (tab: DetailedDesignTab) => void
  selectArtifact: (id: string | null) => void
  updateMetadata: (patch: Partial<ProjectMetadata>) => void
  createArtifact: (kind: EditableKind, protocolId?: string) => void
  createNamedArtifact: (
    kind: EditableKind,
    name: string,
    diagram: keyof DiagramLayout,
    position?: DiagramPosition
  ) => void
  createSubScenario: (parentId: string) => void
  updateArtifact: <K extends EditableKind>(
    kind: K,
    id: string,
    patch: Partial<EditableArtifactMap[K]>
  ) => void
  deleteArtifact: (kind: EditableKind, id: string) => void
  removeArtifact: (kind: EditableKind, id: string) => void
  setDiagramPosition: (
    diagram: keyof DiagramLayout,
    nodeId: string,
    position: DiagramPosition
  ) => void
  setDiagramPositions: (
    diagram: keyof DiagramLayout,
    positions: Record<string, DiagramPosition>
  ) => void
  replaceDiagramLayout: (
    diagram: keyof DiagramLayout,
    positions: Record<string, DiagramPosition>
  ) => void
}

function errorIssue(message: string): ProjectIssue {
  return { severity: 'error', path: '', message }
}

function confirmDiscard(dirty: boolean): boolean {
  if (!dirty) return true
  return window.confirm('You have unsaved changes. Discard them?')
}

function touchProject(project: Project): Project {
  return {
    ...project,
    metadata: { ...project.metadata, updatedAt: new Date().toISOString() }
  }
}

function migrationIssue(from: number): ProjectIssue {
  return {
    ...makeIssue('', 'schemaVersion', 'info', { ruleId: 'migration' }),
    messageKey: 'migration.notice',
    params: { version: from }
  }
}

export const useProjectStore = create<ProjectStore>((set, get) => ({
  project: null,
  filePath: null,
  dirty: false,
  issues: [],
  view: 'project',
  selectedArtifactId: null,
  specificationTab: 'artifacts',
  architectureTab: 'artifacts',
  detailedDesignTab: 'artifacts',
  busy: false,

  newProject: () => {
    if (!confirmDiscard(get().dirty)) return
    set({
      project: createEmptyProject(),
      filePath: null,
      dirty: true,
      issues: [],
      view: 'project',
      selectedArtifactId: null,
      specificationTab: 'artifacts',
      architectureTab: 'artifacts',
      detailedDesignTab: 'artifacts'
    })
  },

  loadExample: () => {
    if (!confirmDiscard(get().dirty)) return
    const parsed = parseProject(exampleProjectSource)
    if (!parsed.success) {
      set({ issues: parsed.issues })
      return
    }
    set({
      project: parsed.project,
      filePath: null,
      dirty: true,
      issues: parsed.migratedFrom ? [migrationIssue(parsed.migratedFrom)] : [],
      view: 'project',
      selectedArtifactId: null,
      specificationTab: 'artifacts',
      architectureTab: 'artifacts',
      detailedDesignTab: 'artifacts'
    })
  },

  openProject: async () => {
    if (!confirmDiscard(get().dirty)) return
    if (typeof window.prometheus === 'undefined') {
      set({ issues: [errorIssue(i18n.t('notices.desktopBridgeUnavailable'))] })
      return
    }

    set({ busy: true })
    try {
      const result = await window.prometheus.openProject({
        title: i18n.t('dialogs.openProjectTitle'),
        filterName: i18n.t('dialogs.projectFilter')
      })
      if (result.canceled) return

      const parsed = parseProject(result.content)
      if (!parsed.success) {
        set({ issues: parsed.issues })
        return
      }

      set({
        project: parsed.project,
        filePath: result.filePath,
        dirty: false,
        issues: parsed.migratedFrom ? [migrationIssue(parsed.migratedFrom)] : [],
        view: 'project',
        selectedArtifactId: null,
        specificationTab: 'artifacts',
        architectureTab: 'artifacts',
        detailedDesignTab: 'artifacts'
      })
    } catch (error) {
      set({
        issues: [errorIssue(errorMessage(error, i18n.t('notices.couldNotOpenProject')))]
      })
    } finally {
      set({ busy: false })
    }
  },

  saveProject: async (saveAs = false) => {
    const { project, filePath } = get()
    if (!project) return
    if (typeof window.prometheus === 'undefined') {
      set({ issues: [errorIssue(i18n.t('notices.desktopBridgeUnavailable'))] })
      return
    }

    const issues = validateProject(project)
    if (issues.length > 0) {
      set({ issues })
      return
    }

    set({ busy: true })
    try {
      const result = await window.prometheus.saveProject({
        filePath: saveAs ? null : filePath,
        content: serializeProject(project),
        title: i18n.t('dialogs.saveProjectTitle'),
        filterName: i18n.t('dialogs.projectFilter')
      })
      if (result.canceled) return
      set({ filePath: result.filePath, dirty: false, issues: [] })
    } catch (error) {
      set({
        issues: [errorIssue(errorMessage(error, i18n.t('notices.couldNotSaveProject')))]
      })
    } finally {
      set({ busy: false })
    }
  },

  setView: (view) => set({ view, selectedArtifactId: null }),

  openArtifact: (id) => {
    const { project } = get()
    if (!project) return
    const artifact = findArtifact(project, id)
    if (!artifact) return
    set({ view: artifact.phase, selectedArtifactId: id })
  },

  setSpecificationTab: (tab) => set({ specificationTab: tab }),

  setArchitectureTab: (tab) => set({ architectureTab: tab }),

  setDetailedDesignTab: (tab) => set({ detailedDesignTab: tab }),

  selectArtifact: (id) => set({ selectedArtifactId: id }),

  updateMetadata: (patch) => {
    const { project } = get()
    if (!project) return
    set({ project: applyMetadata(project, patch), dirty: true })
  },

  createArtifact: (kind, protocolId) => {
    const { project } = get()
    if (!project) return

    let result: { project: Project; id: string }
    try {
      result = createProjectArtifact(project, kind, protocolId)
    } catch (error) {
      set({
        issues: [
          errorIssue(error instanceof Error ? error.message : 'Could not create the artifact.')
        ]
      })
      return
    }

    const isMessage = kind === 'message'
    set({
      project: touchProject(result.project),
      dirty: true,
      ...(isMessage
        ? {}
        : { selectedArtifactId: result.id, view: phaseForKind(kind) })
    })
  },

  createNamedArtifact: (kind, name, diagram, position) => {
    const { project } = get()
    if (!project) return
    const result = createProjectArtifact(project, kind)
    let next = updateProjectArtifact(result.project, kind, result.id, { name })
    if (position) {
      next = {
        ...next,
        layout: {
          ...next.layout,
          [diagram]: { ...next.layout[diagram], [result.id]: position }
        }
      }
    }
    set({ project: touchProject(next), dirty: true })
  },

  createSubScenario: (parentId) => {
    const { project } = get()
    if (!project) return
    const result = createProjectSubScenario(project, parentId)
    set({
      project: touchProject(result.project),
      dirty: true,
      selectedArtifactId: result.id,
      view: 'specification'
    })
  },

  updateArtifact: <K extends EditableKind>(
    kind: K,
    id: string,
    patch: Partial<EditableArtifactMap[K]>
  ) => {
    const { project } = get()
    if (!project) return
    set({
      project: touchProject(updateProjectArtifact(project, kind, id, patch)),
      dirty: true
    })
  },

  removeArtifact: (kind, id) => {
    const { project, selectedArtifactId } = get()
    if (!project) return
    set({
      project: touchProject(removeProjectArtifact(project, kind, id)),
      dirty: true,
      selectedArtifactId: selectedArtifactId === id ? null : selectedArtifactId
    })
  },

  deleteArtifact: (kind, id) => {
    if (!window.confirm(i18n.t('notices.confirmDelete', { id }))) return
    get().removeArtifact(kind, id)
  },

  setDiagramPosition: (diagram, nodeId, position) => {
    const { project } = get()
    if (!project) return
    set({
      project: touchProject({
        ...project,
        layout: {
          ...project.layout,
          [diagram]: { ...project.layout[diagram], [nodeId]: position }
        }
      }),
      dirty: true
    })
  },

  setDiagramPositions: (diagram, positions) => {
    const { project } = get()
    if (!project || Object.keys(positions).length === 0) return
    set({
      project: touchProject({
        ...project,
        layout: {
          ...project.layout,
          [diagram]: { ...project.layout[diagram], ...positions }
        }
      }),
      dirty: true
    })
  },

  replaceDiagramLayout: (diagram, positions) => {
    const { project } = get()
    if (!project) return
    set({
      project: touchProject({
        ...project,
        layout: { ...project.layout, [diagram]: positions }
      }),
      dirty: true
    })
  }
}))
