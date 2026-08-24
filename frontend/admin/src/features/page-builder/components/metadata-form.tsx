'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { Page, UpdatePageDto } from '../types';

const schema = z.object({
  metaTitle: z.string().max(120, 'Max 120 characters'),
  metaDescription: z.string().max(320, 'Max 320 characters'),
  canonicalUrl: z.string().max(2000, 'Max 2000 characters'),
  ogImageUrl: z.string().max(2000, 'Max 2000 characters'),
  structuredDataRaw: z.string(),
});

type FormValues = z.infer<typeof schema>;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

interface MetadataFormProps {
  page: Page;
  saving: boolean;
  onSave: (dto: UpdatePageDto) => void;
}

export function MetadataForm({ page, saving, onSave }: MetadataFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      metaTitle: page.metaTitle ?? '',
      metaDescription: page.metaDescription ?? '',
      canonicalUrl: page.canonicalUrl ?? '',
      ogImageUrl: page.ogImageUrl ?? '',
      structuredDataRaw: page.structuredData
        ? JSON.stringify(page.structuredData, null, 2)
        : '',
    },
  });

  function onSubmit(values: FormValues) {
    let structuredData: Record<string, unknown> | null = null;

    if (values.structuredDataRaw.trim()) {
      try {
        const parsed: unknown = JSON.parse(values.structuredDataRaw);
        if (!isPlainObject(parsed)) {
          setError('structuredDataRaw', { message: 'Must be a JSON object' });
          return;
        }
        structuredData = parsed;
      } catch {
        setError('structuredDataRaw', { message: 'Invalid JSON' });
        return;
      }
    }

    onSave({
      metaTitle: values.metaTitle.trim() || null,
      metaDescription: values.metaDescription.trim() || null,
      canonicalUrl: values.canonicalUrl.trim() || null,
      ogImageUrl: values.ogImageUrl.trim() || null,
      structuredData,
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="meta-title">Meta title</Label>
        <Input
          id="meta-title"
          className="h-9"
          {...register('metaTitle')}
          placeholder="SEO page title"
        />
        {errors.metaTitle && (
          <p className="text-xs text-destructive">{errors.metaTitle.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="meta-desc">Meta description</Label>
        <Textarea
          id="meta-desc"
          {...register('metaDescription')}
          placeholder="Brief description for search engines"
          rows={3}
        />
        {errors.metaDescription && (
          <p className="text-xs text-destructive">{errors.metaDescription.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="canonical-url">Canonical URL</Label>
        <Input
          id="canonical-url"
          className="h-9"
          {...register('canonicalUrl')}
          placeholder="https://example.com/page"
        />
        {errors.canonicalUrl && (
          <p className="text-xs text-destructive">{errors.canonicalUrl.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="og-image">Open Graph image URL</Label>
        <Input
          id="og-image"
          className="h-9"
          {...register('ogImageUrl')}
          placeholder="https://example.com/og.png"
        />
        {errors.ogImageUrl && (
          <p className="text-xs text-destructive">{errors.ogImageUrl.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="structured-data">Structured data (JSON-LD)</Label>
        <Textarea
          id="structured-data"
          {...register('structuredDataRaw')}
          placeholder={'{\n  "@context": "https://schema.org",\n  "@type": "WebPage"\n}'}
          rows={8}
          className="font-mono text-xs"
        />
        {errors.structuredDataRaw && (
          <p className="text-xs text-destructive">{errors.structuredDataRaw.message}</p>
        )}
        <p className="text-xs text-muted-foreground">
          Must include @context and @type. Leave blank to clear.
        </p>
      </div>

      <Button type="submit" size="sm" className="h-9" disabled={saving}>
        {saving ? 'Saving…' : 'Save metadata'}
      </Button>
    </form>
  );
}
