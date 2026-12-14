// Sample data for the demo: 10 fictional shops in Calabar markets.
// Shop names, owners and prices are made up for the demo; prices are in naira
// and only meant to look plausible. Several shops deliberately stock similar
// items, so one buyer request draws competing bids.

export type Condition = "new" | "fairly_used";

export type SeedProduct = {
  name: string;
  description: string;
  category: Category;
  condition: Condition;
  price: number; // naira
  floor: number; // naira, lowest the merchant accepts
  stock: number;
};

export type SeedShop = {
  slug: string;
  name: string;
  ownerName: string;
  market: string;
  area: string;
  description: string;
  targetMarginPct: number;
  agentEnabled: boolean;
  products: SeedProduct[];
};

export const CATEGORIES = ["Phones", "Laptops", "Home appliances", "Power"] as const;
export type Category = (typeof CATEGORIES)[number];

/** Shared password for every demo account. Shown on the demo login page. */
export const DEMO_PASSWORD = "demo1234";

export const DEMO_BUYERS = [
  { username: "ada", displayName: "Ada Okon" },
  { username: "ime", displayName: "Ime Etuk" },
];

export const SEED_SHOPS: SeedShop[] = [
  {
    slug: "etim-phones",
    name: "Etim Phones & Gadgets",
    ownerName: "Etim Bassey",
    market: "Watt Market",
    area: "Calabar Municipal",
    description: "UK-used and new iPhones and Samsung phones, with 3-month warranty.",
    targetMarginPct: 12,
    agentEnabled: true,
    products: [
      { name: "iPhone 12, 128GB, UK used", description: "Blue, battery health 86%, Face ID works, no scratches on screen.", category: "Phones", condition: "fairly_used", price: 420_000, floor: 385_000, stock: 3 },
      { name: "iPhone 13, 128GB, UK used", description: "Midnight black, battery health 89%, clean body, comes with charger.", category: "Phones", condition: "fairly_used", price: 560_000, floor: 515_000, stock: 2 },
      { name: "iPhone 11, 64GB, UK used", description: "White, battery health 82%, single owner, minor marks on frame.", category: "Phones", condition: "fairly_used", price: 300_000, floor: 270_000, stock: 4 },
      { name: "Samsung Galaxy A15, 128GB, new", description: "Brand new in box, dual SIM, 5000mAh battery.", category: "Phones", condition: "new", price: 215_000, floor: 198_000, stock: 6 },
      { name: "Samsung Galaxy S21, 128GB, UK used", description: "Grey, good camera, small dot on screen corner, battery lasts a full day.", category: "Phones", condition: "fairly_used", price: 330_000, floor: 300_000, stock: 2 },
    ],
  },
  {
    slug: "bassey-mobile",
    name: "Bassey Mobile Hub",
    ownerName: "Bassey Edet",
    market: "Marian Market",
    area: "Marian Road",
    description: "Phones, tablets and accessories. Fairly used phones tested before sale.",
    targetMarginPct: 10,
    agentEnabled: true,
    products: [
      { name: "iPhone 12, 64GB, UK used", description: "Black, battery health 84%, everything works, slight wear on edges.", category: "Phones", condition: "fairly_used", price: 390_000, floor: 360_000, stock: 2 },
      { name: "iPhone 13 Pro, 256GB, UK used", description: "Sierra blue, battery health 87%, three cameras perfect.", category: "Phones", condition: "fairly_used", price: 780_000, floor: 720_000, stock: 1 },
      { name: "Tecno Spark 20, 128GB, new", description: "Sealed in box, 8GB RAM, big battery, good for everyday use.", category: "Phones", condition: "new", price: 165_000, floor: 150_000, stock: 8 },
      { name: "Infinix Hot 40i, 128GB, new", description: "Sealed, 5000mAh battery, fast charging.", category: "Phones", condition: "new", price: 150_000, floor: 138_000, stock: 7 },
      { name: "iPad 9th generation, 64GB, UK used", description: "Wi-Fi only, space grey, good for school and movies.", category: "Phones", condition: "fairly_used", price: 280_000, floor: 255_000, stock: 2 },
    ],
  },
  {
    slug: "udo-gadgets",
    name: "Udo Gadgets & Accessories",
    ownerName: "Udo Akpan",
    market: "Watt Market",
    area: "Calabar Municipal",
    description: "Affordable phones, chargers, power banks and earpieces.",
    targetMarginPct: 15,
    agentEnabled: true,
    products: [
      { name: "iPhone XR, 64GB, UK used", description: "Red, battery health 80%, good starter iPhone.", category: "Phones", condition: "fairly_used", price: 210_000, floor: 190_000, stock: 3 },
      { name: "iPhone 12, 128GB, UK used", description: "White, battery health 90%, very clean, comes with case.", category: "Phones", condition: "fairly_used", price: 435_000, floor: 400_000, stock: 1 },
      { name: "Oraimo 20000mAh power bank", description: "New, fast charging, charges a phone about four times.", category: "Power", condition: "new", price: 28_000, floor: 24_000, stock: 15 },
      { name: "Apple 20W USB-C charger, original", description: "New, original Apple adapter with cable.", category: "Phones", condition: "new", price: 32_000, floor: 27_000, stock: 10 },
      { name: "Samsung Galaxy A05s, 64GB, new", description: "Sealed in box, budget phone with good battery.", category: "Phones", condition: "new", price: 125_000, floor: 115_000, stock: 5 },
    ],
  },
  {
    slug: "ekpo-laptops",
    name: "Ekpo Laptop Centre",
    ownerName: "Ekpo Inyang",
    market: "Watt Market",
    area: "Calabar Municipal",
    description: "UK-used and new laptops for students, offices and designers.",
    targetMarginPct: 10,
    agentEnabled: true,
    products: [
      { name: "HP EliteBook 840 G5, Core i5, 8GB RAM, 256GB SSD, UK used", description: "14-inch, fast SSD, battery lasts about 3 hours, good for school and office work.", category: "Laptops", condition: "fairly_used", price: 320_000, floor: 290_000, stock: 4 },
      { name: "Dell Latitude 7490, Core i7, 16GB RAM, 512GB SSD, UK used", description: "14-inch, strong for programming and many tabs, backlit keyboard.", category: "Laptops", condition: "fairly_used", price: 450_000, floor: 410_000, stock: 2 },
      { name: "Lenovo ThinkPad T480, Core i5, 8GB RAM, 256GB SSD, UK used", description: "Tough business laptop, two batteries, good keyboard.", category: "Laptops", condition: "fairly_used", price: 300_000, floor: 275_000, stock: 3 },
      { name: "MacBook Air M1, 8GB RAM, 256GB, UK used", description: "Space grey, battery cycle count 210, very fast and silent.", category: "Laptops", condition: "fairly_used", price: 720_000, floor: 660_000, stock: 1 },
      { name: "HP 250 G9, Core i3, 8GB RAM, 256GB SSD, new", description: "Brand new, 15.6-inch screen, Windows 11.", category: "Laptops", condition: "new", price: 480_000, floor: 445_000, stock: 2 },
    ],
  },
  {
    slug: "okon-electronics",
    name: "Okon Electronics",
    ownerName: "Okon Effiong",
    market: "Marian Market",
    area: "Marian Road",
    description: "TVs, sound systems and laptops. New and tokunbo.",
    targetMarginPct: 12,
    agentEnabled: true,
    products: [
      { name: "Hisense 43-inch smart TV, new", description: "Full HD, Netflix and YouTube built in, with wall bracket.", category: "Home appliances", condition: "new", price: 390_000, floor: 360_000, stock: 3 },
      { name: "LG 32-inch LED TV, UK used", description: "Clear picture, works with decoder, remote included.", category: "Home appliances", condition: "fairly_used", price: 140_000, floor: 125_000, stock: 4 },
      { name: "Samsung 55-inch smart TV, UK used", description: "4K, slim, minor scratch on the stand, picture perfect.", category: "Home appliances", condition: "fairly_used", price: 520_000, floor: 480_000, stock: 1 },
      { name: "Sony home theatre system, UK used", description: "5.1 surround sound, Bluetooth, loud and clear.", category: "Home appliances", condition: "fairly_used", price: 230_000, floor: 205_000, stock: 2 },
      { name: "HP EliteBook 840 G6, Core i5, 8GB RAM, 256GB SSD, UK used", description: "14-inch, slim and light, fingerprint reader.", category: "Laptops", condition: "fairly_used", price: 360_000, floor: 330_000, stock: 2 },
    ],
  },
  {
    slug: "mama-ekaette-appliances",
    name: "Mama Ekaette Home Appliances",
    ownerName: "Ekaette Udoh",
    market: "Watt Market",
    area: "Calabar Municipal",
    description: "New and fairly used fridges, freezers, blenders and cookers.",
    targetMarginPct: 10,
    agentEnabled: true,
    products: [
      { name: "Hisense chest freezer, 200 litres, new", description: "Fast freezing, low power use, good for home or small business.", category: "Home appliances", condition: "new", price: 410_000, floor: 380_000, stock: 3 },
      { name: "LG double-door fridge, 260 litres, UK used", description: "Frost-free, cools well, clean inside.", category: "Home appliances", condition: "fairly_used", price: 330_000, floor: 300_000, stock: 2 },
      { name: "Binatone blender, 1.5 litres, new", description: "Strong motor, grinds pepper and tomatoes, with dry mill.", category: "Home appliances", condition: "new", price: 45_000, floor: 39_000, stock: 10 },
      { name: "Thermocool gas cooker, 4 burners with oven, new", description: "Stainless top, oven and grill.", category: "Home appliances", condition: "new", price: 360_000, floor: 335_000, stock: 2 },
      { name: "Haier Thermocool small fridge, 90 litres, new", description: "Single door, good for a room or office.", category: "Home appliances", condition: "new", price: 210_000, floor: 192_000, stock: 4 },
    ],
  },
  {
    slug: "efiong-cooling",
    name: "Efiong Cooling & Appliances",
    ownerName: "Efiong Okon",
    market: "Marian Market",
    area: "Ekpo Abasi",
    description: "Tokunbo fridges, freezers and air conditioners, tested before delivery.",
    targetMarginPct: 14,
    agentEnabled: true,
    products: [
      { name: "Samsung double-door fridge, 300 litres, UK used", description: "Frost-free, inverter compressor, saves light.", category: "Home appliances", condition: "fairly_used", price: 360_000, floor: 325_000, stock: 2 },
      { name: "Chest freezer, 250 litres, UK used", description: "Freezes hard, good seals, ideal for fish and meat business.", category: "Home appliances", condition: "fairly_used", price: 280_000, floor: 250_000, stock: 3 },
      { name: "LG split air conditioner, 1.5 HP, UK used", description: "Cools a big room fast, installation available at extra cost.", category: "Home appliances", condition: "fairly_used", price: 340_000, floor: 305_000, stock: 2 },
      { name: "Small bar fridge, 50 litres, UK used", description: "Quiet, good for a hostel room.", category: "Home appliances", condition: "fairly_used", price: 95_000, floor: 82_000, stock: 5 },
      { name: "Standing fan, 18-inch, new", description: "Strong breeze, three speeds, remote control.", category: "Home appliances", condition: "new", price: 55_000, floor: 48_000, stock: 8 },
    ],
  },
  {
    slug: "ita-tokunbo",
    name: "Ita Tokunbo Store",
    ownerName: "Ita Ekpenyong",
    market: "Watt Market",
    area: "Calabar South",
    description: "Everything fairly used from the UK: fridges, TVs, laptops and phones.",
    targetMarginPct: 15,
    agentEnabled: true,
    products: [
      { name: "Fridge, 180 litres, UK used", description: "Single door with freezer compartment, cools well.", category: "Home appliances", condition: "fairly_used", price: 190_000, floor: 168_000, stock: 3 },
      { name: "Panasonic 32-inch TV, UK used", description: "Sharp picture, HDMI and USB ports.", category: "Home appliances", condition: "fairly_used", price: 120_000, floor: 105_000, stock: 3 },
      { name: "Dell Latitude 5490, Core i5, 8GB RAM, 256GB SSD, UK used", description: "14-inch, solid office laptop, charger included.", category: "Laptops", condition: "fairly_used", price: 280_000, floor: 255_000, stock: 2 },
      { name: "iPhone 11, 128GB, UK used", description: "Black, battery health 85%, clean.", category: "Phones", condition: "fairly_used", price: 320_000, floor: 290_000, stock: 2 },
      { name: "Microwave oven, 20 litres, UK used", description: "Heats and defrosts, works perfectly.", category: "Home appliances", condition: "fairly_used", price: 65_000, floor: 55_000, stock: 4 },
    ],
  },
  {
    slug: "asuquo-power",
    name: "Asuquo Power & Solar",
    ownerName: "Asuquo Archibong",
    market: "Watt Market",
    area: "Calabar Municipal",
    description: "Generators, inverters, batteries and solar panels. Installation available.",
    targetMarginPct: 12,
    agentEnabled: true,
    products: [
      { name: "Sumec Firman 'I better pass my neighbour' generator, 1.2 kVA, new", description: "Small petrol generator, carries bulbs, fan, TV and phone charging.", category: "Power", condition: "new", price: 230_000, floor: 210_000, stock: 5 },
      { name: "Elepaq 3.5 kVA generator, new", description: "Key start, petrol, carries fridge, TV and fans.", category: "Power", condition: "new", price: 520_000, floor: 480_000, stock: 3 },
      { name: "2.5 kVA inverter with two 200Ah batteries, new", description: "Silent backup power, carries TV, fans, laptop and lights for hours.", category: "Power", condition: "new", price: 1_350_000, floor: 1_250_000, stock: 2 },
      { name: "Solar panel, 300W, new", description: "Monocrystalline, for charging inverter batteries.", category: "Power", condition: "new", price: 120_000, floor: 108_000, stock: 12 },
      { name: "Rechargeable lantern, new", description: "Bright LED, 8 hours light, charges from USB.", category: "Power", condition: "new", price: 15_000, floor: 12_500, stock: 20 },
    ],
  },
  {
    slug: "nsa-generators",
    name: "Nsa Generators & Repairs",
    ownerName: "Nsa Ekong",
    market: "Marian Market",
    area: "Marian Road",
    description: "New and tokunbo generators, servicing and spare parts.",
    targetMarginPct: 10,
    // Switched off on purpose: shows a merchant can pause their agent.
    agentEnabled: false,
    products: [
      { name: "Tiger 1.5 kVA generator, new", description: "Small petrol generator, easy pull start, low fuel use.", category: "Power", condition: "new", price: 210_000, floor: 192_000, stock: 4 },
      { name: "Honda EU22i inverter generator, UK used", description: "Very quiet, fuel saving, good for house and small shop.", category: "Power", condition: "fairly_used", price: 650_000, floor: 600_000, stock: 1 },
      { name: "Firman 5 kVA generator, UK used", description: "Key start, serviced, carries a freezer and AC.", category: "Power", condition: "fairly_used", price: 480_000, floor: 440_000, stock: 2 },
      { name: "Generator servicing kit", description: "Spark plug, oil filter and engine oil for small generators.", category: "Power", condition: "new", price: 18_000, floor: 15_000, stock: 15 },
      { name: "Stabilizer, 5000W, new", description: "Protects fridge and TV from high and low current.", category: "Power", condition: "new", price: 75_000, floor: 66_000, stock: 6 },
    ],
  },
];
