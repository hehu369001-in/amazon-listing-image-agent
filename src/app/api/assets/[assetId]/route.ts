import { NextResponse } from "next/server";

import { deleteTemporaryAsset, getAsset } from "@/lib/assetStore";

export const runtime = "nodejs";

type AssetRouteProps = {
  params: Promise<{
    assetId: string;
  }>;
};

export async function GET(_: Request, { params }: AssetRouteProps): Promise<Response> {
  const { assetId } = await params;
  const asset = await getAsset(assetId);

  if (asset === null) {
    return NextResponse.json({ error: "Product reference image not found." }, { status: 404 });
  }

  return new Response(new Uint8Array(asset.bytes), {
    headers: {
      "Content-Type": asset.metadata.mime_type,
      "Content-Length": String(asset.metadata.size_bytes),
      "Cache-Control": "private, max-age=3600",
    },
  });
}

export async function DELETE(_: Request, { params }: AssetRouteProps): Promise<NextResponse> {
  const { assetId } = await params;

  try {
    await deleteTemporaryAsset(assetId);
    return NextResponse.json({ status: "deleted" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to delete product reference image.";
    const status = message.includes("not found") ? 404 : 409;
    return NextResponse.json({ error: message }, { status });
  }
}
