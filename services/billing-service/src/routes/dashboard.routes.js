import express from "express";
import { getDashboardSummary } from "../controllers/dashboard.controller.js";
import verifytoken from "../utils/verifytoken.js";

const router = express.Router();

router.use(verifytoken);
router.get("/", getDashboardSummary);

export default router;
