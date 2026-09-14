// Nepal Construction Engineering Calculation Service
// Based on real civil engineering BOQ standards and Nepal market rates
// Aligned with DUDBC (Department of Urban Development and Building Construction) Norms

export const NEPAL_REGIONS = [
  { id: 'kathmandu_valley', name: 'Kathmandu Valley', multiplier: 1.0, label: 'Kathmandu, Lalitpur, Bhaktapur' },
  { id: 'pokhara', name: 'Pokhara & Gandaki', multiplier: 0.95, label: 'Kaski, Syangja, Tanahun' },
  { id: 'terai_east', name: 'Eastern Terai', multiplier: 0.88, label: 'Jhapa, Morang, Sunsari, Siraha' },
  { id: 'terai_central', name: 'Central Terai', multiplier: 0.90, label: 'Chitwan, Nawalpur, Sarlahi' },
  { id: 'terai_west', name: 'Western Terai', multiplier: 0.85, label: 'Rupandehi, Kapilvastu, Dang' },
  { id: 'hilly_east', name: 'Eastern Hills', multiplier: 1.10, label: 'Dhankuta, Terhathum, Taplejung' },
  { id: 'hilly_central', name: 'Central Hills', multiplier: 1.05, label: 'Nuwakot, Dhading, Makwanpur' },
  { id: 'hilly_west', name: 'Western Hills', multiplier: 1.08, label: 'Parbat, Baglung, Myagdi' },
  { id: 'mountain', name: 'Mountain / Remote', multiplier: 1.45, label: 'Mustang, Manang, Humla, Dolpa' },
];

export const MATERIAL_QUALITY = [
  { id: 'economy', name: 'Economy', description: 'Local brick, PPC cement, basic fittings (Budget friendly)', multiplier: 0.85 },
  { id: 'standard', name: 'Standard', description: 'First-class brick, OPC cement, standard fittings (Most popular)', multiplier: 1.00 },
  { id: 'premium', name: 'Premium', description: 'AAC block, OPC 53-grade, branded fittings (High durability)', multiplier: 1.20 },
  { id: 'luxury', name: 'Luxury', description: 'Imported materials, premium tiles, smart home systems', multiplier: 1.55 },
];

export const BUILDING_USE = [
  { id: 'residential', name: 'Residential House', ratePerSqFt: 3200 },
  { id: 'commercial', name: 'Commercial Building', ratePerSqFt: 3800 },
  { id: 'apartment', name: 'Apartment Complex', ratePerSqFt: 3500 },
  { id: 'industrial', name: 'Industrial / Factory', ratePerSqFt: 2500 },
];

// Nepal base rates (NPR) 2024-2025
export const BASE_RATES = {
  // Material rates (per unit)
  cement_opc: { name: 'OPC Cement', unit: 'Bag (50kg)', rate: 780, category: 'material' },
  cement_ppc: { name: 'PPC Cement', unit: 'Bag (50kg)', rate: 660, category: 'material' },
  river_sand: { name: 'River Sand', unit: 'Cu.Ft.', rate: 95, category: 'material' },
  stone_aggregate: { name: 'Stone Aggregate', unit: 'Cu.Ft.', rate: 105, category: 'material' },
  tmt_steel: { name: 'TMT Steel Rebar', unit: 'Kg', rate: 112, category: 'material' },
  bricks_first: { name: 'First Class Brick', unit: '1000 pcs', rate: 19500, category: 'material' },
  bricks_second: { name: 'Second Class Brick', unit: '1000 pcs', rate: 16000, category: 'material' },
  aac_block: { name: 'AAC Block', unit: 'Cu.Ft.', rate: 260, category: 'material' },
  binding_wire: { name: 'Binding Wire', unit: 'Kg', rate: 145, category: 'material' },
  plywood_12mm: { name: 'Plywood 12mm', unit: 'Sq.Ft.', rate: 95, category: 'material' },
  paint_interior: { name: 'Interior Paint (Emulsion)', unit: 'Liter', rate: 380, category: 'material' },
  paint_exterior: { name: 'Exterior Paint (Weather)', unit: 'Liter', rate: 520, category: 'material' },
  tiles_600x600: { name: 'Ceramic Tiles 600x600', unit: 'Sq.Ft.', rate: 135, category: 'material' },
  
  // Labour rates (per day)
  mason: { name: 'Mason (Rajmistri)', unit: 'Day', rate: 1250, category: 'labour' },
  helper: { name: 'Helper (Mazdoor)', unit: 'Day', rate: 800, category: 'labour' },
  carpenter: { name: 'Carpenter', unit: 'Day', rate: 1150, category: 'labour' },
  bar_bender: { name: 'Bar Bender', unit: 'Day', rate: 1100, category: 'labour' },
  plumber: { name: 'Plumber', unit: 'Day', rate: 1350, category: 'labour' },
  electrician: { name: 'Electrician', unit: 'Day', rate: 1450, category: 'labour' },
};

/**
 * Main estimation engine - Nepal construction cost estimator
 */
export function generateEstimate(inputs, customRates = BASE_RATES) {
  const { landAreaSqFt, floors, regionId, materialQualityId, buildingUseId, coveredAreaPercent = 70 } = inputs;

  const region = NEPAL_REGIONS.find(r => r.id === regionId) || NEPAL_REGIONS[0];
  const quality = MATERIAL_QUALITY.find(q => q.id === materialQualityId) || MATERIAL_QUALITY[1];
  const buildingUse = BUILDING_USE.find(b => b.id === buildingUseId) || BUILDING_USE[0];

  // Calculate built-up area
  const plinthAreaSqFt = landAreaSqFt * (coveredAreaPercent / 100);
  const totalBuiltUpSqFt = plinthAreaSqFt * floors;

  // Base construction cost
  const baseRate = buildingUse.ratePerSqFt;
  const adjustedRate = baseRate * region.multiplier * quality.multiplier;
  const constructionCost = totalBuiltUpSqFt * adjustedRate;

  // Engineering ratios (Quantities per sq ft of built-up area)
  // Based on DUDBC Norms and typical Nepal RCC structure
  const boq = calculateBOQ(totalBuiltUpSqFt, quality.id, floors, customRates);

  // Cost breakdowns based on engineering standard percentages
  const structurePercent = 0.42;
  const finishingPercent = 0.26;
  const servicesPercent = 0.14;
  const labourPercent = 0.18;

  const structureCost = constructionCost * structurePercent;
  const finishingCost = constructionCost * finishingPercent;
  const servicesCost = constructionCost * servicesPercent;
  const labourCost = constructionCost * labourPercent;

  // Project overhead (engineering, design, supervision)
  const overhead = constructionCost * 0.08;
  const contingency = constructionCost * 0.05;
  const profit = constructionCost * 0.10; // contractor profit margin (DUDBC allows 10-15%)

  const subtotal = constructionCost + overhead + contingency + profit;
  const vat = subtotal * 0.13; // Nepal VAT 13%
  const grandTotal = subtotal + vat;

  // Timeline estimation
  const timeline = estimateTimeline(totalBuiltUpSqFt, floors);

  return {
    inputs: { ...inputs, region, quality, buildingUse },
    areas: { landAreaSqFt, plinthAreaSqFt, totalBuiltUpSqFt },
    rates: { baseRate, adjustedRate, region: region.multiplier, quality: quality.multiplier },
    costs: {
      structure: structureCost,
      finishing: finishingCost,
      services: servicesCost,
      labour: labourCost,
      construction: constructionCost,
      overhead,
      contingency,
      profit,
      subtotal,
      vat,
      grandTotal,
    },
    costPerSqFt: totalBuiltUpSqFt > 0 ? grandTotal / totalBuiltUpSqFt : 0,
    boq,
    timeline,
  };
}

/**
 * Engineering-standard BOQ calculation
 */
export function calculateBOQ(totalSqFt, qualityId, floors, customRates = BASE_RATES) {
  // Detailed engineering ratios
  const ratios = {
    economy:  { cement: 0.40, steel: 3.5, bricks: 8.0, sand: 0.80, aggregate: 0.60 },
    standard: { cement: 0.45, steel: 4.2, bricks: 9.0, sand: 0.90, aggregate: 0.70 },
    premium:  { cement: 0.52, steel: 5.0, bricks: 9.5, sand: 1.00, aggregate: 0.80 },
    luxury:   { cement: 0.58, steel: 5.8, bricks: 10.0, sand: 1.10, aggregate: 0.90 },
  };

  const r = ratios[qualityId] || ratios.standard;
  
  // Height factor: multi-storey buildings require more reinforcement and concrete strength
  const floorFactor = 1 + (floors - 1) * 0.06;

  // Core Material Quantities
  const cementBags = Math.ceil(totalSqFt * r.cement * floorFactor);
  const steelKg = Math.ceil(totalSqFt * r.steel * floorFactor);
  const bricksNos = Math.ceil(totalSqFt * r.bricks);
  const sandCuFt = Math.ceil(totalSqFt * r.sand);
  const aggregateCuFt = Math.ceil(totalSqFt * r.aggregate);

  // Derived Quantities
  const bindingWireKg = Math.ceil(steelKg * 0.012); // 12kg per ton of steel
  const paintLiters = Math.ceil(totalSqFt * 0.15);
  const tilesAreaSqFt = Math.ceil(totalSqFt * 0.70);

  const rates = customRates || BASE_RATES;
  const getRate = (key) => rates[key]?.rate || BASE_RATES[key].rate;

  return {
    substructure: [
      { item: 'Excavation in Foundation', unit: 'Cu.Ft.', qty: Math.ceil(totalSqFt * 0.45), rate: 25, amount: Math.ceil(totalSqFt * 0.45) * 25, category: 'Excavation' },
      { item: 'PCC 1:3:6 in Foundation', unit: 'Cu.Ft.', qty: Math.ceil(totalSqFt * 0.12), rate: 450, amount: Math.ceil(totalSqFt * 0.12) * 450, category: 'Foundation' },
      { item: 'RCC 1:2:4 M20 Concrete', unit: 'Cu.Ft.', qty: Math.ceil(totalSqFt * 0.85 * floorFactor), rate: 850, amount: Math.ceil(totalSqFt * 0.85 * floorFactor) * 850, category: 'Structure' },
    ],
    materials: [
      { item: 'Cement (OPC 43/53 Grade)', unit: 'Bags', qty: cementBags, rate: getRate('cement_opc'), amount: cementBags * getRate('cement_opc'), category: 'Materials' },
      { item: 'TMT Steel (Fe 500)', unit: 'Kg', qty: steelKg, rate: getRate('tmt_steel'), amount: steelKg * getRate('tmt_steel'), category: 'Materials' },
      { item: 'River Sand (Screened)', unit: 'Cu.Ft.', qty: sandCuFt, rate: getRate('river_sand'), amount: sandCuFt * getRate('river_sand'), category: 'Materials' },
      { item: 'Stone Aggregate (20mm)', unit: 'Cu.Ft.', qty: aggregateCuFt, rate: getRate('stone_aggregate'), amount: aggregateCuFt * getRate('stone_aggregate'), category: 'Materials' },
      { item: 'Bricks (First Class)', unit: 'Nos', qty: bricksNos, rate: getRate('bricks_first') / 1000, amount: bricksNos * (getRate('bricks_first') / 1000), category: 'Materials' },
      { item: 'Binding Wire', unit: 'Kg', qty: bindingWireKg, rate: getRate('binding_wire'), amount: bindingWireKg * getRate('binding_wire'), category: 'Materials' },
      { item: 'Interior Paint (Emulsion)', unit: 'Liters', qty: paintLiters, rate: getRate('paint_interior'), amount: paintLiters * getRate('paint_interior'), category: 'Materials' },
    ],
    finishing: [
      { item: 'Plastering (12mm-15mm)', unit: 'Sq.Ft.', qty: Math.ceil(totalSqFt * 3.5), rate: 45, amount: Math.ceil(totalSqFt * 3.5) * 45, category: 'Finishing' },
      { item: 'Painting (Double Coat)', unit: 'Sq.Ft.', qty: Math.ceil(totalSqFt * 3.2), rate: 25, amount: Math.ceil(totalSqFt * 3.2) * 25, category: 'Finishing' },
      { item: 'Flooring (Tiles/Marble)', unit: 'Sq.Ft.', qty: tilesAreaSqFt, rate: getRate('tiles_600x600'), amount: tilesAreaSqFt * getRate('tiles_600x600'), category: 'Finishing' },
    ],
    labour: [
      { item: 'Civil Labour (RCC & Brick)', unit: 'LS', qty: 1, rate: totalSqFt * 450, amount: totalSqFt * 450, category: 'Labour' },
      { item: 'Finishing Labour (Paint/Tile)', unit: 'LS', qty: 1, rate: totalSqFt * 250, amount: totalSqFt * 250, category: 'Labour' },
      { item: 'MEP Installation Labour', unit: 'LS', qty: 1, rate: totalSqFt * 150, amount: totalSqFt * 150, category: 'Labour' },
    ],
  };
}

/**
 * Timeline generator - creates Gantt-like phases
 */
export function estimateTimeline(totalSqFt, floors) {
  const scale = totalSqFt / 1000;

  const phases = [
    { name: 'Site Prep & Foundation', duration: Math.max(2, Math.ceil(3 * scale)), color: '#6366f1', startWeek: 0, description: 'Excavation, PCC, Footing RCC' },
    { name: 'Plinth Beam & Slab', duration: Math.max(1, Math.ceil(2 * scale)), color: '#8b5cf6', startWeek: null, description: 'Plinth RCC, Backfilling' },
    { name: `Superstructure (RCC)`, duration: Math.max(4, Math.ceil(6 * scale * floors * 0.7)), color: '#f97316', startWeek: null, description: 'Columns, Beams, Slabs' },
    { name: 'Brickwork', duration: Math.max(3, Math.ceil(4 * scale)), color: '#ef4444', startWeek: null, description: 'Walls and partitions' },
    { name: 'Plastering & Electrical', duration: Math.max(2, Math.ceil(3 * scale)), color: '#f59e0b', startWeek: null, description: 'Internal finishing, conduits' },
    { name: 'Flooring & Plumbing', duration: Math.max(2, Math.ceil(3 * scale)), color: '#10b981', startWeek: null, description: 'Tiling, Sanitary fixtures' },
    { name: 'Painting & Finishing', duration: Math.max(2, Math.ceil(2 * scale)), color: '#ec4899', startWeek: null, description: 'Final coat, touchups' },
    { name: 'Handover', duration: 1, color: '#22c55e', startWeek: null, description: 'Final inspection' },
  ];

  let currentWeek = 0;
  phases.forEach(phase => {
    phase.startWeek = currentWeek;
    currentWeek += phase.duration;
  });

  const totalWeeks = currentWeek;
  const totalMonths = Math.ceil(totalWeeks / 4.33);

  return { phases, totalWeeks, totalMonths };
}

export function formatNPR(amount) {
  if (amount >= 10000000) return `NPR ${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `NPR ${(amount / 100000).toFixed(2)} Lakh`;
  return `NPR ${Math.round(amount).toLocaleString('en-NP')}`;
}
