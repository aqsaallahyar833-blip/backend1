/**
 * Accurate Age Calculation Utility
 * Automatically calculates exact chronological age (Years, Months, Days) from Date of Birth.
 * Updates dynamically each day without manual entry.
 */

export interface AnimalAgeBreakdown {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  formatted: string; // e.g. "4 Years 3 Months 16 Days"
  compact: string;   // e.g. "4y 3m 16d"
  shortText: string; // e.g. "4y 3m"
  category: "Calf" | "Heifer" | "Adult" | "Senior";
}

/**
 * Calculates exact age in Years, Months, and Days from DOB to today (or reference date)
 */
export function calculateExactAge(
  dobInput?: string | Date | null,
  referenceDateInput?: string | Date | null
): AnimalAgeBreakdown {
  if (!dobInput) {
    return {
      years: 0,
      months: 0,
      days: 0,
      totalDays: 0,
      formatted: "—",
      compact: "—",
      shortText: "—",
      category: "Adult",
    };
  }

  const birthDate = typeof dobInput === "string" ? new Date(dobInput) : new Date(dobInput.getTime());
  const refDate = referenceDateInput
    ? (typeof referenceDateInput === "string" ? new Date(referenceDateInput) : new Date(referenceDateInput.getTime()))
    : new Date();

  // If invalid date
  if (isNaN(birthDate.getTime()) || isNaN(refDate.getTime())) {
    return {
      years: 0,
      months: 0,
      days: 0,
      totalDays: 0,
      formatted: "—",
      compact: "—",
      shortText: "—",
      category: "Adult",
    };
  }

  // Ensure refDate >= birthDate
  if (refDate < birthDate) {
    return {
      years: 0,
      months: 0,
      days: 0,
      totalDays: 0,
      formatted: "0 Years 0 Months 0 Days",
      compact: "0d",
      shortText: "0d",
      category: "Calf",
    };
  }

  let years = refDate.getFullYear() - birthDate.getFullYear();
  let months = refDate.getMonth() - birthDate.getMonth();
  let days = refDate.getDate() - birthDate.getDate();

  if (days < 0) {
    // Borrow days from previous month
    months -= 1;
    const prevMonthDate = new Date(refDate.getFullYear(), refDate.getMonth(), 0);
    days += prevMonthDate.getDate();
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years < 0) {
    years = 0;
    months = 0;
    days = 0;
  }

  const diffMs = refDate.getTime() - birthDate.getTime();
  const totalDays = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));

  // Format as requested: "X Years Y Months Z Days" (e.g. "4 Years 3 Months 16 Days")
  const yearUnit = years === 1 ? "Year" : "Years";
  const monthUnit = months === 1 ? "Month" : "Months";
  const dayUnit = days === 1 ? "Day" : "Days";

  const formatted = `${years} ${yearUnit} ${months} ${monthUnit} ${days} ${dayUnit}`;
  const compact = `${years}y ${months}m ${days}d`;

  let shortText = `${years}y ${months}m`;
  if (years === 0) {
    shortText = months > 0 ? `${months}m ${days}d` : `${days}d`;
  }

  // Age category calculation
  let category: "Calf" | "Heifer" | "Adult" | "Senior" = "Adult";
  if (totalDays <= 180) {
    category = "Calf";
  } else if (totalDays <= 450) {
    category = "Heifer";
  } else if (years >= 9) {
    category = "Senior";
  }

  return {
    years,
    months,
    days,
    totalDays,
    formatted,
    compact,
    shortText,
    category,
  };
}

/**
 * Returns formatted age string from DOB string (e.g., "4 Years 3 Months 16 Days")
 */
export function formatAnimalAge(dob?: string | null, fallbackAge?: string): string {
  if (!dob) {
    if (fallbackAge) return fallbackAge;
    return "—";
  }
  const breakdown = calculateExactAge(dob);
  return breakdown.formatted;
}

/**
 * Returns compact age string (e.g. "4y 3m 16d")
 */
export function formatCompactAge(dob?: string | null, fallbackAge?: string): string {
  if (!dob) return fallbackAge || "—";
  return calculateExactAge(dob).compact;
}
