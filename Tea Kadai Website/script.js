const menuGrid = document.getElementById("menu-grid");
const menuTemplate = document.getElementById("menu-card-template");
const orderSelect = document.getElementById("order-item");
const orderList = document.getElementById("order-list");
const toastContainer = document.getElementById("toast-container");
const paymentField = document.getElementById("payment-method");
const printInvoiceBtn = document.getElementById("print-invoice");

const menuForm = document.getElementById("menu-form");
const idField = document.getElementById("item-id");
const nameField = document.getElementById("item-name");
const categoryField = document.getElementById("item-category");
const priceField = document.getElementById("item-price");
const imageField = document.getElementById("item-image");
const cancelEditBtn = document.getElementById("cancel-edit");

const orderForm = document.getElementById("order-form");
const qtyField = document.getElementById("order-qty");
const clearOrderBtn = document.getElementById("clear-order");
const checkoutBtn = document.getElementById("checkout");

const subtotalEl = document.getElementById("subtotal");
const taxEl = document.getElementById("tax");
const totalEl = document.getElementById("total");

const YEAR = document.getElementById("year");
YEAR.textContent = new Date().getFullYear();

const STORAGE_KEY = "tea-kadai-menu";

const defaultMenu = [
  {
    id: crypto.randomUUID(),
    name: "Filter Coffee",
    category: "coffee",
    price: 60,
    image:
      "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: crypto.randomUUID(),
    name: "Masala Chai",
    category: "tea",
    price: 45,
    image:
      "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: crypto.randomUUID(),
    name: "Fresh Lime Soda",
    category: "juice",
    price: 70,
    image:
      "https://images.unsplash.com/photo-1527169402691-feff5539e52c?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: crypto.randomUUID(),
    name: "Mini Samosa",
    category: "snack",
    price: 55,
    image:
      "https://images.unsplash.com/photo-1608039829574-76be8b026e87?auto=format&fit=crop&w=900&q=80",
  },
];

let menuItems = loadMenu();
let orderItems = [];

function loadMenu() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return defaultMenu;
  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : defaultMenu;
  } catch (err) {
    console.error("Failed to parse saved menu", err);
    return defaultMenu;
  }
}

function persistMenu() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(menuItems));
}

function showToast(message) {
  if (!toastContainer) return alert(message);
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function renderMenu() {
  menuGrid.innerHTML = "";
  const fragment = document.createDocumentFragment();

  menuItems.forEach((item) => {
    const clone = menuTemplate.content.cloneNode(true);
    const card = clone.querySelector(".menu-card");
    const img = clone.querySelector(".menu-card__image");
    const overlay = clone.querySelector(".image-overlay");
    const badge = clone.querySelector(".cart-badge");
    const title = clone.querySelector("h3");
    const price = clone.querySelector(".price");
    const editBtn = clone.querySelector(".edit");
    const deleteBtn = clone.querySelector(".delete");

    card.dataset.id = item.id;
    card.dataset.category = item.category;
    img.style.backgroundImage = `url(${item.image})`;
    img.dataset.id = item.id;
    img.setAttribute("role", "button");
    title.textContent = item.name;
    price.textContent = `₹${item.price.toFixed(2)}`;

    const handleAdd = () => addItemToOrder(item.id);
    img.addEventListener("click", handleAdd);
    img.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleAdd();
      }
    });
    overlay.setAttribute("aria-hidden", "true");
    badge.classList.add("hidden");

    editBtn.addEventListener("click", () => startEdit(item.id));
    deleteBtn.addEventListener("click", () => deleteItem(item.id));

    fragment.appendChild(clone);
  });

  menuGrid.appendChild(fragment);
  populateOrderSelect();
  updateCardBadges();
}

function populateOrderSelect() {
  orderSelect.innerHTML = '<option value="">Choose an item</option>';
  menuItems.forEach((item) => {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = `${item.name} — ₹${item.price}`;
    orderSelect.appendChild(option);
  });
}

function startEdit(id) {
  const current = menuItems.find((item) => item.id === id);
  if (!current) return;

  idField.value = current.id;
  nameField.value = current.name;
  categoryField.value = current.category;
  priceField.value = current.price;
  imageField.value = current.image;

  menuForm.querySelector("button[type='submit']").textContent = "Update Item";
}

function deleteItem(id) {
  if (!confirm("Remove this item from the menu?")) return;
  menuItems = menuItems.filter((item) => item.id !== id);
  persistMenu();
  renderMenu();
  removeOrderLinesForItem(id);
  showToast("Item deleted");
}

function resetForm() {
  menuForm.reset();
  idField.value = "";
  menuForm.querySelector("button[type='submit']").textContent = "Save Item";
}

menuForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = nameField.value.trim();
  const price = Number(priceField.value);
  const image = imageField.value.trim();
  const category = categoryField.value;

  if (!name || price <= 0 || !image) {
    alert("Please complete all fields with valid values.");
    return;
  }

  if (idField.value) {
    menuItems = menuItems.map((item) =>
      item.id === idField.value
        ? { ...item, name, category, price, image }
        : item
    );
  } else {
    menuItems = [
      ...menuItems,
      {
        id: crypto.randomUUID(),
        name,
        category,
        price,
        image,
      },
    ];
  }

  persistMenu();
  renderMenu();
  resetForm();
  showToast(idField.value ? "Item updated" : "Item added");
});

cancelEditBtn.addEventListener("click", (event) => {
  event.preventDefault();
  resetForm();
});

orderForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const itemId = orderSelect.value;
  const qty = Number(qtyField.value);

  if (!itemId || qty <= 0) {
    alert("Select an item and specify quantity.");
    return;
  }

  if (!addItemToOrder(itemId, qty)) {
    return;
  }
  orderForm.reset();
  qtyField.value = 1;
});

clearOrderBtn.addEventListener("click", () => {
  orderItems = [];
  renderOrder();
});

checkoutBtn.addEventListener("click", () => {
  if (!orderItems.length) {
    alert("Cart is empty.");
    return;
  }
  alert(
    `Order placed via ${paymentField.value}. Amount due: ${totalEl.textContent}`
  );
  orderItems = [];
  renderOrder();
  showToast("Checkout complete");
});

function renderOrder() {
  orderList.innerHTML = "";
  const fragment = document.createDocumentFragment();
  let subtotal = 0;

  orderItems.forEach((line) => {
    const item = menuItems.find((menuItem) => menuItem.id === line.id);
    if (!item) return;

    const lineTotal = item.price * line.qty;
    subtotal += lineTotal;

    const li = document.createElement("li");
    li.className = "order-item";
    li.innerHTML = `
      <div>
        <strong>${item.name}</strong>
        <p>${line.qty} × ₹${item.price.toFixed(2)}</p>
      </div>
      <div class="line-total">₹${lineTotal.toFixed(2)}</div>
    `;
    const removeBtn = document.createElement("button");
    removeBtn.className = "btn tiny ghost";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => {
      orderItems = orderItems.filter((entry) => entry !== line);
      renderOrder();
    });
    li.appendChild(removeBtn);
    fragment.appendChild(li);
  });

  if (!orderItems.length) {
    const empty = document.createElement("li");
    empty.className = "order-item";
    empty.textContent = "No items yet.";
    fragment.appendChild(empty);
  }

  orderList.appendChild(fragment);
  updateTotals(subtotal);
  updateCardBadges();
}

function removeOrderLinesForItem(id) {
  orderItems = orderItems.filter((line) => line.id !== id);
  renderOrder();
}

function updateTotals(subtotal) {
  const tax = subtotal * 0.05;
  const total = subtotal + tax;
  subtotalEl.textContent = `₹${subtotal.toFixed(2)}`;
  taxEl.textContent = `₹${tax.toFixed(2)}`;
  totalEl.textContent = `₹${total.toFixed(2)}`;
}

function addItemToOrder(itemId, qty = 1) {
  if (!itemId || qty <= 0) return false;
  const menuItem = menuItems.find((item) => item.id === itemId);
  if (!menuItem) {
    alert("Item unavailable.");
    return false;
  }

  const existing = orderItems.find((line) => line.id === itemId);
  if (existing) {
    existing.qty += qty;
  } else {
    orderItems.push({ id: itemId, qty });
  }

  renderOrder();
  showToast("Order updated");
  return true;
}

function updateCardBadges() {
  const counts = orderItems.reduce((map, line) => {
    map[line.id] = line.qty;
    return map;
  }, {});

  menuGrid.querySelectorAll(".menu-card").forEach((card) => {
    const badge = card.querySelector(".cart-badge");
    if (!badge) return;
    const qty = counts[card.dataset.id] || 0;
    if (qty > 0) {
      badge.textContent = qty;
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  });
}

printInvoiceBtn.addEventListener("click", () => {
  if (!orderItems.length) {
    alert("Add items before printing.");
    return;
  }
  const lines = getInvoiceLines();
  if (!lines.length) {
    alert("Items unavailable on invoice.");
    return;
  }
  const { subtotal, tax, total } = calculateTotals(lines);
  const invoiceWindow = window.open("", "PRINT", "height=650,width=420");
  invoiceWindow.document.write(
    generateInvoiceHtml(lines, subtotal, tax, total, paymentField.value)
  );
  invoiceWindow.document.close();
  invoiceWindow.focus();
  invoiceWindow.print();
  invoiceWindow.close();
  showToast("Invoice sent to printer");
});

function getInvoiceLines() {
  return orderItems
    .map((line) => {
      const item = menuItems.find((menuItem) => menuItem.id === line.id);
      if (!item) return null;
      return {
        name: item.name,
        qty: line.qty,
        price: item.price,
        total: item.price * line.qty,
      };
    })
    .filter(Boolean);
}

function calculateTotals(lines) {
  const subtotal = lines.reduce((sum, line) => sum + line.total, 0);
  const tax = subtotal * 0.05;
  const total = subtotal + tax;
  return { subtotal, tax, total };
}

function generateInvoiceHtml(lines, subtotal, tax, total, paymentMethod) {
  const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;
  const date = new Date().toLocaleString();
  const rows = lines
    .map(
      (line) => `
      <tr>
        <td>${line.name}</td>
        <td>${line.qty}</td>
        <td>₹${line.price.toFixed(2)}</td>
        <td>₹${line.total.toFixed(2)}</td>
      </tr>
    `
    )
    .join("");

  return `
    <html>
      <head>
        <title>${invoiceNumber}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; color: #2a1e17; }
          h1 { margin: 0 0 10px; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background: #f6f2eb; }
          .totals { margin-top: 15px; }
          .totals div { display: flex; justify-content: space-between; margin-bottom: 6px; }
        </style>
      </head>
      <body>
        <h1>Tea Kadai Café</h1>
        <p>Invoice: ${invoiceNumber}<br/>Date: ${date}<br/>Payment: ${paymentMethod}</p>
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Qty</th>
              <th>Price</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="totals">
          <div><span>Subtotal</span><strong>₹${subtotal.toFixed(2)}</strong></div>
          <div><span>Tax (5%)</span><strong>₹${tax.toFixed(2)}</strong></div>
          <div><span>Grand Total</span><strong>₹${total.toFixed(2)}</strong></div>
        </div>
        <p>Thank you for visiting Tea Kadai Café!</p>
      </body>
    </html>
  `;
}

renderMenu();
renderOrder();

