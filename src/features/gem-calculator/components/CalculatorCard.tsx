import type { ReactNode } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'

type CalculatorCardProps = {
  title: string
  howItWorks: string
  children: ReactNode
}

export function CalculatorCard({ title, howItWorks, children }: CalculatorCardProps) {
  return (
    <section className="rounded-[12px] border border-[#eef0f3] bg-[#fafafa] px-3 pb-3 pt-2.5">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="text-[14px] font-semibold tracking-tight text-[#243044]">{title}</h3>
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="inline-flex shrink-0 items-center gap-1 rounded-sm text-[12px] font-medium text-[#4b5563] outline-none hover:text-[#111827] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <span aria-hidden="true" className="text-[13px] leading-none">
                Σ
              </span>
              See how it works
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-3 text-[12px] leading-snug text-neutral-600">
            {howItWorks}
          </PopoverContent>
        </Popover>
      </div>
      {children}
    </section>
  )
}
