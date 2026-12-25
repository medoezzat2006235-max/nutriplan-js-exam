/**
 * NutriPlan - State management
 * AppState keeps what the UI is showing, FoodLog keeps the daily log in LocalStorage.
 */

import { STORAGE_KEYS, DAILY_GOALS } from "../config.js";

export class AppState {
  constructor() {
    this.currentPage = "home";
    this.categories = [];
    this.areas = [];
    this.meals = [];
    this.selectedCategory = "";
    this.selectedArea = "";
    this.searchQuery = "";
    this.viewMode = "grid";

    this.selectedMeal = null;
    this.selectedMealNutrition = null;

    this.products = [];
    this.selectedGrade = "";
    this.productsLabel = "";
  }

  findMeal(id) {
    return this.meals.find((meal) => String(meal.id) === String(id)) || null;
  }

  findProduct(barcode) {
    return (
      this.products.find((product) => String(product.barcode) === String(barcode)) || null
    );
  }

  get filteredProducts() {
    if (!this.selectedGrade) return this.products;
    return this.products.filter(
      (product) => (product.nutritionGrade || "").toLowerCase() === this.selectedGrade
    );
  }
}

export class FoodLog {
  #storageKey;
  #log;

  constructor(storageKey = STORAGE_KEYS.DAILY_LOG) {
    this.#storageKey = storageKey;
    this.#log = this.#load();
  }

  #load() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.#storageKey));
      return saved && typeof saved === "object" ? saved : {};
    } catch {
      return {};
    }
  }

  #save() {
    localStorage.setItem(this.#storageKey, JSON.stringify(this.#log));
  }

  // Local date (not UTC) as YYYY-MM-DD
  static dateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  static #emptyDay() {
    return { totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0, meals: [] };
  }

  #recalculate(day) {
    const sum = (key) =>
      Math.round(day.meals.reduce((total, item) => total + (Number(item.nutrition?.[key]) || 0), 0));
    day.totalCalories = sum("calories");
    day.totalProtein = sum("protein");
    day.totalCarbs = sum("carbs");
    day.totalFat = sum("fat");
  }

  getDay(key = FoodLog.dateKey()) {
    return this.#log[key] || FoodLog.#emptyDay();
  }

  get today() {
    return this.getDay();
  }

  addItem(item) {
    const key = FoodLog.dateKey();
    const day = this.#log[key] || FoodLog.#emptyDay();
    day.meals.push({ ...item, loggedAt: new Date().toISOString() });
    this.#recalculate(day);
    this.#log[key] = day;
    this.#save();
  }

  removeItem(index) {
    const key = FoodLog.dateKey();
    const day = this.#log[key];
    if (!day || !day.meals[index]) return;
    day.meals.splice(index, 1);
    this.#recalculate(day);
    if (day.meals.length === 0) delete this.#log[key];
    this.#save();
  }

  clearToday() {
    delete this.#log[FoodLog.dateKey()];
    this.#save();
  }

  // Last 7 days, oldest first, today last
  getWeek() {
    const days = [];
    for (let offset = 6; offset >= 0; offset--) {
      const date = new Date();
      date.setDate(date.getDate() - offset);
      const day = this.getDay(FoodLog.dateKey(date));
      days.push({
        date,
        isToday: offset === 0,
        calories: day.totalCalories,
        items: day.meals.length,
      });
    }
    return days;
  }

  getWeekStats() {
    const week = this.getWeek();
    const totalCalories = week.reduce((total, day) => total + day.calories, 0);
    return {
      average: Math.round(totalCalories / week.length),
      totalItems: week.reduce((total, day) => total + day.items, 0),
      daysOnGoal: week.filter((day) => day.calories > 0).length,
      days: week.length,
    };
  }

  getTodayProgress() {
    const day = this.today;
    return [
      { label: "Calories", value: day.totalCalories, goal: DAILY_GOALS.calories, unit: "kcal" },
      { label: "Protein", value: day.totalProtein, goal: DAILY_GOALS.protein, unit: "g" },
      { label: "Carbs", value: day.totalCarbs, goal: DAILY_GOALS.carbs, unit: "g" },
      { label: "Fat", value: day.totalFat, goal: DAILY_GOALS.fat, unit: "g" },
    ];
  }
}
