import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "./config/db.js";
import User from "./models/User.js";
import Product from "./models/Product.js";

dotenv.config();
const run = async () => {
  await connectDB();
  const email = "admin@estocks.local";
  let admin = await User.findOne({ email });
  if (!admin) admin = await User.create({ name: "Store Admin", email, password: await bcrypt.hash("Admin123!", 12), role: "admin" });
  const count = await Product.countDocuments();
  if (!count) await Product.insertMany([
    { name: "Leaf Ceramic Planter", description: "Minimal ceramic planter for your desk or home.", category: "Home", price: 499, stock: 20, image: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=700" },
    { name: "Everyday Backpack", description: "A lightweight everyday carry backpack.", category: "Accessories", price: 1299, stock: 15, image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=700" },
    { name: "Classic Water Bottle", description: "Reusable bottle for daily hydration.", category: "Lifestyle", price: 349, stock: 30, image: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=700" },
    { name: "Wireless Headphones", description: "Comfortable headphones for work and travel.", category: "Electronics", price: 2499, stock: 10, image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700" }
  ]);
  console.log("Seed complete. Admin login: admin@estocks.local / Admin123!");
  await mongoose.disconnect();
};
run().catch(async (error) => { console.error(error); await mongoose.disconnect(); process.exit(1); });