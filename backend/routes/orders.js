import { Router } from "express";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { protect, adminOnly } from "../middleware/auth.js";

const router = Router();

router.post("/", protect, async (req, res) => {
  const { items, shippingAddress } = req.body;
  if (!Array.isArray(items) || !items.length || !shippingAddress?.trim()) return res.status(400).json({ message: "Cart items and shipping address are required" });

  const session = await Order.startSession();
  try {
    let created;
    await session.withTransaction(async () => {
      const orderItems = [];
      let total = 0;
      for (const item of items) {
        const quantity = Math.floor(Number(item.quantity));
        if (!item.productId || quantity < 1) throw new Error("Invalid cart item");
        const product = await Product.findById(item.productId).session(session);
        if (!product) throw new Error("A product in your cart no longer exists");
        if (product.stock < quantity) throw new Error(`${product.name} does not have enough stock`);
        product.stock -= quantity;
        await product.save({ session });
        orderItems.push({ product: product._id, name: product.name, price: product.price, quantity, image: product.image });
        total += product.price * quantity;
      }
      [created] = await Order.create([{ user: req.user._id, items: orderItems, total, shippingAddress: shippingAddress.trim() }], { session });
    });
    res.status(201).json(await Order.findById(created._id).populate("user", "name email"));
  } catch (error) {
    res.status(400).json({ message: error.message });
  } finally {
    await session.endSession();
  }
});

router.get("/mine", protect, async (req, res) => {
  res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }));
});

router.get("/", protect, adminOnly, async (req, res) => {
  res.json(await Order.find().populate("user", "name email").sort({ createdAt: -1 }));
});

router.patch("/:id/status", protect, adminOnly, async (req, res) => {
  const allowed = ["Placed", "Processing", "Shipped", "Delivered", "Cancelled"];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ message: "Invalid order status" });
  const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true }).populate("user", "name email");
  if (!order) return res.status(404).json({ message: "Order not found" });
  res.json(order);
});

export default router;