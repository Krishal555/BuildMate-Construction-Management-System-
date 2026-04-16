// Nepal Construction Engineering Calculation Service
// Based on real civil engineering BOQ standards and Nepal market rates

export const NEPAL_REGIONS = [
  { id: 'kathmandu_valley', name: 'Kathmandu Valley', multiplier: 1.0, label: 'Kathmandu, Lalitpur, Bhaktapur' },
  { id: 'pokhara', name: 'Pokhara & Gandaki', multiplier: 0.92, label: 'Kaski, Syangja, Tanahun' },
  { id: 'terai_east', name: 'Eastern Terai', multiplier: 0.85, label: 'Jhapa, Morang, Sunsari, Siraha' },
  { id: 'terai_central', name: 'Central Terai', multiplier: 0.87, label: 'Chitwan, Nawalpur, Sarlahi' },
  { id: 'terai_west', name: 'Western Terai', multiplier: 0.83, label: 'Rupandehi, Kapilvastu, Dang' },
  { id: 'hilly_east', name: 'Eastern Hills', multiplier: 0.95, label: 'Dhankuta, Terhathum, Taplejung' },
  { id: 'hilly_central', name: 'Central Hills', multiplier: 0.90, label: 'Nuwakot, Dhading, Makwanpur' },
  { id: 'hilly_west', name: 'Western Hills', multiplier: 0.88, label: 'Parbat, Baglung, Myagdi' },
  { id: 'mountain', name: 'Mountain / Remote', multiplier: 1.35, label: 'Mustang, Manang, Humla, Dolpa' },
];

export const MATERIAL_QUALITY = [
  { id: 'economy', name: 'Economy', description: 'Local brick, PPC cement, basic fittings', multiplier: 0.80 },
  { id: 'standard', name: 'Standard', description: 'First-class brick, OPC cement, standard fittings', multiplier: 1.00 },
  { id: 'premium', name: 'Premium', description: 'AAC block, OPC 53-grade, branded fittings', multiplier: 1.25 },
  { id: 'luxury', name: 'Luxury', description: 'Imported materials, premium tiles, smart home systems', multiplier: 1.60 },
];

export const BUILDING_USE = [
  { id: 'residential', name: 'Residential House', ratePerSqFt: 2800 },
  { id: 'commercial', name: 'Commercial Building', ratePerSqFt: 3400 },
  { id: 'apartment', name: 'Apartment Complex', ratePerSqFt: 3100 },
  { id: 'industrial', name: 'Industrial / Factory', ratePerSqFt: 2200 },
];

// Nepal base rates (NPR) 2024-2025
export const BASE_RATES = {
  // Material rates (per unit)
  cement_opc: { name: 'OPC Cement', unit: 'Bag (50kg)', rate: 780, category: 'material' },
  cement_ppc: { name: 'PPC Cement', unit: 'Bag (50kg)', rate: 660, category: 'material' },
  river_sand: { name: 'River Sand', unit: 'Cu.Ft.', rate: 90, category: 'material' },
  stone_aggregate: { name: 'Stone Aggregate', unit: 'Cu.Ft.', rate: 100, category: 'material' },
  tmt_steel: { name: 'TMT Steel Rebar', unit: 'Kg', rate: 115, category: 'material' },
  bricks_first: { name: 'First Class Brick', unit: '1000 pcs', rate: 18000, category: 'material' },
  bricks_second: { name: 'Second Class Brick', unit: '1000 pcs', rate: 15000, category: 'material' },
  aac_block: { name: 'AAC Block', unit: 'Cu.Ft.', rate: 250, category: 'material' },
  binding_wire: { name: 'Binding Wire', unit: 'Kg', rate: 145, category: 'material' },
  plywood_12mm: { name: 'Plywood 12mm', unit: 'Sq.Ft.', rate: 95, category: 'material' },
  shuttering_oil: { name: 'Shuttering Oil', unit: 'Liter', rate: 180, category: 'material' },
  sand_plaster: { name: 'Plaster Sand', unit: 'Cu.Ft.', rate: 70, category: 'material' },
  ppc_plaster: { name: 'Plaster Cement (PPC)', unit: 'Bag', rate: 660, category: 'material' },
  paint_interior: { name: 'Interior Paint (Emulsion)', unit: 'Liter', rate: 350, category: 'material' },
  paint_exterior: { name: 'Exterior Paint (Weather)', unit: 'Liter', rate: 480, category: 'material' },
  tiles_600x600: { name: 'Ceramic Tiles 600x600', unit: 'Sq.Ft.', rate: 120, category: 'material' },
  tiles_granite: { name: 'Granite Tiles', unit: 'Sq.Ft.', rate: 280, category: 'material' },
  
  // Labour rates (per day)
  mason: { name: 'Mason (Rajmistri)', unit: 'Day', rate: 1200, category: 'labour' },
  helper: { name: 'Helper (Mazdoor)', unit: 'Day', rate: 750, category: 'labour' },
  carpenter: { name: 'Carpenter', unit: 'Day', rate: 1100, category: 'labour' },
  bar_bender: { name: 'Bar Bender', unit: 'Day', rate: 1000, category: 'labour' },
  plumber: { name: 'Plumber', unit: 'Day', rate: 1300, category: 'labour' },
  electrician: { name: 'Electrician', unit: 'Day', rate: 1400, category: 'labour' },
  painter: { name: 'Painter', unit: 'Day', rate: 1000, category: 'labour' },
  supervisor: { name: 'Site Supervisor', unit: 'Day', rate: 2000, category: 'labour' },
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

  // BOQ Quantities (civil engineering standard ratios per sq ft)
  const boq = calculateBOQ(totalBuiltUpSqFt, quality.id, floors, customRates);

  // Cost breakdowns
  const structurePercent = 0.40;
  const finishingPercent = 0.25;
  const servicesPercent = 0.15;
  const labourPercent = 0.20;

  const structureCost = constructionCost * structurePercent;
  const finishingCost = constructionCost * finishingPercent;
  const servicesCost = constructionCost * servicesPercent;
  const labourCost = constructionCost * labourPercent;

  // Project overhead (engineering, design, supervision)
  const overhead = constructionCost * 0.08;
  const contingency = constructionCost * 0.05;
  const profit = constructionCost * 0.07; // contractor profit margin Nepal avg

  const subtotal = constructionCost + overhead + contingency + profit;
  const vat = subtotal * 0.13; // Nepal VAT 13%
  const grandTotal = subtotal + vat;

  // Timeline estimation (weeks)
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
    costPerSqFt: grandTotal / totalBuiltUpSqFt,
    boq,
    timeline,
  };
}

/**
 * Engineering-standard BOQ calculation
 */
export function calculateBOQ(totalSqFt, qualityId, floors, customRates = BASE_RATES) {
  // Per sq ft ratios based on Nepal civil engineering standards
  const ratios = {
    economy: {
      cement_bags: 0.42,    // bags per sq ft
      steel_kg: 3.8,         // kg per sq ft
      bricks_nos: 8.5,       // nos per sq ft
      sand_cuft: 0.85,       // cu.ft per sq ft
      aggregate_cuft: 0.65,  // cu.ft per sq ft
    },
    standard: {
      cement_bags: 0.48,
      steel_kg: 4.5,
      bricks_nos: 9.0,
      sand_cuft: 0.95,
      aggregate_cuft: 0.72,
    },
    premium: {
      cement_bags: 0.55,
      steel_kg: 5.2,
      bricks_nos: 9.5,
      sand_cuft: 1.05,
      aggregate_cuft: 0.82,
    },
    luxury: {
      cement_bags: 0.60,
      steel_kg: 6.0,
      bricks_nos: 10.0,
      sand_cuft: 1.15,
      aggregate_cuft: 0.90,
    },
  };

  const r = ratios[qualityId] || ratios.standard;
  const floorFactor = 1 + (floors - 1) * 0.05; // extra for multi-floor structure

  const cementBags = Math.ceil(totalSqFt * r.cement_bags * floorFactor);
  const steelKg = Math.ceil(totalSqFt * r.steel_kg * floorFactor);
  const bricksNos = Math.ceil(totalSqFt * r.bricks_nos);
  const sandCuFt = Math.ceil(totalSqFt * r.sand_cuft);
  const aggregateCuFt = Math.ceil(totalSqFt * r.aggregate_cuft);

  // Derived quantities
  const bindingWireKg = Math.ceil(steelKg * 0.012);
  const plasterSandCuFt = Math.ceil(totalSqFt * 0.35);
  const paintLiters = Math.ceil(totalSqFt * 0.18);
  const tilesAreaSqFt = Math.ceil(totalSqFt * 0.65);
  const carpentryAreaSqFt = Math.ceil(totalSqFt * 0.10);

  const rates = customRates || BASE_RATES;
  const getRate = (key) => rates[key]?.rate || BASE_RATES[key].rate;

  return {
    structure: [
      { item: 'OPC Cement (Grade 43/53)', unit: 'Bags', qty: cementBags, rate: getRate('cement_opc'), amount: cementBags * getRate('cement_opc'), category: 'Structural' },
      { item: 'TMT Steel Rebar (Fe-500)', unit: 'Kg', qty: steelKg, rate: getRate('tmt_steel'), amount: steelKg * getRate('tmt_steel'), category: 'Structural' },
      { item: 'River Sand (Screened)', unit: 'Cu.Ft.', qty: sandCuFt, rate: getRate('river_sand'), amount: sandCuFt * getRate('river_sand'), category: 'Structural' },
      { item: 'Stone Aggregate (20mm)', unit: 'Cu.Ft.', qty: aggregateCuFt, rate: getRate('stone_aggregate'), amount: aggregateCuFt * getRate('stone_aggregate'), category: 'Structural' },
      { item: 'Binding Wire', unit: 'Kg', qty: bindingWireKg, rate: getRate('binding_wire'), amount: bindingWireKg * getRate('binding_wire'), category: 'Structural' },
    ],
    brickwork: [
      { item: 'First Class Brick (9"x4.5"x3")', unit: 'Nos', qty: bricksNos, rate: getRate('bricks_first') / 1000, amount: bricksNos * (getRate('bricks_first') / 1000), category: 'Brickwork' },
      { item: 'Cement Mortar (1:6 mix)', unit: 'Cu.Ft.', qty: Math.ceil(bricksNos / 500), rate: 3200, amount: Math.ceil(bricksNos / 500) * 3200, category: 'Brickwork' },
    ],
    plastering: [
      { item: 'PPC Cement for Plaster', unit: 'Bags', qty: Math.ceil(totalSqFt * 0.18), rate: getRate('ppc_plaster'), amount: Math.ceil(totalSqFt * 0.18) * getRate('ppc_plaster'), category: 'Plastering' },
      { item: 'Plaster Sand', unit: 'Cu.Ft.', qty: plasterSandCuFt, rate: getRate('sand_plaster'), amount: plasterSandCuFt * getRate('sand_plaster'), category: 'Plastering' },
    ],
    finishing: [
      { item: 'Interior Emulsion Paint', unit: 'Liters', qty: paintLiters, rate: getRate('paint_interior'), amount: paintLiters * getRate('paint_interior'), category: 'Finishing' },
      { item: 'Exterior Weathercoat Paint', unit: 'Liters', qty: Math.ceil(paintLiters * 0.40), rate: getRate('paint_exterior'), amount: Math.ceil(paintLiters * 0.40) * getRate('paint_exterior'), category: 'Finishing' },
      { item: 'Floor Tiles (600x600mm)', unit: 'Sq.Ft.', qty: tilesAreaSqFt, rate: getRate('tiles_600x600'), amount: tilesAreaSqFt * getRate('tiles_600x600'), category: 'Finishing' },
    ],
    labour: [
      { item: 'Mason (Rajmistri)', unit: 'Person-Days', qty: Math.ceil(totalSqFt * 0.055), rate: getRate('mason'), amount: Math.ceil(totalSqFt * 0.055) * getRate('mason'), category: 'Labour' },
      { item: 'Helper (Mazdoor)', unit: 'Person-Days', qty: Math.ceil(totalSqFt * 0.11), rate: getRate('helper'), amount: Math.ceil(totalSqFt * 0.11) * getRate('helper'), category: 'Labour' },
      { item: 'Carpenter', unit: 'Person-Days', qty: Math.ceil(totalSqFt * 0.022), rate: getRate('carpenter'), amount: Math.ceil(totalSqFt * 0.022) * getRate('carpenter'), category: 'Labour' },
      { item: 'Bar Bender / Rod Fixer', unit: 'Person-Days', qty: Math.ceil(totalSqFt * 0.018), rate: getRate('bar_bender'), amount: Math.ceil(totalSqFt * 0.018) * getRate('bar_bender'), category: 'Labour' },
      { item: 'Plumber', unit: 'Person-Days', qty: Math.ceil(totalSqFt * 0.008), rate: getRate('plumber'), amount: Math.ceil(totalSqFt * 0.008) * getRate('plumber'), category: 'Labour' },
      { item: 'Electrician', unit: 'Person-Days', qty: Math.ceil(totalSqFt * 0.010), rate: getRate('electrician'), amount: Math.ceil(totalSqFt * 0.010) * getRate('electrician'), category: 'Labour' },
    ],
  };
}

/**
 * Timeline generator - creates Gantt-like phases
 */
export function estimateTimeline(totalSqFt, floors) {
  const scale = totalSqFt / 1000; // normalize to 1000 sq ft base

  const phases = [
    { name: 'Site Preparation & PCC', duration: Math.max(1, Math.ceil(1 * scale)), color: '#6366f1', startWeek: 0, description: 'Excavation, grading, PCC foundation bed' },
    { name: 'Foundation & Footings', duration: Math.max(2, Math.ceil(2.5 * scale)), color: '#8b5cf6', startWeek: null, description: 'RCC isolated footings, tie beam, DPC' },
    { name: 'Plinth Beam & Filling', duration: Math.max(1, Math.ceil(1.5 * scale)), color: '#7c3aed', startWeek: null, description: 'Plinth beam, anti-termite treatment, filling' },
    { name: `Superstructure (${floors} Floors)`, duration: Math.max(4, Math.ceil(5 * scale * floors * 0.6)), color: '#f97316', startWeek: null, description: 'Column, beam, slab RCC for all floors' },
    { name: 'Brickwork & Masonry', duration: Math.max(3, Math.ceil(3.5 * scale)), color: '#ef4444', startWeek: null, description: 'External & internal brick walls' },
    { name: 'Plastering', duration: Math.max(2, Math.ceil(2.5 * scale)), color: '#f59e0b', startWeek: null, description: 'Internal & external plaster, finishing' },
    { name: 'Plumbing & MEP', duration: Math.max(2, Math.ceil(2 * scale)), color: '#06b6d4', startWeek: null, description: 'Water supply, drainage, electrical conduits' },
    { name: 'Flooring & Tiling', duration: Math.max(2, Math.ceil(2 * scale)), color: '#10b981', startWeek: null, description: 'Floor tile, wall tile, skirting' },
    { name: 'Carpentry & Woodwork', duration: Math.max(2, Math.ceil(2 * scale)), color: '#84cc16', startWeek: null, description: 'Doors, windows, frames, staircase railing' },
    { name: 'Painting & Finishing', duration: Math.max(1, Math.ceil(2 * scale)), color: '#ec4899', startWeek: null, description: 'Interior/exterior paint, putty, polish' },
    { name: 'Final MEP & Testing', duration: Math.max(1, Math.ceil(1 * scale)), color: '#3b82f6', startWeek: null, description: 'Electrical board, plumbing fixtures, testing' },
    { name: 'Cleanup & Handover', duration: 1, color: '#22c55e', startWeek: null, description: 'Site cleanup, punch list, handover' },
  ];

  // Assign start weeks sequentially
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
