
const productId = new URLSearchParams(window.location.search).get("id");

async function loadProduct() {
    const detail = document.getElementById("detail");

    if (!productId) {
        detail.textContent = "Product not found.";
        return;
    }

    const { data: product, error } = await supabaseClient
        .from("product")
        .select("*, category(category_name)")
        .eq("product_id", productId)
        .single();

    if (error || !product) {
        detail.textContent = "Product not found.";
        return;
    }

    const title = document.createElement("h2");
    title.textContent = product.name;

    const description = document.createElement("p");
    description.textContent = product.description ?? "";

    const price = document.createElement("p");
    price.textContent = `AED ${product.price}`;

    const category = document.createElement("p");
    category.textContent =
        `Category: ${product.category?.category_name ?? "N/A"}`;

    const button = document.createElement("button");
    button.textContent = "Add to Cart";
    button.disabled = product.stock === 0;

    button.addEventListener("click", () => {
        addToCart(product);
    });

    detail.replaceChildren(title, description, price, category, button);
}

loadProduct();
