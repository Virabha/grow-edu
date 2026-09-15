"use client";

import { useState } from "react";
import { format, isValid } from "date-fns";
import { CalendarIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

function atLocalTime(date: Date, hours: number, minutes: number): Date {
  const next = new Date(date);
  next.setHours(hours, minutes, 0, 0);
  return next;
}

function timeValue(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function safeDate(value?: Date): Date | undefined {
  if (!value || !isValid(value)) return undefined;
  return value;
}

function formatLabel(value: Date | undefined, pattern: string): string {
  const date = safeDate(value);
  if (!date) return "";
  return format(date, pattern);
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Pick a date",
  disabled,
  className,
  id,
}: {
  value?: Date;
  onChange: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = safeDate(value);
  const label = formatLabel(selected, "d MMM yyyy");

  return (
    <div className={cn("relative flex w-full items-center", className)}>
      <Popover modal={false} open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-expanded={open}
            className={cn(
              "h-9 w-full justify-start px-3 text-left text-sm font-normal disabled:opacity-100",
              !selected && "text-muted-foreground",
              selected && "pr-8",
            )}
          >
            <CalendarIcon className="mr-2 size-3.5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">
              {label || placeholder}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="z-[80] w-auto p-0"
          align="start"
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <Calendar
            selected={selected}
            onSelect={(next) => {
              onChange(safeDate(next));
              if (next) setOpen(false);
            }}
            defaultMonth={selected}
          />
        </PopoverContent>
      </Popover>
      {selected && !disabled ? (
        <button
          type="button"
          aria-label="Clear date"
          className="absolute right-1.5 top-1/2 z-10 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onChange(undefined);
            setOpen(false);
          }}
        >
          <X className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export function DateTimePicker({
  value,
  onChange,
  placeholder = "Pick date and time",
  disabled,
  className,
  id,
}: {
  value?: Date;
  onChange: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = safeDate(value);
  const label = formatLabel(selected, "d MMM yyyy, HH:mm");

  return (
    <div className={cn("relative flex w-full items-center", className)}>
      <Popover modal={false} open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-expanded={open}
            className={cn(
              "h-9 w-full justify-start px-3 text-left text-sm font-normal disabled:opacity-100",
              !selected && "text-muted-foreground",
              selected && "pr-8",
            )}
          >
            <CalendarIcon className="mr-2 size-3.5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">
              {label || placeholder}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="z-[80] w-auto p-3"
          align="start"
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <Calendar
            selected={selected}
            onSelect={(next) => {
              if (!next) {
                onChange(undefined);
                return;
              }
              onChange(
                selected
                  ? atLocalTime(next, selected.getHours(), selected.getMinutes())
                  : atLocalTime(next, 9, 0),
              );
            }}
            defaultMonth={selected}
          />
          <div className="mt-2 border-t border-border pt-2">
            <Input
              type="time"
              disabled={disabled || !selected}
              value={selected ? timeValue(selected) : ""}
              onChange={(event) => {
                if (!selected) return;
                const [hours, minutes] = event.target.value
                  .split(":")
                  .map(Number);
                onChange(atLocalTime(selected, hours ?? 0, minutes ?? 0));
              }}
            />
          </div>
        </PopoverContent>
      </Popover>
      {selected && !disabled ? (
        <button
          type="button"
          aria-label="Clear date"
          className="absolute right-1.5 top-1/2 z-10 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onChange(undefined);
            setOpen(false);
          }}
        >
          <X className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export function parseDateOnly(value: string): Date | undefined {
  if (!value) return undefined;
  const datePart = value.includes("T") ? value.slice(0, 10) : value;
  const [year, month, day] = datePart.split("-").map(Number);
  if (!year || !month || !day) return undefined;
  const date = new Date(year, month - 1, day);
  return isValid(date) ? date : undefined;
}

export function formatDateOnly(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateTimeLocal(value: string): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (!isValid(date)) return undefined;
  return date;
}
