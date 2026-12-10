// NOVABITE - JavaScript

// Settings
const DELIVERY_FEE = 150;
const FREE_DELIVERY_FROM = 2000;
const PROMO_CODE = "NOVA10";   // gives 10% off

// Menu data: add a new dish by adding one line here
const img = id => `https://images.unsplash.com/photo-${id}?w=500`;
const menu = [
    ["Classic Burger", "Burger", 650, "Fresh beef burger with cheese.", img("1568901346375-23c9450c58cd")],
    ["Cheese Pizza", "Pizza", 1200, "Delicious pizza with extra cheese.", img("1513104890138-7c749659a591")],
    ["French Fries", "Fries", 250, "Golden and crispy potato fries.", img("1573080496219-bb080dd4f877")],
    ["Chicken Burger", "Burger", 550, "Crispy chicken with vegetables.", img("1606755962773-d324e0a13086")],
    ["Pepperoni Pizza", "Pizza", 1450, "Classic pepperoni with mozzarella.", img("1628840042765-356cda07504e")],
    ["Cold Drink", "Drinks", 120, "Refreshing chilled drink.", img("1544145945-f90425340c7e")],
    ["Loaded Fries", "Fries", 400, "Fries with cheese and sauce.", img("1630384060421-cb20d0e0649d")],
    ["Fresh Juice", "Drinks", 200, "Fresh and healthy fruit juice.", img("1600271886742-f049cd451bba")]
].map(([name, category, price, text, image]) => ({ name, category, price, text, image }));

const $ = id => document.getElementById(id);

// Saving in the browser, so a refresh keeps the cart
function load(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
}
function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { /* storage blocked: site still works */ }
}

let cart = load("cart", {});        // { "Classic Burger": 2 }
let favourites = load("favs", []);
let category = "All";
let promoOn = false;

// MENU: category + search + sort work together
function showMenu() {
    const search = $("search-input").value.trim().toLowerCase();
    const sort = $("sort-select").value;

    const list = menu.filter(food =>
        (category === "All" || food.category === category ||
            (category === "Favourites" && favourites.includes(food.name))) &&
        food.name.toLowerCase().includes(search));

    if (sort === "low") list.sort((a, b) => a.price - b.price);
    if (sort === "high") list.sort((a, b) => b.price - a.price);

    $("food-grid").innerHTML = list.map(food => `
        <div class="food-card">
            <img src="${food.image}" alt="${food.name}" loading="lazy">
            <button class="fav-btn ${favourites.includes(food.name) ? "on" : ""}"
                    aria-label="Favourite ${food.name}" onclick="toggleFavourite('${food.name}')">❤</button>
            <div class="food-info">
                <h3>${food.name}</h3>
                <p>${food.text}</p>
                <div class="food-bottom">
                    <span class="food-price">Rs. ${food.price}</span>
                    <button class="add-btn" onclick="changeQty('${food.name}', 1, true)">+ Add</button>
                </div>
            </div>
        </div>`).join("") || `<p class="no-results">No food found. Try another search or category.</p>`;
}

function showCategory(name, button) {
    category = name;
    document.querySelectorAll(".category-btn").forEach(b => b.classList.remove("active"));
    button.classList.add("active");
    showMenu();
}

function toggleFavourite(name) {
    favourites = favourites.includes(name)
        ? favourites.filter(f => f !== name)
        : [...favourites, name];
    save("favs", favourites);
    showMenu();
}

// CART
function changeQty(name, amount, notify) {
    cart[name] = (cart[name] || 0) + amount;
    if (cart[name] <= 0) delete cart[name];
    updateCart();
    if (notify) showToast(name + " added to cart");
}

function getTotals() {
    const items = menu.filter(food => cart[food.name]);
    const count = items.reduce((sum, f) => sum + cart[f.name], 0);
    const subtotal = items.reduce((sum, f) => sum + f.price * cart[f.name], 0);
    const discount = promoOn ? Math.round(subtotal * 0.1) : 0;
    const delivery = count === 0 || subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
    return { items, count, subtotal, discount, delivery, total: subtotal - discount + delivery };
}

function updateCart() {
    const t = getTotals();

    $("cart-items").innerHTML = t.items.map(f => `
        <div class="cart-item">
            <img src="${f.image}" alt="">
            <div class="cart-item-info">
                <h4>${f.name}</h4>
                <p>Rs. ${f.price * cart[f.name]}</p>
                <div class="quantity-controls">
                    <button aria-label="Less" onclick="changeQty('${f.name}', -1)">−</button>
                    <span>${cart[f.name]}</span>
                    <button aria-label="More" onclick="changeQty('${f.name}', 1)">+</button>
                </div>
            </div>
            <button class="remove-btn" aria-label="Remove" onclick="changeQty('${f.name}', ${-cart[f.name]})">✕</button>
        </div>`).join("") || `<p class="empty-cart">Your cart is empty!</p>`;

    $("cart-count").textContent = t.count;
    for (const key of ["subtotal", "delivery", "discount", "total"]) {
        $(key).textContent = "Rs. " + t[key];
    }
    $("delivery-note").textContent = t.subtotal >= FREE_DELIVERY_FROM
        ? "You got free delivery!"
        : `Free delivery on orders from Rs. ${FREE_DELIVERY_FROM}`;
    save("cart", cart);
}

function applyPromo() {
    promoOn = $("promo-input").value.trim().toUpperCase() === PROMO_CODE;
    updateCart();
    showToast(promoOn ? "10% discount applied" : "Invalid promo code");
}

function toggleCart() {
    $("cart-sidebar").classList.toggle("open");
    $("overlay").classList.toggle("show");
}

// POPUPS
let toastTimer;
function showToast(message) {
    $("toast").textContent = message;
    $("toast").classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("toast").classList.remove("show"), 2000);
}

function checkout() {
    if (getTotals().count === 0) return showToast("Your cart is empty");
    $("checkout-modal").classList.add("show");
}

function closeModal(id) { $(id).classList.remove("show"); }
function closeCheckout() { closeModal("checkout-modal"); }

// FORMS
$("checkout-form").addEventListener("submit", function (event) {
    event.preventDefault();
    const name = $("customer-name").value.trim();
    const address = $("customer-address").value.trim();
    if (!name || !address) return showToast("Please fill all fields");

    const t = getTotals();
    const lines = t.items.map(f => `${cart[f.name]} x ${f.name}`).join("\n");
    $("receipt").textContent =
        `Order #NB-${Date.now().toString().slice(-6)}\n\n${lines}\n\n` +
        `Total: Rs. ${t.total}\nPayment: ${$("payment").value}\n` +
        `Deliver to: ${name}, ${address}`;

    cart = {};
    promoOn = false;
    $("promo-input").value = "";
    updateCart();
    this.reset();
    closeCheckout();
    toggleCart();
    $("receipt-modal").classList.add("show");
});

$("contact-form").addEventListener("submit", function (event) {
    event.preventDefault();
    showToast("Thank you! Your message has been received.");
    this.reset();
});

// DARK MODE
function setTheme(dark) {
    document.body.classList.toggle("dark", dark);
    $("theme-btn").textContent = dark ? "☀️" : "🌙";
    save("dark", dark);
}
$("theme-btn").addEventListener("click", () => setTheme(!document.body.classList.contains("dark")));

// START
setTheme(load("dark", false));
showMenu();
updateCart();