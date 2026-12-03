const officialOrigin = "https://vkusvill.ru";
const productPlaceholder = "brand/no-product.svg";
const featuredProducts = ["vv120576","vv116721","vv125604","vv126144"];
const demoOnlyProducts = new Set(["chipsDill","snackMix","cashewBerry"]);
const categorySlugs = [
  "novinki","khity","gotovaya-eda","sladosti-i-deserty","ovoshchi-frukty-yagody-zelen","khleb-i-vypechka",
  "vypekaem-sami","myaso-ptitsa","molochnye-produkty-yaytso","ryba-ikra-i-moreprodukty","eto-na-novyy-god",
  "vareniki-kotorye-pridumali-vy","kolbasa-sosiski-delikatesy","napitki","morozhenoe","zamorozhennye-produkty",
  "shefvill-zapech-i-gotovo","syry","kafe","kukhnya-vkusvill","dostavka-iz-restorana","orekhi-chipsy-i-sneki",
  "supermarket","tovary-dlya-detey","vegetarianskoe-i-postnoe","osoboe-pitanie","krupy-makarony-muka","alkogol",
  "konservy-myed-i-varene","chay-i-kofe","masla-sousy-spetsii-sakhar-i-sol","kosmetika-sredstva-gigieny",
  "tovary-dlya-doma-i-kukhni","sad-i-ogorod","tovary-dlya-zhivotnykh","indiyskaya-lavka",
  "idei-dlya-podarkov","svezhie-tsvety","zdorove","dobraya-polka","apteka"
];

function categoryPath(slug) {
  return "/goods/" + slug + "/";
}

function productSearchText(value) {
  return value.toLocaleLowerCase("ru-RU").replaceAll("ё","е").replace(/[^\p{L}\p{N}]+/gu," ").trim();
}

function expandCatalog(initial,formatPrice) {
  for (const [key,record] of Object.entries(siteCatalog.items)) {
    const existing = initial[key];
    initial[key] = {
      ...record,
      ...existing,
      rating:existing?.rating || record.rating?.replace(".",","),
      available:existing ? true : Boolean(record.available && record.price > 0),
      kg:existing ? existing.kg : record.kg ? 1 : undefined,
      list:existing?.list || (record.price ? formatPrice(record.price) + (record.kg ? "/кг" : "/шт") : "Цена недоступна")
    };
  }
  for (const item of Object.values(initial)) {
    const sku = item.path?.match(/-(\d+)\/$/)?.[1] || "";
    item.search = productSearchText([item.name,item.weight,sku].filter(Boolean).join(" "));
  }
  return initial;
}

const emptyCategory = [];
const categoryMembership = new Map();
const collectionNames = ["/goods/novinki/","/goods/khity/","/goods/k-novomu-godu/","/goods/idei-dlya-podarkov/"];
const categoryOrder = Object.entries(siteCatalog.groups)
  .sort(([a,first],[b,second]) => Number(collectionNames.includes(a)) - Number(collectionNames.includes(b)) ||
    b.split("/").length - a.split("/").length || first.length - second.length);
for (const [path,keys] of categoryOrder) {
  for (const key of keys) {
    if (!categoryMembership.has(key)) categoryMembership.set(key,path);
  }
}

function categoryProducts(path) {
  return siteCatalog.groups[path] || emptyCategory;
}

function installCatalogSections() {
  const known = new Set();
  for (const [index,tile] of catalogTiles.entries()) {
    tile.path = categoryPath(categorySlugs[index]);
    known.add(tile.path);
  }
  for (const [path,folder] of Object.entries(siteCatalog.folders)) {
    if (known.has(path) || path.split("/").length !== 4 || !categoryProducts(path).length) continue;
    catalogTiles.push({name:folder.name,path,keys:[]});
  }
}

function productSource(product) {
  return product.path?.startsWith("/goods/") ? officialOrigin + product.path : "";
}
