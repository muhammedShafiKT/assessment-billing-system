import express from "express";
import {
  createInvoice,
  getInvoice,
  listInvoices,
  markInvoicePaid,
  updateInvoice,
} from "../controllers/invoice.controller.js";
import verifytoken from "../utils/verifytoken.js";

const router = express.Router();

router.use(verifytoken);
router.get("/", listInvoices);
router.get("/:id", getInvoice);
router.post("/", createInvoice);
router.put("/:id", updateInvoice);
router.patch("/:id/pay", markInvoicePaid);

export default router;
