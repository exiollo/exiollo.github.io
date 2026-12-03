const byId = id => document.getElementById(id);
const rubles = new Intl.NumberFormat("ru-RU",{maximumFractionDigits:2});
const money = cents => rubles.format(cents / 100) + " ₽";
const threshold = 150000;
const packing = 800;
const promoPrice = 100;
const storeKey = "vkusvill-mvp-offline-v1";
const products = expandCatalog({
  banana:{name:"Бананы",price:16800,list:"168 ₽/кг",image:"banana",kg:1,rating:"4,9"},
  onion:{name:"Лук репчатый",price:6200,list:"62 ₽/кг",image:"onion",kg:1,rating:"4,9"},
  carrot:{name:"Морковь",price:6200,list:"62 ₽/кг",image:"carrot",kg:1,rating:"4,8"},
  sourcream:{name:"Сметана 15%, 250 г",price:9800,list:"98 ₽/шт",image:"sourcream"},
  egg0:{name:"Яйцо куриное С0",price:15500,list:"155 ₽/шт",image:"egg0"},
  mango:{name:"Манго Египет",price:33495,list:"385 ₽/кг",image:"mango",kg:0.87},
  cucumber:{name:"Огурцы короткоплодные",price:16356,list:"348 ₽/кг",image:"cucumber",kg:0.47},
  tomato:{name:"Томаты розовые",price:16520,list:"295 ₽/кг",image:"tomato",kg:0.56},
  egg1:{name:"Яйцо куриное С1",price:12900,list:"129 ₽/шт",image:"egg1"},
  milk25:{name:"Молоко 2,5% в бутылке, 900 мл",price:10000,list:"100 ₽/шт",image:"milk25"},
  potato:{name:"Картофель",price:8046,list:"54 ₽/кг",image:"potato",kg:1.49},
  roll:{name:"Сэндвич-ролл «Цезарь», 160 г",price:22900,list:"229 ₽/шт",image:"roll"},
  butter:{name:"Масло сливочное 82,5%, 200 г",price:26500,list:"265 ₽/шт",image:"butter"},
  milk32:{name:"Молоко 3,2% в бутылке, 900 мл",price:10400,list:"104 ₽/шт",image:"milk32"},
  tiramisu:{name:"Запеканка творожная «Тирамису»",price:20800,list:"208 ₽/шт",image:"tiramisu"},
  sour20Small:{name:"Сметана 20%, 200 г",price:9600,list:"96 ₽/шт",image:"sour20-small",rating:"4,9"},
  milkWhole:{name:"Молоко цельное в бутылке, 900 мл",price:10700,list:"107 ₽/шт",image:"milk-whole",rating:"4,9"},
  sour20Big:{name:"Сметана 20%, 350 г",price:15800,list:"158 ₽/шт",image:"sour20-big",rating:"4,9"},
  cashewMaple:{name:"Кешью обжаренный в сахаре с кленовым сиропом, 80 г",price:18800,list:"188 ₽/шт",image:"cashew-maple",rating:"Я новенький",novelty:true,stock:14},
  chipsCheddar:{name:"Чипсы картофельные рифлёные «Острый чеддер с копчёной паприкой», 100 г",price:16800,list:"168 ₽/шт",image:"chips-cheddar",rating:"4,8",novelty:true,stock:8},
  chipsDill:{name:"Чипсы картофельные с зеленью",price:15200,list:"152 ₽/шт · демо",image:"chips-dill"},
  snackMix:{name:"Смесь орехов и сухофруктов",price:21900,list:"219 ₽/шт · демо",image:"snack-mix"},
  cashewCoconut:{name:"Кешью жареный с кокосом и ванилью, 100 г",price:24800,list:"248 ₽/шт",image:"cashew-coconut",rating:"4,7",novelty:true,stock:7},
  cashewGinger:{name:"Кешью обжаренный с имбирём (в сахаре), 100 г",price:26800,list:"268 ₽/шт",image:"cashew-ginger",rating:"4,6",novelty:true,stock:8},
  chipsOnion:{name:"Чипсы картофельные с луком",price:15200,list:"152 ₽/шт",image:"chips-onion",rating:"4,7",novelty:true},
  cashewBerry:{name:"Кешью обжаренный с ягодами",price:18800,list:"188 ₽/шт",image:"cashew-berry",rating:"4,8",novelty:true}
},money);
const starter = {sourcream:1,egg0:1,mango:1,cucumber:1,tomato:1,egg1:1,milk25:1,potato:1};
const suggestionKeys = ["roll","butter","milk32","sour20Small","milkWhole","sour20Big"];
const varieties = {
  tiramisu:{short:"Тирамису",caption:"Творожная запеканка",stock:15},
  cashewMaple:{short:"Кешью с кленовым сиропом",caption:"Орехи в сахаре, 80 г",stock:14},
  chipsCheddar:{short:"Чипсы «Острый чеддер»",caption:"С копчёной паприкой, 100 г",stock:8},
  cashewCoconut:{short:"Кешью с кокосом и ванилью",caption:"Жареный кешью, 100 г",stock:7}
};
const variantKeys = Object.keys(varieties);
const availableRegions = ["moscow","oblast","other"];
const customerProfiles = {target:135000,lowerEdge:120000,upperEdge:150000,below:110000,above:160000,new:null};
const stages = [
  {id:"placed",label:"Оформлен",steps:1},
  {id:"assembling",label:"Собираем",steps:2},
  {id:"courier",label:"В пути",steps:4},
  {id:"delivered",label:"Доставлен",steps:5},
  {id:"cancelled",label:"Отменён",steps:0}
];
const regionNames = {moscow:"Москва",oblast:"Московская область",other:"Другой регион"};
const eventNames = {
  viewed:"Показ акции",
  eligibility:"Достигнут порог",
  cart_changed:"Изменена корзина",
  opened:"Открыт выбор новинки",
  promo_selected:"Выбрана новинка",
  promo_replaced:"Новинка заменена",
  promo_removed:"Новинка удалена",
  order_placed:"Демозаказ оформлен",
  order_updated:"Демозаказ изменён",
  order_cancelled:"Демозаказ отменён",
  order_repeated:"Повтор заказа",
  feedback:"Ответы на вопросы MVP"
};

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(storeKey)) || {};
  } catch {
    return {};
  }
}

function cleanQuantities(input) {
  return Object.fromEntries(Object.entries(input || {}).filter(([key,count]) =>
    Object.hasOwn(products,key) && Number.isSafeInteger(products[key].price) && Number.isSafeInteger(count) && count > 0 && count <= 99
  ));
}

function validVariety(key) {
  return typeof key === "string" && Object.hasOwn(varieties,key);
}

const saved = readSaved();
let quantities = cleanQuantities(saved.quantities ?? starter);
let selectedPromo = validVariety(saved.selectedPromo) ? saved.selectedPromo : null;
let orders = Array.isArray(saved.orders) ? saved.orders.filter(order =>
  order && /^MVP-[0-9]+$/.test(order.id) && order.items && typeof order.total === "number" && stages.some(stage => stage.id === order.stage)
) : [];
let runNumber = Number.isSafeInteger(saved.runNumber) && saved.runNumber > 0 ? saved.runNumber : 1;
let events = Array.isArray(saved.events) ? saved.events.filter(entry => entry && Object.hasOwn(eventNames,entry.event)) : [];
let favoriteProduct = Object.hasOwn(products,saved.favoriteProduct) ? saved.favoriteProduct : null;
let shoppingList = new Set((Array.isArray(saved.shoppingList) ? saved.shoppingList : []).filter(key => Object.hasOwn(products,key)));
let favorites = new Set((Array.isArray(saved.favorites) ? saved.favorites : []).filter(key => Object.hasOwn(products,key)));
let variant = typeof saved.variant === "string" ? saved.variant : "photo";
let campaignPlacement = typeof saved.campaignPlacement === "string" ? saved.campaignPlacement : "auto";
let heroAlternatives = saved.heroAlternatives !== false;
let region = availableRegions.includes(saved.region) ? saved.region : "moscow";
let buyerProfile = Object.hasOwn(customerProfiles,saved.buyerProfile) ? saved.buyerProfile : "target";
let active = saved.active !== false;
let inventoryMode = ["first","none"].includes(saved.inventoryMode) ? saved.inventoryMode : "all";
let draftBeforeEdit = saved.draftBeforeEdit && typeof saved.draftBeforeEdit === "object" ? saved.draftBeforeEdit : null;
let editOrderId = orders.some(order => order.id === saved.editOrderId && order.stage === "placed") ? saved.editOrderId : null;
let offerMessage = "";
let storageWorks = true;

function saveState() {
  try {
    localStorage.setItem(storeKey,JSON.stringify({quantities,selectedPromo,orders,events,runNumber,favorites:[...favorites],favoriteProduct,shoppingList:[...shoppingList],variant,campaignPlacement,heroAlternatives,region,buyerProfile,active,inventoryMode,editOrderId,draftBeforeEdit}));
  } catch {
    storageWorks = false;
  }
}

function subtotal(items = quantities) {
  return Object.entries(items).reduce((total,[key,count]) => total + count * (products[key]?.price || 0),0);
}

function cartTotals(items = quantities,promo = selectedPromo) {
  const sum = subtotal(items);
  const bag = sum > 0 ? packing : 0;
  return {sum,bag,promo:promo ? promoPrice : 0,total:sum + bag + (promo ? promoPrice : 0)};
}

function imageFor(key) {
  const item = products[key];
  if (!item) return productPlaceholder;
  if (key === "tiramisu") return "tiramisu.webp";
  if (item.image) return "captures/" + item.image + ".webp";
  return item.localPhoto || item.photo || productPlaceholder;
}

function stockFor(key) {
  if (!validVariety(key) || inventoryMode === "none" || (inventoryMode === "first" && key === "tiramisu")) return 0;
  const used = orders.filter(order => order.stage !== "cancelled" && order.promo === key && order.id !== editOrderId).length;
  return Math.max(0,varieties[key].stock - used);
}

function campaignAudience() {
  if (region !== "moscow") return "region";
  const average = customerProfiles[buyerProfile];
  return average >= 120000 && average <= 150000 ? null : "audience";
}

function campaignState(sum = subtotal()) {
  const remaining = Math.max(0,threshold - sum);
  const available = variantKeys.filter(key => stockFor(key) > 0);
  const audience = campaignAudience();
  const reason = audience || (!active ? "ended" : !available.length ? "stock" : remaining > 0 ? "threshold" : null);
  return {sum,remaining,available,reason,visible:!audience,eligible:reason === null};
}

function recordEvent(event,details = {}) {
  const data = campaignState();
  const entry = {at:new Date().toISOString(),run:runNumber,event,variant,placement:currentCampaignPlacement(),
    heroAlternatives:variant === "photo" ? heroAlternatives : undefined,region,buyerProfile,subtotal:data.sum,eligible:data.eligible,...details};
  events = [...events.slice(-1499),entry];
  saveState();
  document.dispatchEvent(new Event("mvp-events"));
}

function revalidatePromo() {
  if (!selectedPromo) return;
  const {reason} = campaignState();
  if (!reason && stockFor(selectedPromo) > 0) return;
  const previous = selectedPromo;
  selectedPromo = null;
  const removedFor = reason || "stock";
  offerMessage = removedFor === "threshold"
    ? "Новинка убрана. Сумма товаров ниже 1 500 ₽."
    : removedFor === "stock" ? "Выбранная новинка закончилась." : "Новинка убрана. Условия акции изменились.";
  recordEvent("promo_removed",{product:previous,reason:removedFor});
}

function setPromo(key) {
  if (key !== null && (!campaignState().eligible || !stockFor(key))) return false;
  const previous = selectedPromo;
  if (previous === key) return true;
  selectedPromo = key;
  offerMessage = "";
  if (key === null) recordEvent("promo_removed",{product:previous,reason:"manual"});
  else recordEvent(previous ? "promo_replaced" : "promo_selected",{product:key,previous});
  return true;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g,char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
}
