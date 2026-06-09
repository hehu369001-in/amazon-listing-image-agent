import type { PromptPackage } from "@/lib/schemas";

export function exportPromptPackageAsJson(promptPackage: PromptPackage): string {
  return JSON.stringify(promptPackage, null, 2);
}

export function exportPromptPackageAsMarkdown(productName: string, promptPackage: PromptPackage): string {
  const factSheet = promptPackage.product_fact_sheet;
  const lines = [
    `# ${productName} Image Prompt Package`,
    "",
    "## Product Fact Sheet",
    "",
    `Product identity: ${factSheet.product_identity}`,
    "",
    listSection("Must Keep", factSheet.must_keep),
    listSection("Must Not Generate", factSheet.must_not_generate),
    listSection("Allowed Scenes", factSheet.allowed_scenes),
    listSection("Risky Scenes", factSheet.risky_scenes),
    "## Selling Point Ranking",
    "",
    ...promptPackage.selling_point_ranking.map(
      (item) =>
        `${item.rank}. ${item.selling_point} - ${item.reason} Recommended position: ${item.recommended_image_position}.`,
    ),
    "",
    "## Image Plan",
    "",
    ...promptPackage.image_plan.flatMap((image) => [
      `## Image ${image.image_number}: ${image.image_type}`,
      "",
      `Goal: ${image.image_goal}`,
      "",
      `Main selling point: ${image.main_selling_point}`,
      "",
      `Headline: ${image.headline_text}`,
      "",
      `Sub text: ${image.sub_text}`,
      "",
      `Composition: ${image.composition}`,
      "",
      "### Prompt",
      "",
      image.prompt,
      "",
      "### Negative Prompt",
      "",
      image.negative_prompt,
      "",
      `Compliance risk: ${image.compliance_risk}`,
      "",
      listSection("Risk Notes", image.risk_notes),
      listSection("Operator Checklist", image.operator_review_checklist),
    ]),
    listSection("Export Options", promptPackage.export_options),
  ];

  return lines.join("\n").trimEnd();
}

function listSection(title: string, values: string[]): string {
  return [`### ${title}`, "", ...values.map((value) => `- ${value}`), ""].join("\n");
}
