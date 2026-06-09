"use client";

import { RefreshCw } from "lucide-react";
import Image from "next/image";

import type { GeneratedImageRecord } from "@/lib/schemas";

export function GenerationResults({
  generations,
  onRefresh,
}: {
  generations: GeneratedImageRecord[];
  onRefresh: () => void;
}) {
  const visibleGenerations = getLatestGenerationRecords(generations);

  if (visibleGenerations.length === 0) {
    return (
      <section className="rounded-lg border border-dashed border-line bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">Generated images</h2>
            <p className="mt-1 text-sm text-muted">No generated images yet.</p>
          </div>
          <button type="button" onClick={onRefresh} className={buttonClassName} aria-label="Refresh generated images">
            <RefreshCw aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink">Generated images</h2>
        <button type="button" onClick={onRefresh} className={buttonClassName} aria-label="Refresh generated images">
          <RefreshCw aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {visibleGenerations.map((record) => (
          <article key={record.id} className="rounded-lg border border-line bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-ink">Image {record.image_number}</h3>
                <p className="mt-1 text-xs text-muted">
                  {record.provider} / {record.model}
                </p>
              </div>
              <span className={statusClassName(record.status)}>{record.status}</span>
            </div>
            {record.output_asset_id ? (
              <Image
                src={`/api/assets/${record.output_asset_id}`}
                alt={`Generated image ${record.image_number}`}
                width={512}
                height={512}
                className="mt-3 aspect-square w-full rounded-md border border-line object-cover"
              />
            ) : null}
            {record.error_message ? <p className="mt-3 break-words text-sm text-danger">{record.error_message}</p> : null}
          </article>
        ))}
      </div>
    </section>
  );
}

export function getLatestGenerationRecords(generations: GeneratedImageRecord[]): GeneratedImageRecord[] {
  const latestByImageNumber = new Map<number, GeneratedImageRecord>();

  for (const record of generations) {
    const current = latestByImageNumber.get(record.image_number);
    if (!current || record.updated_at >= current.updated_at) {
      latestByImageNumber.set(record.image_number, record);
    }
  }

  return Array.from(latestByImageNumber.values()).sort((left, right) => left.image_number - right.image_number);
}

function statusClassName(status: GeneratedImageRecord["status"]): string {
  const base = "rounded-full px-2 py-1 text-xs font-semibold";
  if (status === "succeeded") {
    return `${base} bg-emerald-50 text-emerald-700`;
  }
  if (status === "failed") {
    return `${base} bg-red-50 text-danger`;
  }
  return `${base} bg-slate-100 text-muted`;
}

const buttonClassName =
  "inline-flex h-9 w-9 items-center justify-center rounded-md border border-line bg-white text-ink hover:border-accent hover:text-accent";
