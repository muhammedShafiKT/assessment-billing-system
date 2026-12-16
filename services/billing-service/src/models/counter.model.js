import mongoose from "mongoose";

const counterSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    unique: true,
  },
  seq: {
    type: Number,
    default: 0,
  },
});

const Counter = mongoose.model("Counter", counterSchema);

/**
 * Atomically generate the next sequential invoice number (e.g. INV-001) for a user.
 */
export async function getNextInvoiceNumber(userId) {
  const counter = await Counter.findOneAndUpdate(
    { userId },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `INV-${String(counter.seq).padStart(3, "0")}`;
}

export default Counter;
