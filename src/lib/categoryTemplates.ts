import type { ProductCategory } from "@/lib/schemas";

export type CategoryTemplate = {
  default_7_image_structure: string[];
  common_scenes: string[];
  risk_controls: string[];
};

export type DefaultImagePlanItem = {
  image_number: number;
  image_type: string;
  goal: string;
};

export const defaultImagePlanTemplate: DefaultImagePlanItem[] = [
  {
    image_number: 1,
    image_type: "Core Selling Point Image",
    goal: "First secondary image communicates the most important purchase reason quickly.",
  },
  {
    image_number: 2,
    image_type: "Problem-Solution Image",
    goal: "Show the user pain point and how the product helps solve it.",
  },
  {
    image_number: 3,
    image_type: "Usage Scene Image",
    goal: "Build a realistic consumer use context.",
  },
  {
    image_number: 4,
    image_type: "Size / Specification Image",
    goal: "Show size, quantity, or specifications to reduce misunderstanding.",
  },
  {
    image_number: 5,
    image_type: "Material / Detail Image",
    goal: "Show material, structure, and details to build trust.",
  },
  {
    image_number: 6,
    image_type: "Step-by-Step Usage Image",
    goal: "Lower the user learning cost by showing how to use the product.",
  },
  {
    image_number: 7,
    image_type: "Package / Multi-Scene Image",
    goal: "Show package contents or multiple appropriate use scenes.",
  },
];

const fallbackTemplate: CategoryTemplate = {
  default_7_image_structure: defaultImagePlanTemplate.map((item) => item.image_type),
  common_scenes: ["Clean product detail", "Neutral lifestyle setting", "Organized package contents", "Benefit infographic"],
  risk_controls: [
    "Do not show unsupported certifications.",
    "Do not use absolute guarantees.",
    "Do not add competitor logos.",
    "Do not add unlisted accessories.",
  ],
};

export const categoryTemplates: Record<ProductCategory, CategoryTemplate> = {
  "Kitchen Gadget": {
    default_7_image_structure: [
      "Main Function Image",
      "Step-by-Step Usage Image",
      "Food Result Image",
      "Easy Cleaning Image",
      "Material & Safety Image",
      "Size & Capacity Image",
      "What's in the Box Image",
    ],
    common_scenes: ["Modern American kitchen", "Meal prep countertop", "Family cooking scene", "Salad preparation scene"],
    risk_controls: [
      "Do not turn manual products into electric products.",
      "Do not generate blade counts or accessories that were not provided.",
      "Do not exaggerate into completely cut-proof claims.",
      "Do not show unsupported medical or certification wording.",
    ],
  },
  "BBQ & Outdoor Cooking": {
    default_7_image_structure: [
      "Non-Stick Cooking Image",
      "No Food Falling Through Grates Image",
      "Easy Cleanup Image",
      "Heat-Resistant Material Image",
      "Cut-to-Fit Image",
      "Backyard BBQ Lifestyle Image",
      "Camping & Outdoor Multi-Scene Image",
    ],
    common_scenes: ["American backyard BBQ", "Outdoor grill party", "Camping cooking scene", "Family barbecue weekend"],
    risk_controls: [
      "Do not use 100% Fireproof.",
      "Do not show the product being unrealistically burned by direct open flames.",
      "Do not imply unlimited heat resistance.",
      "Do not generate third-party grill brand logos.",
    ],
  },
  "Home Storage": {
    default_7_image_structure: [
      "Before & After Image",
      "Large Capacity Image",
      "Installation Method Image",
      "Size & Load-Bearing Image",
      "Material Detail Image",
      "Multi-Room Usage Image",
      "Neat Home Lifestyle Image",
    ],
    common_scenes: ["Kitchen storage", "Bathroom organization", "Laundry room", "Pantry organization", "Small apartment storage"],
    risk_controls: [
      "Do not exaggerate load-bearing capacity.",
      "Do not generate installation accessories that were not provided.",
      "Do not show obviously incorrect size proportions.",
    ],
  },
  "Cleaning Tools": {
    default_7_image_structure: [
      "Problem-Solution Image",
      "Cleaning Result Image",
      "Usage Step Image",
      "Material Detail Image",
      "Ergonomic Design Image",
      "Multi-Surface Usage Image",
      "Storage & Convenience Image",
    ],
    common_scenes: ["Kitchen sink", "Bathroom tiles", "Living room floor", "Garage cleaning", "Home deep-cleaning scene"],
    risk_controls: [
      "Do not claim sanitizing or disinfecting unless certification is provided.",
      "Do not show dangerous chemicals.",
      "Do not generate exaggerated before-after results.",
    ],
  },
  Lighting: {
    default_7_image_structure: [
      "Ambient Lighting Effect Image",
      "Usage Scene Image",
      "Brightness Mode Image",
      "Charging or Battery Image",
      "Installation Method Image",
      "Size Detail Image",
      "Bedroom / Gaming / Decor Multi-Scene Image",
    ],
    common_scenes: ["Bedroom nightstand", "Gaming desk setup", "Closet lighting", "Kitchen cabinet lighting", "Living room decor"],
    risk_controls: [
      "Do not generate incorrect power structure.",
      "Do not exaggerate battery life.",
      "Do not include unauthorized IP characters or brand elements.",
    ],
  },
  "Holiday Decor": {
    default_7_image_structure: [
      "Holiday Atmosphere Image",
      "Home Decor Scene Image",
      "Material Detail Image",
      "Size Image",
      "Indoor & Outdoor Usage Image",
      "Giftable Packaging Image",
      "Family Celebration Lifestyle Image",
    ],
    common_scenes: ["Christmas living room", "Halloween front porch", "Thanksgiving dining table", "Holiday fireplace", "Gift wrapping scene"],
    risk_controls: [
      "Do not imitate famous brand patterns.",
      "Do not use copyrighted characters.",
      "Do not generate third-party trademarks or film IP elements.",
    ],
  },
  "Pet Supplies": {
    default_7_image_structure: [
      "Pet Usage Scene Image",
      "Comfort or Function Image",
      "Material Safety Image",
      "Size Guide Image",
      "Easy Cleaning Image",
      "Before & After Problem Image",
      "Multi-Pet Lifestyle Image",
    ],
    common_scenes: ["Dog at home", "Cat living room scene", "Pet feeding area", "Outdoor walking scene", "Apartment pet corner"],
    risk_controls: [
      "Do not make medical treatment claims.",
      "Do not imply veterinary certification unless proof is provided.",
      "Do not generate unsafe pet usage.",
    ],
  },
  "DIY Tools": {
    default_7_image_structure: [
      "Core Function Image",
      "Use Case Image",
      "Material & Durability Image",
      "Step-by-Step Usage Image",
      "Size Detail Image",
      "Problem-Solution Image",
      "Garage / Workshop Lifestyle Image",
    ],
    common_scenes: ["Garage workshop", "Home repair scene", "DIY project table", "Tool storage wall", "Outdoor repair scene"],
    risk_controls: [
      "Do not exaggerate safety.",
      "Do not show dangerous incorrect usage.",
      "Do not generate unlisted accessories or electric functions.",
    ],
  },
  "Outdoor Gear": {
    default_7_image_structure: fallbackTemplate.default_7_image_structure,
    common_scenes: ["Camping setup", "Hiking preparation", "Backyard outdoor use", "Car trunk packing scene"],
    risk_controls: [
      "Do not make survival guarantees.",
      "Do not imply extreme weather protection without proof.",
      "Do not show unsafe heights or water scenes.",
      "Do not invent waterproof ratings.",
    ],
  },
  Other: fallbackTemplate,
};

export function getCategoryTemplate(category: ProductCategory): CategoryTemplate {
  return categoryTemplates[category] ?? fallbackTemplate;
}
