"use client"

import * as React from "react"
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { DayPicker, getDefaultClassNames, type Matcher } from "react-day-picker"
import { enUS, es } from "react-day-picker/locale"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type CalendarProps = Omit<
  React.ComponentProps<typeof DayPicker>,
  | "mode"
  | "selected"
  | "onSelect"
  | "month"
  | "defaultMonth"
  | "onMonthChange"
  | "locale"
  | "disabled"
> & {
  selected?: Date | null
  month?: Date
  onMonthChange?: (month: Date) => void
  onSelect?: (date: Date) => void
  disablePast?: boolean
  disableFuture?: boolean
  locale?: string
  yearRange?: number
}

function startOfDay(date: Date): Date {
  const next = new Date(date)
  next.setHours(0, 0, 0, 0)
  return next
}

function Calendar({
  className,
  classNames,
  components,
  selected,
  month,
  onMonthChange,
  onSelect,
  disablePast = false,
  disableFuture = false,
  locale = "es-MX",
  yearRange = 150,
  ...props
}: CalendarProps) {
  const defaultClassNames = getDefaultClassNames()
  const today = startOfDay(new Date())
  const yearsBack = Math.floor(yearRange * (2 / 3))
  const yearsForward = yearRange - yearsBack
  const calendarLocale = locale.toLowerCase().startsWith("es") ? es : enUS
  const disabledDays: Matcher[] = [
    ...(disablePast ? [{ before: today }] : []),
    ...(disableFuture ? [{ after: today }] : []),
  ]

  return (
    <DayPicker
      mode="single"
      selected={selected || undefined}
      month={month}
      defaultMonth={month ? undefined : selected || today}
      onMonthChange={onMonthChange}
      onSelect={(date) => {
        if (date) onSelect?.(startOfDay(date))
      }}
      disabled={disabledDays.length > 0 ? disabledDays : undefined}
      captionLayout="dropdown"
      navLayout="after"
      startMonth={new Date(today.getFullYear() - yearsBack, 0, 1)}
      endMonth={new Date(today.getFullYear() + yearsForward, 11, 1)}
      locale={calendarLocale}
      formatters={{
        formatMonthDropdown: (date) => {
          const label = date.toLocaleString(calendarLocale.code, { month: "long" })
          return label.charAt(0).toUpperCase() + label.slice(1)
        },
      }}
      data-slot="calendar"
      className={cn(
        "w-full max-w-[20rem] p-3 [--cell-size:--spacing(9)]",
        className
      )}
      classNames={{
        root: cn("w-fit", defaultClassNames.root),
        months: cn("relative flex flex-col gap-4", defaultClassNames.months),
        month: cn("flex w-full flex-col gap-3", defaultClassNames.month),
        nav: cn(
          "absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1",
          defaultClassNames.nav
        ),
        button_previous: cn(
          buttonVariants({ variant: "ghost", size: "icon-sm" }),
          "select-none aria-disabled:opacity-50",
          defaultClassNames.button_previous
        ),
        button_next: cn(
          buttonVariants({ variant: "ghost", size: "icon-sm" }),
          "select-none aria-disabled:opacity-50",
          defaultClassNames.button_next
        ),
        month_caption: cn(
          "flex h-8 w-full items-center justify-center px-8",
          defaultClassNames.month_caption
        ),
        dropdowns: cn(
          "flex h-8 w-full items-center justify-center gap-1.5 text-xs font-semibold",
          defaultClassNames.dropdowns
        ),
        dropdown_root: cn(
          "relative rounded-4xl border border-border bg-input/30 px-2 py-1 outline-none focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30",
          defaultClassNames.dropdown_root
        ),
        dropdown: cn(
          "absolute inset-0 z-20 cursor-pointer bg-popover opacity-0",
          defaultClassNames.dropdown
        ),
        caption_label: cn(
          "pointer-events-none relative z-10 flex items-center gap-1 text-xs font-semibold select-none [&>svg]:size-3.5 [&>svg]:text-muted-foreground",
          defaultClassNames.caption_label
        ),
        month_grid: cn("w-full border-collapse", defaultClassNames.month_grid),
        weekdays: cn("flex", defaultClassNames.weekdays),
        weekday: cn(
          "flex-1 text-center text-[0.7rem] font-medium text-muted-foreground select-none",
          defaultClassNames.weekday
        ),
        week: cn("mt-1 flex w-full", defaultClassNames.week),
        day: cn(
          "relative flex size-(--cell-size) items-center justify-center p-0 text-center",
          defaultClassNames.day
        ),
        day_button: cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "size-(--cell-size) rounded-2xl border border-transparent p-0 text-sm font-medium",
          defaultClassNames.day_button
        ),
        selected: cn(
          "[&>button]:border-secondary [&>button]:bg-secondary [&>button]:text-secondary-foreground [&>button]:shadow-sm [&>button]:ring-1 [&>button]:ring-secondary/30 [&>button:hover]:bg-secondary",
          defaultClassNames.selected
        ),
        today: cn(
          "[&>button]:border-ring/40",
          defaultClassNames.today
        ),
        outside: cn(
          "text-muted-foreground opacity-50",
          defaultClassNames.outside
        ),
        disabled: cn(
          "text-muted-foreground opacity-40",
          defaultClassNames.disabled
        ),
        hidden: cn("invisible", defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Chevron: ({ className: chevronClassName, orientation, ...chevronProps }) => {
          if (orientation === "left") {
            return <ChevronLeft className={cn("size-4", chevronClassName)} {...chevronProps} />
          }
          if (orientation === "right") {
            return <ChevronRight className={cn("size-4", chevronClassName)} {...chevronProps} />
          }
          return <ChevronDown className={cn("size-4", chevronClassName)} {...chevronProps} />
        },
        ...components,
      }}
      {...props}
    />
  )
}

export { Calendar }
