"use client";

import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import type { ComponentProps } from "react";
import { DayPicker, getDefaultClassNames } from "react-day-picker";
import { cn } from "./cn";

const navButton = "grid size-8 shrink-0 place-items-center rounded-lg text-tinta-suave outline-none hover:bg-lila focus-visible:ring-2 focus-visible:ring-violeta disabled:opacity-35";

export function Calendar({ className, ...props }: ComponentProps<typeof DayPicker>) {
  const defaults = getDefaultClassNames();
  return (
    <DayPicker
      className={cn("w-fit p-3 [--cell-size:2.25rem]", className)}
      showOutsideDays
      classNames={{
        ...defaults,
        months: "relative",
        month: "grid gap-3",
        nav: "absolute inset-x-0 top-0 flex items-center justify-between",
        button_previous: navButton,
        button_next: navButton,
        month_caption: "flex h-8 items-center justify-center px-9 text-sm font-semibold",
        dropdowns: "flex items-center gap-1.5",
        dropdown_root: "relative rounded-lg border border-lila-borde focus-within:ring-2 focus-within:ring-violeta",
        dropdown: "absolute inset-0 z-10 w-full cursor-pointer opacity-0",
        caption_label: "flex h-8 items-center gap-1 px-2 capitalize",
        month_grid: "border-collapse table-fixed",
        weekday: "pb-1 text-center text-xs font-normal text-tinta-suave",
        day: "p-0 text-center",
        day_button: "size-(--cell-size) rounded-lg text-sm tabular-nums outline-none hover:bg-lila focus-visible:ring-2 focus-visible:ring-violeta",
        today: "rounded-lg bg-lila text-violeta-oscuro",
        selected: "[&_button]:bg-violeta [&_button]:font-semibold [&_button]:text-white",
        outside: "text-tinta-suave/65",
        disabled: "opacity-35",
        hidden: "invisible",
      }}
      components={{
        Chevron: ({ orientation, className }) => {
          const Icon = orientation === "left" ? ChevronLeft : orientation === "right" ? ChevronRight : ChevronDown;
          return <Icon aria-hidden className={cn("size-3.5", className)} />;
        },
      }}
      {...props}
    />
  );
}
