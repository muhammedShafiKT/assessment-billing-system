import mongoose from "mongoose";
import Invoice from "../models/invoice.model.js";
import { centsToAmount } from "../utils/money.js";
import { formatInvoice } from "./invoice.service.js";

const dashboardService = {
  getSummary: async (userId) => {
    const ownerObjectId = new mongoose.Types.ObjectId(userId);

    const [groupedStats, recentInvoices] = await Promise.all([
      Invoice.aggregate([
        { $match: { userId: ownerObjectId } },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            amountCents: { $sum: "$totalAmountCents" },
          },
        },
      ]),
      Invoice.find({ userId: ownerObjectId })
        .populate("customerId", "name email phone")
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    let paidCount = 0;
    let unpaidCount = 0;
    let paidAmountCents = 0;
    let unpaidAmountCents = 0;

    for (const row of groupedStats) {
      if (row._id === "Paid") {
        paidCount = row.count;
        paidAmountCents = row.amountCents;
      } else if (row._id === "Unpaid") {
        unpaidCount = row.count;
        unpaidAmountCents = row.amountCents;
      }
    }

    const invoiceCount = paidCount + unpaidCount;
    const totalBilledCents = paidAmountCents + unpaidAmountCents;

    return {
      summary: {
        invoiceCount,
        paidCount,
        unpaidCount,
        totalBilledCents,
        totalBilled: centsToAmount(totalBilledCents),
        paidAmountCents,
        paidAmount: centsToAmount(paidAmountCents),
        unpaidAmountCents,
        unpaidAmount: centsToAmount(unpaidAmountCents),
      },
      recentInvoices: recentInvoices.map(formatInvoice),
    };
  },
};

export default dashboardService;
