import { Info, RefreshCcw } from 'lucide-react'
import { Input } from '@/shared/ui/input'
import { Select } from '@/shared/ui/select'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import { cn } from '@/shared/lib/utils'
import { formatUnitLabel } from '@/features/gem-calculator/lib/format'
import type { FieldAttribution } from '@/features/gem-calculator/types'

type AttributedInputProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  info?: string
  attribution?: FieldAttribution
  testId?: string
  error?: string
  dataType?: string
  unit?: string | null
  options?: string[] | null
}

const fieldClass = (disabled: boolean) =>
  cn(
    'h-[30px] rounded-[7px] px-3 text-[13px] shadow-[0_1px_1px_rgba(15,23,42,0.04)]',
    'border-[#e5e7eb] focus-visible:ring-1 focus-visible:ring-[#3662e3] focus-visible:ring-offset-0',
    disabled ? 'cursor-not-allowed bg-[#f3f4f6] text-[#9aa3b0] opacity-100' : 'bg-white text-[#1f2937]',
  )

export function AttributedInput({
  id,
  label,
  value,
  onChange,
  disabled = false,
  info,
  attribution,
  testId,
  error,
  dataType,
  unit,
  options,
}: AttributedInputProps) {
  const unitLabel = formatUnitLabel(unit)
  const showUnit = Boolean(unitLabel) && !label.includes(unitLabel)

  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex min-w-0 items-center gap-1">
        <label htmlFor={id} className="min-w-0 text-[12.5px] font-semibold leading-snug text-[#364052]">
          {label}
        </label>
        {info ? <InfoHint label={label} info={info} /> : null}
      </div>
      <FieldControl
        id={id}
        value={value}
        disabled={disabled}
        dataType={dataType}
        options={options}
        unitLabel={showUnit ? unitLabel : ''}
        testId={testId}
        onChange={onChange}
      />
      {error ? (
        <p className="mt-1 text-[10.5px] text-red-600" data-testid={`${testId ?? id}-error`}>
          {error}
        </p>
      ) : attribution ? (
        <p className="mt-1 flex items-center gap-1 text-[10.5px] text-[#a8b0bd]">
          <RefreshCcw className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
          <span>
            {attribution.name} • {attribution.dateLabel}
          </span>
        </p>
      ) : null}
    </div>
  )
}

function FieldControl({
  id,
  value,
  disabled,
  dataType,
  options,
  unitLabel,
  testId,
  onChange,
}: {
  id: string
  value: string
  disabled: boolean
  dataType?: string
  options?: string[] | null
  unitLabel: string
  testId?: string
  onChange: (value: string) => void
}) {
  if (dataType === 'boolean') {
    return (
      <Select
        id={id}
        value={value === '' ? 'false' : value}
        disabled={disabled}
        data-testid={testId}
        onChange={(event) => onChange(event.target.value)}
        className={fieldClass(disabled)}
      >
        <option value="false">No</option>
        <option value="true">Yes</option>
      </Select>
    )
  }

  if (dataType === 'select' && options?.length) {
    return (
      <Select
        id={id}
        value={value}
        disabled={disabled}
        data-testid={testId}
        onChange={(event) => onChange(event.target.value)}
        className={fieldClass(disabled)}
      >
        <option value="">Select</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </Select>
    )
  }

  return (
    <div className="relative">
      <Input
        id={id}
        value={value}
        disabled={disabled}
        inputMode={dataType === 'integer' || dataType === 'number' ? 'decimal' : undefined}
        onChange={(event) => onChange(event.target.value)}
        data-testid={testId}
        placeholder={dataType === 'integer' || dataType === 'number' ? '' : undefined}
        className={cn(fieldClass(disabled), unitLabel && 'pr-9')}
      />
      {unitLabel ? (
        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-[#9aa3af]">
          {unitLabel}
        </span>
      ) : null}
    </div>
  )
}

function InfoHint({ label, info }: { label: string; info: string }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex text-[#c5cad3] hover:text-[#8b97a8]"
          aria-label={`About ${label}`}
        >
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3 text-[12px] leading-snug text-neutral-600">
        {info}
      </PopoverContent>
    </Popover>
  )
}
