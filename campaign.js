const campaignVariants = {
  photo:{name:"Главная новинка",placement:"offerTop",description:"Один товар на первом плане, остальные новинки рядом."},
  goal:{name:"До новинки",placement:"offerTop",description:"Сумма до порога и шкала покупки с отметкой у цели."},
  tiles:{name:"Витрина за 1 ₽",placement:"offerTop",description:"Все четыре новинки видны сразу. Нажмите на фото, чтобы открыть товар в подборке."},
  strip:{name:"Напоминание о новинке",placement:"offerPinned",description:"Компактная карточка внизу корзины, пока вы смотрите товары."},
  shelf:{name:"Полка новинок",placement:"offerMiddle",description:"Горизонтальная подборка с фото, обычной ценой и выбором товара."}
};

const campaignPlacements = {
  auto:{name:"Рекомендуемое"},
  offerTop:{name:"Над списком товаров"},
  offerAfterItems:{name:"Сразу после товаров"},
  offerMiddle:{name:"Перед рекомендациями"}
};

const retiredDesigns = {
  addon:"strip",task:"goal",dock:"photo",
  top:"goal",ticket:"tiles",total:"goal",prompt:"goal",list:"tiles",review:"strip"
};
if (!Object.hasOwn(campaignVariants,variant)) {
  variant = Object.hasOwn(retiredDesigns,variant) ? retiredDesigns[variant] : "photo";
}
if (!Object.hasOwn(campaignPlacements,campaignPlacement)) campaignPlacement = "auto";

const heartIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 17.3 3.5 11A4.3 4.3 0 0 1 10 5.4 4.3 4.3 0 0 1 16.5 11Z"/></svg>';
const giftIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13m0-13H8.8A2.1 2.1 0 1 1 11 4.6L12 7Zm0 0h3.2A2.1 2.1 0 1 0 13 4.6L12 7Z"/></svg>';
const tickIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
const infoIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M10 9v4m0-7h.01"/></svg>';
const campaignRulesButton = '<button type="button" class="campaign-rules" data-campaign-action="rules" aria-haspopup="dialog">' +
  infoIcon + ' Как это работает</button>';
const compactRulesButton = '<button type="button" class="campaign-rules compact-rules" data-campaign-action="rules" aria-haspopup="dialog" aria-label="Как это работает">' +
  infoIcon + '</button>';
const thresholdLabel = money(threshold).replace(" ₽","\u00a0₽");
const promoPriceLabel = money(promoPrice);
const offerLabel = "Новинка за " + promoPriceLabel;
const offerCondition = "При заказе от " + thresholdLabel;
const deliveryProgressLabel = "Сумма товаров для акции";
const ruleText = "Одна новинка на заказ. Доставка, упаковка и акционная новинка не входят в порог.";
let lastCampaignView = "";
let lastCampaignScreen = "";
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
  if (data.reason === "audience") return "Персональное предложение недоступно";
  if (data.reason === "ended") return "Акция завершилась";
  if (data.reason === "stock") return "Новинки закончились";
  if (data.reason === "threshold") return "До новинки осталось " + money(data.remaining);
  return "Можно выбрать одну новинку";
}

function shortCampaignStatus(data) {
  if (data.selected) return "Новинка в корзине";
  if (data.reason === "threshold") return "Ещё " + money(data.remaining);
  return data.eligible ? "Можно выбрать новинку" : campaignStatus(data);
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

function campaignProgress(data,label = campaignStatus(data)) {
  if (!showCampaignProgress(data)) return '<p class="campaign-progress-label">' + label + '</p>';
  const total = data.eligible ? "От " + thresholdLabel : money(data.sum) + ' / ' + thresholdLabel;
  return '<div class="campaign-progress-label"><strong>' + label + '</strong><span>' + total + '</span></div>' +
    amountProgress(data);
}

function campaignAction(data,{compact = false,choose = "Выбрать новинку"} = {}) {
  const style = compact ? "green campaign-small-action" : "green";
  if (data.reason === "threshold") return '<a class="' + style + ' campaign-browse" href="#add-more" data-campaign-browse>В каталог</a>';
  if (!data.eligible) return "";
  const label = data.selected ? (compact ? "Заменить" : "Заменить новинку") : choose;
  return '<button class="' + style + '" type="button" data-campaign-action="choose">' + label + '</button>';
}

function campaignNote(data) {
  return data.notice ? '<p class="offer-note" role="status">' + data.notice + '</p>' : "";
}

function campaignFooter(data,withAction = true) {
  return campaignNote(data) + '<div class="campaign-footer">' + campaignRulesButton + (withAction ? campaignAction(data) : "") + '</div>';
}

function photoCard(data,id) {
  const key = featuredKey(data);
  const others = heroAlternatives ? data.available.filter(item => item !== key) : [];
  const photos = others.map(item =>
    '<button class="hero-thumbnail" type="button" data-preview-novelty="' + item + '" aria-label="Посмотреть: ' +
    noveltyName(item) + '">' + noveltyPhoto(item) + '</button>').join("");
  return `<div class="photo-lead">
    <div class="photo-copy">
      ${campaignHeading(id)}
      <p class="photo-name">${noveltyName(key)}</p>
      <p class="photo-usual">вместо <del>${money(products[key].price)}</del></p>
    </div>
    <div class="photo-figure" aria-hidden="true">
      <div class="photo-image">${noveltyPhoto(key)}</div>
      <span class="offer-glint"></span><span class="offer-glint"></span>
    </div>
  </div>
  <div class="photo-summary">
    <div class="photo-progress">${campaignProgress(data,shortCampaignStatus(data))}</div>
    ${photos ? '<div class="hero-thumbnails" role="group" aria-label="Другие новинки">' + photos + '</div>' : ''}
  </div>${campaignFooter(data)}`;
}

function goalCard(data,id) {
  const locked = data.reason === "threshold";
  const progress = showCampaignProgress(data);
  const heading = locked ? "Ещё " + money(data.remaining) : data.eligible ? "Порог достигнут" : campaignStatus(data);
  const message = progress ? (data.selected ? campaignStatus(data) : locked ? "До заказа на " + thresholdLabel : offerCondition) : "";
  return `<div class="goal-lead">
    <div class="goal-copy">
      ${campaignHeading(id)}
      <strong class="goal-amount">${heading}</strong>
      ${message ? '<p class="campaign-condition">' + message + '</p>' : ''}
    </div>
    <div class="goal-gift" aria-hidden="true">
      <img src="brand/offer-gift.webp" width="260" height="260" alt="">
      <span class="offer-glint"></span>
    </div>
  </div>
  ${progress ? '<div class="goal-track">' + amountProgress(data) + '<span class="goal-finish" aria-hidden="true">' +
    (data.eligible ? tickIcon : giftIcon) + '</span></div>' : ""}
  ${campaignFooter(data)}`;
}

function couponTile(key,data) {
  const inStock = data.available.includes(key);
  const chosen = data.selected === key;
  const disabled = !inStock || !showCampaignProgress(data) || chosen;
  const status = chosen ? "В корзине" : !inStock ? "Нет в наличии" : "";
  return `<button type="button" class="coupon-tile${chosen ? " is-chosen" : ""}" data-preview-novelty="${key}"${disabled ? " disabled" : ""}>
    <span class="coupon-image">${noveltyPhoto(key)}</span>
    <span class="coupon-copy">
      <strong>${noveltyName(key)}</strong>
      ${status ? '<small>' + status + '</small>' : ""}
    </span>
  </button>`;
}

function couponGridCard(data,id) {
  return `<div class="tiles-heading">
    ${campaignHeading(id,"Новинки за " + promoPriceLabel)}
    <p class="campaign-condition">Одна на выбор от ${thresholdLabel}</p>
  </div>
  <div class="coupon-grid">${variantKeys.map(key => couponTile(key,data)).join("")}</div>
  <p class="campaign-status">${shortCampaignStatus(data)}</p>${campaignFooter(data)}`;
}

function stripCard(data,id) {
  const progress = showCampaignProgress(data);
  const message = data.reason === "threshold" ? shortCampaignStatus(data) + ' до ' + thresholdLabel : shortCampaignStatus(data);
  return `<div class="strip-row">
    <span class="strip-icon" aria-hidden="true">${data.selected ? tickIcon : giftIcon}</span>
    <div class="strip-copy">${campaignHeading(id)}<p>${message}</p></div>
    ${progress ? campaignAction(data,{compact:true,choose:"Выбрать"}) : compactRulesButton}
  </div>
  ${progress ? '<div class="strip-details">' + amountProgress(data) + compactRulesButton + '</div>' : ""}
  ${campaignNote(data)}`;
}

function shelfProduct(key,data) {
  const chosen = data.selected === key;
  const inStock = data.available.includes(key);
  const canChoose = data.eligible && inStock && !chosen;
  const action = canChoose ? "Выбрать" : chosen ? "В корзине" : !inStock ? "Нет в наличии" : "";
  const control = canChoose ? '<button class="green" type="button" data-campaign-product="' + key +
    '" aria-label="Выбрать за ' + promoPriceLabel + ' · ' + noveltyName(key) + '">' + action + '</button>' :
    action ? '<small class="shelf-product-state">' + action + '</small>' : "";
  return `<article class="shelf-product${chosen ? ' is-chosen' : ''}">
    <div class="shelf-image">${noveltyPhoto(key)}</div>
    <strong class="shelf-name">${noveltyName(key)}</strong>
    <div class="shelf-buy">${priceTag(key)}${control}</div>
  </article>`;
}

function shelfCard(data,id) {
  const hint = data.reason === "threshold" ? shortCampaignStatus(data) + ' до ' + thresholdLabel : shortCampaignStatus(data);
  return `<div class="shelf-heading">
    <div>${campaignHeading(id,"Полка новинок")}<p class="campaign-condition">${hint}</p></div>
    <div class="shelf-navigation" aria-label="Прокрутка полки">
      <button type="button" class="shelf-arrow" data-campaign-scroll="-1" aria-label="Предыдущие новинки" disabled>${uiIcon("chevron")}</button>
      <button type="button" class="shelf-arrow" data-campaign-scroll="1" aria-label="Следующие новинки">${uiIcon("chevron")}</button>
    </div>
  </div>
  <div class="campaign-carousel" tabindex="0" role="group" aria-label="Новинки за ${promoPriceLabel}">
    ${variantKeys.map(key => shelfProduct(key,data)).join("")}
  </div>
  ${campaignFooter(data,!data.eligible)}`;
}

const campaignRenderers = {photo:photoCard,goal:goalCard,tiles:couponGridCard,strip:stripCard,shelf:shelfCard};

function renderPromoCard(key,data,panelId,titleId) {
  if (!data.visible) return "";
  const state = data.eligible ? "ready" : data.reason === "threshold" ? "progress" : "unavailable";
  return '<section id="' + panelId + '" class="campaign-card campaign-' + key + '" data-campaign-design="' + key +
    '" data-campaign-state="' + state + '" data-campaign-selection="' + (data.selected || "") +
    '" aria-labelledby="' + titleId + '">' + campaignRenderers[key](data,titleId) + '</section>';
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

function updateShelfNavigation(shelf) {
  const navigation = shelf.closest(".campaign-shelf").querySelector(".shelf-navigation");
  navigation.querySelector('[data-campaign-scroll="-1"]').disabled = shelf.scrollLeft <= 1;
  navigation.querySelector('[data-campaign-scroll="1"]').disabled = shelf.scrollLeft + shelf.clientWidth >= shelf.scrollWidth - 1;
}

function renderLiveOffer(data,placement) {
  const previous = byId("offerPanel");
  if (!data.visible) {
    previous?.remove();
    return;
  }
  const slot = byId(placement);
  const samePlacement = previous?.parentElement === slot;
  const sameDesign = samePlacement && previous.dataset.campaignDesign === variant;
  const enteringCart = currentScreen === "cart" && lastCampaignScreen !== "cart";
  const signature = JSON.stringify([variant,data.sum,data.reason,data.available,data.selected,data.notice,
    variant === "photo" && heroAlternatives]);
  if (sameDesign && previous.dataset.renderKey === signature) {
    if (enteringCart) {
      previous.dataset.motion = "appear";
      const shelf = previous.querySelector(".campaign-carousel");
      if (shelf) updateShelfNavigation(shelf);
    }
    return;
  }

  const shelfOffset = sameDesign ? previous.querySelector(".campaign-carousel")?.scrollLeft || 0 : 0;
  const previousFill = sameDesign ? previous.querySelector(".campaign-meter")?.style.getPropertyValue("--filled") : "";
  previous?.remove();
  slot.innerHTML = renderPromoCard(variant,data,"offerPanel","offerTitle");
  const card = slot.firstElementChild;
  card.dataset.renderKey = signature;
  const shelf = card.querySelector(".campaign-carousel");
  if (shelf) {
    shelf.scrollLeft = shelfOffset;
    updateShelfNavigation(shelf);
  }
  if (currentScreen !== "cart") return;
  const meter = card.querySelector(".campaign-meter");
  if (previousFill && meter && previousFill !== meter.style.getPropertyValue("--filled")) {
    meter.style.setProperty("--filled-from",previousFill);
    meter.classList.add("is-updating");
  }
  if (!sameDesign || enteringCart) card.dataset.motion = "appear";
  else if (previous.dataset.campaignState === "progress" && data.eligible) card.dataset.motion = "unlock";
  else if (data.selected && previous.dataset.campaignSelection !== data.selected) card.dataset.motion = "added";
}

function renderCampaign() {
  const placement = currentCampaignPlacement();
  const data = liveCampaignData();
  byId("offerPinned").hidden = !data.visible || currentScreen !== "cart" || placement !== "offerPinned";
  renderLiveOffer(data,placement);
  lastCampaignScreen = currentScreen;
  byId("dockPromo").hidden = currentScreen !== "catalog" || !showCampaignProgress(data);
  byId("dockPromoImage").src = imageFor(featuredKey(data));
  byId("dockState").textContent = data.reason === "threshold" ? "От " + thresholdLabel + " · ещё " + money(data.remaining) : campaignStatus(data);
  renderReviewCampaign(data);
  watchCampaignVisibility();
}

function renderReviewCampaign(data = liveCampaignData()) {
  const slot = byId("reviewCampaign");
  if (!slot) return;
  slot.innerHTML = data.selected && data.visible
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
  if (!data.visible) return;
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
    "Предложение доступно постоянным покупателям со средним чеком онлайн-заказов от 1 200 до 1 500 ₽ за прошлый месяц.",
    "В заказе с доставкой по Москве можно выбрать новинку, когда сумма товаров достигает " + thresholdLabel + ".",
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
  const arrow = target.closest("[data-campaign-scroll]");
  if (arrow) {
    const shelf = arrow.closest(".campaign-shelf").querySelector(".campaign-carousel");
    const step = shelf.children[1].offsetLeft - shelf.children[0].offsetLeft;
    shelf.scrollBy({left:Number(arrow.dataset.campaignScroll) * step,behavior:reducedMotion.matches ? "auto" : "smooth"});
    return;
  }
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

document.querySelector(".phone").addEventListener("scroll",event => {
  if (event.target.matches?.(".campaign-carousel")) updateShelfNavigation(event.target);
},true);
window.addEventListener("resize",() => {
  const shelf = byId("offerPanel")?.querySelector(".campaign-carousel");
  if (shelf) updateShelfNavigation(shelf);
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
