const sheet = {sheet:true};
const defaultAddress = {street:"Москва, демо-адрес",privateHouse:false,flat:"",entrance:"",floor:"",intercom:""};
const defaultSettings = {contact:"Позвонить",lessPacking:false,atDoor:"Доставить заказ лично"};
const addressFields = ["street","flat","entrance","floor","intercom"];
let address = {...defaultAddress};
let settings = {...defaultSettings};
let method = "";
let giftCardLastDigits = "";
let addressReturn = "#cart";
let addressFromReview = false;
let assortment = "near";
const deliveryOptions = [
  {key:"fast",title:"Сегодня за 30 минут",detail:"Доставка сегодня за 30 минут бесплатно"},
  {key:"scheduled",title:"Сегодня с 12:00 до 13:00",detail:"Доставка сегодня с 12:00 до 13:00 бесплатно"},
  {key:"evening",title:"Сегодня с 18:00 до 19:00",detail:"Доставка сегодня с 18:00 до 19:00 бесплатно"}
];
let delivery = "fast";

function deliverySlot() {
  return deliveryOptions.find(slot => slot.key === delivery) || deliveryOptions[0];
}

function renderCheckoutDetails() {
  const summary = byId("settingsSummary");
  summary.replaceChildren();
  for (const text of [settings.contact,settings.atDoor,...(settings.lessPacking ? ["Меньше пакетов и контейнеров"] : [])]) {
    const line = document.createElement("span");
    line.textContent = text;
    summary.append(line);
  }
  byId("addressLabel").textContent = address.street;
  byId("catalogAddress").textContent = address.street;
  byId("cartDeliveryText").textContent = deliverySlot().title;
  byId("dockDelivery").textContent = deliverySlot().detail;
  byId("fastDelivery").setAttribute("aria-pressed",String(delivery === "fast"));
  byId("laterDelivery").setAttribute("aria-pressed",String(delivery !== "fast"));
  byId("laterDelivery").innerHTML = delivery === "fast" ? 'Другое время <span aria-hidden="true">›</span>' : deliverySlot().title + ' <span aria-hidden="true">›</span>';
  byId("choosePayment").querySelector("span").textContent = method || "Выберите способ оплаты";
  byId("giftCardLabel").textContent = giftCardLastDigits ? "Подарочная карта •••• " + giftCardLastDigits : "Подарочные карты";
}

function resetCheckoutDetails() {
  address = {...defaultAddress};
  settings = {...defaultSettings};
  method = "";
  giftCardLastDigits = "";
  delivery = "fast";
  byId("pickerComment").value = "";
  byId("courierComment").value = "";
  renderCheckoutDetails();
}

function renderAddressHelp(field) {
  const isEntrance = field === "entrance";
  byId("addressArt").src = isEntrance ? "captures/entrance-help.webp" : "captures/door-help.webp";
  byId("addressHelp").textContent = isEntrance ? "Чем больше подъездов, тем сложнее сразу найти нужный. Вы в каком?" : "Укажите номер квартиры или офиса, чтобы курьер быстро вас нашёл";
  byId("addressGrid").hidden = byId("privateHouse").checked;
  byId("addressArt").parentElement.hidden = byId("privateHouse").checked;
}

function loadAddressForm() {
  for (const field of addressFields) byId(field).value = address[field];
  byId("privateHouse").checked = address.privateHouse;
  renderAddressHelp("flat");
  byId("addressBack").href = addressReturn;
}

function returnFromAddress() {
  const reopen = addressFromReview;
  addressFromReview = false;
  go(addressReturn);
  if (reopen) showOrderReview();
}

document.querySelector(".phone").addEventListener("click",event => {
  const link = event.target.closest("[data-address-from]");
  if (link) addressReturn = "#" + link.dataset.addressFrom;
});
byId("addressBack").addEventListener("click",event => {
  event.preventDefault();
  returnFromAddress();
});

byId("privateHouse").addEventListener("change",() => renderAddressHelp("flat"));
for (const field of ["flat","entrance"]) byId(field).addEventListener("focus",() => renderAddressHelp(field));
byId("addressForm").addEventListener("submit",event => {
  event.preventDefault();
  const street = byId("street").value.trim();
  if (!street) return;
  address = {street,privateHouse:byId("privateHouse").checked};
  for (const field of addressFields.slice(1)) address[field] = address.privateHouse ? "" : byId(field).value.trim();
  region = /^(?:г\.?\s*)?Москва(?:,|\s|$)/iu.test(street) ? "moscow"
    : /(?:московская обл|подмосковье|химки|балашиха|мытищи|одинцово)/iu.test(street) ? "oblast" : "other";
  updateCampaignConditions();
  renderCheckoutDetails();
  returnFromAddress();
});

byId("orderSettings").addEventListener("click",() => {
  const contact = ["Позвонить","Не звонить"].map(label =>
    '<label><input type="radio" name="contact" value="' + label + '"' + (settings.contact === label ? " checked" : "") + '>' + label + '</label>'
  ).join("");
  const delivery = ["Просто оставить заказ у двери","Оставить у двери и позвонить по телефону","Доставить заказ лично"].map(label =>
    '<label class="sheet-row"><span class="choice">' + label + '</span><input type="radio" name="delivery" value="' + label + '"' + (settings.atDoor === label ? " checked" : "") + '></label>'
  ).join("");
  showDialog("Настройки заказа",'<form class="sheet-form" id="settingsForm"><fieldset><legend>Что делать, если товара нет в наличии</legend><div class="segmented">' + contact + '</div><small id="contactHint"></small></fieldset>' +
    '<label class="sheet-row toggle-row"><span class="choice"><strong>Меньше пакетов и контейнеров</strong><small>Хрупкие товары упакуем отдельно. Остальное привезём в пакете-майке.</small></span><input class="toggle" type="checkbox" name="lessPacking"' + (settings.lessPacking ? " checked" : "") + '></label>' +
    '<fieldset><legend>Оставить заказ у двери?</legend>' + delivery + '</fieldset><button class="green full" type="submit">Сохранить</button></form>',sheet);
  const form = byId("settingsForm");
  function updateHint() {
    byId("contactHint").textContent = form.elements.contact.value === "Позвонить" ? "Позвонить и согласовать изменение заказа" : "Собрать заказ из товаров в наличии";
  }
  form.addEventListener("change",updateHint);
  updateHint();
  form.onsubmit = event => {
    event.preventDefault();
    settings = {contact:form.elements.contact.value,lessPacking:form.elements.lessPacking.checked,atDoor:form.elements.delivery.value};
    renderCheckoutDetails();
    byId("dialog").close();
  };
});

const paymentMethods = [
  {key:"card",label:"Картой курьеру",icon:"Карта",desc:"Оплата при получении"},
  {key:"cash",label:"Наличными",icon:"₽",desc:"Оплата при получении"},
  {key:"yandex",label:"Яндекс Пэй",icon:"Пэй",desc:"Картой любого банка"},
  {key:"sbp",label:"Новый счёт СБП",icon:"СБП"},
  {key:"sber",label:"Новая карта SberPay",icon:"Pay"},
  {key:"bank",label:"Новая банковская карта",icon:"＋"}
];

function showPayment(returnToReview = false) {
  const options = paymentMethods.map((entry,i) => (i === 2 ? '<p class="sheet-note">Добавить способ оплаты</p>' : '') +
    '<button class="sheet-row" data-method="' + entry.key + '"><span class="sheet-chip">' + entry.icon + '</span><span class="choice">' + entry.label + (entry.desc ? '<small>' + entry.desc + '</small>' : '') + '</span><span>' + (entry.label === method ? "✓" : "›") + '</span></button>'
  ).join("");
  showDialog("Способы оплаты",'<div class="sheet-stack">' + options + '</div><p class="sheet-note">Выбор действует только в демо.</p>',sheet);
  for (const button of byId("dialogBody").querySelectorAll("[data-method]")) {
    button.onclick = () => {
      method = paymentMethods.find(entry => entry.key === button.dataset.method).label;
      renderCheckoutDetails();
      if (returnToReview) showOrderReview();
      else {
        byId("dialog").close();
        if (currentScreen === "profile") renderProfile();
      }
    };
  }
}
byId("choosePayment").addEventListener("click",() => showPayment());

function showDelivery(returnToReview = false) {
  const options = deliveryOptions.map(slot =>
    '<button class="sheet-row" data-delivery="' + slot.key + '"><span class="choice">' + slot.title + '</span><span>' + (delivery === slot.key ? "✓" : "›") + '</span></button>'
  ).join("");
  showDialog("Время доставки",'<div class="sheet-stack">' + options + '</div>',sheet);
  for (const button of byId("dialogBody").querySelectorAll("[data-delivery]")) {
    button.onclick = () => {
      delivery = button.dataset.delivery;
      renderCheckoutDetails();
      if (returnToReview) showOrderReview();
      else byId("dialog").close();
    };
  }
}
byId("cartDelivery").onclick = () => showDelivery();
byId("laterDelivery").onclick = () => showDelivery();
byId("fastDelivery").onclick = () => { delivery = "fast"; renderCheckoutDetails(); };
byId("catalogDelivery").addEventListener("click",event => {
  const button = event.target.closest("[data-assortment]");
  if (!button) return;
  assortment = button.dataset.assortment;
  for (const choice of byId("catalogDelivery").querySelectorAll("[data-assortment]")) {
    choice.setAttribute("aria-pressed",String(choice.dataset.assortment === assortment));
  }
  byId("personalAll").textContent = assortment === "near" ? "Смотреть все" : "Весь ассортимент";
  renderCatalog();
});

byId("giftCard").addEventListener("click",() => {
  showDialog("Новая подарочная карта",'<form class="sheet-form" id="giftForm"><input class="field" name="card" autocomplete="off" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required placeholder="Введите демономер, например 1234" aria-label="Демономер подарочной карты"><small>Введите четыре тестовые цифры.</small><button class="gift-buy" id="giftDemo" type="button">♔ Купить подарочную карту</button><button class="green full" type="submit">Добавить</button></form>',sheet);
  byId("giftDemo").onclick = () => {
    byId("giftForm").elements.card.value = "1234";
    byId("giftForm").elements.card.focus();
  };
  byId("giftForm").onsubmit = event => {
    event.preventDefault();
    giftCardLastDigits = byId("giftForm").elements.card.value;
    renderCheckoutDetails();
    byId("dialog").close();
  };
});

function showOrderReview() {
  revalidatePromo();
  const canPay = Boolean(method) && subtotal() > 0;
  const action = editOrderId ? "Сохранить изменения" : "Заказать";
  showDialog("Проверьте детали заказа",'<form class="sheet-form" id="reviewForm">' +
    '<a class="sheet-row" id="editReviewAddress" href="#address"><span class="sheet-chip">⚑</span><span class="choice" id="reviewAddress"></span><span>›</span></a>' +
    '<button class="sheet-row" id="reviewDelivery" type="button"><span class="sheet-chip">◷</span><span class="choice"><small>Доставка</small>' + deliverySlot().title + '</span><span>›</span></button>' +
    '<div class="sheet-row review-payment"><span class="sheet-chip">₽</span><strong class="choice" id="reviewMethod"></strong><button id="reviewPayment" type="button">' + (canPay ? "Изменить" : "Выбрать") + '</button></div>' +
    (method === "Наличными" ? '<label class="sheet-row"><span class="choice">Мне нужна сдача</span><input class="toggle" id="needChange" type="checkbox"></label><input class="change-field" id="changeAmount" type="number" min="1" inputmode="numeric" placeholder="С какой суммы" aria-label="С какой суммы" hidden>' : '') +
    '<div id="reviewCampaign"></div><div class="review-total"><span>К оплате</span><strong>' + money(cartTotals().total) + '</strong></div>' +
    '<button class="green full" type="submit"' + (canPay ? "" : " disabled") + '>' + action + '</button><p class="sheet-note">Демозаказ без оплаты и доставки</p></form>',sheet);
  renderReviewCampaign();
  const details = [address.street,address.flat && "кв./офис " + address.flat,address.entrance && "подъезд " + address.entrance,address.floor && "этаж " + address.floor].filter(Boolean);
  byId("reviewAddress").textContent = details.join(", ");
  byId("reviewMethod").textContent = method || "Способ оплаты";
  byId("editReviewAddress").addEventListener("click",() => {
    addressReturn = "#cart";
    addressFromReview = true;
    byId("dialog").close();
  });
  byId("reviewDelivery").onclick = () => showDelivery(true);
  byId("reviewPayment").onclick = () => showPayment(true);
  const toggle = byId("needChange");
  if (toggle) toggle.onchange = () => {
    const field = byId("changeAmount");
    field.hidden = !toggle.checked;
    field.required = toggle.checked;
    field.min = Math.ceil(cartTotals().total / 100);
    if (toggle.checked) field.focus();
  };
  byId("reviewForm").onsubmit = event => {
    event.preventDefault();
    if (!subtotal() || !method) return;
    const change = toggle?.checked ? Number(byId("changeAmount").value) * 100 : 0;
    if (toggle?.checked && (!Number.isFinite(change) || change < cartTotals().total)) return;
    completeOrder();
  };
}
byId("checkout").addEventListener("click",showOrderReview);
