import mongoose from "mongoose";
import dotenv from "dotenv";
import Contractor from "./src/models/Contractor.js";
import Rate from "./src/models/Rate.js";

dotenv.config();

const baseRates = [
  { key: 'cement_opc', name: 'OPC Cement', unit: 'Bags (50kg)', rate: 780, category: 'material' },
  { key: 'cement_ppc', name: 'PPC Cement', unit: 'Bags (50kg)', rate: 660, category: 'material' },
  { key: 'steel_tmt', name: 'TMT Steel Rebar', unit: 'Kg', rate: 115, category: 'material' },
  { key: 'brick_first', name: 'First Class Brick', unit: 'Nos', rate: 18, category: 'material' },
  { key: 'sand_river', name: 'River Sand', unit: 'Cu.Ft.', rate: 90, category: 'material' },
  { key: 'aggregate_20mm', name: 'Stone Aggregate (20mm)', unit: 'Cu.Ft.', rate: 100, category: 'material' },
  { key: 'wood_sal', name: 'Sal Wood (Chaukhat)', unit: 'Cu.Ft.', rate: 5500, category: 'material' },
  { key: 'wood_pine', name: 'Pine Wood', unit: 'Cu.Ft.', rate: 1800, category: 'material' },
  { key: 'paint_interior', name: 'Interior Emulsion Paint', unit: 'Liter', rate: 350, category: 'material' },
  { key: 'paint_exterior', name: 'Weather-coat Paint', unit: 'Liter', rate: 450, category: 'material' },
  { key: 'labour_skilled', name: 'Skilled Labour (Mason/Carpenter)', unit: 'Day', rate: 1500, category: 'labour' },
  { key: 'labour_unskilled', name: 'Unskilled Labour (Helper)', unit: 'Day', rate: 1000, category: 'labour' },
  { key: 'labour_plumber', name: 'Plumber/Electrician', unit: 'Day', rate: 1600, category: 'labour' },
  { key: 'labour_painter', name: 'Painter', unit: 'Day', rate: 1400, category: 'labour' },
  { key: 'labour_engineer', name: 'Site Engineer', unit: 'Month', rate: 45000, category: 'labour' }
];

const contractors = [
  { name: 'Himalayan Construction Co.', type: 'General Contractor', location: 'Kathmandu, Bagmati', rating: 4.9, reviews: 143, projectsCompleted: 87, experienceYears: 18, specialties: ['RCC Buildings', 'Commercial', 'Earthquake-Resistant'], verified: true, featured: true, avatar: 'HC', color: '#f97316', phone: '+977-9801-234567', email: 'info@himalayanconstruction.com.np', priceRange: 'NPR 2,500–3,500/sqft', bio: "One of Nepal's leading construction firms.", certifications: ['ISO 9001:2015', 'NBC Certified'], onTimePercent: 94, budgetPercent: 97 },
  { name: 'Pokhara Build Masters', type: 'Civil Contractor', location: 'Pokhara, Gandaki', rating: 4.7, reviews: 89, projectsCompleted: 54, experienceYears: 12, specialties: ['Residential', 'Stone Masonry'], verified: true, featured: false, avatar: 'PB', color: '#06b6d4', phone: '+977-9856-789012', email: 'contact@pokharabuild.com.np', priceRange: 'NPR 2,200–3,200/sqft', bio: 'Expert in traditional and modern construction.', certifications: ['CTEVT Certified'], onTimePercent: 91, budgetPercent: 95 }
];

const seedDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/buildmate";
    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB.");
    
    await Rate.deleteMany({});
    await Rate.insertMany(baseRates.map(r => ({ ...r, lastUpdated: new Date().toISOString().split('T')[0] })));
    console.log("Seeded Rates.");
    
    await Contractor.deleteMany({});
    await Contractor.insertMany(contractors);
    console.log("Seeded Contractors.");
    
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

seedDB();
