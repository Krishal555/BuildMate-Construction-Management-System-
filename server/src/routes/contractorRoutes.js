import express from "express";
import { getContractors, createContractor } from "../controller/contractorController.js";

const router = express.Router();

router.get("/", getContractors);
router.post("/", createContractor); 

export default router;
