
// SUPABASE CONNECTION
const SUPABASE_URL = "https://syxklapfklqhbwdahtbj.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_aMxlIesRJ63Jno7HcwzI-w_p5AvpDEG";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

// PRODUCTS
let allProducts = [];
let currentCategory = "All";
let currentSearch = "";
let currentSort = "";

async function loadProducts() {
    const container = document.getElementById("product-list");
    if (!container) return;

    const { data, error } = await supabaseClient
        .from("product")
        .select("*, category(category_name)")
        .order("name");

    if (error) {
        console.error(error);
        container.textContent = "Could not load products.";
        return;
    }

    allProducts = data;
    applyFilters();
}

function applyFilters() {
    let result = [...allProducts];

    if (currentCategory !== "All") {
        result = result.filter(
            p => p.category?.category_name === currentCategory
        );
    }

    if (currentSearch) {
        result = result.filter(
            p => p.name.toLowerCase().includes(currentSearch)
        );
    }

    if (currentSort === "low-high") {
        result.sort((a, b) => a.price - b.price);
    }

    if (currentSort === "high-low") {
        result.sort((a, b) => b.price - a.price);
    }

    renderProducts(result);
}

function renderProducts(list) {
    const container = document.getElementById("product-list");
    if (!container) return;

    if (list.length === 0) {
        container.textContent = "No products match your search.";
        return;
    }

    container.innerHTML = list.map(prod => {
        const stockLabel = prod.stock === 0
            ? "Out of Stock"
            : prod.stock <= 5 ? "Low Stock" : "In Stock";

        return `
            <div class="product">
                <h3>${prod.name}</h3>
                <p>AED ${Number(prod.price).toLocaleString()}</p>
                <p class="stock">${stockLabel}</p>
                <button ${prod.stock === 0 ? "disabled" : ""}
                    onclick="addToCartById(${prod.product_id})">
                    Add to Cart
                </button>
                <br>
                <a href="product-detail.html?id=${prod.product_id}">
                    View details
                </a>
            </div>
        `;
    }).join("");
}

// SEARCH
document.getElementById("search-box")?.addEventListener("input", e => {
    currentSearch = e.target.value.toLowerCase();
    applyFilters();
});

// CATEGORY FILTER
document.querySelectorAll(".category-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        currentCategory = btn.dataset.category;
        applyFilters();
    });
});

// SORT PRODUCTS
document.getElementById("sort-select")?.addEventListener("change", e => {
    currentSort = e.target.value;
    applyFilters();
});

loadProducts();


// SHOPPING CART
function getCart() {
    return JSON.parse(localStorage.getItem("cart") || "[]");
}

function saveCart(cart) {
    localStorage.setItem("cart", JSON.stringify(cart));
}

function addToCartById(id) {
    const product = allProducts.find(
        p => p.product_id === id
    );

    if (product) addToCart(product);
}

function addToCart(product) {
    const cart = getCart();

    const existing = cart.find(
        item => item.product_id === product.product_id
    );

    if (existing) {
        if (existing.quantity >= product.stock) {
            alert("Not enough stock available.");
            return;
        }
        existing.quantity += 1;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }

    saveCart(cart);

    if (confirm(product.name + " added to cart. Go to cart now?")) {
        window.location.href = "cart.html";
    }
}

function removeFromCart(productId) {
    saveCart(
        getCart().filter(item => item.product_id !== productId)
    );
}

function updateQuantity(productId, quantity) {
    quantity = Number(quantity);

    if (quantity <= 0) {
        removeFromCart(productId);
        return;
    }

    saveCart(
        getCart().map(item =>
            item.product_id === productId
                ? { ...item, quantity }
                : item
        )
    );
}

function renderCart() {
    const container = document.getElementById("cart-items");
    if (!container) return;

    const cart = getCart();

    if (cart.length === 0) {
        container.innerHTML = "<p>Your cart is empty.</p>";
        document.getElementById("subtotal").textContent = "0.00";
        return;
    }

    let subtotal = 0;

    container.innerHTML = cart.map(item => {
        subtotal += item.price * item.quantity;

        return `
            <div>
                <span>${item.name}</span>

                <input type="number"
                    min="1"
                    value="${item.quantity}"
                    onchange="updateQuantity(
                        ${item.product_id}, this.value
                    ); renderCart();">

                <span>
                    AED ${(item.price * item.quantity).toFixed(2)}
                </span>

                <button onclick="
                    removeFromCart(${item.product_id});
                    renderCart();
                ">Remove</button>
            </div>
        `;
    }).join("");

    document.getElementById("subtotal").textContent =
        subtotal.toFixed(2);
}

renderCart();


// USER AUTHENTICATION

document.getElementById("register-form")?.addEventListener(
    "submit", async e => {

        e.preventDefault();

        const email = document.getElementById("email").value;
        const password = document.getElementById("password").value;

        const { error } = await supabaseClient.auth.signUp({
            email,
            password
        });

        if (error) {
            alert(error.message);
        } else {
            alert("Account created. You can now log in.");
            window.location.href = "login.html";
        }
    }
);

document.getElementById("login-form")?.addEventListener(
    "submit", async e => {

        e.preventDefault();

        const email = document.getElementById("email").value;
        const password = document.getElementById("password").value;

        const { error } = await supabaseClient.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            alert(error.message);
        } else {
            window.location.href = "index.html";
        }
    }
);


// NAVIGATION AUTH STATUS

async function updateNavForAuth() {
    const navSlot = document.getElementById("auth-nav-slot");
    if (!navSlot) return;

    const { data: { user } } = await supabaseClient.auth.getUser();

    if (user) {
        navSlot.innerHTML = `
            <span>Hi, ${user.email}</span>
            <a href="#" onclick="logout()">Log out</a>
        `;
    } else {
        navSlot.innerHTML = `
            <a href="login.html">Login</a>
            <a href="register.html">Register</a>
        `;
    }
}

async function logout() {
    await supabaseClient.auth.signOut();
    window.location.href = "index.html";
}

updateNavForAuth();


// PROTECT CHECKOUT

async function requireLogin() {
    const { data: { user } } = await supabaseClient.auth.getUser();

    if (!user) {
        window.location.href = "login.html";
        return null;
    }

    return user;
}
// SMART PRODUCT SEARCH - LAB 9

function scoreProduct(product, queryWords) {
    const categoryName =
        typeof product.category === "object"
            ? product.category?.category_name || ""
            : product.category || "";

    const text = `
        ${product.name}
        ${product.description || ""}
        ${categoryName}
    `.toLowerCase();

    let score = 0;

    queryWords.forEach(word => {
        if (text.includes(word)) {
            score += 1;
        }
    });

    return score;
}

function extractMaxPrice(query) {
    const match = query.match(/under\s+(\d+)|below\s+(\d+)/i);

    if (!match) return null;

    return Number(match[1] || match[2]);
}

function smartSearch(query, products) {
    const maxPrice = extractMaxPrice(query);

    let candidates = maxPrice !== null
        ? products.filter(p => Number(p.price) <= maxPrice)
        : products;

    const queryWords = query
        .toLowerCase()
        .split(/\s+/)
        .filter(word =>
            word.length > 2 &&
            !["under", "below"].includes(word)
        );

    return candidates
        .map(product => ({
            product,
            score: scoreProduct(product, queryWords)
        }))
        .filter(result => result.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .map(result => result.product);
}

// SMART SEARCH UI

document.getElementById("smart-search")?.addEventListener("input", e => {
    const query = e.target.value.trim();
    const resultsDiv = document.getElementById("smart-results");

    if (query.length < 3) {
        resultsDiv.innerHTML = "";
        return;
    }

    const matches = smartSearch(query, allProducts);

    resultsDiv.innerHTML = matches.length
        ? matches.map(p =>
            `<p>${p.name} — AED ${p.price}</p>`
        ).join("")
        : "<p>No matches. Try different words.</p>";
});