"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ExternalLink, ScrollText } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { CertificatePreview } from "./certificate-preview";
import {
  useAssignCertificateToCourse,
  useCertificateTemplates,
} from "../hooks/use-certificates";

const USE_DEFAULT = "__default__";

export function CourseCertificateCard({
  batchId,
  currentDesignId,
}: {
  batchId: string;
  currentDesignId: string | null;
}) {
  const { data: templates, isLoading } = useCertificateTemplates();
  const assign = useAssignCertificateToCourse();
  const [selected, setSelected] = useState<string>(
    currentDesignId ?? USE_DEFAULT,
  );

  useEffect(() => {
    setSelected(currentDesignId ?? USE_DEFAULT);
  }, [currentDesignId]);

  const all = templates ?? [];
  const fallback = all.find((template) => template.isDefault) ?? null;
  const shown =
    selected === USE_DEFAULT
      ? fallback
      : (all.find((template) => template.designId === selected) ?? fallback);

  const dirty = (currentDesignId ?? USE_DEFAULT) !== selected;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-1.5 text-sm">
            <ScrollText className="size-4" />
            Certificate
          </CardTitle>
          <Button asChild variant="ghost" size="sm" className="h-7 text-xs">
            <Link href="/admin/certificates">
              Manage templates
              <ExternalLink className="ml-1 size-3" />
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">
          What a learner receives once they have met this course&apos;s
          completion criteria.
        </p>

        {isLoading ? (
          <Skeleton className="h-9 w-full" />
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="cert-template">Template</Label>
            <Select value={selected} onValueChange={setSelected}>
              <SelectTrigger id="cert-template">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={USE_DEFAULT}>
                  Use the platform default
                  {fallback ? ` (${fallback.name})` : ""}
                </SelectItem>
                {all.map((template) => (
                  <SelectItem key={template.designId} value={template.designId}>
                    {template.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {shown && (
          <div className="overflow-hidden rounded-lg border border-border">
            <CertificatePreview design={shown.design} />
          </div>
        )}

        {!shown && !isLoading && (
          <p className="rounded-md border border-border px-3 py-2 text-xs text-muted-foreground">
            No certificate templates exist yet.{" "}
            <Link href="/admin/certificates" className="underline">
              Create one
            </Link>
            .
          </p>
        )}

        <Button
          size="sm"
          className="w-full"
          disabled={!dirty || assign.isPending}
          onClick={() =>
            assign.mutate({
              batchId,
              designId: selected === USE_DEFAULT ? null : selected,
            })
          }
        >
          {assign.isPending ? "Saving…" : "Attach this certificate"}
        </Button>
      </CardContent>
    </Card>
  );
}
