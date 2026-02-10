"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface CalendarProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onSelect"> {
  selected?: Date;
  onSelect?: (date: Date | undefined) => void;
  defaultMonth?: Date;
  disabled?: (date: Date) => boolean;
}

const DAYS_OF_WEEK = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isToday(date: Date): boolean {
  return isSameDay(date, new Date());
}

const Calendar = React.forwardRef<HTMLDivElement, CalendarProps>(
  ({ className, selected, onSelect, defaultMonth, disabled, ...props }, ref) => {
    const [currentMonth, setCurrentMonth] = React.useState(() => {
      const d = defaultMonth || selected || new Date();
      return { year: d.getFullYear(), month: d.getMonth() };
    });

    const daysInMonth = getDaysInMonth(currentMonth.year, currentMonth.month);
    const firstDay = getFirstDayOfMonth(currentMonth.year, currentMonth.month);

    const goToPreviousMonth = () => {
      setCurrentMonth((prev) => {
        if (prev.month === 0) {
          return { year: prev.year - 1, month: 11 };
        }
        return { ...prev, month: prev.month - 1 };
      });
    };

    const goToNextMonth = () => {
      setCurrentMonth((prev) => {
        if (prev.month === 11) {
          return { year: prev.year + 1, month: 0 };
        }
        return { ...prev, month: prev.month + 1 };
      });
    };

    const handleDateClick = (day: number) => {
      const date = new Date(currentMonth.year, currentMonth.month, day);
      if (disabled?.(date)) return;

      if (selected && isSameDay(selected, date)) {
        onSelect?.(undefined);
      } else {
        onSelect?.(date);
      }
    };

    // Build calendar grid
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(d);
    }

    // Pad remaining cells to complete the last row
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }

    const weeks: (number | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      weeks.push(cells.slice(i, i + 7));
    }

    return (
      <div
        ref={ref}
        className={cn("p-3", className)}
        {...props}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-2">
          <button
            type="button"
            onClick={goToPreviousMonth}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-accent hover:text-accent-foreground"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <div className="text-sm font-medium">
            {MONTHS[currentMonth.month]} {currentMonth.year}
          </div>
          <button
            type="button"
            onClick={goToNextMonth}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-accent hover:text-accent-foreground"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </div>

        {/* Day-of-week headers */}
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {DAYS_OF_WEEK.map((day) => (
                <th
                  key={day}
                  className="w-8 p-0 text-center text-xs font-normal text-muted-foreground"
                >
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, weekIndex) => (
              <tr key={weekIndex}>
                {week.map((day, dayIndex) => {
                  if (day === null) {
                    return <td key={dayIndex} className="p-0" />;
                  }

                  const date = new Date(
                    currentMonth.year,
                    currentMonth.month,
                    day
                  );
                  const isSelected = selected ? isSameDay(selected, date) : false;
                  const isTodayDate = isToday(date);
                  const isDisabled = disabled?.(date) ?? false;

                  return (
                    <td key={dayIndex} className="p-0 text-center">
                      <button
                        type="button"
                        disabled={isDisabled}
                        onClick={() => handleDateClick(day)}
                        className={cn(
                          "inline-flex h-8 w-8 items-center justify-center rounded-md text-sm transition-colors",
                          "hover:bg-accent hover:text-accent-foreground",
                          "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                          isSelected &&
                            "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground",
                          !isSelected &&
                            isTodayDate &&
                            "bg-accent text-accent-foreground",
                          isDisabled &&
                            "pointer-events-none opacity-50"
                        )}
                      >
                        {day}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
);
Calendar.displayName = "Calendar";

export { Calendar };
