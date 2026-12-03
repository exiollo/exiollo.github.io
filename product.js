let openProductKey = null;
let returningFromProduct = false;
let galleryPosition = 0;
let productStatusTimer;
const productPage = byId("productPage");
const productContent = byId("productContent");
const productOffsets = new Map();
const featuredPairings = {
  vv120576:["vv125604","vv126144","vv97953"],
  vv116721:["vv120576","vv125604","vv126144"]
};

const detailFields = [
  ["Состав","ingredients",true],
  ["Аллергены по производителям","allergens",false],
  ["Пищевая и энергетическая ценность в 100 г","nutrition",true],
  ["Срок годности","shelfLife",true],
  ["Условия хранения по производителю","storage",false],
  ["Страна производства","country",false],
  ["Изготовитель","maker",false]
];

function productLink(product,text,section = "") {
  const url = productSource(product);
  return url ? '<a class="detail-link" href="' + escapeHTML(url + section) + '" target="_blank" rel="noopener">' + text + '</a>' : "";
}

function relatedProducts(key) {
  const preset = featuredPairings[key]?.filter(id => products[id]);
  if (preset?.length) return preset;
  const folder = categoryMembership.get(key);
  const keys = folder ? categoryProducts(folder) : suggestionKeys;
  return keys.filter(id => id !== key && products[id]?.available && !demoOnlyProducts.has(id)).slice(0,8);
}

function detailBlock(title,value,open = false) {
  return '<details class="detail-block"' + (open ? " open" : "") + '><summary>' + title + uiIcon("chevron") +
    '</summary><div class="detail-value"><p>' + escapeHTML(value) + '</p></div></details>';
}

function productDetails(product) {
  const fields = product.fields || {};
  const nutrients = [["protein","белки"," г"],["fat","жиры"," г"],["carbs","углеводы"," г"],["calories",""," ккал"]];
  const nutrition = fields.nutrition || nutrients.filter(([key]) => fields[key]).map(([key,title,unit]) =>
    (title ? title + " " : "") + fields[key].replace(".",",") + unit).join(", ");
  const info = detailFields.filter(([,key]) => key === "nutrition" ? nutrition : fields[key]).map(([title,key,open]) =>
    detailBlock(title,key === "nutrition" ? nutrition : fields[key],open));
  if (product.description) info.unshift(detailBlock("Описание",product.description,true));
  if (product.documents && productSource(product)) {
    const links = Array.isArray(product.documents) ? product.documents.map(doc => '<a class="detail-link" href="' +
      escapeHTML(doc.url) + '" target="_blank" rel="noopener">' + escapeHTML(doc.title || "Документ") + '</a>').join("<br>")
      : productLink(product,"Открыть документы на сайте ВкусВилла","#manufacturers-documents");
    info.push('<details class="detail-block detail-docs"><summary><span class="detail-document">' + uiIcon("shield") +
      '</span>Документы' + uiIcon("chevron") + '</summary><div class="detail-value">' + links + '</div></details>');
  }
  return '<section class="detail-specs" aria-label="Информация о товаре">' + info.join("") +
    '<div class="detail-foot">' + productLink(product,"Все характеристики на сайте ВкусВилла") + '</div></section>';
}

function detailAction(kind,icon,label,extra = "") {
  return '<button type="button" class="detail-shortcut" data-product-action="' + kind + '"' + extra + '><span class="shortcut-icon ' +
    kind + '">' + uiIcon(icon) + '</span><span>' + label + '</span></button>';
}

function renderProduct(key) {
  const previous = openProductKey;
  openProductKey = key;
  if (previous === key && productContent.childElementCount) {
    renderProductAction();
    updateProductBookmarks();
    return;
  }
  const product = products[key];
  const related = relatedProducts(key);
  const gallery = product.gallery?.length ? product.gallery : [product.localPhoto || product.photo || imageFor(key)];
  const galleryMarkup = gallery.map((url,index) =>
    '<div class="product-frame"><img src="' + escapeHTML(url) + '" alt="' +
    escapeHTML(product.name) + (gallery.length > 1 ? ' · фото ' + (index + 1) : "") + '" loading="' +
    (index === 0 ? "eager" : "lazy") + '" decoding="async"></div>').join("");
  const galleryButtons = gallery.length > 1 ? '<div class="product-dots" aria-label="Фотографии товара">' + gallery.map((_,index) =>
    '<button type="button" data-photo-index="' + index + '" aria-label="Фото ' + (index + 1) + '" aria-current="' + (index === 0) +
    '"></button>').join("") + '</div>' : "";
  const meta = [product.weight,product.stock ? "В наличии " + product.stock + " шт" : product.available === false ? "Нет в наличии" : product.path ? "В наличии" : ""]
    .filter(Boolean).map(escapeHTML).join(" · ");
  const rating = Number(product.rating?.replace(",","."));
  const ratingMarkup = rating > 0 ? '<button class="product-rating" type="button" data-product-action="reviews" aria-label="Отзывы, оценка ' +
    escapeHTML(product.rating) + '">' + uiIcon("star") + escapeHTML(product.rating) + '</button>' : "";
  const price = escapeHTML(product.list);
  productContent.innerHTML =
    '<div class="product-hero"><div class="product-pictures" aria-label="Фотографии товара">' +
    galleryMarkup + '</div>' + galleryButtons + ratingMarkup + '</div>' +
    '<section class="product-heading"><h1 id="productTitle" tabindex="-1">' + escapeHTML(product.name) + '</h1>' +
    (meta ? '<p class="product-meta">' + meta + '</p>' : '') + '<div class="product-purchase"><div class="product-cost"><b class="' +
    (product.novelty && product.price ? 'ticket-price' : '') + '">' + price + '</b>' +
    (product.novelty ? '<span class="new-label">Новинка</span>' : '') + '</div><div class="product-buy"></div></div></section>' +
    '<section class="detail-shortcuts" aria-label="Действия с товаром">' +
    detailAction("reviews","star","Смотреть<br>отзывы") + detailAction("favorite","heart","Выбрать<br>любимым",' aria-pressed="false"') +
    detailAction("list","list-add","Добавить<br>в список",' aria-pressed="false"') +
    detailAction("stock","store","Наличие<br>в магазинах") + '</section>' +
    (related.length ? '<details class="detail-related" open><summary>' +
    (key === "vv120576" ? 'С этим товаром покупают' : 'Похожие товары') + uiIcon("chevron") +
    '</summary><div class="detail-strip">' + related.map(id => productCard(id)).join("") + '</div></details>' : '') +
    productDetails(product) + '<div class="detail-review-end"><button class="green" type="button" data-product-action="reviews">Все отзывы</button></div>';
  galleryPosition = 0;
  productContent.querySelector(".product-pictures").addEventListener("scroll",updateGalleryDots,{passive:true});
  renderProductAction();
  updateProductBookmarks();
  productPage.scrollTop = returningFromProduct ? productOffsets.get(key) || 0 : 0;
  if (!returningFromProduct) byId("productTitle").focus({preventScroll:true});
  updateProductHeader();
}

function renderProductAction() {
  const target = productContent.querySelector(".product-buy");
  if (target && openProductKey) {
    const markup = productAction(openProductKey);
    if (target.innerHTML !== markup) target.innerHTML = markup;
  }
}

function updateProductBookmarks() {
  if (!openProductKey) return;
  byId("bookmarkProduct").setAttribute("aria-pressed",String(favorites.has(openProductKey)));
  const favorite = productContent.querySelector('[data-product-action="favorite"]');
  const list = productContent.querySelector('[data-product-action="list"]');
  const isFavorite = favoriteProduct === openProductKey;
  if (favorite) {
    favorite.setAttribute("aria-pressed",String(isFavorite));
    favorite.lastElementChild.innerHTML = isFavorite ? "Любимый<br>товар" : "Выбрать<br>любимым";
  }
  if (list) {
    const isListed = shoppingList.has(openProductKey);
    list.setAttribute("aria-pressed",String(isListed));
    list.lastElementChild.innerHTML = isListed ? "В списке<br>покупок" : "Добавить<br>в список";
  }
}

function updateGalleryDots(event) {
  const gallery = event.currentTarget;
  const index = Math.round(gallery.scrollLeft / (gallery.clientWidth || 1));
  if (galleryPosition === index) return;
  productContent.querySelector('[data-photo-index="' + galleryPosition + '"]')?.setAttribute("aria-current","false");
  galleryPosition = index;
  productContent.querySelector('[data-photo-index="' + index + '"]')?.setAttribute("aria-current","true");
}

function updateProductHeader() {
  productPage.classList.toggle("is-scrolled",productPage.scrollTop > 12);
}

productPage.addEventListener("scroll",updateProductHeader,{passive:true});

function productNotice(message) {
  const status = byId("productStatus");
  clearTimeout(productStatusTimer);
  status.textContent = message;
  status.hidden = false;
  productStatusTimer = setTimeout(() => { status.hidden = true; },2200);
}

function openProduct(key) {
  if (!Object.hasOwn(products,key) || currentScreen === "product" && openProductKey === key) return;
  if (currentScreen === "product") productOffsets.set(openProductKey,productPage.scrollTop);
  productOffsets.delete(key);
  byId("productStatus").hidden = true;
  history.pushState({mvpProduct:true,from:location.hash},"","#product/" + key);
  showRoute();
}

function closeProduct() {
  returningFromProduct = true;
  byId("productStatus").hidden = true;
  if (history.state?.mvpProduct) history.back();
  else location.replace("#catalog");
}

document.querySelector(".phone").addEventListener("click",event => {
  const card = event.target.closest("[data-product-card]");
  const link = event.target.closest("[data-open-product]");
  const plainCard = card && !event.target.closest("button,a");
  if ((!link && !plainCard) || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openProduct(link?.dataset.openProduct || card.dataset.productCard);
});

byId("productBack").onclick = closeProduct;
byId("bookmarkProduct").onclick = () => {
  if (!openProductKey) return;
  const enabled = !favorites.has(openProductKey);
  setBookmark(openProductKey,enabled);
  productNotice(enabled ? "Товар в избранном" : "Товар убран из избранного");
};
byId("shareProduct").onclick = async () => {
  const product = products[openProductKey];
  if (!product) return;
  const url = productSource(product) || location.href;
  try {
    if (navigator.share) {
      await navigator.share({title:product.name,url});
      return;
    }
    await navigator.clipboard.writeText(url);
    productNotice("Ссылка скопирована");
  } catch (error) {
    if (error.name === "AbortError") return;
    showDialog("Поделиться товаром",'<label>Ссылка на товар<input id="shareProductUrl" type="url" readonly value="' +
      escapeHTML(url) + '"></label>',{sheet:true});
    byId("shareProductUrl").select();
  }
};

function showProductReviews(product) {
  const rating = Number(product.rating?.replace(",","."));
  const headline = rating > 0 ? '<p class="review-score">' + uiIcon("star") + '<strong>' + escapeHTML(product.rating) + '</strong> из 5</p>' : "";
  const count = Number(product.reviews) > 0 ? '<p>Оценок: ' + rubles.format(Number(product.reviews)) + '</p>' : "";
  const link = productLink(product,"Читать отзывы на сайте ВкусВилла","#js-product-api-reviews");
  showDialog("Отзывы",'<div class="detail-dialog">' + (headline + count + link || '<p>Отзывов пока нет.</p>') + '</div>',{sheet:true});
}

function showShoppingList(key) {
  const listed = shoppingList.has(key);
  const rows = [...shoppingList].map(id => '<li>' + escapeHTML(products[id].name) + '</li>').join("");
  showDialog("Список покупок",'<div class="detail-dialog"><p>' + escapeHTML(products[key].name) + '</p><button class="green" id="toggleShoppingList" type="button">' +
    (listed ? "Убрать из списка" : "Добавить в список") + '</button>' + (rows ? '<ul class="shopping-list">' + rows + '</ul>' : "") + '</div>',{sheet:true});
  byId("toggleShoppingList").onclick = () => {
    if (listed) shoppingList.delete(key);
    else shoppingList.add(key);
    saveState();
    updateProductBookmarks();
    byId("dialog").close();
    productNotice(listed ? "Товар убран из списка" : "Товар добавлен в список");
  };
}

productContent.addEventListener("click",event => {
  const photo = event.target.closest("[data-photo-index]");
  if (photo) {
    const el = productContent.querySelector(".product-pictures");
    el.scrollTo({left:el.clientWidth * Number(photo.dataset.photoIndex),behavior:reducedMotion.matches ? "auto" : "smooth"});
    return;
  }
  const action = event.target.closest("[data-product-action]")?.dataset.productAction;
  if (!action || !openProductKey) return;
  const product = products[openProductKey];
  if (action === "reviews") showProductReviews(product);
  if (action === "favorite") {
    favoriteProduct = favoriteProduct === openProductKey ? null : openProductKey;
    saveState();
    updateProductBookmarks();
    productNotice(favoriteProduct ? "Любимый товар выбран" : "Товар убран из любимых");
  }
  if (action === "list") showShoppingList(openProductKey);
  if (action === "stock") showDialog("Наличие в магазинах",'<div class="detail-dialog"><p>Наличие зависит от магазина и адреса доставки.</p>' +
    productLink(product,"Проверить наличие на сайте ВкусВилла","#js-VV23_DetailProdPageRestsBlock") + '</div>',{sheet:true});
});
