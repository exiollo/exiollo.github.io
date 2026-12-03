let category = null;
let subcategory = null;
let favoritesOnly = false;
let sort = "default";
let catalogScroll = 0;
let categoryHomeScroll = 0;
let cartProductScroll = 0;
let currentScreen = "catalog";
let visibleProductKeys = [];
let catalogLimit = 32;
let catalogFilterKey = "";
const catalogPageSize = 32;
const preferredSections = ["gotovaya-eda","ovoshchi-frukty-yagody-zelen","molochnye-produkty-yaytso","khleb-i-vypechka","sladosti-i-deserty"];
const suggestedCatalog = preferredSections.flatMap(slug => categoryProducts(categoryPath(slug)).slice(0,8));
const normalKeys = [...new Set([...featuredProducts,...suggestedCatalog,...Object.keys(products)])];

const statusTemplate = byId("statusTemplate");
for (const slot of document.querySelectorAll("[data-status-slot]")) {
  slot.replaceWith(statusTemplate.content.cloneNode(true));
}

function quantityControls(key,showTotal) {
  const product = products[key];
  const count = quantities[key] || 0;
  const label = product.kg ? rubles.format(product.kg * count) + " кг" : count + " шт";
  const name = escapeHTML(product.name);
  return '<div class="qty"><button type="button" data-change="-1" data-key="' + key + '" aria-label="Убрать: ' + name + '">−</button>' +
    '<span>' + label + (showTotal ? '<small>' + money(product.price * count) + '</small>' : '') + '</span>' +
    '<button type="button" data-change="1" data-key="' + key + '" aria-label="Добавить: ' + name + '"' + (count === 99 ? ' disabled' : '') + '>+</button></div>';
}

function productAction(key) {
  const item = products[key];
  if (quantities[key]) return quantityControls(key,false);
  const canAdd = item.available !== false;
  return '<button class="green" type="button" data-key="' + key + '" data-change="1"' +
    (canAdd ? ' aria-label="В корзину: ' + escapeHTML(item.name) + '">' + "В корзину" : ' disabled>Нет в наличии') + '</button>';
}

function productImage(key,eager = false) {
  const item = products[key];
  const remote = item?.localPhoto && item.photo ? ' data-photo-fallback="' + escapeHTML(item.photo) + '"' : "";
  return '<img src="' + escapeHTML(item?.localPhoto || item?.photo || imageFor(key)) + '"' + remote + ' loading="' + (eager ? "eager" : "lazy") + '" decoding="async" alt="">';
}

function uiIcon(name) {
  return '<svg class="ui-icon" aria-hidden="true"><use href="#ui-' + name + '"></use></svg>';
}

function productCard(key,eager = false) {
  const product = products[key];
  if (!product) return "";
  const name = escapeHTML(product.name);
  const link = '#product/' + key;
  const stock = product.stock ? '<small>В наличии ' + product.stock + ' шт</small>' : "";
  const rating = Number(product.rating?.replace(",","."));

  const hasMeasure = /\d\s*(?:кг|г|мл|л|шт)\.?$/iu.test(product.name);
  const weight = product.weight && !hasMeasure ? '<span class="item-weight">, ' + escapeHTML(product.weight) + '</span>' : "";
  return '<article class="item-card" data-product-card="' + key + '"><div class="item-media">' +
    '<a class="item-photo" href="' + link + '" data-open-product="' + key + '" tabindex="-1" aria-label="Открыть товар: ' + name + '">' +
    productImage(key,eager) + '</a><button class="bookmark" type="button" data-bookmark="' + key + '" aria-label="Избранное: ' + name +
    '" aria-pressed="' + favorites.has(key) + '">' + uiIcon("bookmark") + '</button>' +
    (rating > 0 ? '<span class="item-rating">★ ' + escapeHTML(product.rating) + '</span>' : '') + '</div>' +
    '<div class="item-info"><b class="item-price' + (product.novelty ? ' is-new' : '') + '">' + escapeHTML(product.list) + '</b>' +
    (product.novelty ? '<span class="new-label">Новинка</span>' : '') + '<h3><a href="' + link + '" data-open-product="' + key + '">' +
    name + weight + '</a></h3>' + stock + '</div><div class="item-action">' + productAction(key) + '</div></article>';
}

function renderCatalog() {
  const query = productSearchText(byId("search").value);
  const filterKey = JSON.stringify([query,category?.path,subcategory,favoritesOnly,sort]);
  if (catalogFilterKey !== filterKey) catalogLimit = catalogPageSize;
  catalogFilterKey = filterKey;
  const sectionKeys = subcategory ? categoryProducts(subcategory) : category ? [...category.keys,...categoryProducts(category.path)] : normalKeys;
  let keys = [...new Set(sectionKeys)].filter(key => products[key] && !demoOnlyProducts.has(key));
  if (query) {
    const words = query.split(" ");
    keys = keys.filter(key => words.every(word => products[key].search.includes(word)));
  }
  if (favoritesOnly) keys = keys.filter(key => favorites.has(key));
  if (sort === "new") keys.sort((a,b) => Number(Boolean(products[b].novelty)) - Number(Boolean(products[a].novelty)));
  if (sort === "asc" || sort === "desc") keys.sort((a,b) => {
    const x = products[a].price;
    const y = products[b].price;
    if (!x || !y) return Number(Boolean(y)) - Number(Boolean(x));
    return (x - y) * (sort === "asc" ? 1 : -1);
  });
  const filtered = Boolean(query || category || favoritesOnly);
  byId("browse").hidden = filtered;
  byId("catalogDelivery").hidden = Boolean(category);
  byId("categoryToolbar").hidden = !category;
  byId("categorySort").hidden = !category;
  const subcategories = Object.entries(siteCatalog.folders[category?.path]?.children || {});
  byId("subcategoryFilters").hidden = !subcategories.length;
  byId("subcategoryFilters").innerHTML = subcategories.length ? [["","Все товары"],...subcategories].map(([path,label]) =>
    '<button type="button" data-subcategory="' + escapeHTML(path) + '" aria-pressed="' + ((subcategory || "") === path) + '">' + escapeHTML(label) + '</button>'
  ).join("") : "";
  const title = subcategory ? siteCatalog.folders[category.path].children[subcategory] : category?.name;
  byId("categoryTitle").textContent = title || "";
  byId("categorySort").textContent = "⇅  " + ({asc:"Сначала дешевле",desc:"Сначала дороже",new:"Сначала новые"}[sort] || "По популярности");
  byId("productsTitle").hidden = Boolean(category && !query);
  byId("clearFilter").hidden = !filtered || Boolean(category);
  byId("saved").setAttribute("aria-pressed",String(favoritesOnly));
  byId("productsTitle").textContent = favoritesOnly ? "Избранное" : query ? "Результаты поиска" : title || "Все товары";
  const empty = favoritesOnly ? "В избранном пока нет товаров." : query ? "По этому запросу ничего не найдено." : "В этой категории пока нет товаров.";
  visibleProductKeys = keys;
  byId("catalogProducts").innerHTML = keys.slice(0,catalogLimit).map(key => productCard(key)).join("") || '<p class="empty-results">' + empty + '</p>';
  byId("loadMoreProducts").hidden = keys.length <= catalogLimit;
  renderStrip("personalProducts",["banana","onion","carrot","sourcream","milk25"]);
}

byId("loadMoreProducts").addEventListener("click",() => {
  const more = visibleProductKeys.slice(catalogLimit,catalogLimit + catalogPageSize);
  catalogLimit += catalogPageSize;
  byId("catalogProducts").insertAdjacentHTML("beforeend",more.map(key => productCard(key)).join(""));
  byId("loadMoreProducts").hidden = visibleProductKeys.length <= catalogLimit;
  byId("catalogProducts").querySelector('[data-product-card="' + more[0] + '"] h3 a')?.focus({preventScroll:true});
});

byId("subcategoryFilters").addEventListener("click",event => {
  const filter = event.target.closest("[data-subcategory]");
  if (!filter) return;
  subcategory = filter.dataset.subcategory || null;
  renderCatalog();
  byId("subcategoryFilters").querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
});

function updateProductAction(key) {
  for (const card of document.querySelectorAll('[data-product-card="' + key + '"]')) {
    card.querySelector(".item-action").innerHTML = productAction(key);
  }
  if (currentScreen === "product") renderProductAction();
}

function setBookmark(key,enabled) {
  if (!Object.hasOwn(products,key)) return;
  if (enabled) favorites.add(key);
  else favorites.delete(key);
  saveState();
  if (favoritesOnly) renderCatalog();
  for (const button of document.querySelectorAll('[data-bookmark="' + key + '"]')) button.setAttribute("aria-pressed",String(enabled));
  if (currentScreen === "product") updateProductBookmarks();
}

document.addEventListener("error",event => {
  const img = event.target;
  if (!(img instanceof HTMLImageElement) || !img.closest(".item-photo,.cart-item,.product-pictures")) return;
  if (img.dataset.photoFallback) {
    img.src = img.dataset.photoFallback;
    delete img.dataset.photoFallback;
  } else if (img.getAttribute("src") !== productPlaceholder) {
    img.src = productPlaceholder;
  }
},true);

function renderStrip(id,keys) {
  const target = byId(id);
  const offset = target.scrollLeft;
  target.innerHTML = keys.map((key,index) => productCard(key,index < 3)).join("");
  target.scrollLeft = offset;
}

function renderCart() {
  const {sum,bag,promo,total} = cartTotals();
  const count = Object.values(quantities).reduce((total,qty) => total + qty,0);
  byId("dockCount").textContent = count + (promo ? 1 : 0) || "";
  byId("dockTotal").textContent = money(sum + promo);
  byId("headerTotal").textContent = money(total);
  byId("editNotice").hidden = !editOrderId;
  byId("editNoticeText").textContent = editOrderId ? "Изменение заказа №" + editOrderId : "";
  const standard = Object.entries(quantities).filter(([,count]) => count > 0).map(([key]) => {
    const product = products[key];
    const link = ' href="#product/' + key + '" data-open-product="' + key + '"';
    return '<div class="cart-item"><a' + link + ' tabindex="-1" aria-label="' + escapeHTML(product.name) + '">' + productImage(key) + '</a>' +
      '<div><a class="name"' + link + '>' + escapeHTML(product.name) + '</a><span class="unit-price">' + escapeHTML(product.list) +
      '</span></div>' + quantityControls(key,true) + '</div>';
  }).join("");
  const promoLink = ' href="#product/' + selectedPromo + '" data-open-product="' + selectedPromo + '"';
  const promoRow = promo ? '<div class="cart-item"><a' + promoLink + ' tabindex="-1" aria-label="' + escapeHTML(products[selectedPromo].name) + '">' +
    productImage(selectedPromo) + '</a><div><a class="name"' + promoLink + '>' + escapeHTML(products[selectedPromo].name) +
    '</a><span class="unit-price campaign-unit">1 ₽ по акции</span></div><button class="text-button" data-remove-promo aria-label="Убрать новинку за 1 ₽">Убрать</button></div>' : "";
  byId("cartProducts").innerHTML = standard + promoRow || '<p class="comment">В корзине пока ничего нет. <a class="text-button" href="#add-more">Выбрать товары</a></p>';
  document.querySelector(".bag-line").hidden = !bag;
  renderStrip("suggestions",suggestionKeys);
  const row = (label,cents,extra = "") => '<div class="total-row ' + extra + '"><span>' + label + '</span><span>' + money(cents) + '</span></div>';
  byId("totals").innerHTML = row("Товары",sum) + (promo ? row("Новинка по акции",promo) : "") + row("Доставка",0) + row("Упаковка",bag) + row("Сумма к оплате",total,"total") + '<p class="weight-note">Сумма может измениться из-за весовых товаров</p>';
  byId("checkout").disabled = !count;
  byId("checkout").textContent = editOrderId ? "Продолжить изменение заказа" : "Продолжить оформление";
  renderCampaign();
}

function changeQuantity(key,delta) {
  if (!Object.hasOwn(products,key) || (delta > 0 && products[key].available === false)) return;
  const before = campaignState();
  const previous = quantities[key] || 0;
  const count = Math.min(99,Math.max(0,previous + delta));
  if (count === previous) return;
  if (count) quantities[key] = count;
  else delete quantities[key];
  offerMessage = "";
  revalidatePromo();
  saveState();
  renderCart();
  updateProductAction(key);
  animateDock();
  const after = campaignState();
  recordEvent("cart_changed",{product:key,from:before.sum});
  if (before.reason === "threshold" && after.eligible) {
    recordEvent("eligibility",{from:before.sum});
  }
}

function updateCampaignConditions() {
  revalidatePromo();
  saveState();
  renderCart();
  renderDemoPanel();
}

function replaceDraft(items) {
  quantities = cleanQuantities(items);
  selectedPromo = null;
  offerMessage = "";
  saveState();
  renderCart();
  renderCatalog();
}

function reset() {
  runNumber += 1;
  exitOrderEdit(false);
  region = "moscow";
  buyerProfile = "target";
  active = true;
  inventoryMode = "all";
  resetCheckoutDetails();
  clearFilter();
  replaceDraft(starter);
  renderDemoPanel();
  go("#catalog");
}

function clearFilter() {
  byId("search").value = "";
  category = null;
  subcategory = null;
  favoritesOnly = false;
  renderCatalog();
}

function showDialog(title,html,{sheet = false,campaign = false} = {}) {
  const dialog = byId("dialog");
  if (dialog.open) dialog.close();
  dialog.classList.toggle("sheet",sheet);
  dialog.classList.toggle("campaign-sheet",campaign);
  delete dialog.dataset.campaignOrigin;
  byId("dialogTitle").textContent = title;
  byId("dialogBody").innerHTML = html;
  dialog.showModal();
  dialog.scrollTop = 0;
}

function go(hash) {
  if (location.hash === hash) showRoute();
  else location.hash = hash;
}

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

function animateScreen(screen,back) {
  if (reducedMotion.matches || typeof screen.animate !== "function") return;
  screen.animate([{opacity:.55,translate:(back ? "-14px" : "14px") + " 0"},{opacity:1,translate:"0 0"}],
    {duration:230,easing:"cubic-bezier(.2,.72,.22,1)"});
}

function animateDock() {
  const amount = byId("dockTotal");
  if (reducedMotion.matches || !amount.animate) return;
  amount.animate([{opacity:.5,transform:"translateY(3px)"},{opacity:1,transform:"translateY(0)"}],{duration:230,easing:"ease-out"});
}

function showRoute() {
  const hash = location.hash;
  const productKey = hash.startsWith("#product/") ? hash.slice(9) : null;
  const order = hash.startsWith("#order/") ? orders.find(entry => "#order/" + entry.id === hash) : null;
  const screen = productKey && Object.hasOwn(products,productKey) ? "product" :
    hash === "#address" ? "address" : hash === "#cart" || hash === "#promo" ? "cart" :
      hash === "#profile" ? "profile" : order ? "order" : "catalog";
  const previous = currentScreen;
  if (previous === "catalog" && screen !== previous) catalogScroll = byId("catalogPage").scrollTop;
  if (previous === "cart" && screen === "product") cartProductScroll = byId("cartPage").scrollTop;
  if (previous === "product" && (screen !== previous || productKey !== openProductKey)) {
    byId("productStatus").hidden = true;
    if (byId("dialog").open) byId("dialog").close();
  }
  const productChanged = screen === "product" && productKey !== openProductKey;
  for (const name of ["catalog","cart","address","profile","order","product"]) byId(name + "Page").hidden = screen !== name;
  byId("navigation").hidden = screen === "cart" || screen === "address";
  byId("navCatalog").setAttribute("aria-current",screen === "catalog" || screen === "product" ? "page" : "false");
  byId("navProfile").setAttribute("aria-current",screen === "profile" || screen === "order" ? "page" : "false");
  currentScreen = screen;
  renderCampaign();
  if (screen === "product") {
    renderProduct(productKey);
  } else if (screen === "address") {
    loadAddressForm();
    byId("addressTitle").focus({preventScroll:true});
  } else if (screen === "order") {
    renderOrder(order);
    byId("orderPage").scrollTop = 0;
    byId("orderTitle").focus({preventScroll:true});
  } else if (screen === "profile") {
    renderProfile();
    byId("profilePage").scrollTop = 0;
    byId("profileTitle").focus({preventScroll:true});
  } else if (screen === "cart") {
    if (previous === "product" && returningFromProduct) byId("cartPage").scrollTop = cartProductScroll;
    else if (hash === "#promo" && byId("offerPanel")) focusCampaign();
    else if (previous !== "address") {
      byId("cartPage").scrollTop = 0;
      byId("cartTitle").focus({preventScroll:true});
    }
  } else if (previous === "product" && returningFromProduct) {
    byId("catalogPage").scrollTop = catalogScroll;
    byId("catalogPage").querySelector('h3 [data-open-product="' + openProductKey + '"]')?.focus({preventScroll:true});
  } else if (hash === "#add-more") {
    clearFilter();
    byId("catalogPage").scrollTop = Math.max(0,byId("browse").offsetTop - byId("catalogDelivery").parentElement.offsetHeight);
  } else if (hash === "#find") {
    byId("catalogPage").scrollTop = 0;
    byId("search").focus();
  } else {
    byId("catalogPage").scrollTop = catalogScroll;
  }
  if (screen !== previous || productChanged) animateScreen(byId(screen + "Page"),returningFromProduct || (previous !== "catalog" && screen === "catalog"));
  returningFromProduct = false;
  recordCampaignView();
}

installCatalogSections();
byId("categories").innerHTML = catalogTiles.map((tile,i) =>
  '<button type="button" data-category="' + i + '" aria-label="' + escapeHTML(tile.name) + '">' +
  (tile.image ? '<img src="' + tile.image + '" width="134" height="94" alt="">' : '<span class="plain-tile">' + escapeHTML(tile.name) + '</span>') + '</button>'
).join("");

byId("categories").addEventListener("click",event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  categoryHomeScroll = byId("catalogPage").scrollTop;
  category = catalogTiles[Number(button.dataset.category)];
  subcategory = null;
  renderCatalog();
  byId("catalogPage").scrollTop = 0;
  byId("categoryBack").focus({preventScroll:true});
  animateScreen(byId("catalogList"),false);
});
byId("search").addEventListener("input",() => {
  favoritesOnly = false;
  renderCatalog();
  byId("catalogPage").scrollTop = 0;
});
byId("clearFilter").addEventListener("click",clearFilter);
byId("categoryBack").addEventListener("click",() => {
  clearFilter();
  byId("catalogPage").scrollTop = categoryHomeScroll;
  animateScreen(byId("browse"),true);
});
byId("categorySort").addEventListener("click",() => byId("filters").click());
byId("saved").addEventListener("click",() => {
  favoritesOnly = !favoritesOnly;
  category = null;
  subcategory = null;
  byId("search").value = "";
  renderCatalog();
  byId("catalogPage").scrollTop = 0;
});
byId("filters").addEventListener("click",() => {
  showDialog("Настройки каталога",'<label>Сортировка<select id="sort"><option value="default">Рекомендуем</option><option value="asc">Сначала дешевле</option><option value="desc">Сначала дороже</option><option value="new">Сначала новые</option></select></label>' +
    '<button class="green" id="saveSort">Применить</button>' +
    (presentationMode ? '' : '<button class="text-button" id="demoSettings">Настройки демо</button>'));
  byId("sort").value = sort;
  byId("saveSort").onclick = () => {
    sort = byId("sort").value;
    renderCatalog();
    byId("dialog").close();
    if (!byId("catalogList").hidden) byId("catalogList").scrollIntoView({block:"start"});
  };
  byId("demoSettings")?.addEventListener("click",() => {
    byId("dialog").close();
    showDemoPanel();
  });
});

byId("personalAll").addEventListener("click",() => byId("catalogList").scrollIntoView({block:"start"}));

for (const id of ["catalogProducts","cartProducts","suggestions","personalProducts","productContent"]) {
  byId(id).addEventListener("click",event => {
    const button = event.target.closest("button");
    if (!button) return;
    const {key,change,bookmark} = button.dataset;
    if (key) {
      changeQuantity(key,Number(change));
      const next = byId(id).querySelector('[data-key="' + key + '"][data-change="' + change + '"]') || byId(id).querySelector('[data-key="' + key + '"]');
      next?.focus({preventScroll:true});
    }
    if (bookmark) {
      setBookmark(bookmark,!favorites.has(bookmark));
      byId(id).querySelector('[data-bookmark="' + bookmark + '"]')?.focus({preventScroll:true});
    }
    if (button.hasAttribute("data-remove-promo")) {
      setPromo(null);
      renderCart();
      focusCampaign();
    }
  });
}
byId("scan").addEventListener("click",() => showDialog("Сканирование штрихкода","В демо доступен поиск по названию товара."));
byId("share").addEventListener("click",() => showDialog("Поделиться корзиной","Корзина доступна в текущей демонстрации."));
byId("emptyCart").addEventListener("click",() => {
  showDialog("Очистить корзину?",'<p>Все товары будут удалены из демозаказа.</p><button class="green" id="confirmEmpty">Очистить корзину</button>');
  byId("confirmEmpty").onclick = () => {
    setPromo(null);
    replaceDraft({});
    byId("dialog").close();
  };
});
byId("closeDialog").onclick = () => byId("dialog").close();
byId("promoCode").addEventListener("input",event => byId("applyCode").disabled = !event.target.value.trim());
byId("promoForm").addEventListener("submit",event => {
  event.preventDefault();
  byId("codeMessage").hidden = false;
  byId("codeMessage").textContent = "Для новинки за 1 ₽ промокод не нужен.";
});
function selectPromoTab(coupons) {
  byId("couponTab").setAttribute("aria-pressed",String(coupons));
  byId("promocodeTab").setAttribute("aria-pressed",String(!coupons));
  byId("promoForm").hidden = coupons;
  byId("codeMessage").hidden = !coupons;
  byId("codeMessage").textContent = coupons ? "Нет доступных купонов" : "";
}
byId("couponTab").onclick = () => selectPromoTab(true);
byId("promocodeTab").onclick = () => selectPromoTab(false);

const infoSections = {
  holiday:["С праздником, мама!","Праздничная подборка показана на экране каталога."],
  card:["Моя карта","Карта лояльности появится в приложении после входа в профиль."],
  shops:["Магазины","Демонстрация проходит в режиме доставки."],
  support:["Поддержка","Это учебный прототип корзины ВкусВилла."],
  gifts:["Получайте подарки","Предложение витрины подарков показано для демонстрации интерфейса."],
  charity:["Помочь","Демонстрация сценария пожертвования."]
};
document.querySelector(".phone").addEventListener("click",event => {
  const target = event.target.closest("[data-info]");
  if (!target) return;
  if (target.dataset.info === "discount") { go("#promo"); return; }
  if (target.dataset.info === "history") { setProfileTab("purchases"); go("#profile"); return; }
  showDialog(...infoSections[target.dataset.info]);
});
window.addEventListener("hashchange",showRoute);
