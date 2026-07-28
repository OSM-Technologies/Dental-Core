"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

type CalendarProps = Omit<React.ComponentProps<"div">, "onSelect"> & {
  selected?: Date | null
  month?: Date
  onMonthChange?: (month: Date) => void
  onSelect?: (date: Date) => void
  disablePast?: boolean
  locale?: string
  yearRange?: number
}

function startOfDay(date: Date): Date {
  const next = new Date(date)
  next.setHours(0, 0, 0, 0)
  return next
}

function addMonths(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1)
}

function isSameDay(a?: Date | null, b?: Date | null): boolean {
  if (!a || !b) return false
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function getCalendarCells(month: Date): Array<Date | null> {
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const firstDay = new Date(year, monthIndex, 1)
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const cells: Array<Date | null> = []

  for (let i = 0; i < firstDay.getDay(); i += 1) {
    cells.push(null)
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, monthIndex, day))
  }

  while (cells.length % 7 !== 0) {
    cells.push(null)
  }

  return cells
}

function Calendar({
  className,
  selected,
  month,
  onMonthChange,
  onSelect,
  disablePast = false,
  locale = "en-US",
  yearRange = 150,
  ...props
}: CalendarProps) {
  const [internalMonth, setInternalMonth] = React.useState<Date>(
    startOfDay(month || selected || new Date())
  )
  const visibleMonth = startOfDay(month || internalMonth)
  const today = startOfDay(new Date())
  const monthLabel = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  }).format(visibleMonth)
  const weekdayLabels = Array.from({ length: 7 }, (_, index) =>
    new Intl.DateTimeFormat(locale, { weekday: "short" }).format(
      new Date(2024, 0, 7 + index)
    )
  )

  const months = React.useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const label = new Intl.DateTimeFormat(locale, {
          month: "long",
        }).format(new Date(2024, i, 1))
        return { value: String(i), label: label.charAt(0).toUpperCase() + label.slice(1) }
      }),
    [locale]
  )

  const years = React.useMemo(() => {
    const currentYear = new Date().getFullYear()
    const yearsBack = Math.floor(yearRange * (2 / 3))
    const yearsForward = yearRange - yearsBack
    return Array.from({ length: yearsBack + yearsForward + 1 }, (_, i) =>
      String(currentYear - yearsBack + i)
    )
  }, [yearRange])

  const setMonth = (nextMonth: Date) => {
    const normalized = startOfDay(nextMonth)
    if (!month) {
      setInternalMonth(normalized)
    }
    onMonthChange?.(normalized)
  }

  const cells = getCalendarCells(visibleMonth)

  return (
    <div
      data-slot="calendar"
      className={cn("w-full max-w-[20rem] space-y-3", className)}
      {...props}
    >
      <div className="flex items-center justify-between gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Previous month"
          onClick={() => setMonth(addMonths(visibleMonth, -1))}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <div className="flex items-center gap-1">
          <Select
            value={String(visibleMonth.getMonth())}
            onValueChange={(value) => {
              setMonth(new Date(visibleMonth.getFullYear(), Number(value), 1))
            }}
          >
            <SelectTrigger
              size="sm"
              className="h-7 w-[7.5rem] px-2 text-xs font-semibold [&_svg]:size-3.5"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="center" className="max-h-72" collisionAvoidance={{ side: 'none' }} alignItemWithTrigger={false}>
              {months.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={String(visibleMonth.getFullYear())}
            onValueChange={(value) => {
              setMonth(new Date(Number(value), visibleMonth.getMonth(), 1))
            }}
          >
            <SelectTrigger
              size="sm"
              className="h-7 w-[5.5rem] px-2 text-xs font-semibold [&_svg]:size-3.5"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="center" className="max-h-72" collisionAvoidance={{ side: 'none' }} alignItemWithTrigger={false}>
              {years.map((y) => (
                <SelectItem key={y} value={y}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Next month"
          onClick={() => setMonth(addMonths(visibleMonth, 1))}
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>

      <div
        role="grid"
        aria-label={`${monthLabel} calendar`}
        className="grid grid-cols-7 gap-1"
      >
        {weekdayLabels.map((weekday) => (
          <div
            key={weekday}
            role="columnheader"
            className="flex h-7 items-center justify-center text-[0.7rem] font-medium text-muted-foreground"
          >
            {weekday}
          </div>
        ))}
        {cells.map((day, index) => {
          if (!day) {
            return <div key={`empty-${index}`} aria-hidden="true" className="size-9" />
          }

          const disabled = disablePast && startOfDay(day) < today
          const selectedDay = isSameDay(day, selected)
          const todayDay = isSameDay(day, today)
          const label = new Intl.DateTimeFormat(locale, {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          }).format(day)

          return (
            <div key={day.toISOString()} role="gridcell" className="flex justify-center">
              <button
                type="button"
                aria-label={`Select ${label}`}
                aria-pressed={selectedDay}
                disabled={disabled}
                onClick={() => onSelect?.(startOfDay(day))}
                className={cn(
                  "flex size-9 items-center justify-center rounded-2xl border border-transparent text-sm font-medium text-foreground outline-none transition-[background-color,border-color,box-shadow,color] focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:text-muted-foreground/40",
                  todayDay && "border-ring/40",
                  selectedDay &&
                    "border-secondary bg-secondary text-secondary-foreground shadow-sm ring-1 ring-secondary/30",
                  !selectedDay && !disabled && "hover:bg-muted"
                )}
              >
                {day.getDate()}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export { Calendar }
