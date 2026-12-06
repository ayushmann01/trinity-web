import { Info, RefreshCcw } from 'lucide-react'
import { Input } from '@/shared/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import { cn } from '@/shared/lib/utils'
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
}

export function FixturesTable({
  columns,
  rows,
  values,
  onTitleChange,
  onCellChange,
}: FixturesTableProps) {
  return (
    <div className="mt-2.5 overflow-x-auto">
      <div
        className="grid items-start gap-x-2.5 gap-y-2.5"
        style={{
          gridTemplateColumns: `52px minmax(0,1.05fr) repeat(${columns.length}, minmax(0,1fr))`,
        }}
      >
        <div className="pb-1 text-[12px] font-semibold text-[#364052]">ID</div>
        <div className="pb-1 text-[12px] font-semibold text-[#364052]">Title</div>
        {columns.map((column) => (
          <div key={column.id} className="flex items-center gap-1 pb-1">
            <span className="whitespace-nowrap text-[12px] font-semibold text-[#364052]">
              {column.label}
            </span>
            {column.info ? <ColumnInfo label={column.label} info={column.info} /> : null}
          </div>
        ))}

        {rows.map((row) => {
          const rowValues = values[row.id]
          return (
            <FixtureRowLine
              key={row.id}
              row={row}
              columns={columns}
              title={rowValues?.title ?? row.title}
              cells={rowValues?.cells ?? {}}
              onTitleChange={(title) => onTitleChange(row.id, title)}
              onCellChange={(columnId, value) => onCellChange(row.id, columnId, value)}
            />
          )
        })}
      </div>
    </div>
  )
}

function FixtureRowLine({
  row,
  columns,
  title,
  cells,
  onTitleChange,
  onCellChange,
}: {
  row: FixtureRow
  columns: FixtureColumn[]
  title: string
  cells: Record<string, string>
  onTitleChange: (title: string) => void
  onCellChange: (columnId: string, value: string) => void
}) {
  return (
    <>
      <div className="flex h-[30px] items-center text-[13px] font-medium text-[#374151]">
        {row.code}
      </div>
      <CellInput
        id={`${row.id}-title`}
        value={title}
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
            disabled={spec?.disabled}
            attribution={spec?.attribution}
            numeric
            testId={`fixture-${row.id}-${column.id}`}
            onChange={(value) => onCellChange(column.id, value)}
          />
        )
      })}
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
  testId,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  attribution?: FieldAttribution
  numeric?: boolean
  testId: string
}) {
  return (
    <div className="min-w-0">
      <Input
        id={id}
        value={value}
        disabled={disabled}
        inputMode={numeric ? 'decimal' : 'text'}
        aria-label={id}
        data-testid={testId}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          'h-[30px] rounded-[7px] px-3 text-[13px] shadow-[0_1px_1px_rgba(15,23,42,0.04)]',
          'border-[#e5e7eb] focus-visible:ring-1 focus-visible:ring-[#3662e3] focus-visible:ring-offset-0',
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
