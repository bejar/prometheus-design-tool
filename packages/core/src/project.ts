import { makeIssue, schemaIssue, type ProjectIssue } from './issues'
import {
  migrateV1ToV2,
  migrateV2ToV3,
  migrateV3ToV4,
  migrateV4ToV5,
  migrateV5ToV6,
  migrateV6ToV7,
  migrateV7ToV8,
  migrateV8ToV9,
  migrateV9ToV10,
  migrateV10ToV11,
  migrateV11ToV12,
  migrateV12ToV13,
  migrateV13ToV14,
  migrateV14ToV15,
  migrateV15ToV16,
  migrateV16ToV17,
  migrateV17ToV18,
  migrateV18ToV19,
  migrateV19ToV20
} from './migration'
import { ProjectSchema, type Project, type ProjectMetadata } from './schema'
import { CURRENT_SCHEMA_VERSION } from './version'

export type ProjectParseResult =
  | { success: true; project: Project; migratedFrom?: number }
  | { success: false; issues: ProjectIssue[] }

function now(): string {
  return new Date().toISOString()
}

export function createEmptyProject(name = 'Untitled MAS Design'): Project {
  const timestamp = now()
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    metadata: {
      name,
      description: '',
      authors: [],
      course: '',
      version: '0.1.0',
      createdAt: timestamp,
      updatedAt: timestamp
    },
    specification: {
      goals: [],
      scenarios: [],
      roles: [],
      perceptions: [],
      actions: [],
      actors: [],
      data: []
    },
    architecture: {
      agentTypes: [],
      agents: [],
      protocols: [],
      dataSources: []
    },
    detailedDesign: {
      capabilities: [],
      beliefs: [],
      events: [],
      plans: [],
      planMessages: []
    },
    layout: {
      goalDiagram: {},
      roleDiagram: {},
      dataCouplingDiagram: {},
      agentRoleDiagram: {},
      systemOverviewDiagram: {},
      planDiagram: {},
      acquaintanceDiagram: {}
    }
  }
}

export function parseProject(content: string): ProjectParseResult {
  let raw: unknown
  try {
    raw = JSON.parse(content)
  } catch {
    return {
      success: false,
      issues: [
        {
          ...makeIssue('The file is not valid JSON.', ''),
          messageKey: 'errors.invalidJson'
        }
      ]
    }
  }

  let migratedFrom: number | undefined

  if (typeof raw === 'object' && raw !== null && 'schemaVersion' in raw) {
    let version = (raw as { schemaVersion: unknown }).schemaVersion

    if (version === 1) {
      const migration = migrateV1ToV2(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom = 1
      version = 2
    }

    if (version === 2) {
      const migration = migrateV2ToV3(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 2
      version = 3
    }

    if (version === 3) {
      const migration = migrateV3ToV4(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 3
      version = 4
    }

    if (version === 4) {
      const migration = migrateV4ToV5(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 4
      version = 5
    }

    if (version === 5) {
      const migration = migrateV5ToV6(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 5
      version = 6
    }

    if (version === 6) {
      const migration = migrateV6ToV7(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 6
      version = 7
    }

    if (version === 7) {
      const migration = migrateV7ToV8(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 7
      version = 8
    }

    if (version === 8) {
      const migration = migrateV8ToV9(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 8
      version = 9
    }

    if (version === 9) {
      const migration = migrateV9ToV10(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 9
      version = 10
    }

    if (version === 10) {
      const migration = migrateV10ToV11(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 10
      version = 11
    }

    if (version === 11) {
      const migration = migrateV11ToV12(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 11
      version = 12
    }

    if (version === 12) {
      const migration = migrateV12ToV13(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 12
      version = 13
    }

    if (version === 13) {
      const migration = migrateV13ToV14(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 13
      version = 14
    }

    if (version === 14) {
      const migration = migrateV14ToV15(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 14
      version = 15
    }

    if (version === 15) {
      const migration = migrateV15ToV16(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 15
      version = 16
    }

    if (version === 16) {
      const migration = migrateV16ToV17(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 16
      version = 17
    }

    if (version === 17) {
      const migration = migrateV17ToV18(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 17
      version = 18
    }

    if (version === 18) {
      const migration = migrateV18ToV19(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 18
      version = 19
    }

    if (version === 19) {
      const migration = migrateV19ToV20(raw)
      if (!migration.success) return { success: false, issues: migration.issues }
      raw = migration.project
      migratedFrom ??= 19
      version = 20
    }

    if (version !== CURRENT_SCHEMA_VERSION) {
      return {
        success: false,
        issues: [
          makeIssue(
            `This project uses schema version ${String(version)}, but this build supports version ${CURRENT_SCHEMA_VERSION}.`,
            'schemaVersion'
          )
        ]
      }
    }
  }

  const result = ProjectSchema.safeParse(raw)
  if (!result.success) {
    return {
      success: false,
      issues: result.error.issues.map((issue) =>
        schemaIssue(issue.message, issue.path.map(String).join('.'))
      )
    }
  }

  return migratedFrom === undefined
    ? { success: true, project: result.data }
    : { success: true, project: result.data, migratedFrom }
}

export function validateProject(project: Project): ProjectIssue[] {
  const result = ProjectSchema.safeParse(project)
  if (result.success) return []
  return result.error.issues.map((issue) =>
    schemaIssue(issue.message, issue.path.map(String).join('.'))
  )
}

export function serializeProject(project: Project): string {
  return `${JSON.stringify(project, null, 2)}\n`
}

export function updateMetadata(project: Project, patch: Partial<ProjectMetadata>): Project {
  return {
    ...project,
    metadata: {
      ...project.metadata,
      ...patch,
      updatedAt: now()
    }
  }
}
