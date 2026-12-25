/**
 * NutriPlan - App configuration
 */

export const API_BASE_URL = "https://nutriplan-api.vercel.app/api";

/**
 * USDA API key used by the nutrition endpoint (x-api-key header).
 * "DEMO_KEY" works but is rate limited - get your own free key from
 * https://fdc.nal.usda.gov/api-key-signup.html and put it here.
 */
export const USDA_API_KEY = "DEMO_KEY";

export const STORAGE_KEYS = {
  DAILY_LOG: "nutriplan_daily_log",
};

// Daily targets used by the Food Log progress bars
export const DAILY_GOALS = {
  calories: 2000,
  protein: 50,
  carbs: 250,
  fat: 65,
};

// Reference daily values used by the Nutrition Facts bars in meal details
export const DAILY_VALUES = {
  protein: 50,
  carbs: 300,
  fat: 65,
  fiber: 25,
  sugar: 50,
  saturatedFat: 20,
};

export const DEFAULT_SEARCH = "chicken";
export const MEALS_LIMIT = 25;
