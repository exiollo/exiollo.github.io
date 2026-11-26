let profileTab = "orders";
let activeOrder = null;
let seenOrderHints = false;

function stageFor(order) {
  return stages.find(stage => stage.id === order.stage);
}

function orderAddress(order) {
  return order.address || defaultAddress;
}

function orderDateText(order,short = false) {
  const date = new Date(order.at);
  return date.toLocaleString("ru-RU",short ? {day:"numeric",month:"long",timeZone:"Europe/Moscow"} : {day:"numeric",month:"long",hour:"2-digit",minute:"2-digit",timeZone:"Europe/Moscow"});
}

function completeOrder() {
  if (!subtotal() || !method) return;
  revalidatePromo();
  const previous = editOrderId ? orders.find(entry => entry.id === editOrderId && entry.stage === "placed") : null;
  if (editOrderId && !previous) return;
  const number = Math.max(1000,...orders.map(order => Number(order.id.slice(4)))) + 1;
  const order = {
    id:previous?.id || "MVP-" + number,
    at:previous?.at || new Date().toISOString(),
    stage:"placed",
    items:{...quantities},
    sum:subtotal(),
    bag:cartTotals().bag,
    total:cartTotals().total,
    promo:selectedPromo,
    region,
    campaignVariant:variant,
    contact:{...settings},
    address:{...address},
    delivery,
    method,
    picker:byId("pickerComment").value.trim(),
    courier:byId("courierComment").value.trim()
  };
  orders = previous ? orders.map(entry => entry.id === previous.id ? order : entry) : [order,...orders];
  recordEvent(previous ? "order_updated" : "order_placed",{product:selectedPromo,order:order.id,total:order.total});
  byId("dialog").close();
  if (previous) exitOrderEdit(true);
  else {
    replaceDraft({});
    byId("pickerComment").value = "";
    byId("courierComment").value = "";
  }
  renderDemoPanel();
  go("#order/" + order.id);
}

function editOrder(order) {
  if (order.stage !== "placed" || editOrderId === order.id) {
    go("#cart");
    return;
  }
  if (editOrderId) exitOrderEdit(true);
  draftBeforeEdit = {quantities,selectedPromo,address,method,settings,delivery,region,picker:byId("pickerComment").value,courier:byId("courierComment").value};
  editOrderId = order.id;
  quantities = {...order.items};
  selectedPromo = order.promo;
  address = {...orderAddress(order)};
  region = order.region || region;
  method = order.method;
  settings = {...defaultSettings,...order.contact};
  delivery = order.delivery;
  byId("pickerComment").value = order.picker || "";
  byId("courierComment").value = order.courier || "";
  offerMessage = "";
  revalidatePromo();
  saveState();
  renderCheckoutDetails();
  renderCart();
  renderCatalog();
  go("#add-more");
}

function exitOrderEdit(restore) {
  if (!editOrderId) return;
  editOrderId = null;
  const draft = draftBeforeEdit;
  draftBeforeEdit = null;
  if (restore) {
    quantities = cleanQuantities(draft?.quantities);
    selectedPromo = validVariety(draft?.selectedPromo) ? draft.selectedPromo : null;
    if (draft) {
      ({address,method,settings,delivery} = draft);
      region = availableRegions.includes(draft.region) ? draft.region : "moscow";
      byId("pickerComment").value = draft.picker;
      byId("courierComment").value = draft.courier;
    }
    offerMessage = "";
    revalidatePromo();
    saveState();
    renderCheckoutDetails();
    renderCart();
    renderCatalog();
  }
}

byId("exitEdit").addEventListener("click",() => {
  const id = editOrderId;
  exitOrderEdit(true);
  go("#order/" + id);
});

function repeatOrder(order) {
  exitOrderEdit(true);
  const combined = {...quantities};
  for (const [key,count] of Object.entries(order.items)) combined[key] = Math.min(99,(combined[key] || 0) + count);
  quantities = cleanQuantities(combined);
  offerMessage = order.promo ? "Новинку можно снова выбрать, если условия акции выполнены." : "";
  revalidatePromo();
  recordEvent("order_repeated",{product:order.promo,order:order.id});
  renderCart();
  renderCatalog();
  go(order.promo ? "#promo" : "#cart");
}

function orderStatusCard(order) {
  const stage = stageFor(order);
  const expired = order.stage === "cancelled";
  const finished = order.stage === "delivered";
  const courier = order.stage === "courier";
  const placed = order.stage === "placed";
  const title = expired ? "Заказ отменён" : finished ? "Заказ доставлен" : courier ? "Заказ в пути" : placed ? "Заказ оформлен" : "Собираем заказ";
  const time = expired || finished ? "" : '<p class="status-time">' + (courier ? "Курьер уже в пути" : "Примерное время доставки") + '</p>';
  const expanded = courier ? '<p>В демо заказ уже передан курьеру.</p>' : placed ? '<p>Скоро начнём собирать заказ.</p>' : '';
  const controls = placed
    ? '<div class="order-buttons"><button class="green" data-order-action="edit">Добавить товары</button><button class="soft-button" data-order-action="cancel">Отменить заказ</button></div>'
    : '<div class="order-buttons single"><button class="green" data-order-action="repeat">Повторить заказ</button></div>';
  return '<div class="order-status"><div class="status-track" aria-label="Статус: ' + stage.label + '">' +
    Array.from({length:5},(_,i) => '<span class="' + (i < stage.steps ? "done" : "") + '"></span>').join("") + '</div>' +
    '<img class="status-art" src="captures/' + (courier ? "order-bike" : "order-receipt") + '.webp" alt="">' +
    '<h2>' + title + '</h2>' + time + expanded + controls +
    '<button class="support-link" data-info="support">Написать в поддержку</button></div>';
}

function orderItem(key,count,isPromo = false) {
  const product = products[key];
  if (!product) return "";
  const unit = isPromo ? "1 ₽ по акции" : product.list;
  const line = isPromo ? promoPrice : product.price * count;
  const qty = product.kg && !isPromo ? rubles.format(product.kg * count) + " кг" : count + " шт";
  return '<li class="receipt-item"><img src="' + imageFor(key) + '" alt=""><div><span>' + product.name + '</span><b class="' + (isPromo ? "receipt-promo" : "") + '">' + unit + '</b></div><div><strong>' + money(line) + '</strong><small>' + qty + '</small></div></li>';
}

function orderComment(order,which,label) {
  const value = order[which] || "";
  return '<div class="receipt-note"><div><strong>' + label + '</strong>' + (order.stage === "placed"
    ? '<button class="text-button" data-order-comment="' + which + '">' + (value ? "Изменить" : "Добавить") + '</button>'
    : '<span aria-label="Доступно для просмотра">⌑</span>') +
    '</div><p>' + (value ? escapeHTML(value) : "Комментарий не добавлен") + '</p></div>';
}

function renderOrder(order) {
  activeOrder = order;
  byId("orderTitle").textContent = "Заказ №" + order.id;
  byId("orderDate").dateTime = order.at;
  byId("orderDate").textContent = orderDateText(order);
  const slot = deliveryOptions.find(entry => entry.key === order.delivery) || deliveryOptions[0];
  const lines = Object.entries(order.items).map(([key,count]) => orderItem(key,count)).join("") + (order.promo ? orderItem(order.promo,1,true) : "");
  const count = Object.values(order.items).reduce((sum,item) => sum + item,0) + Number(Boolean(order.promo)) + Number(Boolean(order.bag));
  const bag = order.bag ? '<li class="receipt-item receipt-bag"><span class="sheet-chip" aria-hidden="true">♧</span><div><span>Пакет-майка «Вкусвилл» малый</span><b>8 ₽/шт</b></div><div><strong>' + money(order.bag) + '</strong><small>1 шт</small></div></li>' : "";
  byId("orderContent").innerHTML = orderStatusCard(order) +
    '<div class="order-block"><div class="order-row"><span aria-hidden="true">◷</span><span>Выбранный интервал доставки: <b>' + slot.title.toLowerCase() + '</b></span></div></div>' +
    '<div class="order-block"><div class="order-row"><span aria-hidden="true">♧</span><span>' + escapeHTML(orderAddress(order).street) + '</span></div>' +
    orderComment(order,"courier","Комментарий курьеру") + '</div>' +
    '<div class="order-block"><div class="order-row"><span aria-hidden="true">♙</span><span>Соберём ваш заказ в магазине «ВкусВилл»</span></div>' +
    orderComment(order,"picker","Комментарий сборщику") + '</div>' +
    '<div class="charity-card"><strong>Сделаем заказ ещё добрее?</strong><p>Добавьте пожертвование к заказу</p><button data-info="charity">Помочь</button></div>' +
    '<details class="order-block order-details" open><summary>Товары · ' + count + '</summary><ul class="receipt-list">' + bag + lines + '</ul></details>' +
    '<details class="order-block order-details" open><summary>Детали заказа</summary><div class="receipt-breakdown"><div><span>Товары</span><b>' + money(order.sum) +
    '</b></div>' + (order.promo ? '<div><span>Новинка по акции</span><b>1 ₽</b></div>' : '') + '<div><span>Доставка</span><b>0 ₽</b></div><div><span>Упаковка</span><b>' + money(order.bag) +
    '</b></div></div></details><div class="order-total"><p>Общая сумма заказа</p><strong>' + money(order.total) + '</strong></div>' +
    '<div class="receipt-note payment-note"><small>Способ оплаты</small><strong>' + escapeHTML(order.method || "Не выбран") + '</strong></div>' +
    '<div class="receipt-note payment-note"><strong>Настройки заказа</strong><p>✓ ' + escapeHTML(order.contact?.contact || defaultSettings.contact) + '</p><p>✓ ' + escapeHTML(order.contact?.atDoor || defaultSettings.atDoor) + '</p></div>' +
    '<p class="order-local-note">Демозаказ без оплаты и доставки</p>';
  renderDemoPanel();
}

function viewOrder(id) {
  go("#order/" + id);
}

function setProfileTab(tab) {
  profileTab = tab;
  renderProfile();
}

function profileOrderCard(order) {
  const stage = stageFor(order);
  const images = Object.keys(order.items).slice(0,4).map(key => '<img src="' + imageFor(key) + '" alt="">').join("");
  return '<article class="profile-order"><a class="profile-order-link" href="#order/' + order.id + '"><div><strong>Доставка</strong><b>' + money(order.total) + '</b></div><small>' + escapeHTML(orderAddress(order).street) + '</small>' +
    '<div class="profile-order-line"><strong>Заказ №' + order.id + '</strong><span>' + stage.label + '</span></div><div class="order-thumbs">' + images + '</div></a>' +
    (order.stage === "placed" ? '<button class="profile-edit" data-edit-id="' + order.id + '">Добавить товары</button>' : '') + '</article>';
}

function renderProfile() {
  for (const button of byId("profilePage").querySelectorAll("[data-profile]")) button.setAttribute("aria-pressed",String(button.dataset.profile === profileTab));
  const area = byId("profileContent");
  if (profileTab === "payments") {
    area.innerHTML = '<h2>Способы оплаты</h2><button class="profile-edit" id="profilePayment">' + escapeHTML(method || "Выбрать способ оплаты") + '</button>';
    byId("profilePayment").onclick = () => showPayment();
    return;
  }
  if (profileTab === "receipts") {
    area.innerHTML = '<h2>Чеки</h2>' + (orders.filter(order => order.stage !== "cancelled").map(order =>
      '<a class="sheet-row" href="#order/' + order.id + '"><span class="choice">Заказ №' + order.id + '<small>' + orderDateText(order,true) + '</small></span><b>' + money(order.total) + '</b></a>'
    ).join("") || '<p class="profile-empty">Здесь появятся чеки демозаказов.</p>');
    return;
  }
  if (profileTab === "purchases") {
    const purchased = [...new Set(orders.filter(order => order.stage !== "cancelled").flatMap(order => Object.keys(order.items)))];
    area.innerHTML = '<h2>Покупки</h2>' + (purchased.length ? '<div class="cards">' + purchased.map(productCard).join("") + '</div>' : '<p class="profile-empty">Здесь появятся товары из ваших демозаказов.</p>');
    return;
  }
  const recent = orders.filter(order => order.stage !== "cancelled" && order.stage !== "delivered");
  const past = orders.filter(order => order.stage === "cancelled" || order.stage === "delivered");
  area.innerHTML = '<h2>Активные</h2>' + (recent.map(profileOrderCard).join("") || '<p class="profile-empty">Активных заказов пока нет.</p>') +
    (past.length ? '<h2>Прошлые</h2>' + past.map(profileOrderCard).join("") : "");
}

byId("profilePage").addEventListener("click",event => {
  const tab = event.target.closest("[data-profile]");
  const edit = event.target.closest("[data-edit-id]");
  const product = event.target.closest("[data-key]");
  const bookmark = event.target.closest("[data-bookmark]");
  if (tab) setProfileTab(tab.dataset.profile);
  if (edit) {
    const order = orders.find(entry => entry.id === edit.dataset.editId);
    if (order) editOrder(order);
  }
  if (product) {
    changeQuantity(product.dataset.key,Number(product.dataset.change));
    renderProfile();
  }
  if (bookmark) {
    const key = bookmark.dataset.bookmark;
    if (favorites.has(key)) favorites.delete(key);
    else favorites.add(key);
    saveState();
    renderProfile();
    renderCatalog();
  }
});

function cancelOrder(order) {
  showDialog("Отменить заказ?",'<div class="sheet-form"><p>Заказ будет отменён, а акционная новинка снова станет доступна при наличии.</p><button class="green" id="confirmCancel">Отменить демозаказ</button><button class="soft-button" id="keepOrder">Оставить заказ</button></div>',sheet);
  byId("keepOrder").onclick = () => byId("dialog").close();
  byId("confirmCancel").onclick = () => {
    if (order.stage !== "placed") return;
    order.stage = "cancelled";
    if (editOrderId === order.id) exitOrderEdit(true);
    recordEvent("order_cancelled",{product:order.promo,order:order.id});
    byId("dialog").close();
    renderCart();
    renderOrder(order);
  };
}

function editComment(order,kind) {
  if (order.stage !== "placed") return;
  const label = kind === "courier" ? "Комментарий курьеру" : "Комментарий сборщику";
  showDialog(label,'<form id="orderCommentForm" class="sheet-form"><textarea class="field" id="orderCommentValue" maxlength="250" aria-label="' + label + '" placeholder="Напишите, что важно учесть"></textarea><button type="submit" class="green">Сохранить</button></form>',sheet);
  byId("orderCommentValue").value = order[kind] || "";
  byId("orderCommentForm").onsubmit = event => {
    event.preventDefault();
    if (order.stage !== "placed") return;
    order[kind] = byId("orderCommentValue").value.trim();
    saveState();
    byId("dialog").close();
    renderOrder(order);
  };
}

function showCommentHints(order,comment) {
  showDialog("Комментарий курьеру",'<div class="sheet-form"><small>Шаг 1 из 2</small><p>Уточните адрес, время доставки или проезд. После сборки комментарии доступны для просмотра.</p><button class="green" id="nextOrderHint">Далее</button></div>',sheet);
  byId("nextOrderHint").onclick = () => {
    showDialog("Комментарий сборщику",'<div class="sheet-form"><small>Шаг 2 из 2</small><p>Можно уточнить сроки годности или количество весовых продуктов.</p><button class="green" id="finishOrderHint">Завершить</button></div>',sheet);
    byId("finishOrderHint").onclick = () => editComment(order,comment);
  };
}

byId("orderContent").addEventListener("click",event => {
  const action = event.target.closest("[data-order-action]")?.dataset.orderAction;
  const comment = event.target.closest("[data-order-comment]")?.dataset.orderComment;
  if (!activeOrder) return;
  if (action === "edit") editOrder(activeOrder);
  if (action === "repeat") repeatOrder(activeOrder);
  if (action === "cancel" && activeOrder.stage === "placed") cancelOrder(activeOrder);
  if (comment && activeOrder.stage === "placed") {
    if (!seenOrderHints) {
      seenOrderHints = true;
      showCommentHints(activeOrder,comment);
    } else editComment(activeOrder,comment);
  }
});

function advanceOrder() {
  const order = currentScreen === "order" ? activeOrder : orders.find(entry => ["placed","assembling","courier"].includes(entry.stage));
  const next = {placed:"assembling",assembling:"courier",courier:"delivered"}[order?.stage];
  if (!next) return;
  order.stage = next;
  if (editOrderId === order.id) exitOrderEdit(true);
  saveState();
  viewOrder(order.id);
  renderDemoPanel();
}
