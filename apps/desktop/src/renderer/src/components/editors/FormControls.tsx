import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ScenarioStep } from '@prometheus/core'

interface TextFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

export function TextField({ label, value, onChange, placeholder }: TextFieldProps) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

interface TextAreaFieldProps extends TextFieldProps {
  rows?: number
}

export function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  rows = 4
}: TextAreaFieldProps) {
  return (
    <label className="field">
      <span>{label}</span>
      <textarea
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

interface CodeFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  rows?: number
  placeholder?: string
}

export function CodeField({
  label,
  value,
  onChange,
  rows = 8,
  placeholder
}: CodeFieldProps) {
  return (
    <label className="field">
      <span>{label}</span>
      <textarea
        rows={rows}
        className="code-input"
        value={value}
        placeholder={placeholder}
        spellCheck={false}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

interface SelectOption<T extends string> {
  value: T
  label: string
}

interface SelectFieldProps<T extends string> {
  label: string
  value: T
  options: Array<SelectOption<T>>
  onChange: (value: T) => void
}

interface NumberFieldProps {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
}

export function NumberField({ label, value, onChange, min = 0 }: NumberFieldProps) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        value={value}
        onChange={(event) => {
          const parsed = Number.parseInt(event.target.value, 10)
          onChange(Number.isNaN(parsed) ? min : parsed)
        }}
      />
    </label>
  )
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange
}: SelectFieldProps<T>) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value as T)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export interface MultiSelectOption {
  id: string
  label: string
}

interface MultiSelectFieldProps {
  label: string
  options: MultiSelectOption[]
  value: string[]
  onChange: (value: string[]) => void
}

export function MultiSelectField({
  label,
  options,
  value,
  onChange
}: MultiSelectFieldProps) {
  const { t } = useTranslation()
  const [filter, setFilter] = useState('')
  const query = filter.trim().toLowerCase()
  const filtered = options.filter((option) =>
    `${option.id} ${option.label}`.toLowerCase().includes(query)
  )

  const toggle = (id: string, checked: boolean): void => {
    onChange(checked ? [...value, id] : value.filter((item) => item !== id))
  }

  return (
    <fieldset className="field multiselect">
      <legend>
        {label}
        <span className="multiselect-count">
          {t('common.selectedCount', { count: value.length })}
        </span>
      </legend>
      <input
        className="multiselect-filter"
        value={filter}
        placeholder={t('common.filter')}
        onChange={(event) => setFilter(event.target.value)}
      />
      <div className="multiselect-options">
        {filtered.map((option) => (
          <label key={option.id} className="checkbox-row">
            <input
              type="checkbox"
              checked={value.includes(option.id)}
              onChange={(event) => toggle(option.id, event.target.checked)}
            />
            <span className="artifact-id">{option.id}</span>
            <span>{option.label}</span>
          </label>
        ))}
        {filtered.length === 0 && (
          <p className="hint">
            {options.length === 0
              ? t('common.noArtifactsOfType')
              : t('common.noMatches')}
          </p>
        )}
      </div>
    </fieldset>
  )
}

interface StringListEditorProps {
  label: string
  values: string[]
  onChange: (values: string[]) => void
  placeholder?: string
}

export function StringListEditor({
  label,
  values,
  onChange,
  placeholder
}: StringListEditorProps) {
  const { t } = useTranslation()
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      {values.length === 0 && <p className="hint">{t('common.none')}</p>}
      {values.map((value, index) => (
        <div className="list-row" key={index}>
          <input
            value={value}
            placeholder={placeholder}
            onChange={(event) => {
              const next = [...values]
              next[index] = event.target.value
              onChange(next)
            }}
          />
          <button
            type="button"
            className="icon-button"
            aria-label={t('common.removeNamedItem', { item: label })}
            onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))}
          >
            ×
          </button>
        </div>
      ))}
      <button
        type="button"
        className="button button-outline button-small"
        onClick={() => onChange([...values, ''])}
      >
        {t('common.add')}
      </button>
    </div>
  )
}

interface StepsEditorProps {
  label: string
  steps: ScenarioStep[]
  onChange: (steps: ScenarioStep[]) => void
}

export function StepsEditor({ label, steps, onChange }: StepsEditorProps) {
  const { t } = useTranslation()
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      {steps.length === 0 && <p className="hint">{t('common.none')}</p>}
      {steps.map((step, index) => (
        <div className="list-row" key={index}>
          <span className="step-number">{index + 1}</span>
          <input
            value={step.description}
            placeholder={t('fields.description')}
            onChange={(event) => {
              const next = [...steps]
              next[index] = { description: event.target.value }
              onChange(next)
            }}
          />
          <button
            type="button"
            className="icon-button"
            aria-label={t('common.remove')}
            onClick={() => onChange(steps.filter((_, itemIndex) => itemIndex !== index))}
          >
            ×
          </button>
        </div>
      ))}
      <button
        type="button"
        className="button button-outline button-small"
        onClick={() => onChange([...steps, { description: '' }])}
      >
        {t('common.add')}
      </button>
    </div>
  )
}
