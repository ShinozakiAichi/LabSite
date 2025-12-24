const DATA_URL = "./data/items.json";

const elements = {
  updatedAt: document.getElementById("updatedAt"),
  resultCount: document.getElementById("resultCount"),
  itemsGrid: document.getElementById("itemsGrid"),
  errorMessage: document.getElementById("errorMessage"),
  searchInput: document.getElementById("searchInput"),
  categorySelect: document.getElementById("categorySelect"),
  showInactive: document.getElementById("showInactive"),
  cardTemplate: document.getElementById("itemCardTemplate"),
};

const state = {
  items: [],
  filteredItems: [],
};

const normalizeText = (value) => (value ?? "").toString().toLowerCase();

const formatDateTime = (isoString) => {
  if (!isoString) {
    return "—";
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

const buildSearchHaystack = (item) =>
  [item.title, item.category, item.note, item.url].map(normalizeText).join(" ");

const sortItems = (items) =>
  [...items].sort((a, b) => Number(b.active) - Number(a.active));

const getCategories = (items) => {
  const unique = new Set(items.map((item) => item.category).filter(Boolean));
  return Array.from(unique).sort((a, b) => a.localeCompare(b, "ru"));
};

const updateCategoryOptions = (categories) => {
  const fragment = document.createDocumentFragment();
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    fragment.appendChild(option);
  });
  elements.categorySelect.appendChild(fragment);
};

const setError = (message) => {
  elements.errorMessage.textContent = message;
  elements.errorMessage.hidden = false;
};

const clearError = () => {
  elements.errorMessage.textContent = "";
  elements.errorMessage.hidden = true;
};

const buildCard = (item) => {
  const card = elements.cardTemplate.content.firstElementChild.cloneNode(true);
  const badge = card.querySelector(".item-badge");
  const status = card.querySelector(".item-status");
  const title = card.querySelector(".item-title");
  const note = card.querySelector(".item-note");
  const link = card.querySelector(".item-link");
  const actions = card.querySelector(".item-actions");
  const id = card.querySelector(".item-id");

  badge.textContent = item.category || "Без категории";
  title.textContent = item.title || "Без названия";
  id.textContent = `ID: ${item.id}`;

  if (item.note) {
    note.textContent = item.note;
    note.hidden = false;
  }

  if (!item.active) {
    card.classList.add("is-inactive");
    status.hidden = false;
    actions.removeChild(link);
  } else {
    link.href = item.url || "#";
  }

  return card;
};

const updateCounts = (visibleCount, totalCount) => {
  elements.resultCount.textContent = `${visibleCount} / ${totalCount}`;
};

const renderItems = (items) => {
  elements.itemsGrid.innerHTML = "";
  const fragment = document.createDocumentFragment();
  items.forEach((item) => fragment.appendChild(buildCard(item)));
  elements.itemsGrid.appendChild(fragment);
  updateCounts(items.length, state.items.length);
};

const applyFilters = () => {
  const query = normalizeText(elements.searchInput.value);
  const selectedCategory = elements.categorySelect.value;
  const showInactive = elements.showInactive.checked;

  const filtered = state.items.filter((item) => {
    if (!showInactive && !item.active) {
      return false;
    }

    if (selectedCategory !== "all" && item.category !== selectedCategory) {
      return false;
    }

    if (!query) {
      return true;
    }

    return buildSearchHaystack(item).includes(query);
  });

  state.filteredItems = sortItems(filtered);
  renderItems(state.filteredItems);
};

const handleInput = () => applyFilters();

const attachListeners = () => {
  elements.searchInput.addEventListener("input", handleInput);
  elements.categorySelect.addEventListener("change", handleInput);
  elements.showInactive.addEventListener("change", handleInput);
};

const loadItems = async () => {
  clearError();
  try {
    const response = await fetch(DATA_URL, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    if (!data?.items || !Array.isArray(data.items)) {
      throw new Error("Некорректный формат данных");
    }

    state.items = sortItems(data.items);
    elements.updatedAt.textContent = formatDateTime(data.updatedAt);
    updateCategoryOptions(getCategories(state.items));
    applyFilters();
  } catch (error) {
    setError(
      "Не удалось загрузить список товаров. Проверьте файл data/items.json и попробуйте снова."
    );
    elements.updatedAt.textContent = "—";
    updateCounts(0, 0);
  }
};

attachListeners();
loadItems();
