import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

// Setup dotenv to read from server/.env
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, 'server', '.env') });

async function updateAdmins() {
  try {
    console.log("Connecting to", process.env.MONGO_URI);
    await mongoose.connect(process.env.MONGO_URI);
    const db = mongoose.connection.db;
    const collection = db.collection('users');
    
    // Update users with role 'admin' to 'super_admin'
    const result = await collection.updateMany(
      { role: 'admin' }, 
      { $set: { role: 'super_admin' } }
    );
    console.log(`Successfully updated ${result.modifiedCount} user(s) from 'admin' to 'super_admin'`);
    
    process.exit(0);
  } catch (err) {
    console.error("Error:", err);
    process.exit(1);
  }
}

updateAdmins();
