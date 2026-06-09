import { NextResponse } from "next/server";

import { assetUrl, cleanupExpiredTemporaryAssets, createAsset } from "@/lib/assetStore";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    await cleanupExpiredTemporaryAssets();
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Select a product reference image to upload." }, { status: 400 });
    }

    const asset = await createAsset({
      original_name: file.name,
      mime_type: file.type,
      bytes: Buffer.from(await file.arrayBuffer()),
    });

    return NextResponse.json(
      {
        asset: {
          id: asset.id,
          original_name: asset.original_name,
          mime_type: asset.mime_type,
          size_bytes: asset.size_bytes,
          url: assetUrl(asset.id),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to upload product reference image." },
      { status: 400 },
    );
  }
}
