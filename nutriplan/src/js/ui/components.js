/**
 * NutriPlan - UI components
 * Pure functions that take data and return HTML strings.
 */

import { DAILY_VALUES } from "../config.js";

/* ============ Helpers ============ */

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function round(value, digits = 0) {
  const number = Number(value) || 0;
  const factor = 10 ** digits;
  return Math.round(number * factor) / factor;
}

/* ============ Shared states ============ */

export function loadingSpinner() {
  return `
    <div class="col-span-full flex items-center justify-center py-12">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
    </div>`;
}

export function emptyState(title = "No recipes found", subtitle = "Try searching for something else", icon = "fa-search") {
  return `
    <div class="col-span-full flex flex-col items-center justify-center py-12 text-center">
      <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
        <i class="fa-solid ${icon} text-gray-400 text-2xl"></i>
      </div>
      <p class="text-gray-500 text-lg">${escapeHtml(title)}</p>
      <p class="text-gray-400 text-sm mt-2">${escapeHtml(subtitle)}</p>
    </div>`;
}

export function errorState(message = "Something went wrong", subtitle = "Please try again in a moment") {
  return emptyState(message, subtitle, "fa-triangle-exclamation");
}

/* ============ Home page ============ */

const CATEGORY_STYLES = {
  Beef: { card: "from-red-50 to-rose-50 border-red-200 hover:border-red-400", icon: "from-red-400 to-rose-500", fa: "fa-drumstick-bite" },
  Chicken: { card: "from-amber-50 to-orange-50 border-amber-200 hover:border-amber-400", icon: "from-amber-400 to-orange-500", fa: "fa-drumstick-bite" },
  Dessert: { card: "from-pink-50 to-rose-50 border-pink-200 hover:border-pink-400", icon: "from-pink-400 to-rose-500", fa: "fa-cake-candles" },
  Lamb: { card: "from-orange-50 to-amber-50 border-orange-200 hover:border-orange-400", icon: "from-orange-400 to-amber-500", fa: "fa-drumstick-bite" },
  Miscellaneous: { card: "from-slate-50 to-gray-50 border-slate-200 hover:border-slate-400", icon: "from-slate-400 to-gray-500", fa: "fa-bowl-rice" },
  Pasta: { card: "from-yellow-50 to-amber-50 border-yellow-200 hover:border-yellow-400", icon: "from-yellow-400 to-amber-500", fa: "fa-bowl-food" },
  Pork: { card: "from-rose-50 to-red-50 border-rose-200 hover:border-rose-400", icon: "from-rose-400 to-red-500", fa: "fa-bacon" },
  Seafood: { card: "from-cyan-50 to-blue-50 border-cyan-200 hover:border-cyan-400", icon: "from-cyan-400 to-blue-500", fa: "fa-fish" },
  Side: { card: "from-green-50 to-emerald-50 border-green-200 hover:border-green-400", icon: "from-green-400 to-emerald-500", fa: "fa-plate-wheat" },
  Starter: { card: "from-teal-50 to-cyan-50 border-teal-200 hover:border-teal-400", icon: "from-teal-400 to-cyan-500", fa: "fa-utensils" },
  Vegan: { card: "from-emerald-50 to-green-50 border-emerald-200 hover:border-emerald-400", icon: "from-emerald-400 to-green-500", fa: "fa-leaf" },
  Vegetarian: { card: "from-lime-50 to-green-50 border-lime-200 hover:border-lime-400", icon: "from-lime-400 to-green-500", fa: "fa-seedling" },
};

const DEFAULT_CATEGORY_STYLE = {
  card: "from-emerald-50 to-teal-50 border-emerald-200 hover:border-emerald-400",
  icon: "from-emerald-400 to-green-500",
  fa: "fa-utensils",
};

export function categoryCard(category, isActive = false) {
  const style = CATEGORY_STYLES[category.name] || DEFAULT_CATEGORY_STYLE;
  return `
    <div
      class="category-card bg-gradient-to-br ${style.card} rounded-xl p-3 border hover:shadow-md cursor-pointer transition-all group ${isActive ? "active" : ""}"
      data-category="${escapeHtml(category.name)}"
    >
      <div class="flex items-center gap-2.5">
        <div class="text-white w-9 h-9 bg-gradient-to-br ${style.icon} rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm">
          <i class="fa-solid ${style.fa}"></i>
        </div>
        <div>
          <h3 class="text-sm font-bold text-gray-900">${escapeHtml(category.name)}</h3>
        </div>
      </div>
    </div>`;
}

export function areaButton(area, label, isActive = false) {
  const classes = isActive
    ? "bg-emerald-600 text-white hover:bg-emerald-700"
    : "bg-gray-100 text-gray-700 hover:bg-gray-200";
  return `
    <button
      class="area-filter-btn px-4 py-2 ${classes} rounded-full font-medium text-sm whitespace-nowrap transition-all"
      data-area="${escapeHtml(area)}"
    >
      ${escapeHtml(label)}
    </button>`;
}

function mealDescription(meal) {
  const text = (meal.instructions || []).join(" ").trim();
  if (!text) return "Delicious recipe to try!";
  return text.length > 100 ? `${text.slice(0, 100)}...` : text;
}

export function recipeCard(meal, viewMode = "grid") {
  const isList = viewMode === "list";
  const category = escapeHtml(meal.category || "Meal");
  const area = escapeHtml(meal.area || "International");
  return `
    <div
      class="recipe-card bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group ${isList ? "flex flex-row h-40" : ""}"
      data-meal-id="${escapeHtml(meal.id)}"
    >
      <div class="relative overflow-hidden ${isList ? "w-48 h-full shrink-0" : "h-48"}">
        <img
          class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          src="${escapeHtml(meal.thumbnail)}"
          alt="${escapeHtml(meal.name)}"
          loading="lazy"
        />
        <div class="absolute bottom-3 left-3 flex gap-2 ${isList ? "hidden" : ""}">
          <span class="px-2 py-1 bg-white/90 backdrop-blur-sm text-xs font-semibold rounded-full text-gray-700">
            ${category}
          </span>
          <span class="px-2 py-1 bg-emerald-500 text-xs font-semibold rounded-full text-white">
            ${area}
          </span>
        </div>
      </div>
      <div class="p-4">
        <h3 class="text-base font-bold text-gray-900 mb-1 group-hover:text-emerald-600 transition-colors line-clamp-1">
          ${escapeHtml(meal.name)}
        </h3>
        <p class="text-xs text-gray-600 mb-3 line-clamp-2">
          ${escapeHtml(mealDescription(meal))}
        </p>
        <div class="flex items-center justify-between text-xs">
          <span class="font-semibold text-gray-900">
            <i class="fa-solid fa-utensils text-emerald-600 mr-1"></i>
            ${category}
          </span>
          <span class="font-semibold text-gray-500">
            <i class="fa-solid fa-globe text-blue-500 mr-1"></i>
            ${area}
          </span>
        </div>
      </div>
    </div>`;
}

/* ============ Meal details page ============ */

function youtubeEmbedUrl(url) {
  if (!url) return "";
  const match = url.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : "";
}

export function mealDetails(meal) {
  const tags = (meal.tags || [])
    .map(
      (tag) =>
        `<span class="px-3 py-1 bg-purple-500 text-white text-sm font-semibold rounded-full">${escapeHtml(tag)}</span>`
    )
    .join("");

  const ingredients = (meal.ingredients || [])
    .map(
      (item) => `
        <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-emerald-50 transition-colors">
          <input type="checkbox" class="ingredient-checkbox w-5 h-5 text-emerald-600 rounded border-gray-300" />
          <span class="text-gray-700">
            <span class="font-medium text-gray-900">${escapeHtml(item.measure)}</span>
            ${escapeHtml(item.ingredient)}
          </span>
        </div>`
    )
    .join("");

  const instructions = (meal.instructions || [])
    .map(
      (step, index) => `
        <div class="flex gap-4 p-4 rounded-xl hover:bg-gray-50 transition-colors">
          <div class="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">
            ${index + 1}
          </div>
          <p class="text-gray-700 leading-relaxed pt-2">${escapeHtml(step)}</p>
        </div>`
    )
    .join("");

  const videoUrl = youtubeEmbedUrl(meal.youtube);
  const video = videoUrl
    ? `
      <div class="bg-white rounded-2xl shadow-lg p-6">
        <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <i class="fa-solid fa-video text-red-500"></i>
          Video Tutorial
        </h2>
        <div class="relative aspect-video rounded-xl overflow-hidden bg-gray-100">
          <iframe
            src="${escapeHtml(videoUrl)}"
            title="${escapeHtml(meal.name)} video tutorial"
            class="absolute inset-0 w-full h-full"
            frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          ></iframe>
        </div>
      </div>`
    : "";

  return `
    <div class="max-w-7xl mx-auto">
      <button
        id="back-to-meals-btn"
        class="flex items-center gap-2 text-gray-600 hover:text-emerald-600 font-medium mb-6 transition-colors"
      >
        <i class="fa-solid fa-arrow-left"></i>
        <span>Back to Recipes</span>
      </button>

      <div class="bg-white rounded-2xl shadow-lg overflow-hidden mb-8">
        <div class="relative h-80 md:h-96">
          <img src="${escapeHtml(meal.thumbnail)}" alt="${escapeHtml(meal.name)}" class="w-full h-full object-cover" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
          <div class="absolute bottom-0 left-0 right-0 p-8">
            <div class="flex items-center gap-3 mb-3">
              <span class="px-3 py-1 bg-emerald-500 text-white text-sm font-semibold rounded-full">${escapeHtml(meal.category || "Meal")}</span>
              <span class="px-3 py-1 bg-blue-500 text-white text-sm font-semibold rounded-full">${escapeHtml(meal.area || "International")}</span>
              ${tags}
            </div>
            <h1 class="text-3xl md:text-4xl font-bold text-white mb-2">${escapeHtml(meal.name)}</h1>
            <div class="flex items-center gap-6 text-white/90">
              <span class="flex items-center gap-2">
                <i class="fa-solid fa-clock"></i>
                <span>30 min</span>
              </span>
              <span class="flex items-center gap-2">
                <i class="fa-solid fa-utensils"></i>
                <span id="hero-servings">Calculating...</span>
              </span>
              <span class="flex items-center gap-2">
                <i class="fa-solid fa-fire"></i>
                <span id="hero-calories">Calculating...</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap gap-3 mb-8">
        <button
          id="log-meal-btn"
          class="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all"
          data-meal-id="${escapeHtml(meal.id)}"
        >
          <i class="fa-solid fa-clipboard-list"></i>
          <span>Log This Meal</span>
        </button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div class="lg:col-span-2 space-y-8">
          <div class="bg-white rounded-2xl shadow-lg p-6">
            <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <i class="fa-solid fa-list-check text-emerald-600"></i>
              Ingredients
              <span class="text-sm font-normal text-gray-500 ml-auto">${(meal.ingredients || []).length} items</span>
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">${ingredients}</div>
          </div>

          <div class="bg-white rounded-2xl shadow-lg p-6">
            <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <i class="fa-solid fa-shoe-prints text-emerald-600"></i>
              Instructions
            </h2>
            <div class="space-y-4">${instructions}</div>
          </div>

          ${video}
        </div>

        <div class="space-y-6">
          <div class="bg-white rounded-2xl shadow-lg p-6 sticky top-24">
            <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <i class="fa-solid fa-chart-pie text-emerald-600"></i>
              Nutrition Facts
            </h2>
            <div id="nutrition-facts-container">${nutritionLoading()}</div>
          </div>
        </div>
      </div>
    </div>`;
}

export function nutritionLoading() {
  return `
    <div class="flex flex-col items-center justify-center py-8 text-center">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mb-4"></div>
      <p class="text-sm text-gray-500">Calculating nutrition...</p>
    </div>`;
}

export function nutritionError(message) {
  return `
    <div class="flex flex-col items-center justify-center py-8 text-center">
      <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
        <i class="fa-solid fa-triangle-exclamation text-gray-400 text-2xl"></i>
      </div>
      <p class="text-gray-500">Nutrition data unavailable</p>
      <p class="text-gray-400 text-sm mt-2">${escapeHtml(message)}</p>
    </div>`;
}

function nutrientBar(label, value, dailyValue, color) {
  const percent = Math.min(100, Math.round((value / dailyValue) * 100));
  return `
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-2">
        <div class="w-3 h-3 rounded-full ${color}"></div>
        <span class="text-gray-700">${label}</span>
      </div>
      <span class="font-bold text-gray-900">${round(value)}g</span>
    </div>
    <div class="w-full bg-gray-100 rounded-full h-2">
      <div class="${color} h-2 rounded-full" style="width: ${percent}%"></div>
    </div>`;
}

export function nutritionFacts(nutrition) {
  const per = nutrition.perServing;
  return `
    <p class="text-sm text-gray-500 mb-4">Per serving</p>

    <div class="text-center py-4 mb-4 bg-linear-to-br from-emerald-50 to-teal-50 rounded-xl">
      <p class="text-sm text-gray-600">Calories per serving</p>
      <p class="text-4xl font-bold text-emerald-600">${round(per.calories)}</p>
      <p class="text-xs text-gray-500 mt-1">Total: ${round(nutrition.totals.calories)} cal</p>
    </div>

    <div class="space-y-4">
      ${nutrientBar("Protein", per.protein, DAILY_VALUES.protein, "bg-emerald-500")}
      ${nutrientBar("Carbs", per.carbs, DAILY_VALUES.carbs, "bg-blue-500")}
      ${nutrientBar("Fat", per.fat, DAILY_VALUES.fat, "bg-purple-500")}
      ${nutrientBar("Fiber", per.fiber, DAILY_VALUES.fiber, "bg-orange-500")}
      ${nutrientBar("Sugar", per.sugar, DAILY_VALUES.sugar, "bg-pink-500")}
      ${nutrientBar("Saturated Fat", per.saturatedFat, DAILY_VALUES.saturatedFat, "bg-red-500")}
    </div>

    <div class="mt-6 pt-6 border-t border-gray-100">
      <h3 class="text-sm font-semibold text-gray-900 mb-3">Other</h3>
      <div class="grid grid-cols-2 gap-3 text-sm">
        <div class="flex justify-between">
          <span class="text-gray-600">Cholesterol</span>
          <span class="font-medium">${round(per.cholesterol)}mg</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-600">Sodium</span>
          <span class="font-medium">${round(per.sodium)}mg</span>
        </div>
      </div>
    </div>`;
}

export function logMealModal(meal, perServing) {
  const nutrition = perServing
    ? `
      <div class="bg-emerald-50 rounded-xl p-4 mb-6">
        <p class="text-sm text-gray-600 mb-2">Estimated nutrition per serving:</p>
        <div class="grid grid-cols-4 gap-2 text-center">
          <div>
            <p class="text-lg font-bold text-emerald-600" id="modal-calories">${round(perServing.calories)}</p>
            <p class="text-xs text-gray-500">Calories</p>
          </div>
          <div>
            <p class="text-lg font-bold text-blue-600" id="modal-protein">${round(perServing.protein)}g</p>
            <p class="text-xs text-gray-500">Protein</p>
          </div>
          <div>
            <p class="text-lg font-bold text-amber-600" id="modal-carbs">${round(perServing.carbs)}g</p>
            <p class="text-xs text-gray-500">Carbs</p>
          </div>
          <div>
            <p class="text-lg font-bold text-purple-600" id="modal-fat">${round(perServing.fat)}g</p>
            <p class="text-xs text-gray-500">Fat</p>
          </div>
        </div>
      </div>`
    : `
      <div class="bg-amber-50 rounded-xl p-4 mb-6">
        <p class="text-sm text-gray-600">
          Nutrition data is not available for this meal, it will be logged with 0 calories.
        </p>
      </div>`;

  return `
    <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50" id="log-meal-modal">
      <div class="bg-white rounded-2xl p-6 max-w-md w-full mx-4">
        <div class="flex items-center gap-4 mb-6">
          <img src="${escapeHtml(meal.thumbnail)}" alt="${escapeHtml(meal.name)}" class="w-16 h-16 rounded-xl object-cover" />
          <div>
            <h3 class="text-xl font-bold text-gray-900">Log This Meal</h3>
            <p class="text-gray-500 text-sm">${escapeHtml(meal.name)}</p>
          </div>
        </div>

        <div class="mb-6">
          <label for="meal-servings" class="block text-sm font-semibold text-gray-700 mb-2">Number of Servings</label>
          <div class="flex items-center gap-3">
            <button id="decrease-servings" class="w-10 h-10 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center" aria-label="Decrease servings">
              <i class="fa-solid fa-minus text-gray-600"></i>
            </button>
            <input type="number" id="meal-servings" value="1" min="0.5" max="10" step="0.5" class="w-20 text-center text-xl font-bold border-2 border-gray-200 rounded-lg py-2" />
            <button id="increase-servings" class="w-10 h-10 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center" aria-label="Increase servings">
              <i class="fa-solid fa-plus text-gray-600"></i>
            </button>
          </div>
        </div>

        ${nutrition}

        <div class="flex gap-3">
          <button id="cancel-log-meal" class="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-all">
            Cancel
          </button>
          <button id="confirm-log-meal" class="flex-1 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all">
            <i class="fa-solid fa-clipboard-list mr-2"></i>
            Log Meal
          </button>
        </div>
      </div>
    </div>`;
}

/* ============ Product scanner page ============ */

const GRADE_COLORS = {
  a: "bg-green-500",
  b: "bg-lime-500",
  c: "bg-yellow-500",
  d: "bg-orange-500",
  e: "bg-red-500",
};

const NOVA_COLORS = {
  1: "bg-green-500",
  2: "bg-lime-500",
  3: "bg-orange-500",
  4: "bg-red-500",
};

export const PRODUCT_CATEGORIES = [
  { id: "breakfast_cereals", name: "Breakfast Cereals", icon: "fa-wheat-awn", colors: "from-amber-500 to-orange-500" },
  { id: "beverages", name: "Beverages", icon: "fa-glass-water", colors: "from-blue-500 to-cyan-500" },
  { id: "snacks", name: "Snacks", icon: "fa-cookie", colors: "from-purple-500 to-pink-500" },
  { id: "dairy", name: "Dairy Products", icon: "fa-cheese", colors: "from-sky-400 to-blue-500" },
  { id: "fruits", name: "Fruits", icon: "fa-apple-whole", colors: "from-red-500 to-rose-500" },
  { id: "vegetables", name: "Vegetables", icon: "fa-carrot", colors: "from-green-500 to-emerald-500" },
  { id: "breads", name: "Breads", icon: "fa-bread-slice", colors: "from-amber-600 to-yellow-500" },
  { id: "meats", name: "Meats", icon: "fa-drumstick-bite", colors: "from-red-600 to-rose-600" },
  { id: "frozen_foods", name: "Frozen Foods", icon: "fa-snowflake", colors: "from-cyan-500 to-blue-600" },
  { id: "sauces", name: "Sauces & Condiments", icon: "fa-bottle-droplet", colors: "from-orange-500 to-red-500" },
];

export function productCategoryButton(category) {
  return `
    <button
      class="product-category-btn flex-shrink-0 px-5 py-3 bg-gradient-to-r ${category.colors} text-white rounded-xl font-semibold hover:shadow-lg transition-all"
      data-category="${escapeHtml(category.id)}"
      data-name="${escapeHtml(category.name)}"
    >
      <i class="fa-solid ${category.icon} mr-2"></i>${escapeHtml(category.name)}
    </button>`;
}

function productImage(product, imageClasses) {
  if (!product.image) {
    return `
      <div class="w-16 h-16 bg-gray-200 rounded-xl flex items-center justify-center">
        <i class="fa-solid fa-box text-2xl text-gray-400"></i>
      </div>`;
  }
  return `<img class="${imageClasses}" src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy" />`;
}

function productBadges(product) {
  const grade = (product.nutritionGrade || "").toLowerCase();
  const gradeBadge = GRADE_COLORS[grade]
    ? `<div class="absolute top-2 left-2 ${GRADE_COLORS[grade]} text-white text-xs font-bold px-2 py-1 rounded uppercase">Nutri-Score ${grade}</div>`
    : "";
  const novaBadge = NOVA_COLORS[product.novaGroup]
    ? `<div class="absolute top-2 right-2 ${NOVA_COLORS[product.novaGroup]} text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center" title="NOVA ${product.novaGroup}">${product.novaGroup}</div>`
    : "";
  return gradeBadge + novaBadge;
}

export function productCard(product) {
  const nutrients = product.nutrients || {};
  return `
    <div
      class="product-card bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group"
      data-barcode="${escapeHtml(product.barcode)}"
    >
      <div class="relative h-40 bg-gray-100 flex items-center justify-center overflow-hidden">
        ${productImage(product, "w-full h-full object-contain group-hover:scale-110 transition-transform duration-300")}
        ${productBadges(product)}
      </div>

      <div class="p-4">
        <p class="text-xs text-emerald-600 font-semibold mb-1 truncate">${escapeHtml(product.brand || "Unknown brand")}</p>
        <h3 class="font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-emerald-600 transition-colors">
          ${escapeHtml(product.name || "Unnamed product")}
        </h3>

        <div class="flex items-center gap-3 text-xs text-gray-500 mb-3">
          <span><i class="fa-solid fa-fire mr-1"></i>${round(nutrients.calories)} kcal/100g</span>
        </div>

        <div class="grid grid-cols-4 gap-1 text-center">
          <div class="bg-emerald-50 rounded p-1.5">
            <p class="text-xs font-bold text-emerald-700">${round(nutrients.protein, 1)}g</p>
            <p class="text-[10px] text-gray-500">Protein</p>
          </div>
          <div class="bg-blue-50 rounded p-1.5">
            <p class="text-xs font-bold text-blue-700">${round(nutrients.carbs, 1)}g</p>
            <p class="text-[10px] text-gray-500">Carbs</p>
          </div>
          <div class="bg-purple-50 rounded p-1.5">
            <p class="text-xs font-bold text-purple-700">${round(nutrients.fat, 1)}g</p>
            <p class="text-[10px] text-gray-500">Fat</p>
          </div>
          <div class="bg-orange-50 rounded p-1.5">
            <p class="text-xs font-bold text-orange-700">${round(nutrients.sugar, 1)}g</p>
            <p class="text-[10px] text-gray-500">Sugar</p>
          </div>
        </div>
      </div>
    </div>`;
}

export function productModal(product) {
  const nutrients = product.nutrients || {};
  const row = (label, value, unit) => `
    <div class="flex justify-between">
      <span class="text-gray-600">${label}</span>
      <span class="font-medium">${value}${unit}</span>
    </div>`;

  return `
    <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50" id="product-detail-modal">
      <div class="bg-white rounded-2xl p-6 max-w-md w-full mx-4">
        <div class="flex items-center gap-4 mb-6">
          <div class="relative w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center overflow-hidden shrink-0">
            ${productImage(product, "w-full h-full object-contain")}
          </div>
          <div>
            <p class="text-xs text-emerald-600 font-semibold mb-1">${escapeHtml(product.brand || "Unknown brand")}</p>
            <h3 class="text-xl font-bold text-gray-900">${escapeHtml(product.name || "Unnamed product")}</h3>
            <p class="text-xs text-gray-500 mt-1"><i class="fa-solid fa-barcode mr-1"></i>${escapeHtml(product.barcode)}</p>
          </div>
        </div>

        <div class="bg-emerald-50 rounded-xl p-4 mb-4">
          <p class="text-sm text-gray-600 mb-2">Nutrition per 100g:</p>
          <div class="grid grid-cols-4 gap-2 text-center">
            <div>
              <p class="text-lg font-bold text-emerald-600">${round(nutrients.calories)}</p>
              <p class="text-xs text-gray-500">Calories</p>
            </div>
            <div>
              <p class="text-lg font-bold text-blue-600">${round(nutrients.protein, 1)}g</p>
              <p class="text-xs text-gray-500">Protein</p>
            </div>
            <div>
              <p class="text-lg font-bold text-amber-600">${round(nutrients.carbs, 1)}g</p>
              <p class="text-xs text-gray-500">Carbs</p>
            </div>
            <div>
              <p class="text-lg font-bold text-purple-600">${round(nutrients.fat, 1)}g</p>
              <p class="text-xs text-gray-500">Fat</p>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3 text-sm mb-6">
          ${row("Sugar", round(nutrients.sugar, 1), "g")}
          ${row("Fiber", round(nutrients.fiber, 1), "g")}
          ${row("Sodium", round(nutrients.sodium, 2), "g")}
          ${row("Nutri-Score", escapeHtml((product.nutritionGrade || "unknown").toUpperCase()), "")}
          ${row("NOVA group", escapeHtml(product.novaGroup ?? "N/A"), "")}
        </div>

        <div class="flex gap-3">
          <button id="close-product-modal" class="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-all">
            Close
          </button>
          <button id="log-product-btn" class="flex-1 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all" data-barcode="${escapeHtml(product.barcode)}">
            <i class="fa-solid fa-clipboard-list mr-2"></i>
            Log This Food
          </button>
        </div>
      </div>
    </div>`;
}

/* ============ Food log page ============ */

export function progressCard({ label, value, goal, unit }) {
  const percent = Math.min(100, Math.round((value / goal) * 100));
  let bar = "bg-emerald-500";
  let text = "text-emerald-600";
  if (percent >= 100) {
    bar = "bg-red-500";
    text = "text-red-600";
  } else if (percent >= 75) {
    bar = "bg-amber-500";
    text = "text-amber-600";
  }
  return `
    <div class="bg-gray-50 rounded-xl p-4">
      <div class="flex items-center justify-between mb-2">
        <span class="text-sm font-medium text-gray-700">${label}</span>
        <span class="text-xs ${text}">${percent}%</span>
      </div>
      <div class="w-full bg-gray-200 rounded-full h-2.5 mb-2">
        <div class="h-2.5 rounded-full ${bar}" style="width: ${percent}%"></div>
      </div>
      <div class="flex items-center justify-between text-xs">
        <span class="font-bold ${text}">${round(value)} ${unit}</span>
        <span class="text-gray-400">/ ${goal} ${unit}</span>
      </div>
    </div>`;
}

export function loggedItem(item, index) {
  const nutrition = item.nutrition || {};
  const time = new Date(item.loggedAt).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  const isProduct = item.type === "product";
  const amount = isProduct
    ? "100g"
    : `${item.servings} serving${Number(item.servings) === 1 ? "" : "s"}`;
  const typeLabel = isProduct
    ? `<span class="text-blue-600">Product</span>`
    : item.type === "custom"
      ? `<span class="text-purple-600">Custom</span>`
      : `<span class="text-emerald-600">Recipe</span>`;
  const picture = item.thumbnail
    ? `<img src="${escapeHtml(item.thumbnail)}" alt="${escapeHtml(item.name)}" class="w-14 h-14 rounded-xl object-cover" />`
    : `<div class="w-14 h-14 rounded-xl bg-gray-200 flex items-center justify-center"><i class="fa-solid fa-utensils text-gray-400"></i></div>`;

  return `
    <div class="flex items-center justify-between bg-gray-50 rounded-xl p-4 hover:bg-gray-100 transition-all">
      <div class="flex items-center gap-4">
        ${picture}
        <div>
          <p class="font-semibold text-gray-900">${escapeHtml(item.name)}</p>
          <p class="text-sm text-gray-500">
            ${amount}
            <span class="mx-1">&bull;</span>
            ${typeLabel}
          </p>
          <p class="text-xs text-gray-400 mt-1">${time}</p>
        </div>
      </div>
      <div class="flex items-center gap-4">
        <div class="text-right">
          <p class="text-lg font-bold text-emerald-600">${round(nutrition.calories)}</p>
          <p class="text-xs text-gray-500">kcal</p>
        </div>
        <div class="hidden md:flex gap-2 text-xs text-gray-500">
          <span class="px-2 py-1 bg-blue-50 rounded">${round(nutrition.protein)}g P</span>
          <span class="px-2 py-1 bg-amber-50 rounded">${round(nutrition.carbs)}g C</span>
          <span class="px-2 py-1 bg-purple-50 rounded">${round(nutrition.fat)}g F</span>
        </div>
        <button class="remove-foodlog-item text-gray-400 hover:text-red-500 transition-all p-2" data-index="${index}" aria-label="Remove ${escapeHtml(item.name)}">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </div>
    </div>`;
}

export function emptyLog() {
  return `
    <div class="text-center py-8 text-gray-500">
      <i class="fa-solid fa-utensils text-4xl mb-3 text-gray-300"></i>
      <p class="font-medium">No meals logged today</p>
      <p class="text-sm">Add meals from the Meals page or scan products</p>
    </div>`;
}

export function weeklyOverview(days) {
  const columns = days
    .map((day) => {
      const weekday = day.date.toLocaleDateString("en-US", { weekday: "short" });
      const hasData = day.calories > 0;
      return `
        <div class="text-center p-3 rounded-xl ${day.isToday ? "bg-indigo-100" : ""}">
          <p class="text-xs text-gray-500 mb-1">${weekday}</p>
          <p class="text-sm font-medium text-gray-900">${day.date.getDate()}</p>
          <div class="mt-2 ${hasData ? "text-emerald-600" : "text-gray-300"}">
            <p class="text-lg font-bold">${day.calories}</p>
            <p class="text-xs">kcal</p>
          </div>
          ${day.items > 0 ? `<p class="text-xs text-gray-400 mt-1">${day.items} items</p>` : ""}
        </div>`;
    })
    .join("");
  return `<div class="grid grid-cols-7 gap-2">${columns}</div>`;
}

function statCard(label, value, icon, iconColors) {
  return `
    <div class="bg-white rounded-xl p-4 border-2 border-gray-200">
      <div class="flex items-center gap-3">
        <div class="w-12 h-12 ${iconColors.bg} rounded-xl flex items-center justify-center">
          <i class="fa-solid ${icon} ${iconColors.text} text-xl"></i>
        </div>
        <div>
          <p class="text-sm text-gray-500">${label}</p>
          <p class="text-xl font-bold text-gray-900">${value}</p>
        </div>
      </div>
    </div>`;
}

export function weeklyStats(stats) {
  return (
    statCard("Weekly Average", `${stats.average} kcal`, "fa-chart-line", { bg: "bg-emerald-100", text: "text-emerald-600" }) +
    statCard("Total Items This Week", `${stats.totalItems} items`, "fa-utensils", { bg: "bg-blue-100", text: "text-blue-600" }) +
    statCard("Days Logged", `${stats.daysOnGoal} / ${stats.days}`, "fa-bullseye", { bg: "bg-purple-100", text: "text-purple-600" })
  );
}

export function customEntryForm() {
  const field = (id, label, type, placeholder) => `
    <div class="mb-3 text-left">
      <label for="${id}" class="block text-sm font-semibold text-gray-700 mb-1">${label}</label>
      <input id="${id}" type="${type}" ${type === "number" ? 'min="0" step="any"' : ""} placeholder="${placeholder}"
        class="w-full px-4 py-2 border border-gray-300 rounded-xl outline-none text-sm" />
    </div>`;
  return (
    field("custom-name", "Food name", "text", "e.g. Koshari") +
    field("custom-calories", "Calories (kcal)", "number", "0") +
    field("custom-protein", "Protein (g)", "number", "0") +
    field("custom-carbs", "Carbs (g)", "number", "0") +
    field("custom-fat", "Fat (g)", "number", "0")
  );
}
