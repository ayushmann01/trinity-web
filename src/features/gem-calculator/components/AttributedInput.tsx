import { Info, RefreshCcw } from 'lucide-react'
import { Input } from '@/shared/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import { cn } from '@/shared/lib/utils'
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
}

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
}: AttributedInputProps) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-center gap-1">
        <label htmlFor={id} className="text-[12.5px] font-semibold text-[#364052]">
          {label}
        </label>
        {info ? <InfoHint label={label} info={info} /> : null}
      </div>
      <Input
        id={id}
        value={value}
        disabled={disabled}
        inputMode="decimal"
        onChange={(event) => onChange(event.target.value)}
        data-testid={testId}
        className={cn(
          'h-[30px] rounded-[7px] px-3 text-[13px] shadow-[0_1px_1px_rgba(15,23,42,0.04)]',
          'border-[#e5e7eb] focus-visible:ring-1 focus-visible:ring-[#3662e3] focus-visible:ring-offset-0',
          disabled
            ? 'cursor-not-allowed bg-[#f3f4f6] text-[#9aa3b0] opacity-100'
            : 'bg-white text-[#1f2937]',
        )}
      />
      {error ? (
        <p className="mt-1 text-[10.5px] text-red-600" data-testid={`${testId ?? id}-error`}>
          {error}
        </p>
      ) : attribution ? (
        <p className="mt-1 flex items-center gap-1 text-[10.5px] text-[#a8b0bd]">
          <RefreshCcw className="h-2.5 w-2.5" aria-hidden="true" />
          <span>
            {attribution.name} • {attribution.dateLabel}
          </span>
        </p>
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
