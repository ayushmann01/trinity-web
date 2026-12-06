import { Info, RefreshCcw } from 'lucide-react'
import { Input } from '@/shared/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import { cn } from '@/shared/lib/utils'
import { formatUnitLabel } from '@/features/gem-calculator/lib/format'
import { fixtureRowPlaceholder } from '@/features/gem-calculator/lib/mapCalculatorResponse'
import type {
  FieldAttribution,
  FixtureColumn,
  FixtureRow,
  FixtureRowValues,
} from '@/features/gem-calculator/types'

type FixturesTableProps = {
  columns: FixtureColumn[]
  rows: FixtureRow[]
  values: Record<string, FixtureRowValues>
  onTitleChange: (rowId: string, title: string) => void
  onCellChange: (rowId: string, columnId: string, value: string) => void
  onAddRow?: () => void
  onRemoveRow?: (rowId: string) => void
  locked?: boolean
}

export function FixturesTable({
  columns,
  rows,
  values,
  onTitleChange,
  onCellChange,
  onAddRow,
  onRemoveRow,
  locked = false,
}: FixturesTableProps) {
  return (
    <div className="mt-2.5 overflow-x-auto">
      <div
        className="grid min-w-max items-start gap-x-2.5 gap-y-2.5"
        style={{
          gridTemplateColumns: `52px minmax(7.5rem,12rem) repeat(${columns.length}, minmax(12rem,16rem))${
            onRemoveRow ? ' 44px' : ''
          }`,
        }}
      >
        <div className="pb-1 text-[12px] font-semibold text-[#364052]">ID</div>
        <div className="pb-1 text-[12px] font-semibold text-[#364052]">Title</div>
        {columns.map((column) => (
          <div key={column.id} className="flex min-w-0 items-start gap-1 pb-1">
            <span
              title={column.label}
              className="min-w-0 whitespace-normal break-words text-[12px] font-semibold leading-snug text-[#364052] [overflow-wrap:anywhere]"
            >
              {column.label}
              {column.unit ? (
                <span className="ml-1 font-medium text-[#9aa3af]">{formatUnitLabel(column.unit)}</span>
              ) : null}
            </span>
            {column.info ? <ColumnInfo label={column.label} info={column.info} /> : null}
          </div>
        ))}
        {onRemoveRow ? <div className="pb-1" /> : null}

        {rows.map((row) => {
          const rowValues = values[row.id]
          return (
            <FixtureRowLine
              key={row.id}
              row={row}
              columns={columns}
              title={rowValues?.title ?? row.title}
              cells={rowValues?.cells ?? {}}
              locked={locked}
              onTitleChange={(title) => onTitleChange(row.id, title)}
              onCellChange={(columnId, value) => onCellChange(row.id, columnId, value)}
              onRemove={onRemoveRow ? () => onRemoveRow(row.id) : undefined}
            />
          )
        })}
      </div>
      {onAddRow ? (
        <button
          type="button"
          data-testid="fixture-add-row"
          disabled={locked}
          onClick={onAddRow}
          className="mt-2.5 text-[12px] font-medium text-[#3662e3] hover:text-[#2d56d0] disabled:opacity-50"
        >
          Add row
        </button>
      ) : null}
    </div>
  )
}

function FixtureRowLine({
  row,
  columns,
  title,
  cells,
  locked,
  onTitleChange,
  onCellChange,
  onRemove,
}: {
  row: FixtureRow
  columns: FixtureColumn[]
  title: string
  cells: Record<string, string>
  locked: boolean
  onTitleChange: (title: string) => void
  onCellChange: (columnId: string, value: string) => void
  onRemove?: () => void
}) {
  return (
    <>
      <div className="flex h-[30px] items-center text-[13px] font-medium text-[#374151]">
        {row.code}
      </div>
      <CellInput
        id={`${row.id}-title`}
        value={title}
        disabled={locked}
        placeholder={fixtureRowPlaceholder(row.rowIndex ?? 0)}
        testId={`fixture-${row.id}-title`}
        onChange={onTitleChange}
      />
      {columns.map((column) => {
        const spec = row.cells[column.id]
        return (
          <CellInput
            key={column.id}
            id={`${row.id}-${column.id}`}
            value={cells[column.id] ?? ''}
            disabled={locked || spec?.disabled}
            attribution={spec?.attribution}
            numeric
            testId={`fixture-${row.id}-${column.id}`}
            onChange={(value) => onCellChange(column.id, value)}
          />
        )
      })}
      {onRemove ? (
        <button
          type="button"
          data-testid={`fixture-${row.id}-remove`}
          disabled={locked}
          onClick={onRemove}
          className="h-[30px] text-[11px] font-medium text-neutral-500 hover:text-neutral-800 disabled:opacity-50"
        >
          Remove
        </button>
      ) : null}
    </>
  )
}

function CellInput({
  id,
  value,
  onChange,
  disabled,
  attribution,
  numeric,
  placeholder,
  testId,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  attribution?: FieldAttribution
  numeric?: boolean
  placeholder?: string
  testId: string
}) {
  return (
    <div className="min-w-0">
      <Input
        id={id}
        value={value}
        disabled={disabled}
        inputMode={numeric ? 'decimal' : 'text'}
        placeholder={placeholder}
        aria-label={id}
        data-testid={testId}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          'h-[30px] rounded-[7px] px-3 text-[13px] shadow-[0_1px_1px_rgba(15,23,42,0.04)]',
          'border-[#e5e7eb] focus-visible:ring-1 focus-visible:ring-[#3662e3] focus-visible:ring-offset-0',
          'placeholder:text-[#c5cad3]',
          disabled
            ? 'cursor-not-allowed bg-[#f3f4f6] text-[#9aa3b0] opacity-100'
            : 'bg-white text-[#1f2937]',
        )}
      />
      {attribution ? (
        <p className="mt-1 flex items-center justify-center gap-1 whitespace-nowrap text-[9px] leading-none text-[#a8b0bd]">
          <RefreshCcw className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
          <span>
            {attribution.name} • {attribution.dateLabel}
          </span>
        </p>
      ) : null}
    </div>
  )
}

function ColumnInfo({ label, info }: { label: string; info: string }) {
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
      <PopoverContent className="w-56 p-3 text-[12px] leading-snug text-neutral-600">
        {info}
      </PopoverContent>
    </Popover>
  )
}
