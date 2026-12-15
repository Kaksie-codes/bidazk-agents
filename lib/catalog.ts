/* What a product can be and which details it carries. Shared by the server
   and the browser (the add-item form), so it holds no data, only shapes. */

export const CATEGORIES = ["Phones", "Laptops", "Home appliances", "Power", "Clothing", "Shoes"] as const;
export type Category = (typeof CATEGORIES)[number];

/** One detail of a product, e.g. { label: "Sizes", value: "40, 41, 42" }. */
export type Spec = { label: string; value: string };

/** The detail fields a seller fills in when adding an item, per category. */
export const SPEC_FIELDS: Record<Category, { label: string; placeholder: string }[]> = {
  Phones: [
    { label: "Storage", placeholder: "128GB" },
    { label: "RAM", placeholder: "4GB" },
    { label: "Colour", placeholder: "Blue" },
    { label: "Battery health", placeholder: "86%" },
  ],
  Laptops: [
    { label: "Processor", placeholder: "Intel Core i5, 8th gen" },
    { label: "RAM", placeholder: "8GB" },
    { label: "Storage", placeholder: "256GB SSD" },
    { label: "Screen", placeholder: "14-inch" },
  ],
  "Home appliances": [
    { label: "Capacity", placeholder: "200 litres" },
    { label: "Size", placeholder: "43-inch" },
    { label: "Power", placeholder: "1.5 HP" },
    { label: "Colour", placeholder: "Silver" },
  ],
  Power: [
    { label: "Power", placeholder: "3.5 kVA" },
    { label: "Fuel", placeholder: "Petrol" },
    { label: "Start", placeholder: "Key start" },
  ],
  Clothing: [
    { label: "Sizes", placeholder: "M, L, XL" },
    { label: "Colours", placeholder: "Black, navy" },
    { label: "Material", placeholder: "Cotton" },
  ],
  Shoes: [
    { label: "Sizes", placeholder: "EU 40, 41, 42, 43" },
    { label: "Colours", placeholder: "Black, brown" },
    { label: "Material", placeholder: "Leather" },
  ],
};
