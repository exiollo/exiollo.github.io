const campaignVariants = {
  photo:{name:"Главная новинка",placement:"offerTop",description:"Запеканка «Тирамису» на первом плане. Сердечко, звёздочки и маленькие фото трёх других новинок."},
  goal:{name:"До новинки",placement:"offerTop",description:"Крупно показано, сколько осталось до новинки. На шкале отмечена цель."},
  tiles:{name:"Витрина за 1 ₽",placement:"offerTop",description:"Четыре товарных купона видны сразу. Нажатие на фото открывает подборку с выбранной позицией."},
  addon:{name:"Новинка к заказу",placement:"offerAfterItems",description:"Фото, цена и быстрое добавление в одной строке после товаров. Остальные вкусы доступны в подборке."},
  strip:{name:"Напоминание о новинке",placement:"offerPinned",description:"Компактная полоска с фото, прогрессом и кнопкой остаётся внизу при прокрутке корзины."},
  task:{name:"Цель и награда",placement:"offerTop",description:"Условие заказа и прогресс сверху. Новинка и её цена выделены в отдельном блоке ниже."},
  dock:{name:"Ценник на 1 ₽",placement:"offerTop",description:"Цена крупным шрифтом на тёмно-зелёном фоне рядом с фото товара."},
  shelf:{name:"Полка новинок",placement:"offerMiddle",description:"Прокручиваемая подборка новинок с отдельной кнопкой для каждого товара."}
};

const campaignPlacements = {
  auto:{name:"Рекомендуемое"},
  offerTop:{name:"Над списком товаров"},
  offerAfterItems:{name:"Сразу после товаров"},
  offerMiddle:{name:"Перед рекомендациями"}
};

const retiredDesigns = {top:"goal",ticket:"tiles",total:"task",prompt:"goal",list:"tiles",review:"addon"};
if (!Object.hasOwn(campaignVariants,variant)) variant = Object.hasOwn(retiredDesigns,variant) ? retiredDesigns[variant] : "photo";
if (!Object.hasOwn(campaignPlacements,campaignPlacement)) campaignPlacement = "auto";

const heartIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 17.3 3.5 11A4.3 4.3 0 0 1 10 5.4 4.3 4.3 0 0 1 16.5 11Z"/></svg>';
const sparkleIcon = '<svg class="offer-sparkles" viewBox="0 0 60 55" aria-hidden="true"><path d="M38 2c1.5 10 4 12.5 14 14-10 1.5-12.5 4-14 14-1.5-10-4-12.5-14-14 10-1.5 12.5-4 14-14ZM11 29c.9 6 2.3 7.4 8.3 8.3-6 .9-7.4 2.3-8.3 8.3-.9-6-2.3-7.4-8.3-8.3 6-.9 7.4-2.3 8.3-8.3Z"/><circle cx="48" cy="39" r="2.4"/></svg>';
const giftIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13m0-13H8.8A2.1 2.1 0 1 1 11 4.6L12 7Zm0 0h3.2A2.1 2.1 0 1 0 13 4.6L12 7Z"/></svg>';
const tickIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
const infoIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M10 9v4m0-7h.01"/></svg>';
const ruleText = "Одна новинка на заказ. Доставка, упаковка и акционная новинка не входят в порог.";
const thresholdLabel = money(threshold).replace(" ₽","\u00a0₽");
const promoPriceLabel = money(promoPrice);
const offerLabel = "Новинка за " + promoPriceLabel;
const offerCondition = "При заказе от " + thresholdLabel;
const deliveryProgressLabel = "Сумма товаров для акции";
let lastCampaignView = "";
let campaignVisit = 0;

function currentCampaignPlacement() {
  return campaignPlacement === "auto" ? campaignVariants[variant].placement : campaignPlacement;
}

function liveCampaignData() {
  return {...campaignState(),selected:selectedPromo,notice:offerMessage};
}

function campaignStatus(data) {
  if (data.selected) return varieties[data.selected].short + " в корзине";
  if (data.reason === "region") return "Акция действует в Москве";
  if (data.reason === "ended") return "Акция завершилась";
  if (data.reason === "stock") return "Новинки закончились";
  if (data.reason === "threshold") return "До новинки осталось " + money(data.remaining);
  return "Можно выбрать одну новинку";
}

function shortCampaignStatus(data) {
  return data.reason === "threshold" ? "Ещё " + money(data.remaining) : campaignStatus(data);
}

function featuredKey(data) {
  return data.selected || data.available[0] || variantKeys[0];
}

function noveltyName(key) {
  return key === "tiramisu" ? "Запеканка «Тирамису»" : varieties[key].short;
}

function noveltyPhoto(key) {
  return '<img src="' + imageFor(key) + '" alt="" data-novelty-photo="' + key + '">';
}

function campaignHeading(id,title = offerLabel) {
  return '<h2 id="' + id + '" tabindex="-1">' + title + '</h2>';
}

function priceTag(key) {
  const originalPrice = money(products[key].price);
  return '<span class="campaign-price"><strong>' + promoPriceLabel + '</strong><del aria-label="Обычная цена ' +
    originalPrice + '">' + originalPrice + '</del></span>';
}

function showCampaignProgress(data) {
  return data.eligible || data.reason === "threshold";
}

function amountProgress(data) {
  const filled = Math.min(data.sum,threshold);
  return '<div class="progress campaign-meter" role="progressbar" aria-label="' + deliveryProgressLabel +
    '" aria-valuemin="0" aria-valuemax="' + threshold / 100 + '" aria-valuenow="' + filled / 100 +
    '" style="--filled:' + filled / threshold * 100 + '%"><div></div></div>';
}

function campaignProgress(data) {
  const label = campaignStatus(data);
  if (!showCampaignProgress(data)) return '<p class="campaign-progress-label">' + label + '</p>';
  return '<div class="campaign-progress-label"><strong>' + label + '</strong><span>' + money(data.sum) + ' / ' + thresholdLabel + '</span></div>' +
    amountProgress(data);
}

function campaignAction(data,{compact = false,choose = "Выбрать за " + promoPriceLabel} = {}) {
  const style = compact ? "campaign-small-action" : "green";
  if (data.reason === "threshold") return '<a class="' + style + ' campaign-browse" href="#add-more" data-campaign-browse>В каталог</a>';
  if (!data.eligible) return "";
  const label = data.selected ? (compact ? "Заменить" : "Заменить новинку") : choose;
  return '<button class="' + style + '" type="button" data-campaign-action="choose">' + label + '</button>';
}

function campaignNote(data) {
  return data.notice ? '<p class="offer-note" role="status">' + data.notice + '</p>' : "";
}

function photoCard(data,id) {
  const key = featuredKey(data);
  const others = heroAlternatives ? data.available.filter(item => item !== key) : [];
  const photos = others.map(item => '<button class="offer-avatar" type="button" data-preview-novelty="' + item + '" aria-label="Посмотреть: ' +
    noveltyName(item) + '">' + noveltyPhoto(item) + '</button>').join("");
  return '<div class="offer-head"><span class="offer-label">' + heartIcon + ' Попробуйте новинку</span><span class="offer-goal">от ' + thresholdLabel + '</span></div>' +
    '<div class="offer-product"><div class="offer-art">' + noveltyPhoto(key) + sparkleIcon + '</div><div class="offer-copy">' +
    campaignHeading(id) + '<p class="offer-flavor">' + noveltyName(key) + '</p>' + priceTag(key) +
    (photos ? '<div class="offer-alternatives"><div class="offer-avatars">' + photos + '</div><span>Ещё ' + others.length + ' на выбор</span></div>' : '') +
    '</div></div>' + campaignProgress(data) + campaignAction(data) + campaignNote(data);
}

function goalCard(data,id) {
  const locked = data.reason === "threshold";
  const key = featuredKey(data);
  const hasProgress = showCampaignProgress(data);
  const message = data.eligible && !data.selected ? "Выберите одну новинку из подборки." : campaignStatus(data);
  return '<div class="goal-head"><span class="goal-mark">' + giftIcon + '</span>' + campaignHeading(id) +
    (data.eligible ? '<span class="goal-badge">' + tickIcon + ' Порог достигнут</span>' : '') + '</div>' +
    '<div class="goal-hero"><div class="goal-copy">' +
    (hasProgress ? '<strong class="goal-amount">' + (locked ? 'Ещё ' + money(data.remaining) : money(data.sum)) + '</strong>' +
      '<p>' + (locked ? "До порога " + thresholdLabel : "Товары в заказе") + '</p>' : '<strong class="goal-state">' + message + '</strong>') +
    '</div><div class="goal-art">' + noveltyPhoto(key) + '</div></div>' +
    (hasProgress ? amountProgress(data) +
      '<div class="goal-labels"><span>' + (locked ? "Товары на " + money(data.sum) : message) +
      '</span>' + (locked ? '' : '<span>Порог ' + thresholdLabel + '</span>') + '</div>' : '') +
    campaignAction(data) + campaignNote(data);
}

function couponTile(key,data) {
  const unavailable = !data.available.includes(key) || !showCampaignProgress(data);
  const chosen = data.selected === key;
  const status = chosen ? "В корзине" : !data.available.includes(key) ? "Нет в наличии" : "Недоступно";
  return '<button type="button" class="coupon-tile' + (chosen ? " is-chosen" : "") + '" data-preview-novelty="' + key + '"' +
    (unavailable || chosen ? ' disabled' : '') + '><span class="coupon-image">' + noveltyPhoto(key) +
    '<strong class="coupon-price">' + promoPriceLabel + '</strong></span><span class="coupon-name">' + noveltyName(key) + '</span>' +
    (unavailable || chosen ? '<small>' + status + '</small>' : '') + '</button>';
}

function couponGridCard(data,id) {
  return '<div class="campaign-section-head">' + campaignHeading(id,"Витрина за " + promoPriceLabel) +
    '<p class="campaign-condition">Одна новинка на выбор ' + offerCondition.toLowerCase() + '</p></div>' +
    '<div class="coupon-grid">' + variantKeys.map(key => couponTile(key,data)).join("") + '</div>' +
    '<p class="campaign-status">' + campaignStatus(data) + '</p>' + campaignAction(data) + campaignNote(data);
}

function addonCard(data,id) {
  const key = featuredKey(data);
  const directAdd = data.eligible && !data.selected;
  const action = directAdd
    ? '<button class="campaign-small-action" type="button" data-campaign-product="' + key + '" aria-label="Добавить за ' + promoPriceLabel + ' · ' + noveltyName(key) + '">Добавить</button>'
    : campaignAction(data,{compact:true});
  return '<div class="addon-row"><span class="addon-image">' + noveltyPhoto(key) + '</span><div class="addon-copy">' +
    campaignHeading(id,noveltyName(key)) + priceTag(key) +
    (data.selected ? '<span class="addon-selected">' + tickIcon + ' В корзине</span>' : '') + '</div>' + action + '</div>' +
    '<div class="addon-foot"><div><p class="campaign-condition">' + offerCondition + '</p><strong>' +
    (data.selected ? "Одна новинка на заказ" : shortCampaignStatus(data)) + '</strong></div>' +
    (directAdd && data.available.length > 1 ? '<button class="text-button" type="button" data-campaign-action="choose">Выбрать другую</button>' : '') +
    '</div>' + campaignNote(data);
}

function stripCard(data,id) {
  return '<div class="strip-row"><span class="strip-photo">' + noveltyPhoto(featuredKey(data)) +
    '</span><div class="strip-copy">' + campaignHeading(id) + '<p>' + shortCampaignStatus(data) +
    (data.reason === "threshold" ? ' · от ' + thresholdLabel : '') + '</p></div>' +
    campaignAction(data,{compact:true,choose:"Выбрать"}) + '</div>' +
    (showCampaignProgress(data) ? amountProgress(data) : '') + campaignNote(data);
}

function taskCard(data,id) {
  const key = featuredKey(data);
  return '<div class="task-head"><span class="task-icon">' + (data.eligible ? tickIcon : giftIcon) + '</span><div>' +
    campaignHeading(id,"Соберите заказ от " + thresholdLabel) + '<p>' + shortCampaignStatus(data) +
    '</p></div><img class="task-guest" src="brand/campaign-guest.png" alt=""></div>' +
    (showCampaignProgress(data) ? amountProgress(data) : '') +
    '<div class="task-reward"><div><strong>' + offerLabel + '</strong><p>' + noveltyName(key) + '</p>' +
    (data.available.length > 1 && !data.selected ? '<p>Одна из ' + data.available.length + ' на выбор</p>' : '') +
    '</div><div class="task-photo">' + noveltyPhoto(key) + '</div></div>' +
    campaignAction(data) + campaignNote(data);
}

function priceCard(data,id) {
  const key = featuredKey(data);
  return '<div class="price-poster"><div><p class="campaign-kicker">Новинка на пробу</p>' +
    '<h2 id="' + id + '" tabindex="-1" class="poster-price" aria-label="' + offerLabel + '">1<span>₽</span></h2>' +
    '<span class="poster-condition">' + offerCondition + '</span></div><figure>' + noveltyPhoto(key) +
    '<figcaption>' + noveltyName(key) + ' <del>' + money(products[key].price) + '</del></figcaption></figure></div>' +
    '<div class="poster-foot"><strong>' + campaignStatus(data) + '</strong>' + campaignAction(data,{compact:true,choose:"Выбрать"}) + '</div>' + campaignNote(data);
}

function productChoice(key,data) {
  const chosen = data.selected === key;
  const inStock = data.available.includes(key);
  const label = chosen ? "В корзине" : !inStock ? "Нет в наличии" : data.eligible ? "Добавить за " + promoPriceLabel : data.reason === "threshold" ? "От " + thresholdLabel : "Недоступно";
  return '<article class="campaign-product-choice' + (chosen ? ' is-chosen' : '') + '"><div class="shelf-media">' + noveltyPhoto(key) + '</div>' +
    '<strong>' + noveltyName(key) + '</strong>' + priceTag(key) + '<button class="green" type="button" data-campaign-product="' + key +
    '" aria-label="' + label + ' · ' + noveltyName(key) + '"' + (!data.eligible || !inStock || chosen ? ' disabled' : '') + '>' + label + '</button></article>';
}

function shelfCard(data,id) {
  return '<div class="shelf-heading">' + campaignHeading(id,"Полка новинок") + '<span>' + promoPriceLabel + ' за одну</span></div>' +
    '<p class="campaign-condition">' + offerCondition + '</p><div class="campaign-carousel" tabindex="0" aria-label="Четыре новинки">' +
    variantKeys.map(key => productChoice(key,data)).join("") + '</div>' +
    '<p class="campaign-status">' + campaignStatus(data) + '</p>' + (!data.eligible ? campaignAction(data) : '') + campaignNote(data);
}

const campaignRenderers = {photo:photoCard,goal:goalCard,tiles:couponGridCard,addon:addonCard,strip:stripCard,task:taskCard,dock:priceCard,shelf:shelfCard};

function renderPromoCard(key,data,panelId,titleId) {
  if (data.reason === "region") return "";
  const state = data.eligible ? "ready" : data.reason === "threshold" ? "progress" : "unavailable";
  return '<section id="' + panelId + '" class="campaign-card campaign-' + key + '" data-campaign-state="' + state +
    '" aria-labelledby="' + titleId + '">' + campaignRenderers[key](data,titleId) +
    '<button type="button" class="campaign-rules" data-campaign-action="rules" aria-haspopup="dialog">' +
    infoIcon + ' Как это работает</button></section>';
}

function campaignRows(data,draft) {
  const rows = variantKeys.map(key => {
    const inStock = data.available.includes(key);
    const canChoose = data.eligible && inStock;
    return '<label class="campaign-radio">' + noveltyPhoto(key) + '<span><strong>' + noveltyName(key) + '</strong><small>' +
      (inStock ? varieties[key].caption : "Нет в наличии") + '</small>' + priceTag(key) + '</span>' +
      '<input type="radio" name="novelty" value="' + key + '"' + (draft === key && canChoose ? ' checked' : '') + (!canChoose ? ' disabled' : '') + '></label>';
  }).join("");
  return '<form class="campaign-form" data-choice-form><div class="campaign-radio-list" role="group" aria-label="Новинки по акции">' + rows + '</div>' +
    (data.eligible ? '<button class="green" type="submit"' + (draft ? '' : ' disabled') + '>' + (data.selected ? "Сохранить выбор" : "Добавить за " + promoPriceLabel) +
      '</button>' : campaignAction(data)) +
    (data.selected ? '<button class="text-button campaign-remove" type="button" data-campaign-action="remove">Убрать новинку</button>' : '') + '</form>';
}

function renderCampaign() {
  const placement = currentCampaignPlacement();
  const data = liveCampaignData();
  const shelfOffset = byId("offerPanel")?.querySelector(".campaign-carousel")?.scrollLeft || 0;
  for (const slot of document.querySelectorAll(".campaign-slot")) slot.replaceChildren();
  byId(placement).innerHTML = renderPromoCard(variant,data,"offerPanel","offerTitle");
  const shelf = byId("offerPanel")?.querySelector(".campaign-carousel");
  if (shelf) shelf.scrollLeft = shelfOffset;
  byId("offerPinned").hidden = data.reason === "region" || currentScreen !== "cart" || placement !== "offerPinned";
  byId("dockPromo").hidden = currentScreen !== "catalog" || !showCampaignProgress(data);
  byId("dockPromoImage").src = imageFor(featuredKey(data));
  byId("dockState").textContent = data.reason === "threshold" ? "От " + thresholdLabel + " · ещё " + money(data.remaining) : campaignStatus(data);
  renderReviewCampaign(data);
  watchCampaignVisibility();
}

function renderReviewCampaign(data = liveCampaignData()) {
  const slot = byId("reviewCampaign");
  if (!slot) return;
  slot.innerHTML = data.selected && data.reason !== "region"
    ? '<div class="review-campaign"><span class="campaign-mini-icon">' + heartIcon + '</span><div><strong>' + offerLabel + '</strong><p>' +
      campaignStatus(data) + '</p></div>' + campaignAction(data,{compact:true}) + '</div>'
    : "";
}

function focusCampaign() {
  const title = byId("offerTitle");
  if (!title) return;
  const page = byId("cartPage");
  if (page.contains(title)) {
    const cardTop = byId("offerPanel").getBoundingClientRect().top;
    const pageTop = page.getBoundingClientRect().top;
    page.scrollTop += cardTop - pageTop - page.querySelector("header").offsetHeight - 8;
  }
  title.focus({preventScroll:true});
}

function showChoice(origin,preselected = null) {
  const data = liveCampaignData();
  if (data.reason === "region") return;
  const draft = data.eligible && data.available.includes(preselected) ? preselected : data.selected;
  const preview = !data.eligible && preselected
    ? '<div class="choice-preview">' + noveltyPhoto(preselected) + '<div><strong>' + noveltyName(preselected) + '</strong><p>' +
      varieties[preselected].caption + '</p>' + priceTag(preselected) + '</div></div>' : '';
  recordEvent("opened",{origin});
  showDialog("Выберите новинку за " + promoPriceLabel,'<div class="campaign-chooser">' + preview + campaignProgress(data) +
    campaignRows(data,draft) + '<p class="offer-note">' + ruleText + '</p>' +
    (origin === "review" ? '<button class="text-button" type="button" id="backToReview">Назад к заказу</button>' : "") +
    '</div>',{sheet:true,campaign:true});
  byId("dialog").dataset.campaignOrigin = origin;
  byId("backToReview")?.addEventListener("click",showOrderReview);
  if (draft && preselected) byId("dialogBody").querySelector('input[value="' + draft + '"]')?.focus();
}

function showCampaignRules() {
  const rules = [
    "Акция действует при заказе с доставкой по Москве, когда сумма товаров достигает " + thresholdLabel + ".",
    "Можно добавить одну новинку за " + promoPriceLabel + " вместо обычной цены.",
    "Ассортимент зависит от наличия. Предложение действует до окончания акции."
  ];
  const questions = [
    ["Что входит в сумму заказа?", "В порог входят обычные товары в корзине. Доставка, упаковка и новинка за " + promoPriceLabel + " в порог не входят."],
    ["Какие новинки участвуют?", variantKeys.map(noveltyName).join(", ") + ". Доступные позиции показаны в подборке."],
    ["Что, если новинка закончилась?", "Если нужная позиция закончилась, выберите другую из доступных. Если закончились все новинки, добавить товар по акции нельзя."],
    ["Можно ли заменить или убрать новинку?", "Да. При выборе другой новинки она заменит предыдущую. Чтобы отказаться от новинки, нажмите «Убрать» в корзине."],
    ["Что, если сумма товаров стала меньше " + thresholdLabel + "?", "Акционная новинка автоматически убирается из корзины. Вы сможете выбрать её снова, когда сумма товаров достигнет порога."]
  ];
  const faq = questions.map(([question,answer]) => '<details><summary>' + question +
    '<svg class="ui-icon" aria-hidden="true"><use href="#ui-chevron"></use></svg></summary><p>' + answer + '</p></details>').join("");
  showDialog("Как это работает",'<div class="campaign-guide"><p class="guide-intro">Одна новинка за ' + promoPriceLabel +
    ' при заказе от ' + thresholdLabel + '.</p><ul>' + rules.map(rule => '<li>' + rule + '</li>').join("") +
    '</ul><h3>Частые вопросы</h3><div class="guide-faq">' + faq + '</div></div>',{sheet:true,campaign:true});
}

function applyCampaignChoice(key,origin) {
  const choiceDialog = byId("dialog").open && byId("dialogBody").querySelector("[data-choice-form]");
  if (!setPromo(key)) {
    revalidatePromo();
    renderCart();
    if (choiceDialog) showChoice(origin);
    return;
  }
  renderCart();
  if (origin === "review") {
    showOrderReview();
    return;
  }
  if (byId("dialog").open) byId("dialog").close();
  if (currentScreen === "cart") focusCampaign();
}

function setDesign(key) {
  if (!Object.hasOwn(campaignVariants,key)) return;
  variant = key;
  saveState();
  renderCampaign();
  renderDemoPanel();
}

function setCampaignPlacement(key) {
  if (!Object.hasOwn(campaignPlacements,key)) return;
  campaignPlacement = key;
  saveState();
  renderCampaign();
  renderDemoPanel();
}

function campaignOrigin(target) {
  if (target.closest("#reviewCampaign")) return "review";
  const dialog = byId("dialog");
  return dialog.open ? dialog.dataset.campaignOrigin || currentScreen : currentScreen;
}

document.querySelector(".phone").addEventListener("click",event => {
  const target = event.target;
  const action = target.closest("[data-campaign-action]")?.dataset.campaignAction;
  const choice = target.closest("[data-campaign-product]")?.dataset.campaignProduct;
  const preview = target.closest("[data-preview-novelty]")?.dataset.previewNovelty;
  const origin = campaignOrigin(target);
  if (target.closest("[data-campaign-browse]")) {
    event.preventDefault();
    if (byId("dialog").open) byId("dialog").close();
    go("#add-more");
  }
  if (action === "choose" || preview) showChoice(origin,preview);
  if (action === "rules") showCampaignRules();
  if (action === "remove") applyCampaignChoice(null,origin);
  if (choice) applyCampaignChoice(choice,origin);
});

document.querySelector(".phone").addEventListener("change",event => {
  if (event.target.matches('[data-choice-form] input[name="novelty"]')) {
    event.target.form.querySelector('button[type="submit"]').disabled = false;
  }
});

document.querySelector(".phone").addEventListener("submit",event => {
  if (!event.target.matches("[data-choice-form]")) return;
  event.preventDefault();
  const selected = new FormData(event.target).get("novelty");
  if (selected) applyCampaignChoice(selected,campaignOrigin(event.target));
});

const campaignObserver = typeof IntersectionObserver === "function" ? new IntersectionObserver(entries => {
  if (!entries.some(entry => entry.target.isConnected && entry.isIntersecting && entry.intersectionRatio >= .45)) return;
  const key = [campaignVisit,variant,currentCampaignPlacement(),variant === "photo" ? heroAlternatives : "",currentScreen].join("|");
  if (lastCampaignView === key) return;
  lastCampaignView = key;
  recordEvent("viewed",{origin:currentScreen});
},{threshold:.45}) : null;

function recordCampaignView() {
  campaignVisit += 1;
  watchCampaignVisibility();
}

function watchCampaignVisibility() {
  if (!campaignObserver) return;
  campaignObserver.disconnect();
  const target = byId(currentScreen === "catalog" ? "dockPromo" : "offerPanel");
  if (target?.getClientRects().length) campaignObserver.observe(target);
}
