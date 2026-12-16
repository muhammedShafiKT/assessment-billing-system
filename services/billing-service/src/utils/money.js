import { createError } from "./appError.js";

const DECIMAL_2_REGEX = /^\d+(\.\d{1,2})?$/;

/**
 * Parse a non-negative monetary amount (string or number) into integer cents
 * using string splitting to avoid IEEE-754 floating-point precision loss.
 */
export function parseMoneyToCents(value, fieldName = "unitPrice") {
  if (value === null || value === undefined || value === "") {
    throw createError(`${fieldName} is required`, 400);
  }

  const raw = typeof value === "number" ? value.toString() : String(value).trim();
  if (!DECIMAL_2_REGEX.test(raw)) {
    throw createError(
      `${fieldName} must be a non-negative number with at most 2 decimal places`,
      400
    );
  }

  const [wholePart, fracPart = ""] = raw.split(".");
  const cents = Number(wholePart) * 100 + Number(fracPart.padEnd(2, "0"));

  if (!Number.isSafeInteger(cents)) {
    throw createError(`${fieldName} is too large`, 400);
  }

  return cents;
}

/**
 * Parse a positive quantity (up to 2 decimal places) and compute line total in integer cents.
 */
export function parseQuantityAndCalculateLineTotal(quantityValue, unitPriceCents) {
  if (quantityValue === null || quantityValue === undefined || quantityValue === "") {
    throw createError("quantity is required", 400);
  }

  const rawQty =
    typeof quantityValue === "number"
      ? quantityValue.toString()
      : String(quantityValue).trim();

  if (!DECIMAL_2_REGEX.test(rawQty)) {
    throw createError(
      "quantity must be a positive number with at most 2 decimal places",
      400
    );
  }

  const [wholePart, fracPart = ""] = rawQty.split(".");
  const qtyScaled = Number(wholePart) * 100 + Number(fracPart.padEnd(2, "0"));

  if (qtyScaled <= 0 || !Number.isSafeInteger(qtyScaled)) {
    throw createError("quantity must be greater than 0", 400);
  }

  const lineTotalCents = Math.round((qtyScaled * unitPriceCents) / 100);
  if (!Number.isSafeInteger(lineTotalCents)) {
    throw createError("Line total exceeds safe numeric limit", 400);
  }

  return {
    quantity: Number(rawQty),
    lineTotalCents,
  };
}

/**
 * Convert integer cents back to a clean 2-decimal number for API responses.
 */
export function centsToAmount(cents) {
  return Number((cents / 100).toFixed(2));
}
