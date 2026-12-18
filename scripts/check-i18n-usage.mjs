import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const roots = ['apps/desktop/src/renderer/src', 'packages/reporting/src']
const strict = process.argv.includes('--strict')

function walk(directory) {
  const files = []
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry)
    if (statSync(path).isDirectory()) files.push(...walk(path))
    else if (path.endsWith('.tsx') || path.endsWith('.ts')) files.push(path)
  }
  return files
}

const allowed = [
  /^[\s\d.,:;·–—+\-×/()[\]{}%]+$/,
  /^Prometheus$/,
  /^P$/,
  /^[A-Z]{1,3}-\d{3}$/,
  /^P \/ A/,
  /^(PDF|SVG|LaTeX|JSON|ID|IDs|MAS|BDI)$/,
  /^\.pdproj$/,
  /^×$/
]

function shouldReport(value) {
  const text = value.trim()
  if (!text) return false
  if (!/[A-Za-zÀ-ÿ]/.test(text)) return false
  // Skip fragments that are code rather than prose.
  if (/[=;()&|]/.test(text)) return false
  if (/['":]/.test(text)) return false
  if (/\breturn\b/.test(text)) return false
  return !allowed.some((pattern) => pattern.test(text))
}

const findings = []

function report(file, source, index, value) {
  if (!shouldReport(value)) return
  const line = source.slice(0, index).split('\n').length
  findings.push({ file: relative(process.cwd(), file), line, value: value.trim() })
}

for (const root of roots) {
  for (const file of walk(root)) {
    const source = readFileSync(file, 'utf8')

    // Attribute literals.
    for (const match of source.matchAll(
      /\b(?:label|placeholder|title|aria-label)="([^"]*)"/g
    )) {
      report(file, source, match.index ?? 0, match[1] ?? '')
    }

    // Option and object labels.
    for (const match of source.matchAll(/\blabel:\s*'([^']*)'/g)) {
      report(file, source, match.index ?? 0, match[1] ?? '')
    }
    for (const match of source.matchAll(/\blabel:\s*"([^"]*)"/g)) {
      report(file, source, match.index ?? 0, match[1] ?? '')
    }

    // JSX text nodes, including multiline ones.
    if (file.endsWith('.tsx')) {
      for (const match of source.matchAll(/>\s*([A-Za-zÀ-ÿ][^<>{}]*?)\s*</gs)) {
        report(file, source, match.index ?? 0, match[1] ?? '')
      }
    }
  }
}

const unique = [...new Map(findings.map((item) => [`${item.file}:${item.line}:${item.value}`, item])).values()].sort(
  (left, right) =>
    left.file.localeCompare(right.file) || left.line - right.line
)

if (unique.length === 0) {
  console.log('No unwrapped UI strings found.')
} else {
  for (const finding of unique) {
    console.log(`${finding.file}:${finding.line}: ${finding.value}`)
  }
  console.log(`\n${unique.length} candidate string(s) still need extraction.`)
}

if (strict && unique.length > 0) process.exitCode = 1
