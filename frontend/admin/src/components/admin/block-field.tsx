"use client";

import type { ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DynamicList } from "@/components/ui/dynamic-list";
import {
  ResourceField,
  type FieldSpec,
  type FieldValue,
} from "@/components/admin/resource-field";
import { isLinkFieldKey, LinkTargetField } from "@/components/admin/link-target-field";

export type BlockScalar = string | number | boolean | null;
export type BlockRow = Record<string, BlockScalar>;
export type BlockValue = BlockScalar | string[] | BlockRow[];

export interface BlockItemFieldSpec {
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "image";
  placeholder?: string;
}

export interface BlockFieldSpec {
  key: string;
  label: string;
  type: FieldSpec["type"] | "list" | "repeater";
  help?: string;
  placeholder?: string;
  itemFields?: BlockItemFieldSpec[];
}

function asStringList(value: BlockValue): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string")
    : [];
}

function asRows(value: BlockValue): BlockRow[] {
  return Array.isArray(value)
    ? value.filter(
        (v): v is BlockRow =>
          typeof v === "object" && v !== null && !Array.isArray(v),
      )
    : [];
}

export function BlockField({
  field,
  value,
  onChange,
  headerActions,
  error,
  itemErrors = {},
}: {
  field: BlockFieldSpec;
  value: BlockValue;
  onChange: (next: BlockValue) => void;
  headerActions?: ReactNode;
  error?: string;
  itemErrors?: Record<string, string>;
}) {
  if (field.type === "list") {
    return (
      <div className="space-y-2">
        {(headerActions || field.label || field.help) && (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Label className="text-sm font-medium">{field.label}</Label>
              {field.help && (
                <p className="text-xs text-muted-foreground">{field.help}</p>
              )}
            </div>
            {headerActions ? (
              <div className="flex shrink-0 items-center gap-2">{headerActions}</div>
            ) : null}
          </div>
        )}
        <DynamicList
          placeholder={field.placeholder ?? "Add an item"}
          items={asStringList(value)}
          onChange={(items) => onChange(items)}
        />
        <FieldError message={error ?? Object.values(itemErrors)[0]} />
      </div>
    );
  }

  if (field.type === "repeater") {
    const rows = asRows(value);
    const itemFields = field.itemFields ?? [];

    const update = (index: number, key: string, next: string) =>
      onChange(rows.map((row, i) => (i === index ? { ...row, [key]: next } : row)));

    return (
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Label className="text-sm font-medium">{field.label}</Label>
            {field.help && (
              <p className="text-xs text-muted-foreground">{field.help}</p>
            )}
            <FieldError message={error} />
          </div>
          {headerActions ? (
            <div className="flex shrink-0 items-center gap-2">{headerActions}</div>
          ) : null}
        </div>

        <div className="space-y-2">
          {rows.map((row, index) => (
            <div
              key={index}
              className="flex items-end gap-2 rounded-lg border border-border p-2.5"
            >
              <div className="grid flex-1 gap-2 sm:grid-cols-3">
                {itemFields.map((item) => (
                  <div
                    key={item.key}
                    className={
                      isLinkFieldKey(item.key) ? "space-y-1 sm:col-span-3" : "space-y-1"
                    }
                  >
                    <Label
                      htmlFor={`${field.key}-${index}-${item.key}`}
                      className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
                    >
                      {item.label}
                    </Label>
                    {isLinkFieldKey(item.key) ? (
                      <LinkTargetField
                        id={`${field.key}-${index}-${item.key}`}
                        value={String(row[item.key] ?? "")}
                        placeholder={item.placeholder}
                        onChange={(href) => update(index, item.key, href)}
                      />
                    ) : (
                      <Input
                        id={`${field.key}-${index}-${item.key}`}
                        value={String(row[item.key] ?? "")}
                        placeholder={item.placeholder}
                        onChange={(e) => update(index, item.key, e.target.value)}
                      />
                    )}
                    <FieldError message={itemErrors[`${index}.${item.key}`]} />
                  </div>
                ))}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0 text-destructive hover:text-destructive"
                aria-label={`Remove ${field.label} row ${index + 1}`}
                onClick={() => onChange(rows.filter((_, i) => i !== index))}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            onChange([
              ...rows,
              Object.fromEntries(itemFields.map((f) => [f.key, ""])) as BlockRow,
            ])
          }
        >
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          Add row
        </Button>
      </div>
    );
  }

  if (field.type === "text" && isLinkFieldKey(field.key)) {
    return (
      <div className="space-y-1.5">
        <Label>{field.label}</Label>
        {field.help ? <p className="text-xs text-muted-foreground">{field.help}</p> : null}
        <LinkTargetField
          value={typeof value === "string" ? value : ""}
          placeholder={field.placeholder}
          onChange={(href) => onChange(href)}
        />
        <FieldError message={error} />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {headerActions ? (
        <div className="flex justify-end gap-2">{headerActions}</div>
      ) : null}
      <ResourceField
        field={field as FieldSpec}
        value={value as FieldValue}
        onChange={(next) => onChange(next as BlockValue)}
      />
      <FieldError message={error} />
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-destructive">{message}</p>;
}
