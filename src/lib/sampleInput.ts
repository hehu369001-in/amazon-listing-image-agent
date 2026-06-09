import type { ProductInput } from "@/lib/schemas";

export const sampleProductInput: ProductInput = {
  product_basic_info: {
    product_name: "Reusable BBQ Grill Mat",
    product_category: "BBQ & Outdoor Cooking",
    target_marketplace: "Amazon US",
    target_price: "$19.99",
    target_customer: "American backyard BBQ users, camping users, family grilling users",
  },
  product_specification: {
    size: "15.75 x 13 inches",
    weight: "0.8 lb",
    material: "PTFE-coated fiberglass",
    color: "Black",
    package_includes: ["6 x grill mats", "1 x storage bag"],
  },
  selling_points: {
    core_selling_points: [
      "Non-stick surface",
      "Reusable",
      "Easy to clean",
      "Cuttable to fit different grills",
      "Prevents food from falling through grill grates",
    ],
    pain_points_to_solve: ["Food sticks to grill", "Small food falls through grates", "Difficult grill cleanup"],
    claims_to_avoid: ["100% fireproof", "FDA approved", "Guaranteed safe"],
  },
  image_requirement: {
    image_count: 7,
    image_usage: ["Amazon Secondary Images"],
    visual_style: "Premium Amazon Listing Style",
    language: "English",
  },
  reference_info: {
    competitor_asins: ["B0XXXXXXX1", "B0XXXXXXX2"],
    competitor_notes: "Competitors mostly emphasize non-stick and easy cleaning, but few show camping BBQ usage.",
    reference_asset_ids: [],
  },
};
