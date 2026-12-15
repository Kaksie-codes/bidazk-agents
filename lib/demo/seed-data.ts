// Sample data for the demo: 12 fictional shops in Calabar markets.
// Shop names, owners and prices are made up for the demo; prices are in naira
// and only meant to look plausible. Several shops deliberately stock similar
// items, so one buyer request draws competing bids.

import type { Category, Spec } from "@/lib/catalog";
import photos from "./photos.json";

export { CATEGORIES, SPEC_FIELDS, type Category, type Spec } from "@/lib/catalog";

export type Condition = "new" | "fairly_used";

export type SeedProduct = {
  name: string;
  description: string;
  category: Category;
  condition: Condition;
  price: number; // naira
  floor: number; // naira, lowest the merchant accepts
  stock: number;
  /** Photo key: its photos are public/demo/items/<image>/1.webp, 2.webp…
   *  (listed in photos.json, built by `pnpm photos`). */
  image: string;
  /** The details buyers ask about, shown on offers and used for matching. */
  specs: Spec[];
};

/** Public paths of a seed product's photos, cover first. */
export function seedImages(image: string): string[] {
  const list = (photos as Record<string, string[]>)[image];
  if (!list?.length) throw new Error(`No photos for "${image}". Run pnpm photos.`);
  return list;
}

export type SeedShop = {
  slug: string;
  name: string;
  ownerName: string;
  market: string;
  area: string;
  description: string;
  maxDiscountPct: number;
  agentEnabled: boolean;
  products: SeedProduct[];
};


/** Shared password for every demo account. Shown on the demo login page. */
export const DEMO_PASSWORD = "demo1234";

export const DEMO_BUYERS = [
  { username: "ada", displayName: "Ada Okon" },
  { username: "ime", displayName: "Ime Etuk" },
];

/** Settles disputed escrow orders (the contract's arbiter signs for them). */
export const DEMO_REFEREE = { username: "referee", displayName: "Bidazk referee" };

export const SEED_SHOPS: SeedShop[] = [
  {
    slug: "etim-phones",
    name: "Etim Phones & Gadgets",
    ownerName: "Etim Bassey",
    market: "Watt Market",
    area: "Calabar Municipal",
    description: "UK-used and new iPhones and Samsung phones, with 3-month warranty.",
    maxDiscountPct: 12,
    agentEnabled: true,
    products: [
      { name: "iPhone 12, 128GB, UK used", description: "Blue, battery health 86%, Face ID works, no scratches on screen.", category: "Phones", condition: "fairly_used", price: 420_000, floor: 385_000, stock: 3, image: "iphone-12", specs: [{ label: "Storage", value: "128GB" }, { label: "Colour", value: "Blue" }, { label: "Battery health", value: "86%" }, { label: "Network", value: "Unlocked, works on all networks" }, { label: "Warranty", value: "3 months" }] },
      { name: "iPhone 13, 128GB, UK used", description: "Midnight black, battery health 89%, clean body, comes with charger.", category: "Phones", condition: "fairly_used", price: 560_000, floor: 515_000, stock: 2, image: "iphone-13", specs: [{ label: "Storage", value: "128GB" }, { label: "Colour", value: "Midnight black" }, { label: "Battery health", value: "89%" }, { label: "In the box", value: "Phone and charger" }, { label: "Warranty", value: "3 months" }] },
      { name: "iPhone 11, 64GB, UK used", description: "White, battery health 82%, single owner, minor marks on frame.", category: "Phones", condition: "fairly_used", price: 300_000, floor: 270_000, stock: 4, image: "iphone-11", specs: [{ label: "Storage", value: "64GB" }, { label: "Colour", value: "White" }, { label: "Battery health", value: "82%" }, { label: "Warranty", value: "3 months" }] },
      { name: "Samsung Galaxy A15, 128GB, new", description: "Brand new in box, dual SIM, 5000mAh battery.", category: "Phones", condition: "new", price: 215_000, floor: 198_000, stock: 6, image: "galaxy-a15", specs: [{ label: "Storage", value: "128GB" }, { label: "RAM", value: "4GB" }, { label: "Battery", value: "5000mAh" }, { label: "SIM", value: "Dual SIM" }, { label: "Warranty", value: "1 year" }] },
      { name: "Samsung Galaxy S21, 128GB, UK used", description: "Grey, good camera, small dot on screen corner, battery lasts a full day.", category: "Phones", condition: "fairly_used", price: 330_000, floor: 300_000, stock: 2, image: "galaxy-s21", specs: [{ label: "Storage", value: "128GB" }, { label: "RAM", value: "8GB" }, { label: "Colour", value: "Phantom grey" }, { label: "Screen", value: "6.2-inch, small dot in the corner" }, { label: "Warranty", value: "3 months" }] },
    ],
  },
  {
    slug: "bassey-mobile",
    name: "Bassey Mobile Hub",
    ownerName: "Bassey Edet",
    market: "Marian Market",
    area: "Marian Road",
    description: "Phones, tablets and accessories. Fairly used phones tested before sale.",
    maxDiscountPct: 10,
    agentEnabled: true,
    products: [
      { name: "iPhone 12, 64GB, UK used", description: "Black, battery health 84%, everything works, slight wear on edges.", category: "Phones", condition: "fairly_used", price: 390_000, floor: 360_000, stock: 2, image: "iphone-12", specs: [{ label: "Storage", value: "64GB" }, { label: "Colour", value: "Black" }, { label: "Battery health", value: "84%" }, { label: "Network", value: "Unlocked" }] },
      { name: "iPhone 13 Pro, 256GB, UK used", description: "Sierra blue, battery health 87%, three cameras perfect.", category: "Phones", condition: "fairly_used", price: 780_000, floor: 720_000, stock: 1, image: "iphone-13-pro", specs: [{ label: "Storage", value: "256GB" }, { label: "Colour", value: "Sierra blue" }, { label: "Battery health", value: "87%" }, { label: "Cameras", value: "Triple camera, all working" }] },
      { name: "Tecno Spark 20, 128GB, new", description: "Sealed in box, 8GB RAM, big battery, good for everyday use.", category: "Phones", condition: "new", price: 165_000, floor: 150_000, stock: 8, image: "tecno-spark", specs: [{ label: "Storage", value: "128GB" }, { label: "RAM", value: "8GB" }, { label: "Battery", value: "5000mAh" }, { label: "SIM", value: "Dual SIM" }, { label: "Warranty", value: "1 year" }] },
      { name: "Infinix Hot 40i, 128GB, new", description: "Sealed, 5000mAh battery, fast charging.", category: "Phones", condition: "new", price: 150_000, floor: 138_000, stock: 7, image: "infinix-hot", specs: [{ label: "Storage", value: "128GB" }, { label: "RAM", value: "4GB" }, { label: "Battery", value: "5000mAh, 18W fast charging" }, { label: "Warranty", value: "1 year" }] },
      { name: "iPad 9th generation, 64GB, UK used", description: "Wi-Fi only, space grey, good for school and movies.", category: "Phones", condition: "fairly_used", price: 280_000, floor: 255_000, stock: 2, image: "ipad-9", specs: [{ label: "Storage", value: "64GB" }, { label: "Screen", value: "10.2-inch" }, { label: "Connectivity", value: "Wi-Fi only" }, { label: "Colour", value: "Space grey" }] },
    ],
  },
  {
    slug: "udo-gadgets",
    name: "Udo Gadgets & Accessories",
    ownerName: "Udo Akpan",
    market: "Watt Market",
    area: "Calabar Municipal",
    description: "Affordable phones, chargers, power banks and earpieces.",
    maxDiscountPct: 15,
    agentEnabled: true,
    products: [
      { name: "iPhone XR, 64GB, UK used", description: "Red, battery health 80%, good starter iPhone.", category: "Phones", condition: "fairly_used", price: 210_000, floor: 190_000, stock: 3, image: "iphone-xr", specs: [{ label: "Storage", value: "64GB" }, { label: "Colour", value: "Red" }, { label: "Battery health", value: "80%" }] },
      { name: "iPhone 12, 128GB, UK used", description: "White, battery health 90%, very clean, comes with case.", category: "Phones", condition: "fairly_used", price: 435_000, floor: 400_000, stock: 1, image: "iphone-12", specs: [{ label: "Storage", value: "128GB" }, { label: "Colour", value: "White" }, { label: "Battery health", value: "90%" }, { label: "In the box", value: "Phone and case" }] },
      { name: "Oraimo 20000mAh power bank", description: "New, fast charging, charges a phone about four times.", category: "Power", condition: "new", price: 28_000, floor: 24_000, stock: 15, image: "power-bank", specs: [{ label: "Capacity", value: "20000mAh" }, { label: "Ports", value: "2 USB-A, 1 USB-C" }, { label: "Charging", value: "22.5W fast charge" }] },
      { name: "Apple 20W USB-C charger, original", description: "New, original Apple adapter with cable.", category: "Phones", condition: "new", price: 32_000, floor: 27_000, stock: 10, image: "apple-charger", specs: [{ label: "Power", value: "20W" }, { label: "Plug", value: "UK 3-pin" }, { label: "In the box", value: "Adapter and USB-C to Lightning cable" }] },
      { name: "Samsung Galaxy A05s, 64GB, new", description: "Sealed in box, budget phone with good battery.", category: "Phones", condition: "new", price: 125_000, floor: 115_000, stock: 5, image: "galaxy-a05s", specs: [{ label: "Storage", value: "64GB" }, { label: "RAM", value: "4GB" }, { label: "Battery", value: "5000mAh" }, { label: "Warranty", value: "1 year" }] },
    ],
  },
  {
    slug: "ekpo-laptops",
    name: "Ekpo Laptop Centre",
    ownerName: "Ekpo Inyang",
    market: "Watt Market",
    area: "Calabar Municipal",
    description: "UK-used and new laptops for students, offices and designers.",
    maxDiscountPct: 10,
    agentEnabled: true,
    products: [
      { name: "HP EliteBook 840 G5, Core i5, 8GB RAM, 256GB SSD, UK used", description: "14-inch, fast SSD, battery lasts about 3 hours, good for school and office work.", category: "Laptops", condition: "fairly_used", price: 320_000, floor: 290_000, stock: 4, image: "hp-elitebook", specs: [{ label: "Processor", value: "Intel Core i5, 8th gen" }, { label: "RAM", value: "8GB" }, { label: "Storage", value: "256GB SSD" }, { label: "Screen", value: "14-inch Full HD" }, { label: "Battery", value: "About 3 hours" }] },
      { name: "Dell Latitude 7490, Core i7, 16GB RAM, 512GB SSD, UK used", description: "14-inch, strong for programming and many tabs, backlit keyboard.", category: "Laptops", condition: "fairly_used", price: 450_000, floor: 410_000, stock: 2, image: "dell-latitude-7490", specs: [{ label: "Processor", value: "Intel Core i7, 8th gen" }, { label: "RAM", value: "16GB" }, { label: "Storage", value: "512GB SSD" }, { label: "Screen", value: "14-inch Full HD" }, { label: "Keyboard", value: "Backlit" }] },
      { name: "Lenovo ThinkPad T480, Core i5, 8GB RAM, 256GB SSD, UK used", description: "Tough business laptop, two batteries, good keyboard.", category: "Laptops", condition: "fairly_used", price: 300_000, floor: 275_000, stock: 3, image: "thinkpad-t480", specs: [{ label: "Processor", value: "Intel Core i5, 8th gen" }, { label: "RAM", value: "8GB" }, { label: "Storage", value: "256GB SSD" }, { label: "Screen", value: "14-inch" }, { label: "Battery", value: "Two batteries" }] },
      { name: "MacBook Air M1, 8GB RAM, 256GB, UK used", description: "Space grey, battery cycle count 210, very fast and silent.", category: "Laptops", condition: "fairly_used", price: 720_000, floor: 660_000, stock: 1, image: "macbook-air-m1", specs: [{ label: "Chip", value: "Apple M1" }, { label: "RAM", value: "8GB" }, { label: "Storage", value: "256GB SSD" }, { label: "Colour", value: "Space grey" }, { label: "Battery cycles", value: "210" }] },
      { name: "HP 250 G9, Core i3, 8GB RAM, 256GB SSD, new", description: "Brand new, 15.6-inch screen, Windows 11.", category: "Laptops", condition: "new", price: 480_000, floor: 445_000, stock: 2, image: "hp-250", specs: [{ label: "Processor", value: "Intel Core i3, 12th gen" }, { label: "RAM", value: "8GB" }, { label: "Storage", value: "256GB SSD" }, { label: "Screen", value: "15.6-inch" }, { label: "Warranty", value: "1 year" }] },
    ],
  },
  {
    slug: "okon-electronics",
    name: "Okon Electronics",
    ownerName: "Okon Effiong",
    market: "Marian Market",
    area: "Marian Road",
    description: "TVs, sound systems and laptops. New and tokunbo.",
    maxDiscountPct: 12,
    agentEnabled: true,
    products: [
      { name: "Hisense 43-inch smart TV, new", description: "Full HD, Netflix and YouTube built in, with wall bracket.", category: "Home appliances", condition: "new", price: 390_000, floor: 360_000, stock: 3, image: "smart-tv", specs: [{ label: "Screen", value: "43-inch Full HD" }, { label: "Smart", value: "Netflix, YouTube, Wi-Fi" }, { label: "In the box", value: "Remote and wall bracket" }, { label: "Warranty", value: "2 years" }] },
      { name: "LG 32-inch LED TV, UK used", description: "Clear picture, works with decoder, remote included.", category: "Home appliances", condition: "fairly_used", price: 140_000, floor: 125_000, stock: 4, image: "lg-tv", specs: [{ label: "Screen", value: "32-inch HD" }, { label: "Ports", value: "HDMI, USB, AV for decoder" }, { label: "In the box", value: "TV and remote" }] },
      { name: "Samsung 55-inch smart TV, UK used", description: "4K, slim, minor scratch on the stand, picture perfect.", category: "Home appliances", condition: "fairly_used", price: 520_000, floor: 480_000, stock: 1, image: "samsung-tv", specs: [{ label: "Screen", value: "55-inch 4K" }, { label: "Smart", value: "Netflix, YouTube, Wi-Fi" }, { label: "Condition note", value: "Small scratch on the stand" }] },
      { name: "Sony home theatre system, UK used", description: "5.1 surround sound, Bluetooth, loud and clear.", category: "Home appliances", condition: "fairly_used", price: 230_000, floor: 205_000, stock: 2, image: "home-theatre", specs: [{ label: "Sound", value: "5.1 surround" }, { label: "Connectivity", value: "Bluetooth, HDMI, USB" }, { label: "Speakers", value: "5 speakers and subwoofer" }] },
      { name: "HP EliteBook 840 G6, Core i5, 8GB RAM, 256GB SSD, UK used", description: "14-inch, slim and light, fingerprint reader.", category: "Laptops", condition: "fairly_used", price: 360_000, floor: 330_000, stock: 2, image: "hp-elitebook", specs: [{ label: "Processor", value: "Intel Core i5, 8th gen" }, { label: "RAM", value: "8GB" }, { label: "Storage", value: "256GB SSD" }, { label: "Screen", value: "14-inch Full HD" }, { label: "Extras", value: "Fingerprint reader" }] },
    ],
  },
  {
    slug: "mama-ekaette-appliances",
    name: "Mama Ekaette Home Appliances",
    ownerName: "Ekaette Udoh",
    market: "Watt Market",
    area: "Calabar Municipal",
    description: "New and fairly used fridges, freezers, blenders and cookers.",
    maxDiscountPct: 10,
    agentEnabled: true,
    products: [
      { name: "Hisense chest freezer, 200 litres, new", description: "Fast freezing, low power use, good for home or small business.", category: "Home appliances", condition: "new", price: 410_000, floor: 380_000, stock: 3, image: "chest-freezer-new", specs: [{ label: "Capacity", value: "200 litres" }, { label: "Type", value: "Chest, single door" }, { label: "Power use", value: "Low power" }, { label: "Warranty", value: "1 year" }] },
      { name: "LG double-door fridge, 260 litres, UK used", description: "Frost-free, cools well, clean inside.", category: "Home appliances", condition: "fairly_used", price: 330_000, floor: 300_000, stock: 2, image: "double-fridge-lg", specs: [{ label: "Capacity", value: "260 litres" }, { label: "Type", value: "Double door, freezer on top" }, { label: "Frost-free", value: "Yes" }] },
      { name: "Binatone blender, 1.5 litres, new", description: "Strong motor, grinds pepper and tomatoes, with dry mill.", category: "Home appliances", condition: "new", price: 45_000, floor: 39_000, stock: 10, image: "blender", specs: [{ label: "Jar", value: "1.5 litres" }, { label: "Power", value: "350W" }, { label: "Extras", value: "Dry mill for pepper and crayfish" }, { label: "Warranty", value: "1 year" }] },
      { name: "Thermocool gas cooker, 4 burners with oven, new", description: "Stainless top, oven and grill.", category: "Home appliances", condition: "new", price: 360_000, floor: 335_000, stock: 2, image: "gas-cooker", specs: [{ label: "Burners", value: "4 gas burners" }, { label: "Oven", value: "Gas oven with grill" }, { label: "Size", value: "60 x 60 cm" }, { label: "Warranty", value: "1 year" }] },
      { name: "Haier Thermocool small fridge, 90 litres, new", description: "Single door, good for a room or office.", category: "Home appliances", condition: "new", price: 210_000, floor: 192_000, stock: 4, image: "small-fridge", specs: [{ label: "Capacity", value: "90 litres" }, { label: "Type", value: "Single door" }, { label: "Warranty", value: "1 year" }] },
    ],
  },
  {
    slug: "efiong-cooling",
    name: "Efiong Cooling & Appliances",
    ownerName: "Efiong Okon",
    market: "Marian Market",
    area: "Ekpo Abasi",
    description: "Tokunbo fridges, freezers and air conditioners, tested before delivery.",
    maxDiscountPct: 14,
    agentEnabled: true,
    products: [
      { name: "Samsung double-door fridge, 300 litres, UK used", description: "Frost-free, inverter compressor, saves light.", category: "Home appliances", condition: "fairly_used", price: 360_000, floor: 325_000, stock: 2, image: "double-fridge-samsung", specs: [{ label: "Capacity", value: "300 litres" }, { label: "Type", value: "Double door" }, { label: "Compressor", value: "Inverter, saves light" }, { label: "Frost-free", value: "Yes" }] },
      { name: "Chest freezer, 250 litres, UK used", description: "Freezes hard, good seals, ideal for fish and meat business.", category: "Home appliances", condition: "fairly_used", price: 280_000, floor: 250_000, stock: 3, image: "chest-freezer-used", specs: [{ label: "Capacity", value: "250 litres" }, { label: "Type", value: "Chest" }, { label: "Good for", value: "Fish and meat business" }] },
      { name: "LG split air conditioner, 1.5 HP, UK used", description: "Cools a big room fast, installation available at extra cost.", category: "Home appliances", condition: "fairly_used", price: 340_000, floor: 305_000, stock: 2, image: "split-ac", specs: [{ label: "Power", value: "1.5 HP" }, { label: "Type", value: "Split unit" }, { label: "Room size", value: "Large room, up to 20 m²" }, { label: "Installation", value: "Extra cost" }] },
      { name: "Small bar fridge, 50 litres, UK used", description: "Quiet, good for a hostel room.", category: "Home appliances", condition: "fairly_used", price: 95_000, floor: 82_000, stock: 5, image: "bar-fridge", specs: [{ label: "Capacity", value: "50 litres" }, { label: "Type", value: "Single door, no freezer" }, { label: "Noise", value: "Quiet" }] },
      { name: "Standing fan, 18-inch, new", description: "Strong breeze, three speeds, remote control.", category: "Home appliances", condition: "new", price: 55_000, floor: 48_000, stock: 8, image: "standing-fan", specs: [{ label: "Blade size", value: "18-inch" }, { label: "Speeds", value: "3 speeds" }, { label: "Extras", value: "Remote control" }, { label: "Warranty", value: "6 months" }] },
    ],
  },
  {
    slug: "ita-tokunbo",
    name: "Ita Tokunbo Store",
    ownerName: "Ita Ekpenyong",
    market: "Watt Market",
    area: "Calabar South",
    description: "Everything fairly used from the UK: fridges, TVs, laptops and phones.",
    maxDiscountPct: 15,
    agentEnabled: true,
    products: [
      { name: "Fridge, 180 litres, UK used", description: "Single door with freezer compartment, cools well.", category: "Home appliances", condition: "fairly_used", price: 190_000, floor: 168_000, stock: 3, image: "fridge-single", specs: [{ label: "Capacity", value: "180 litres" }, { label: "Type", value: "Single door with freezer compartment" }] },
      { name: "Panasonic 32-inch TV, UK used", description: "Sharp picture, HDMI and USB ports.", category: "Home appliances", condition: "fairly_used", price: 120_000, floor: 105_000, stock: 3, image: "panasonic-tv", specs: [{ label: "Screen", value: "32-inch HD" }, { label: "Ports", value: "HDMI, USB" }] },
      { name: "Dell Latitude 5490, Core i5, 8GB RAM, 256GB SSD, UK used", description: "14-inch, solid office laptop, charger included.", category: "Laptops", condition: "fairly_used", price: 280_000, floor: 255_000, stock: 2, image: "dell-latitude-5490", specs: [{ label: "Processor", value: "Intel Core i5, 8th gen" }, { label: "RAM", value: "8GB" }, { label: "Storage", value: "256GB SSD" }, { label: "Screen", value: "14-inch" }, { label: "In the box", value: "Laptop and charger" }] },
      { name: "iPhone 11, 128GB, UK used", description: "Black, battery health 85%, clean.", category: "Phones", condition: "fairly_used", price: 320_000, floor: 290_000, stock: 2, image: "iphone-11", specs: [{ label: "Storage", value: "128GB" }, { label: "Colour", value: "Black" }, { label: "Battery health", value: "85%" }] },
      { name: "Microwave oven, 20 litres, UK used", description: "Heats and defrosts, works perfectly.", category: "Home appliances", condition: "fairly_used", price: 65_000, floor: 55_000, stock: 4, image: "microwave", specs: [{ label: "Capacity", value: "20 litres" }, { label: "Power", value: "700W" }, { label: "Functions", value: "Heat and defrost" }] },
    ],
  },
  {
    slug: "asuquo-power",
    name: "Asuquo Power & Solar",
    ownerName: "Asuquo Archibong",
    market: "Watt Market",
    area: "Calabar Municipal",
    description: "Generators, inverters, batteries and solar panels. Installation available.",
    maxDiscountPct: 12,
    agentEnabled: true,
    products: [
      { name: "Sumec Firman 'I better pass my neighbour' generator, 1.2 kVA, new", description: "Small petrol generator, carries bulbs, fan, TV and phone charging.", category: "Power", condition: "new", price: 230_000, floor: 210_000, stock: 5, image: "small-generator", specs: [{ label: "Power", value: "1.2 kVA" }, { label: "Fuel", value: "Petrol" }, { label: "Start", value: "Pull start" }, { label: "Carries", value: "Bulbs, fan, TV, phone charging" }, { label: "Warranty", value: "6 months" }] },
      { name: "Elepaq 3.5 kVA generator, new", description: "Key start, petrol, carries fridge, TV and fans.", category: "Power", condition: "new", price: 520_000, floor: 480_000, stock: 3, image: "elepaq-generator", specs: [{ label: "Power", value: "3.5 kVA" }, { label: "Fuel", value: "Petrol" }, { label: "Start", value: "Key start" }, { label: "Carries", value: "Fridge, TV and fans" }, { label: "Warranty", value: "6 months" }] },
      { name: "2.5 kVA inverter with two 200Ah batteries, new", description: "Silent backup power, carries TV, fans, laptop and lights for hours.", category: "Power", condition: "new", price: 1_350_000, floor: 1_250_000, stock: 2, image: "inverter-batteries", specs: [{ label: "Inverter", value: "2.5 kVA pure sine wave" }, { label: "Batteries", value: "2 x 200Ah" }, { label: "Backup", value: "About 6 hours on TV, fans and lights" }, { label: "Installation", value: "Available" }] },
      { name: "Solar panel, 300W, new", description: "Monocrystalline, for charging inverter batteries.", category: "Power", condition: "new", price: 120_000, floor: 108_000, stock: 12, image: "solar-panel", specs: [{ label: "Power", value: "300W" }, { label: "Type", value: "Monocrystalline" }, { label: "Size", value: "About 1.6 x 1 m" }] },
      { name: "Rechargeable lantern, new", description: "Bright LED, 8 hours light, charges from USB.", category: "Power", condition: "new", price: 15_000, floor: 12_500, stock: 20, image: "lantern", specs: [{ label: "Light", value: "LED" }, { label: "Runtime", value: "About 8 hours" }, { label: "Charging", value: "USB" }] },
    ],
  },
  {
    slug: "nsa-generators",
    name: "Nsa Generators & Repairs",
    ownerName: "Nsa Ekong",
    market: "Marian Market",
    area: "Marian Road",
    description: "New and tokunbo generators, servicing and spare parts.",
    maxDiscountPct: 10,
    // Switched off on purpose: shows a merchant can pause their agent.
    agentEnabled: false,
    products: [
      { name: "Tiger 1.5 kVA generator, new", description: "Small petrol generator, easy pull start, low fuel use.", category: "Power", condition: "new", price: 210_000, floor: 192_000, stock: 4, image: "tiger-generator", specs: [{ label: "Power", value: "1.5 kVA" }, { label: "Fuel", value: "Petrol" }, { label: "Start", value: "Pull start" }] },
      { name: "Honda EU22i inverter generator, UK used", description: "Very quiet, fuel saving, good for house and small shop.", category: "Power", condition: "fairly_used", price: 650_000, floor: 600_000, stock: 1, image: "honda-eu22i", specs: [{ label: "Power", value: "2.2 kVA" }, { label: "Fuel", value: "Petrol" }, { label: "Noise", value: "Very quiet inverter" }] },
      { name: "Firman 5 kVA generator, UK used", description: "Key start, serviced, carries a freezer and AC.", category: "Power", condition: "fairly_used", price: 480_000, floor: 440_000, stock: 2, image: "firman-generator", specs: [{ label: "Power", value: "5 kVA" }, { label: "Fuel", value: "Petrol" }, { label: "Start", value: "Key start" }, { label: "Carries", value: "Freezer and AC" }] },
      { name: "Generator servicing kit", description: "Spark plug, oil filter and engine oil for small generators.", category: "Power", condition: "new", price: 18_000, floor: 15_000, stock: 15, image: "servicing-kit", specs: [{ label: "Includes", value: "Spark plug, oil filter, 1 litre engine oil" }, { label: "Fits", value: "Small petrol generators" }] },
      { name: "Stabilizer, 5000W, new", description: "Protects fridge and TV from high and low current.", category: "Power", condition: "new", price: 75_000, floor: 66_000, stock: 6, image: "stabilizer", specs: [{ label: "Power", value: "5000W" }, { label: "Input range", value: "100V to 260V" }, { label: "Protects", value: "Fridge, TV and freezer" }] },
    ],
  },
  {
    slug: "nkoyo-fashion",
    name: "Nkoyo Fashion House",
    ownerName: "Nkoyo Effiom",
    market: "Marian Market",
    area: "Marian Road",
    description: "Ankara, native wear and everyday clothes for men and women. Sewn and imported.",
    maxDiscountPct: 15,
    agentEnabled: true,
    products: [
      { name: "Men's ankara shirt, short sleeve, new", description: "Bold print, cotton, sewn in Calabar. Fits well for church and outings.", category: "Clothing", condition: "new", price: 18_000, floor: 15_000, stock: 12, image: "ankara-shirt", specs: [{ label: "Sizes", value: "M, L, XL, XXL" }, { label: "Colours", value: "Blue and orange print, green and gold print" }, { label: "Material", value: "100% cotton wax print" }, { label: "Fit", value: "Regular" }] },
      { name: "Women's ankara gown, new", description: "Flared gown, knee length, with pockets. Good for owambe and Sunday service.", category: "Clothing", condition: "new", price: 35_000, floor: 30_000, stock: 8, image: "ankara-gown", specs: [{ label: "Sizes", value: "UK 8, 10, 12, 14, 16" }, { label: "Colours", value: "Red print, purple print" }, { label: "Material", value: "Cotton wax print" }, { label: "Length", value: "Knee length" }] },
      { name: "Women's ankara skirt and blouse set, new", description: "Bright print, flared skirt with a fitted top. Good for church and parties.", category: "Clothing", condition: "new", price: 32_000, floor: 27_000, stock: 7, image: "ankara-set", specs: [{ label: "Sizes", value: "UK 8, 10, 12, 14" }, { label: "Colours", value: "Yellow and red print, blue print" }, { label: "Material", value: "Cotton wax print" }, { label: "Set", value: "Skirt and blouse" }] },
      { name: "Polo shirt, plain, new", description: "Soft cotton polo for work or casual wear.", category: "Clothing", condition: "new", price: 8_500, floor: 7_000, stock: 30, image: "polo-shirt", specs: [{ label: "Sizes", value: "S, M, L, XL, XXL" }, { label: "Colours", value: "White, black, navy, red, green" }, { label: "Material", value: "Cotton pique" }] },
      { name: "Men's jeans trousers, new", description: "Straight cut, stretch denim, strong stitching.", category: "Clothing", condition: "new", price: 15_000, floor: 12_500, stock: 20, image: "jeans", specs: [{ label: "Waist sizes", value: "30, 32, 34, 36, 38" }, { label: "Colours", value: "Dark blue, black" }, { label: "Fit", value: "Straight" }, { label: "Material", value: "Stretch denim" }] },
      { name: "Denim jacket, okrika (fairly used)", description: "Clean imported jacket, washed and ironed, no tears.", category: "Clothing", condition: "fairly_used", price: 12_000, floor: 9_500, stock: 5, image: "denim-jacket", specs: [{ label: "Sizes", value: "M, L, XL" }, { label: "Colour", value: "Light blue" }, { label: "Material", value: "Denim" }] },
    ],
  },
  {
    slug: "eno-shoes",
    name: "Eno Shoe Palace",
    ownerName: "Eno Asuquo",
    market: "Watt Market",
    area: "Calabar Municipal",
    description: "Sneakers, office shoes, sandals and school shoes. New and clean okrika.",
    maxDiscountPct: 12,
    agentEnabled: true,
    products: [
      { name: "Nike Air Force 1 sneakers, white, new", description: "Classic all-white sneakers, in box.", category: "Shoes", condition: "new", price: 65_000, floor: 58_000, stock: 10, image: "sneakers-white", specs: [{ label: "Sizes", value: "EU 40, 41, 42, 43, 44, 45" }, { label: "Colour", value: "White" }, { label: "Material", value: "Leather upper" }, { label: "In the box", value: "Shoes and box" }] },
      { name: "Men's leather loafers, new", description: "Slip-on office shoes, real leather, soft inside.", category: "Shoes", condition: "new", price: 28_000, floor: 24_000, stock: 8, image: "loafers", specs: [{ label: "Sizes", value: "EU 40, 41, 42, 43, 44, 45" }, { label: "Colours", value: "Black, brown" }, { label: "Material", value: "Genuine leather" }] },
      { name: "Women's strappy heeled sandals, new", description: "Patent strappy sandals with an ankle strap, comfortable for owambe.", category: "Shoes", condition: "new", price: 15_000, floor: 12_500, stock: 12, image: "sandals", specs: [{ label: "Sizes", value: "EU 37, 38, 39, 40, 41" }, { label: "Colours", value: "Black, nude" }, { label: "Heel", value: "8 cm" }] },
      { name: "Men's leather moccasins, handmade, new", description: "Soft slip-on leather shoes, handmade in Aba. Good with native and casual wear.", category: "Shoes", condition: "new", price: 18_000, floor: 15_000, stock: 15, image: "moccasins", specs: [{ label: "Sizes", value: "EU 39, 40, 41, 42, 43, 44, 45" }, { label: "Colours", value: "Blue, brown, black" }, { label: "Material", value: "Leather" }] },
      { name: "Children's black school shoes, new", description: "Lace-up school shoes, easy to polish, strong sole.", category: "Shoes", condition: "new", price: 11_000, floor: 9_000, stock: 30, image: "school-shoes", specs: [{ label: "Sizes", value: "EU 28 to 35" }, { label: "Colour", value: "Black" }, { label: "Fastening", value: "Laces" }] },
      { name: "Adidas sneakers, okrika (fairly used)", description: "Imported, washed and clean, sole still strong.", category: "Shoes", condition: "fairly_used", price: 25_000, floor: 21_000, stock: 6, image: "adidas-sneakers", specs: [{ label: "Sizes", value: "EU 41, 42, 43, 44" }, { label: "Colours", value: "White with black stripes" }, { label: "Condition note", value: "Light wear on the sole" }] },
    ],
  },
];
