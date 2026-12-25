/**
 * NutriPlan - API module
 * One class that talks to the NutriPlan API (meals, nutrition, products).
 */

import { API_BASE_URL, USDA_API_KEY, MEALS_LIMIT } from "../config.js";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export class NutriPlanApi {
  #baseUrl;
  #apiKey;
  #nutritionCache = new Map();

  constructor(baseUrl = API_BASE_URL, apiKey = USDA_API_KEY) {
    this.#baseUrl = baseUrl;
    this.#apiKey = apiKey;
  }

  async #request(path, options = {}) {
    let response;
    try {
      response = await fetch(`${this.#baseUrl}${path}`, options);
    } catch {
      throw new ApiError("Network error. Please check your connection.", 0);
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const message =
        typeof data.error === "string"
          ? data.error
          : data.error?.message || data.message || `Request failed (${response.status})`;
      throw new ApiError(message, response.status);
    }
    return data;
  }

  /* ---------------- Meals ---------------- */

  async getCategories() {
    const data = await this.#request("/meals/categories");
    return data.results || [];
  }

  async getAreas() {
    const data = await this.#request("/meals/areas");
    return (data.results || []).map((area) => area.name);
  }

  async searchMeals(query, limit = MEALS_LIMIT) {
    const params = new URLSearchParams({ q: query, page: 1, limit });
    const data = await this.#request(`/meals/search?${params}`);
    return data.results || [];
  }

  async filterMeals({ category, area } = {}, limit = MEALS_LIMIT) {
    const params = new URLSearchParams({ limit });
    if (category) params.set("category", category);
    if (area) params.set("area", area);
    const data = await this.#request(`/meals/filter?${params}`);
    return data.results || [];
  }

  async getMealById(id) {
    const data = await this.#request(`/meals/${encodeURIComponent(id)}`);
    return data.result;
  }

  /* ---------------- Nutrition ---------------- */

  async analyzeRecipe(recipeName, ingredients) {
    const cacheKey = `${recipeName}|${ingredients.join("|")}`;
    if (this.#nutritionCache.has(cacheKey)) {
      return this.#nutritionCache.get(cacheKey);
    }

    const data = await this.#request("/nutrition/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.#apiKey,
      },
      body: JSON.stringify({ recipeName, ingredients }),
    });

    if (!data.success || !data.data) {
      throw new ApiError("Could not analyze this recipe.", 422);
    }
    this.#nutritionCache.set(cacheKey, data.data);
    return data.data;
  }

  /* ---------------- Products ---------------- */

  async searchProducts(query) {
    const params = new URLSearchParams({ q: query });
    const data = await this.#request(`/products/search?${params}`);
    return data.results || [];
  }

  async getProductsByCategory(category) {
    const data = await this.#request(
      `/products/category/${encodeURIComponent(category)}`
    );
    return data.results || [];
  }

  async getProductByBarcode(barcode) {
    const data = await this.#request(
      `/products/barcode/${encodeURIComponent(barcode)}`
    );
    return data.result;
  }
}
