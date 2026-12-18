import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = 'apps/desktop/src/renderer/src'
const strict = process.argv.includes('--strict')

function walk(directory) {
  const files = []
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry)
    if (statSync(path).isDirectory()) files.push(...walk(path))
    else if (path.endsWith('.tsx')) files.push(path)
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
  return !allowed.some((pattern) => pattern.test(text))
}

const findings = []
for (const file of walk(root)) {
  const source = readFileSync(file, 'utf8')
  const lines = source.split('\n')

  lines.forEach((line, index) => {
    const propPattern = /\b(label|placeholder|title|aria-label)="([^"]*)"/g
    for (const match of line.matchAll(propPattern)) {
      const value = match[2] ?? ''
      if (shouldReport(value)) {
        findings.push({ file: relative(process.cwd(), file), line: index + 1, value })
      }
    }

    const textPattern = />([^<>{}\n]*[A-Za-zÀ-ÿ][^<>{}\n]*)</g
    for (const match of line.matchAll(textPattern)) {
      const value = match[1] ?? ''
      if (shouldReport(value)) {
        findings.push({ file: relative(process.cwd(), file), line: index + 1, value })
      }
    }
  })
}

if (findings.length === 0) {
  console.log('No unwrapped UI strings found.')
} else {
  for (const finding of findings) {
    console.log(`${finding.file}:${finding.line}: ${finding.value.trim()}`)
  }
  console.log(`\n${findings.length} candidate string(s) still need extraction.`)
}

if (strict && findings.length > 0) process.exitCode = 1
