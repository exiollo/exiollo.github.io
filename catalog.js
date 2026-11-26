let category = null;
let favoritesOnly = false;
let sort = "default";
let catalogScroll = 0;
let currentScreen = "catalog";
const normalKeys = Object.keys(products);
const statusTemplate = byId("statusTemplate");
for (const slot of document.querySelectorAll("[data-status-slot]")) {
  slot.replaceWith(statusTemplate.content.cloneNode(true));
}

function quantityControls(key,showTotal) {
  const product = products[key];
  const count = quantities[key] || 0;
  const label = product.kg ? rubles.format(product.kg * count) + " кг" : count + " шт";
  return '<div class="qty"><button data-change="-1" data-key="' + key + '" aria-label="Убрать: ' + product.name + '">−</button>' +
    '<span>' + label + (showTotal ? '<small>' + money(product.price * count) + '</small>' : '') + '</span>' +
    '<button data-change="1" data-key="' + key + '" aria-label="Добавить: ' + product.name + '">+</button></div>';
}

function productCard(key,eager = false) {
  const product = products[key];
  let action = '<button class="green" data-key="' + key + '" data-change="1" aria-label="В корзину: ' + product.name + '">В корзину</button>';
  if (quantities[key]) action = quantityControls(key,false);
  return '<article class="item-card"><div class="item-media"><img src="' + imageFor(key) + '" loading="' + (eager ? "eager" : "lazy") + '" alt="">' +
    '<button class="bookmark" type="button" data-bookmark="' + key + '" aria-label="Избранное: ' + product.name + '" aria-pressed="' + favorites.has(key) + '"><svg class="ui-icon" aria-hidden="true"><use href="#ui-bookmark"></use></svg></button></div>' +
    '<div class="item-info">' +
    (product.rating ? '<span class="rating">★ ' + product.rating + '</span>' : '') +
    '<b class="item-price' + (product.novelty ? ' is-new' : '') + '">' + product.list + '</b>' +
    (product.novelty ? '<span class="new-label">Новинка</span>' : '') +
    '<h3>' + product.name + '</h3>' +
    (product.stock ? '<small>В наличии ' + product.stock + ' шт</small>' : '') +
    '</div><div class="item-action">' + action + '</div></article>';
}

function renderCatalog() {
  const query = byId("search").value.trim().toLocaleLowerCase("ru-RU").replaceAll("ё","е");
  let keys = category ? [...category.keys] : [...normalKeys];
  if (query) keys = keys.filter(key => products[key].name.toLocaleLowerCase("ru-RU").replaceAll("ё","е").includes(query));
  if (favoritesOnly) keys = keys.filter(key => favorites.has(key));
  if (sort !== "default") keys.sort((a,b) => (products[a].price - products[b].price) * (sort === "asc" ? 1 : -1));
  const filtered = Boolean(query || category || favoritesOnly);
  byId("browse").hidden = filtered;
  byId("catalogDelivery").hidden = Boolean(category);
  byId("categoryToolbar").hidden = !category;
  byId("categorySort").hidden = !category;
  byId("categoryTitle").textContent = category?.name || "";
  byId("categorySort").textContent = "⇅  " + (sort === "asc" ? "Сначала дешевле" : sort === "desc" ? "Сначала дороже" : "По популярности");
  byId("productsTitle").hidden = Boolean(category && !query);
  byId("clearFilter").hidden = !filtered || Boolean(category);
  byId("saved").setAttribute("aria-pressed",String(favoritesOnly));
  byId("productsTitle").textContent = favoritesOnly ? "Избранное" : query ? "Результаты поиска" : category?.name || "Подобрали для вас";
  const empty = favoritesOnly ? "В избранном пока нет товаров." : category?.keys.length === 0 ? "В демо для этой категории пока нет товаров." : "По этому запросу ничего не найдено.";
  byId("catalogProducts").innerHTML = keys.map(key => productCard(key)).join("") || '<p class="empty-results">' + empty + '</p>';
  renderStrip("personalProducts",["banana","onion","carrot","sourcream","milk25"]);
}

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
    return '<div class="cart-item"><img src="' + imageFor(key) + '" alt=""><div><div class="name">' + product.name + '</div><span class="unit-price">' + product.list + '</span></div>' + quantityControls(key,true) + '</div>';
  }).join("");
  const promoRow = promo ? '<div class="cart-item"><img src="' + imageFor(selectedPromo) + '" alt=""><div><div class="name">' + products[selectedPromo].name + '</div><span class="unit-price campaign-unit">1 ₽ по акции</span></div><button class="text-button" data-remove-promo aria-label="Убрать новинку за 1 ₽">Убрать</button></div>' : "";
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
  if (!Object.hasOwn(products,key)) return;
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
  renderCatalog();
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

function showRoute() {
  const hash = location.hash;
  const order = hash.startsWith("#order/") ? orders.find(entry => "#order/" + entry.id === hash) : null;
  const screen = hash === "#address" ? "address" : hash === "#cart" || hash === "#promo" ? "cart" : hash === "#profile" ? "profile" : order ? "order" : "catalog";
  if (currentScreen === "catalog" && screen !== "catalog") catalogScroll = byId("catalogPage").scrollTop;
  for (const name of ["catalog","cart","address","profile","order"]) byId(name + "Page").hidden = screen !== name;
  byId("navigation").hidden = screen === "cart" || screen === "address";
  byId("navCatalog").setAttribute("aria-current",screen === "catalog" ? "page" : "false");
  byId("navProfile").setAttribute("aria-current",screen === "profile" || screen === "order" ? "page" : "false");
  const previous = currentScreen;
  currentScreen = screen;
  renderCampaign();
  if (screen === "address") {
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
    if (hash === "#promo" && byId("offerPanel")) focusCampaign();
    else if (previous !== "address") {
      byId("cartPage").scrollTop = 0;
      byId("cartTitle").focus({preventScroll:true});
    }
  } else if (hash === "#add-more") {
    clearFilter();
    byId("personalProducts").scrollIntoView({block:"center"});
    byId("catalogPage").scrollTop = Math.max(0,byId("browse").offsetTop - byId("catalogDelivery").parentElement.offsetHeight);
  } else if (hash === "#find") {
    byId("catalogPage").scrollTop = 0;
    byId("search").focus();
  } else {
    byId("catalogPage").scrollTop = catalogScroll;
  }
  recordCampaignView();
}

byId("categories").innerHTML = catalogTiles.map((tile,i) =>
  '<button data-category="' + i + '" aria-label="' + tile.name + '"><img src="' + tile.image + '" width="134" height="94" alt=""></button>'
).join("");

byId("categories").addEventListener("click",event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  catalogScroll = byId("catalogPage").scrollTop;
  category = catalogTiles[Number(button.dataset.category)];
  renderCatalog();
  byId("catalogPage").scrollTop = 0;
  byId("categoryBack").focus({preventScroll:true});
});
byId("search").addEventListener("input",() => {
  favoritesOnly = false;
  renderCatalog();
  byId("catalogPage").scrollTop = 0;
});
byId("clearFilter").addEventListener("click",clearFilter);
byId("categoryBack").addEventListener("click",() => {
  clearFilter();
  byId("catalogPage").scrollTop = catalogScroll;
});
byId("categorySort").addEventListener("click",() => byId("filters").click());
byId("saved").addEventListener("click",() => {
  favoritesOnly = !favoritesOnly;
  category = null;
  byId("search").value = "";
  renderCatalog();
  byId("catalogPage").scrollTop = 0;
});
byId("filters").addEventListener("click",() => {
  showDialog("Настройки каталога",'<label>Сортировка<select id="sort"><option value="default">Рекомендуем</option><option value="asc">Сначала дешевле</option><option value="desc">Сначала дороже</option></select></label>' +
    '<button class="green" id="saveSort">Применить</button><button class="text-button" id="demoSettings">Настройки демо</button>');
  byId("sort").value = sort;
  byId("saveSort").onclick = () => {
    sort = byId("sort").value;
    renderCatalog();
    byId("dialog").close();
    if (!byId("catalogList").hidden) byId("catalogList").scrollIntoView({block:"start"});
  };
  byId("demoSettings").onclick = () => {
    byId("dialog").close();
    showDemoPanel();
  };
});

byId("personalAll").addEventListener("click",() => byId("catalogList").scrollIntoView({block:"start"}));

for (const id of ["catalogProducts","cartProducts","suggestions","personalProducts"]) {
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
      if (favorites.has(bookmark)) favorites.delete(bookmark);
      else favorites.add(bookmark);
      saveState();
      renderCatalog();
      renderCart();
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
