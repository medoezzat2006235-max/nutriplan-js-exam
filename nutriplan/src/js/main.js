/**
 * NutriPlan - Main Entry Point
 *
 * Router  -> keeps the URL hash in sync with the visible page (#/home, #/meal/ID, #/products, #/foodlog)
 * App     -> wires the API, the state and the UI components together
 */

import { DEFAULT_SEARCH } from "./config.js";
import { NutriPlanApi } from "./api/mealdb.js";
import { AppState, FoodLog } from "./state/appState.js";
import * as ui from "./ui/components.js";

const PAGES = {
  home: {
    title: "Meals & Recipes",
    subtitle: "Discover delicious and nutritious recipes tailored for you",
    sections: ["search-filters-section", "meal-categories-section", "all-recipes-section"],
    nav: "home",
  },
  meal: {
    title: "Recipe Details",
    subtitle: "View full recipe information and nutrition facts",
    sections: ["meal-details"],
    nav: "home",
  },
  products: {
    title: "Product Scanner",
    subtitle: "Search packaged foods by name or barcode",
    sections: ["products-section"],
    nav: "products",
  },
  foodlog: {
    title: "Food Log",
    subtitle: "Track your daily nutrition and food intake",
    sections: ["foodlog-section"],
    nav: "foodlog",
  },
};

const ALL_SECTIONS = [...new Set(Object.values(PAGES).flatMap((page) => page.sections))];

const GRADE_BUTTON_COLORS = {
  "": "bg-gray-100 text-gray-700 hover:bg-gray-200",
  a: "bg-green-100 text-green-700 hover:bg-green-200",
  b: "bg-lime-100 text-lime-700 hover:bg-lime-200",
  c: "bg-yellow-100 text-yellow-700 hover:bg-yellow-200",
  d: "bg-orange-100 text-orange-700 hover:bg-orange-200",
  e: "bg-red-100 text-red-700 hover:bg-red-200",
};
const GRADE_BUTTON_ACTIVE = "bg-emerald-600 text-white";

const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

/* ====================== Router ====================== */

class Router {
  #onChange;

  constructor(onChange) {
    this.#onChange = onChange;
    window.addEventListener("hashchange", () => this.#onChange(this.current));
  }

  get current() {
    const [page = "home", param = null] = window.location.hash
      .replace(/^#\/?/, "")
      .split("/")
      .filter(Boolean);
    if (!PAGES[page] || (page === "meal" && !param)) return { page: "home", param: null };
    return { page, param: param ? decodeURIComponent(param) : null };
  }

  go(path) {
    const hash = `#/${path}`;
    if (window.location.hash === hash) {
      this.#onChange(this.current);
    } else {
      window.location.hash = hash;
    }
  }

  start() {
    if (!window.location.hash) {
      window.history.replaceState(null, "", "#/home");
    }
    return this.#onChange(this.current);
  }
}

/* ====================== App ====================== */

class App {
  #api = new NutriPlanApi();
  #state = new AppState();
  #foodLog = new FoodLog();
  #router = new Router((route) => this.#renderRoute(route));

  #homeLoaded = false;
  #mealsRequest = 0;
  #productsRequest = 0;
  #nutritionStatus = "idle";
  #searchTimer = null;

  async init() {
    this.#bindEvents();
    this.#renderProductCategories();
    this.#resetProductsGrid();

    try {
      await this.#router.start();
    } finally {
      this.#hideLoadingOverlay();
    }
  }

  /* ---------- Navigation ---------- */

  async #renderRoute({ page, param }) {
    const config = PAGES[page];
    this.#state.currentPage = page;

    ALL_SECTIONS.forEach((id) => {
      $(`#${id}`).style.display = config.sections.includes(id) ? "" : "none";
    });

    $("#header h1").textContent = config.title;
    $("#header p").textContent = config.subtitle;
    this.#updateActiveNav(config.nav);
    this.#closeModals();
    this.#closeSidebar();

    if (page === "home") {
      if (!this.#homeLoaded) await this.#loadHome();
    } else if (page === "meal") {
      window.scrollTo(0, 0);
      await this.#showMeal(param);
    } else if (page === "foodlog") {
      window.scrollTo(0, 0);
      this.#renderFoodLog();
    } else {
      window.scrollTo(0, 0);
    }
  }

  #updateActiveNav(activePage) {
    $$("#sidebar .nav-link").forEach((link) => {
      const isActive = link.dataset.page === activePage;
      link.classList.toggle("bg-emerald-50", isActive);
      link.classList.toggle("text-emerald-700", isActive);
      link.classList.toggle("text-gray-600", !isActive);
      link.classList.toggle("hover:bg-gray-50", !isActive);
      const label = $("span", link);
      label.classList.toggle("font-semibold", isActive);
      label.classList.toggle("font-medium", !isActive);
    });
  }

  #hideLoadingOverlay() {
    const overlay = $("#app-loading-overlay");
    overlay.style.opacity = "0";
    setTimeout(() => (overlay.style.display = "none"), 500);
  }

  #openSidebar() {
    $("#sidebar").classList.add("open");
    $("#sidebar-overlay").classList.add("active");
  }

  #closeSidebar() {
    $("#sidebar").classList.remove("open");
    $("#sidebar-overlay").classList.remove("active");
  }

  #closeModals() {
    $$("#log-meal-modal, #product-detail-modal").forEach((modal) => modal.remove());
  }

  /* ---------- Notifications (SweetAlert with a plain fallback) ---------- */

  #notify(icon, title, html = "") {
    if (window.Swal) {
      window.Swal.fire({ icon, title, html, timer: 2200, showConfirmButton: false });
    } else {
      alert(title);
    }
  }

  async #confirm(title, text, confirmButtonText) {
    if (!window.Swal) return window.confirm(`${title}\n${text}`);
    const result = await window.Swal.fire({
      icon: "warning",
      title,
      text,
      showCancelButton: true,
      confirmButtonText,
      confirmButtonColor: "#ef4444",
    });
    return result.isConfirmed;
  }

  /* ---------- Events ---------- */

  #bindEvents() {
    // Sidebar (mobile)
    $("#header-menu-btn").addEventListener("click", () => this.#openSidebar());
    $("#sidebar-close-btn").addEventListener("click", () => this.#closeSidebar());
    $("#sidebar-overlay").addEventListener("click", () => this.#closeSidebar());
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") this.#closeModals();
    });

    // Home: search, areas, categories, recipes
    $("#search-input").addEventListener("input", (event) => {
      clearTimeout(this.#searchTimer);
      const query = event.target.value.trim();
      this.#searchTimer = setTimeout(() => this.#searchMeals(query), 400);
    });

    $("#areas-filter").addEventListener("click", (event) => {
      const button = event.target.closest(".area-filter-btn");
      if (button) this.#selectArea(button.dataset.area);
    });

    $("#categories-grid").addEventListener("click", (event) => {
      const card = event.target.closest(".category-card");
      if (card) this.#selectCategory(card.dataset.category);
    });

    $("#view-all-btn").addEventListener("click", () => this.#selectArea(""));

    $("#recipes-grid").addEventListener("click", (event) => {
      const card = event.target.closest(".recipe-card");
      if (card) this.#router.go(`meal/${card.dataset.mealId}`);
    });

    $("#grid-view-btn").addEventListener("click", () => this.#setViewMode("grid"));
    $("#list-view-btn").addEventListener("click", () => this.#setViewMode("list"));

    // Meal details (content is re-rendered, so delegate)
    $("#meal-details").addEventListener("click", (event) => {
      if (event.target.closest("#back-to-meals-btn")) this.#router.go("home");
      if (event.target.closest("#log-meal-btn")) this.#openLogMealModal();
    });

    // Product scanner
    $("#search-product-btn").addEventListener("click", () => this.#searchProducts());
    $("#product-search-input").addEventListener("keydown", (event) => {
      if (event.key === "Enter") this.#searchProducts();
    });
    $("#lookup-barcode-btn").addEventListener("click", () => this.#lookupBarcode());
    $("#barcode-input").addEventListener("keydown", (event) => {
      if (event.key === "Enter") this.#lookupBarcode();
    });

    $$(".nutri-score-filter").forEach((button) => {
      button.addEventListener("click", () => this.#selectGrade(button.dataset.grade));
    });

    $("#product-categories").addEventListener("click", (event) => {
      const button = event.target.closest(".product-category-btn");
      if (button) this.#browseProductCategory(button.dataset.category, button.dataset.name);
    });

    $("#products-grid").addEventListener("click", (event) => {
      const card = event.target.closest(".product-card");
      if (card) this.#openProductModal(card.dataset.barcode);
    });

    // Food log
    $("#clear-foodlog").addEventListener("click", () => this.#clearFoodLog());
    $("#logged-items-list").addEventListener("click", (event) => {
      const button = event.target.closest(".remove-foodlog-item");
      if (button) this.#removeLoggedItem(Number(button.dataset.index));
    });

    const [logMealBtn, scanProductBtn, customEntryBtn] = $$(".quick-log-btn");
    logMealBtn.addEventListener("click", () => this.#router.go("home"));
    scanProductBtn.addEventListener("click", () => this.#router.go("products"));
    customEntryBtn.addEventListener("click", () => this.#addCustomEntry());
  }

  /* ---------- Home page ---------- */

  async #loadHome() {
    this.#homeLoaded = true;
    $("#categories-grid").innerHTML = ui.loadingSpinner();

    const [categories, areas] = await Promise.allSettled([
      this.#api.getCategories(),
      this.#api.getAreas(),
      this.#loadMeals(),
    ]);

    this.#state.categories = categories.status === "fulfilled" ? categories.value : [];
    this.#state.areas = areas.status === "fulfilled" ? areas.value : [];
    this.#renderCategories();
    this.#renderAreas();
  }

  #renderCategories() {
    const { categories, selectedCategory } = this.#state;
    $("#categories-grid").innerHTML = categories.length
      ? categories.map((category) => ui.categoryCard(category, category.name === selectedCategory)).join("")
      : ui.errorState("Could not load categories");
  }

  #renderAreas() {
    const { areas, selectedArea } = this.#state;
    $("#areas-filter").innerHTML =
      ui.areaButton("", "All Cuisines", !selectedArea) +
      areas.map((area) => ui.areaButton(area, area, area === selectedArea)).join("");
  }

  #selectArea(area) {
    this.#state.selectedArea = area;
    this.#state.selectedCategory = "";
    this.#state.searchQuery = "";
    $("#search-input").value = "";
    this.#renderAreas();
    this.#renderCategories();
    this.#loadMeals();
  }

  #selectCategory(category) {
    // Clicking the active category again removes the filter
    this.#state.selectedCategory = this.#state.selectedCategory === category ? "" : category;
    this.#state.selectedArea = "";
    this.#state.searchQuery = "";
    $("#search-input").value = "";
    this.#renderAreas();
    this.#renderCategories();
    this.#loadMeals();
  }

  #searchMeals(query) {
    this.#state.searchQuery = query;
    this.#state.selectedArea = "";
    this.#state.selectedCategory = "";
    this.#renderAreas();
    this.#renderCategories();
    this.#loadMeals();
  }

  async #loadMeals() {
    const requestId = ++this.#mealsRequest;
    const { searchQuery, selectedCategory, selectedArea } = this.#state;
    const grid = $("#recipes-grid");

    grid.innerHTML = ui.loadingSpinner();
    $("#recipes-count").textContent = "Loading recipes...";
    $("#recipes-title").textContent = searchQuery
      ? `Results for "${searchQuery}"`
      : selectedCategory
        ? `${selectedCategory} Recipes`
        : selectedArea
          ? `${selectedArea} Recipes`
          : "All Recipes";

    try {
      let meals;
      if (searchQuery) meals = await this.#api.searchMeals(searchQuery);
      else if (selectedCategory) meals = await this.#api.filterMeals({ category: selectedCategory });
      else if (selectedArea) meals = await this.#api.filterMeals({ area: selectedArea });
      else meals = await this.#api.searchMeals(DEFAULT_SEARCH);

      if (requestId !== this.#mealsRequest) return; // a newer request replaced this one
      this.#state.meals = meals;
      this.#renderMeals();
    } catch (error) {
      if (requestId !== this.#mealsRequest) return;
      this.#state.meals = [];
      grid.innerHTML = ui.errorState("Could not load recipes", error.message);
      $("#recipes-count").textContent = "Showing 0 recipes";
    }
  }

  #renderMeals() {
    const { meals, viewMode } = this.#state;
    const grid = $("#recipes-grid");
    grid.className = viewMode === "list" ? "grid grid-cols-2 gap-4" : "grid grid-cols-4 gap-5";
    grid.innerHTML = meals.length
      ? meals.map((meal) => ui.recipeCard(meal, viewMode)).join("")
      : ui.emptyState();
    $("#recipes-count").textContent = `Showing ${meals.length} recipe${meals.length === 1 ? "" : "s"}`;
  }

  #setViewMode(mode) {
    this.#state.viewMode = mode;
    const buttons = { grid: $("#grid-view-btn"), list: $("#list-view-btn") };
    Object.entries(buttons).forEach(([name, button]) => {
      const isActive = name === mode;
      button.classList.toggle("bg-white", isActive);
      button.classList.toggle("shadow-sm", isActive);
      button.classList.toggle("rounded-md", true);
      const icon = $("i, svg", button);
      icon.classList.toggle("text-gray-700", isActive);
      icon.classList.toggle("text-gray-500", !isActive);
    });
    this.#renderMeals();
  }

  /* ---------- Meal details page ---------- */

  async #showMeal(id) {
    const section = $("#meal-details");
    let meal = this.#state.findMeal(id);
    if (this.#state.selectedMeal && String(this.#state.selectedMeal.id) === String(id)) {
      meal = this.#state.selectedMeal;
    }

    if (!meal) {
      section.innerHTML = `<div class="max-w-7xl mx-auto">${ui.loadingSpinner()}</div>`;
      try {
        meal = await this.#api.getMealById(id);
      } catch (error) {
        section.innerHTML = `
          <div class="max-w-7xl mx-auto">
            <button id="back-to-meals-btn" class="flex items-center gap-2 text-gray-600 hover:text-emerald-600 font-medium mb-6 transition-colors">
              <i class="fa-solid fa-arrow-left"></i>
              <span>Back to Recipes</span>
            </button>
            ${ui.errorState("Recipe not found", error.message)}
          </div>`;
        return;
      }
    }

    this.#state.selectedMeal = meal;
    this.#state.selectedMealNutrition = null;
    section.innerHTML = ui.mealDetails(meal);
    this.#loadNutrition(meal);
  }

  async #loadNutrition(meal) {
    this.#nutritionStatus = "loading";
    const ingredients = (meal.ingredients || []).map((item) =>
      `${item.measure || ""} ${item.ingredient || ""}`.trim()
    );
    const isStillSelected = () => this.#state.selectedMeal === meal && $("#nutrition-facts-container");

    try {
      const nutrition = await this.#api.analyzeRecipe(meal.name, ingredients);
      if (!isStillSelected()) return;
      this.#state.selectedMealNutrition = nutrition;
      this.#nutritionStatus = "ready";
      $("#nutrition-facts-container").innerHTML = ui.nutritionFacts(nutrition);
      $("#hero-servings").textContent = `${nutrition.servings} servings`;
      $("#hero-calories").textContent = `${Math.round(nutrition.perServing.calories)} cal/serving`;
    } catch (error) {
      if (!isStillSelected()) return;
      this.#nutritionStatus = "failed";
      const message = /429|401|403|rate|key/i.test(`${error.status} ${error.message}`)
        ? "The USDA API key was rejected or hit its rate limit. Add your own free key in src/js/config.js."
        : error.message;
      $("#nutrition-facts-container").innerHTML = ui.nutritionError(message);
      $("#hero-servings").textContent = "N/A";
      $("#hero-calories").textContent = "N/A";
    }
  }

  #openLogMealModal() {
    const meal = this.#state.selectedMeal;
    if (!meal) return;
    if (this.#nutritionStatus === "loading") {
      this.#notify("info", "Calculating nutrition...", "Please try again in a moment.");
      return;
    }

    const perServing = this.#state.selectedMealNutrition?.perServing || null;
    this.#closeModals();
    document.body.insertAdjacentHTML("beforeend", ui.logMealModal(meal, perServing));

    const modal = $("#log-meal-modal");
    const input = $("#meal-servings", modal);
    const readServings = () => Math.min(10, Math.max(0.5, Number(input.value) || 1));
    const step = (amount) => (input.value = Math.min(10, Math.max(0.5, readServings() + amount)));

    $("#decrease-servings", modal).addEventListener("click", () => step(-0.5));
    $("#increase-servings", modal).addEventListener("click", () => step(0.5));
    $("#cancel-log-meal", modal).addEventListener("click", () => modal.remove());
    modal.addEventListener("click", (event) => {
      if (event.target === modal) modal.remove();
    });

    $("#confirm-log-meal", modal).addEventListener("click", () => {
      const servings = readServings();
      const scaled = (key) => Math.round((perServing?.[key] || 0) * servings);
      const nutrition = {
        calories: scaled("calories"),
        protein: scaled("protein"),
        carbs: scaled("carbs"),
        fat: scaled("fat"),
      };

      this.#foodLog.addItem({
        type: "meal",
        name: meal.name,
        mealId: meal.id,
        category: meal.category,
        thumbnail: meal.thumbnail,
        servings,
        nutrition,
      });
      modal.remove();

      this.#notify(
        "success",
        "Meal Logged!",
        `${ui.escapeHtml(meal.name)} (${servings} serving${servings === 1 ? "" : "s"}) has been added to your daily log.
         <br /><b style="color:#059669">+${nutrition.calories} calories</b>`
      );
    });
  }

  /* ---------- Product scanner page ---------- */

  #renderProductCategories() {
    $("#product-categories").innerHTML = ui.PRODUCT_CATEGORIES.map(ui.productCategoryButton).join("");
  }

  #resetProductsGrid() {
    $("#products-grid").innerHTML = ui.emptyState(
      "No products to show yet",
      "Search by name, enter a barcode, or pick a category",
      "fa-barcode"
    );
    $("#products-count").textContent = "Search for products to see results";
  }

  async #runProductsQuery(label, loadProducts, notFoundTitle = "No products found") {
    const requestId = ++this.#productsRequest;
    $("#products-grid").innerHTML = ui.loadingSpinner();
    $("#products-count").textContent = `Searching for "${label}"...`;

    try {
      const products = await loadProducts();
      if (requestId !== this.#productsRequest) return null;
      this.#state.products = products.filter(Boolean);
      this.#state.productsLabel = label;
      this.#renderProducts();
      return this.#state.products;
    } catch (error) {
      if (requestId !== this.#productsRequest) return null;
      this.#state.products = [];
      this.#state.productsLabel = label;
      const isNotFound = error.status === 404;
      $("#products-grid").innerHTML = isNotFound
        ? ui.emptyState(notFoundTitle, "Check the value and try again", "fa-box-open")
        : ui.errorState("Could not load products", error.message);
      $("#products-count").textContent = `Found 0 products for "${label}"`;
      return null;
    }
  }

  #renderProducts() {
    const products = this.#state.filteredProducts;
    const { productsLabel, selectedGrade } = this.#state;
    const gradeNote = selectedGrade ? ` with Nutri-Score ${selectedGrade.toUpperCase()}` : "";

    $("#products-grid").innerHTML = products.length
      ? products.map(ui.productCard).join("")
      : ui.emptyState("No products found", "Try a different search or filter", "fa-box-open");
    $("#products-count").textContent =
      `Found ${products.length} product${products.length === 1 ? "" : "s"} for "${productsLabel}"${gradeNote}`;
  }

  #searchProducts() {
    const query = $("#product-search-input").value.trim();
    if (!query) {
      this.#notify("warning", "Enter a product name", "For example: Nutella, Pepsi, Cheerios");
      return;
    }
    this.#runProductsQuery(query, () => this.#api.searchProducts(query));
  }

  async #lookupBarcode() {
    const barcode = $("#barcode-input").value.trim();
    if (!/^\d{6,14}$/.test(barcode)) {
      this.#notify("warning", "Enter a valid barcode", "A barcode is 6 to 14 digits, e.g. 3017620422003");
      return;
    }
    const products = await this.#runProductsQuery(
      barcode,
      async () => [await this.#api.getProductByBarcode(barcode)],
      "No product has this barcode"
    );
    if (products?.length === 1) this.#openProductModal(products[0].barcode);
  }

  #browseProductCategory(categoryId, categoryName) {
    this.#runProductsQuery(categoryName, async () => {
      try {
        return await this.#api.getProductsByCategory(categoryId);
      } catch {
        // The category endpoint is sometimes unavailable, a name search is a good stand-in
        return this.#api.searchProducts(categoryName);
      }
    });
  }

  #selectGrade(grade) {
    this.#state.selectedGrade = grade;
    $$(".nutri-score-filter").forEach((button) => {
      const isActive = button.dataset.grade === grade;
      const inactiveClasses = GRADE_BUTTON_COLORS[button.dataset.grade].split(" ");
      const activeClasses = GRADE_BUTTON_ACTIVE.split(" ");
      button.classList.remove(...inactiveClasses, ...activeClasses);
      button.classList.add(...(isActive ? activeClasses : inactiveClasses));
    });
    if (this.#state.productsLabel) this.#renderProducts();
  }

  #openProductModal(barcode) {
    const product = this.#state.findProduct(barcode);
    if (!product) return;

    this.#closeModals();
    document.body.insertAdjacentHTML("beforeend", ui.productModal(product));
    const modal = $("#product-detail-modal");

    $("#close-product-modal", modal).addEventListener("click", () => modal.remove());
    modal.addEventListener("click", (event) => {
      if (event.target === modal) modal.remove();
    });

    $("#log-product-btn", modal).addEventListener("click", () => {
      const nutrients = product.nutrients || {};
      const calories = Math.round(nutrients.calories || 0);
      this.#foodLog.addItem({
        type: "product",
        name: product.name || "Unnamed product",
        brand: product.brand || "",
        barcode: product.barcode,
        thumbnail: product.image || "",
        servings: 1,
        nutrition: {
          calories,
          protein: Math.round(nutrients.protein || 0),
          carbs: Math.round(nutrients.carbs || 0),
          fat: Math.round(nutrients.fat || 0),
        },
      });
      modal.remove();
      this.#notify(
        "success",
        "Product Logged!",
        `${ui.escapeHtml(product.name || "Product")} (100g) has been added to your daily log.
         <br /><b style="color:#059669">+${calories} calories</b>`
      );
    });
  }

  /* ---------- Food log page ---------- */

  #renderFoodLog() {
    const today = this.#foodLog.today;
    const section = $("#foodlog-today-section");

    $("#foodlog-date").textContent = new Date().toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    });

    $(".grid", section).innerHTML = this.#foodLog.getTodayProgress().map(ui.progressCard).join("");
    $("h4", section).textContent = `Logged Items (${today.meals.length})`;
    $("#clear-foodlog").style.display = today.meals.length ? "" : "none";
    $("#logged-items-list").innerHTML = today.meals.length
      ? today.meals.map(ui.loggedItem).join("")
      : ui.emptyLog();

    const chart = $("#weekly-chart");
    chart.className = "";
    chart.innerHTML = ui.weeklyOverview(this.#foodLog.getWeek());

    $("#foodlog-stats").innerHTML = ui.weeklyStats(this.#foodLog.getWeekStats());
  }

  async #clearFoodLog() {
    const confirmed = await this.#confirm(
      "Clear today's log?",
      "All items logged today will be removed.",
      "Yes, clear it"
    );
    if (!confirmed) return;
    this.#foodLog.clearToday();
    this.#renderFoodLog();
  }

  #removeLoggedItem(index) {
    this.#foodLog.removeItem(index);
    this.#renderFoodLog();
  }

  async #addCustomEntry() {
    if (!window.Swal) return;
    const number = (id) => Math.max(0, Math.round(Number($(`#${id}`).value) || 0));

    const result = await window.Swal.fire({
      title: "Custom Entry",
      html: ui.customEntryForm(),
      showCancelButton: true,
      confirmButtonText: "Add to log",
      confirmButtonColor: "#059669",
      focusConfirm: false,
      preConfirm: () => {
        const name = $("#custom-name").value.trim();
        if (!name) {
          window.Swal.showValidationMessage("Please enter the food name");
          return false;
        }
        return {
          name,
          nutrition: {
            calories: number("custom-calories"),
            protein: number("custom-protein"),
            carbs: number("custom-carbs"),
            fat: number("custom-fat"),
          },
        };
      },
    });

    if (!result.isConfirmed) return;
    this.#foodLog.addItem({ type: "custom", thumbnail: "", servings: 1, ...result.value });
    this.#renderFoodLog();
  }
}

new App().init();
