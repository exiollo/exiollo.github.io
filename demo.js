const presets = {
  starter,
  empty:{},
  near:{banana:1,onion:1,egg0:1,roll:1,butter:1,milk32:1,cashewCoconut:1,cashewGinger:1},
  exact:{banana:1,onion:1,roll:1,butter:1,cashewMaple:1,chipsCheddar:1,cashewGinger:1,chipsOnion:1},
  above:{...starter,roll:1,milk32:1}
};

let presentationMode = false;

const feedbackQuestions = [
  ["clarity","Понятны условия акции?"],
  ["motivation","Хочется добавить ещё что-нибудь в заказ?"],
  ["appeal","Хочется попробовать новинку?"],
  ["threshold","Порог 1 500 ₽ кажется приемлемым?"],
  ["ease","Удобно выбирать новинку в этом варианте?"]
];

function renderDemoPanel() {
  byId("design").value = variant;
  byId("designDescription").textContent = campaignVariants[variant].description;
  byId("campaignPlacement").value = campaignPlacement;
  const audience = campaignAudience();
  byId("showVariant").disabled = Boolean(audience);
  byId("compareVariants").disabled = Boolean(audience);
  byId("placementDescription").textContent = audience ? campaignStatus({reason:audience}) : campaignPlacement === "auto"
    ? (currentCampaignPlacement() === "offerPinned" ? "Закреплено внизу корзины" : campaignPlacements[currentCampaignPlacement()].name) : "";
  byId("heroAlternativesOption").hidden = variant !== "photo";
  byId("showHeroAlternatives").checked = heroAlternatives;
  byId("region").value = region;
  byId("buyerProfile").value = buyerProfile;
  byId("active").checked = active;
  byId("inventory").value = inventoryMode;
  const order = currentScreen === "order" ? activeOrder : orders.find(entry => ["placed","assembling","courier"].includes(entry.stage));
  byId("advanceOrder").disabled = !order || !["placed","assembling","courier"].includes(order.stage);
  const completed = orders.filter(order => order.stage !== "cancelled");
  const chosen = events.filter(entry => entry.event === "promo_selected").length;
  byId("eventSummary").textContent = "Сессия " + runNumber + " · демозаказы: " + completed.length + " · с новинкой: " +
    completed.filter(order => order.promo).length + " · первые выборы: " + chosen + " · ответы: " +
    events.filter(entry => entry.event === "feedback").length;
}

function demoMessage(text) {
  byId("demoStatus").textContent = text;
}

function showDemoPanel() {
  if (presentationMode) return;
  setDemoControls(true);
  byId("demoPanel").open = true;
  byId("demoPanel").scrollIntoView({block:"nearest"});
  byId("design").focus({preventScroll:true});
}

function focusPhoneOnMobile() {
  if (matchMedia("(max-width: 735px)").matches) {
    byId("demoPanel").open = false;
    window.scrollTo({top:0});
  }
}

function showVariantInCart() {
  focusPhoneOnMobile();
  go("#promo");
}

function exportEvents() {
  const columns = ["at","run","event","variant","region","subtotal_rub","eligible","product","previous","reason","origin","order","total_rub","subtotal_before_rub","placement","hero_alternatives",...feedbackQuestions.map(([key]) => key),"buyer_profile"];
  const quote = value => '"' + String(value ?? "").replaceAll('"','""') + '"';
  const rub = cents => cents === undefined ? "" : (cents / 100).toFixed(2).replace(".",",");
  const rows = events.map(entry => [
    entry.at,entry.run,entry.event,entry.variant,entry.region,rub(entry.subtotal),Number(entry.eligible),
    entry.product,entry.previous,entry.reason,entry.origin,entry.order,rub(entry.total),rub(entry.from),
    entry.placement,entry.heroAlternatives,
    ...feedbackQuestions.map(([key]) => entry.answers?.[key]),entry.buyerProfile
  ]);
  const csv = [columns,...rows].map(row => row.map(quote).join(";")).join("\r\n");
  const blob = new Blob(["\ufeff",csv],{type:"text/csv;charset=utf-8"});
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "vkusvill-mvp-events.csv";
  document.body.append(link);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),500);
  link.remove();
  demoMessage("Журнал содержит " + events.length + " событий.");
}

function feedbackForm() {
  const choices = feedbackQuestions.map(([key,label]) => '<label>' + label +
    '<select name="' + key + '" required><option value="">Выберите ответ</option><option value="yes">Да</option>' +
    '<option value="partial">Скорее да</option><option value="mostly_no">Скорее нет</option><option value="no">Нет</option><option value="unsure">Затрудняюсь ответить</option></select></label>'
  ).join("");
  showDialog("Вопросы к MVP",'<form id="mvpFeedback" class="sheet-form">' + choices +
    '<p class="sheet-note">Выбранный товар попадёт в журнал из корзины вместе с ответами.</p><button class="green" type="submit">Сохранить ответы</button></form>',sheet);
  byId("mvpFeedback").onsubmit = event => {
    event.preventDefault();
    const answers = Object.fromEntries(new FormData(event.target));
    const lastOrder = events.findLast(entry => entry.run === runNumber && (entry.event === "order_placed" || entry.event === "order_updated"));
    recordEvent("feedback",{answers,product:selectedPromo || lastOrder?.product || null});
    byId("dialog").close();
    demoMessage("Ответы добавлены в журнал.");
  };
}

function drawComparison() {
  const scenario = byId("compareScenario").value;
  const data = scenario === "current" ? liveCampaignData() : {...campaignState(subtotal(presets[scenario])),selected:null};
  byId("compareBalance").textContent = "Товары на " + money(data.sum) + " · " + campaignStatus(data);
  byId("compareGrid").innerHTML = !data.visible ? "" : Object.entries(campaignVariants).map(([key,design]) =>
    '<article class="compare-item"><h3>' + design.name + '</h3><p>' + design.description + '</p><div class="compare-preview" inert>' +
    renderPromoCard(key,data,"compare-card-" + key,"compare-title-" + key) +
    '</div><button type="button" class="text-button compare-apply" data-compare-design="' + key + '" aria-label="Показать в корзине · ' +
    design.name + '">Показать в корзине</button></article>'
  ).join("");
}

byId("design").innerHTML = Object.entries(campaignVariants).map(([key,value]) => '<option value="' + key + '">' + value.name + '</option>').join("");
byId("campaignPlacement").innerHTML = Object.entries(campaignPlacements).map(([key,value]) => '<option value="' + key + '">' + value.name + '</option>').join("");
byId("design").onchange = event => setDesign(event.target.value);
byId("campaignPlacement").onchange = event => setCampaignPlacement(event.target.value);
byId("showHeroAlternatives").onchange = event => {
  heroAlternatives = event.target.checked;
  saveState();
  renderCampaign();
};
byId("showVariant").onclick = showVariantInCart;
byId("compareVariants").onclick = () => {
  drawComparison();
  byId("compareDialog").showModal();
  byId("compareDialog").scrollTop = 0;
};
byId("compareScenario").onchange = drawComparison;
byId("closeComparison").onclick = () => byId("compareDialog").close();
byId("compareGrid").onclick = event => {
  const key = event.target.closest("[data-compare-design]")?.dataset.compareDesign;
  if (!key) return;
  byId("compareDialog").close();
  setDesign(key);
  showVariantInCart();
};
byId("applyPreset").onclick = () => {
  const key = byId("preset").value;
  exitOrderEdit(true);
  replaceDraft(presets[key]);
  demoMessage("Товары в корзине на " + money(subtotal()) + ".");
};
byId("region").onchange = event => {
  region = event.target.value;
  address = {...defaultAddress,street:regionNames[region] + ", демо-адрес"};
  renderCheckoutDetails();
  updateCampaignConditions();
};
byId("buyerProfile").onchange = event => {
  buyerProfile = event.target.value;
  updateCampaignConditions();
};
byId("active").onchange = event => {
  active = event.target.checked;
  updateCampaignConditions();
};
byId("inventory").onchange = event => {
  inventoryMode = event.target.value;
  updateCampaignConditions();
};
byId("advanceOrder").onclick = () => { focusPhoneOnMobile(); advanceOrder(); };
byId("reset").onclick = () => {
  reset();
  demoMessage(storageWorks ? "Загружена исходная корзина." : "Загружена исходная корзина. Этот браузер хранит её до закрытия вкладки.");
  focusPhoneOnMobile();
};
byId("exportEvents").onclick = exportEvents;
byId("feedback").onclick = () => { focusPhoneOnMobile(); feedbackForm(); };
document.addEventListener("mvp-events",renderDemoPanel);

const demoPhone = document.querySelector(".phone");
const desktopLayout = matchMedia("(min-width: 736px)");
const demoControls = byId("demoControls");
const revealDemoControls = byId("showDemoControls");
const demoVisibilityKey = storeKey + "-panel";

function setDemoControls(visible) {
  demoControls.hidden = !visible;
  revealDemoControls.hidden = visible;
  revealDemoControls.setAttribute("aria-expanded",String(visible));
  demoControls.closest(".workbench").classList.toggle("panel-hidden",!visible);
  try {
    localStorage.setItem(demoVisibilityKey,visible ? "visible" : "hidden");
  } catch {}
  alignDeviceDialog();
}

byId("hideDemoControls").onclick = () => {
  setDemoControls(false);
  revealDemoControls.focus({preventScroll:true});
};
revealDemoControls.onclick = showDemoPanel;
byId("hidePresentationPanel").onclick = () => {
  presentationMode = true;
  demoControls.hidden = true;
  revealDemoControls.hidden = true;
  demoControls.closest(".workbench").classList.add("panel-hidden","presentation-mode");
  window.scrollTo({top:0});
  alignDeviceDialog();
  const page = document.querySelector(".phone > .page:not([hidden])");
  if (page) {
    page.tabIndex = -1;
    page.focus({preventScroll:true});
  }
};

function alignDeviceDialog() {
  if (!desktopLayout.matches) return;
  const {left,top,width,height,bottom} = demoPhone.getBoundingClientRect();
  const dialogStyle = byId("dialog").style;
  dialogStyle.setProperty("--device-dialog-left",left + "px");
  dialogStyle.setProperty("--device-dialog-top",top + "px");
  dialogStyle.setProperty("--device-dialog-width",width + "px");
  dialogStyle.setProperty("--device-dialog-height",height + "px");
  dialogStyle.setProperty("--device-dialog-bottom",Math.max(0,document.documentElement.clientHeight - bottom) + "px");
}

if (typeof ResizeObserver === "function") new ResizeObserver(alignDeviceDialog).observe(demoPhone);
window.addEventListener("resize",alignDeviceDialog);
window.addEventListener("scroll",alignDeviceDialog,{passive:true});
alignDeviceDialog();

if (matchMedia("(max-width: 735px)").matches) byId("demoPanel").open = false;
try {
  if (localStorage.getItem(demoVisibilityKey) === "hidden") setDemoControls(false);
} catch {}
revalidatePromo();
saveState();
renderCheckoutDetails();
renderCart();
renderCatalog();
renderDemoPanel();
showRoute();
