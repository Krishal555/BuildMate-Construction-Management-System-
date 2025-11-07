import User from "../models/User.js";
import jwt from "jsonwebtoken";

const generateToken = (user) => jwt.sign(
  { userId: user._id, role: user.role },
  process.env.JWT_SECRET || "your-secret-key",
  { expiresIn: "7d" }
);

export const register = async (req, res) => {
  try {
    const { name, email, password, role, company } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: "User exists" });

    const user = await User.create({ name, email, passwordHash: password, role, company });
    const token = generateToken(user);
    res.status(201).json({ token, user });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(400).json({ message: "Invalid credentials" });
    }
    const token = generateToken(user);
    res.json({ token, user });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const getProfile = async (req, res) => { res.json(req.user); };
