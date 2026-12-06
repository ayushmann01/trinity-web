import { Button } from '@/shared/ui/button'

type CalculatorFooterProps = {
  onReset: () => void
  onDismiss: () => void
  onSave: () => void
}

export function CalculatorFooter({ onReset, onDismiss, onSave }: CalculatorFooterProps) {
  return (
    <footer className="flex shrink-0 items-center justify-between border-t border-neutral-200 bg-white px-4 py-2.5">
      <Button
        type="button"
        variant="ghost"
        onClick={onReset}
        data-testid="gem-reset"
        className="h-7 px-1 text-[13px] font-medium text-[#243044] hover:bg-transparent hover:text-[#111827]"
      >
        Reset
      </Button>
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          onClick={onDismiss}
          data-testid="gem-dismiss"
          className="h-7 px-2 text-[13px] font-medium text-[#243044] hover:bg-transparent hover:text-[#111827]"
        >
          Dismiss
        </Button>
        <Button
          type="button"
          onClick={onSave}
          data-testid="gem-save"
          className="h-7 rounded-[6px] bg-[#3662e3] px-3 text-[13px] font-medium text-white shadow-none hover:bg-[#2d56d0]"
        >
          Save
        </Button>
      </div>
    </footer>
  )
}
