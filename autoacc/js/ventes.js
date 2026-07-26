// ================= VENTES SYSTEM =================

let products = [];
let sales = [];
let cart = [];
let pendingProduct = null;
let pendingQty = null;

// ================= INIT =================
window.onload = function () {
  // Vérifier si l'utilisateur est connecté
  if (!requireAuth()) return;
  
  loadProducts();
  loadTodaySales();
  updateTodaySalesTotal();
  updateRemainingAmount();
};

// ================= CHARGEMENT DES DONNÉES =================
function getProducts() {
  return loadUserData("products");
}

function getSales() {
  return loadUserData("sales");
}

function saveProducts(productsData) {
  saveUserData("products", productsData);
}

function saveSales(salesData) {
  saveUserData("sales", salesData);
}

// ================= LOAD PRODUCTS =================
function loadProducts() {
  const container = document.getElementById("productsList");
  if (!container) return;

  products = getProducts();

  if (products.length === 0) {
    container.innerHTML = `<div class="empty-products"><i class="fa fa-box-open"></i><p>Aucun produit en stock</p><small>Ajoutez des produits dans la gestion de stock</small></div>`;
    return;
  }

  container.innerHTML = "";

  products.forEach((product) => {
    if (product.qty > 0) {
      const div = document.createElement("div");
      div.className = "product-item";
      div.innerHTML = `
        <div class="product-info">
          <h4>${escapeHtml(product.name)}</h4>
          <div class="product-ref">🏷️ Ref: ${escapeHtml(product.reference || 'N/A')}</div>
          <div class="product-price">💰 ${product.sellPrice.toLocaleString()} DA</div>
          <div class="product-cost">📦 Prix achat: ${product.buyPrice.toLocaleString()} DA</div>
          <div class="product-profit">📈 Bénéfice/unité: +${product.profitPerUnit.toLocaleString()} DA</div>
          <div class="product-stock">📊 Stock: ${product.qty}</div>
        </div>
        <div class="product-actions">
          <input type="number" id="qty-${product.id}" min="1" max="${product.qty}" value="1" class="qty-input">
          <button class="btn-add-cart" onclick="openPriceModal(${product.id})"><i class="fa fa-cart-plus"></i> Ajouter</button>
        </div>
      `;
      container.appendChild(div);
    }
  });
}

// ================= UPDATE REMAINING AMOUNT =================
function updateRemainingAmount() {
  const totalSpan = document.getElementById("totalAmount");
  const paidInput = document.getElementById("paidAmount");
  const remainingSpan = document.getElementById("remainingAmount");
  const statusSpan = document.getElementById("paymentStatus");
  
  if (!totalSpan || !paidInput || !remainingSpan || !statusSpan) return;
  
  let total = 0;
  const totalText = totalSpan.textContent;
  if (totalText) {
    total = parseFloat(totalText.replace(/[^0-9]/g, '')) || 0;
  }
  
  let paid = parseFloat(paidInput.value) || 0;
  if (paid > total) {
    paid = total;
    paidInput.value = total;
  }
  
  const remaining = total - paid;
  remainingSpan.textContent = remaining.toLocaleString() + " DA";
  
  if (remaining === 0 && total > 0) {
    statusSpan.innerHTML = '<span class="status-paid">✓ Payé (Comptant)</span>';
    statusSpan.style.color = "#22c55e";
  } else if (paid > 0 && remaining > 0) {
    statusSpan.innerHTML = '<span class="status-partial">🔄 Paiement partiel (Crédit)</span>';
    statusSpan.style.color = "#f59e0b";
  } else if (paid === 0 && total > 0) {
    statusSpan.innerHTML = '<span class="status-unpaid">⚠️ Non payé (Crédit total)</span>';
    statusSpan.style.color = "#ef4444";
  } else {
    statusSpan.innerHTML = "En attente";
    statusSpan.style.color = "#9ca3af";
  }
  
  if (remaining > 0) {
    remainingSpan.style.color = "#ef4444";
  } else if (remaining === 0 && total > 0) {
    remainingSpan.style.color = "#22c55e";
  }
  
  checkAndShowClientField();
}

// ================= CHECK AND SHOW CLIENT NAME FIELD =================
function checkAndShowClientField() {
  const totalSpan = document.getElementById("totalAmount");
  const paidInput = document.getElementById("paidAmount");
  const clientSection = document.getElementById("clientNameSection");
  
  if (!totalSpan || !paidInput || !clientSection) return;
  
  let total = 0;
  const totalText = totalSpan.textContent;
  if (totalText) {
    total = parseFloat(totalText.replace(/[^0-9]/g, '')) || 0;
  }
  
  let paid = parseFloat(paidInput.value) || 0;
  if (paid > total) paid = total;
  
  const remaining = total - paid;
  
  if (remaining > 0 && total > 0) {
    clientSection.style.display = "block";
  } else {
    clientSection.style.display = "none";
    document.getElementById("clientName").value = "";
  }
}

// ================= OPEN PRICE MODAL =================
function openPriceModal(productId) {
  products = getProducts();
  const product = products.find((p) => p.id === productId);
  if (!product) return;

  const qtyInput = document.getElementById(`qty-${productId}`);
  let qty = parseInt(qtyInput.value);
  if (isNaN(qty) || qty < 1) qty = 1;
  if (qty > product.qty) {
    showNotification(`Stock insuffisant! Il reste ${product.qty}`, "error");
    return;
  }

  pendingProduct = product;
  pendingQty = qty;

  document.getElementById("modalProductName").innerHTML =
    `<i class="fa fa-box"></i> ${escapeHtml(product.name)} (Ref: ${escapeHtml(product.reference || 'N/A')}) x ${qty}`;
  document.getElementById("costPriceDisplay").textContent =
    product.buyPrice.toLocaleString() + " DA";
  
  document.getElementById("salePriceInput").value = product.sellPrice;
  document.getElementById("salePriceInput").placeholder = "Prix de vente (DA)";

  updateProfitPreview();

  document.getElementById("salePriceInput").oninput = function () {
    updateProfitPreview();
  };
  document.getElementById("priceModal").style.display = "flex";
}

function updateProfitPreview() {
  const salePrice =
    parseFloat(document.getElementById("salePriceInput").value) || 0;
  const costPrice = pendingProduct?.buyPrice || 0;
  const profitUnit = salePrice - costPrice;
  const profitTotal = profitUnit * pendingQty;

  if (salePrice > 0) {
    const profitColor = profitUnit >= 0 ? "#22c55e" : "#ef4444";
    document.getElementById("profitPreview").innerHTML = 
      `<span style="color: ${profitColor}">${profitUnit.toLocaleString()} DA (total: ${profitTotal.toLocaleString()} DA)</span>`;
  } else {
    document.getElementById("profitPreview").innerHTML = `<span>0 DA</span>`;
  }
}

// ================= CONFIRM ADD TO CART (MODIFIÉ: avertissement seulement) =================
function confirmAddToCart() {
  if (!pendingProduct) return;

  const salePrice = parseFloat(document.getElementById("salePriceInput").value);
  if (isNaN(salePrice) || salePrice <= 0) {
    showNotification("Veuillez entrer un prix de vente valide", "error");
    return;
  }

  // Afficher un avertissement sans bloquer (إشعار فقط)
  if (salePrice < pendingProduct.buyPrice) {
    showNotification(`⚠️ Attention: Prix de vente (${salePrice.toLocaleString()} DA) est inférieur au prix d'achat (${pendingProduct.buyPrice.toLocaleString()} DA)`, "warning");
  }

  const existing = cart.find((item) => item.id === pendingProduct.id);

  if (existing) {
    existing.qty += pendingQty;
    existing.salePrice = salePrice;
  } else {
    cart.push({
      id: pendingProduct.id,
      name: pendingProduct.name,
      reference: pendingProduct.reference,
      salePrice: salePrice,
      qty: pendingQty,
      costPrice: pendingProduct.buyPrice,
      profitPerUnit: salePrice - pendingProduct.buyPrice,
      fournisseurName: pendingProduct.fournisseurName
    });
  }

  closeModal();
  renderCart();
  showNotification(
    `${pendingQty} x ${pendingProduct.name} ajouté au panier`,
    "success",
  );
  pendingProduct = null;
  pendingQty = null;
}

// ================= RENDER CART =================
function renderCart() {
  const container = document.getElementById("cartItems");
  const cartCountSpan = document.getElementById("cartCount");
  const subtotalSpan = document.getElementById("subtotal");
  const totalSpan = document.getElementById("totalAmount");
  const estimatedProfitSpan = document.getElementById("estimatedProfit");

  if (cart.length === 0) {
    container.innerHTML = `<div class="empty-cart"><i class="fa fa-shopping-cart"></i><p>Panier vide</p><small>Ajoutez des produits</small></div>`;
    if (cartCountSpan) cartCountSpan.textContent = "0";
    if (subtotalSpan) subtotalSpan.textContent = "0 DA";
    if (totalSpan) totalSpan.textContent = "0 DA";
    if (estimatedProfitSpan) estimatedProfitSpan.innerHTML = "0 DA";
    updateRemainingAmount();
    return;
  }

  container.innerHTML = "";
  let total = 0,
    totalProfit = 0,
    itemCount = 0;

  cart.forEach((item, index) => {
    const itemTotal = item.salePrice * item.qty;
    const itemProfit = (item.salePrice - item.costPrice) * item.qty;
    total += itemTotal;
    totalProfit += itemProfit;
    itemCount += item.qty;

    const profitColor = itemProfit >= 0 ? "#22c55e" : "#ef4444";
    const profitSign = itemProfit >= 0 ? "+" : "";

    const div = document.createElement("div");
    div.className = "cart-item";
    div.innerHTML = `
      <div class="cart-item-info">
        <h4>${escapeHtml(item.name)} <small style="color:#9ca3af;">(${escapeHtml(item.reference || 'N/A')})</small></h4>
        <div class="cart-item-price">💰 ${item.salePrice.toLocaleString()} DA x ${item.qty}</div>
        <div class="cart-item-profit" style="color: ${profitColor}">📈 Bénéfice: ${profitSign}${itemProfit.toLocaleString()} DA</div>
        <div class="cart-item-total">💵 Total: ${itemTotal.toLocaleString()} DA</div>
        ${item.fournisseurName ? `<div class="cart-item-supplier"><small>🏭 Fournisseur: ${escapeHtml(item.fournisseurName)}</small></div>` : ''}
      </div>
      <div class="cart-item-actions">
        <button class="btn-qty" onclick="updateCartQty(${index}, ${item.qty - 1})"><i class="fa fa-minus"></i></button>
        <span>${item.qty}</span>
        <button class="btn-qty" onclick="updateCartQty(${index}, ${item.qty + 1})"><i class="fa fa-plus"></i></button>
        <button class="btn-remove" onclick="removeFromCart(${index})"><i class="fa fa-trash"></i></button>
      </div>
    `;
    container.appendChild(div);
  });

  if (cartCountSpan) cartCountSpan.textContent = itemCount;
  if (subtotalSpan) subtotalSpan.textContent = total.toLocaleString() + " DA";
  if (totalSpan) totalSpan.textContent = total.toLocaleString() + " DA";
  if (estimatedProfitSpan) {
    const profitColor = totalProfit >= 0 ? "#22c55e" : "#ef4444";
    const profitSign = totalProfit >= 0 ? "+" : "";
    estimatedProfitSpan.innerHTML = `<span style="color: ${profitColor}">${profitSign}${totalProfit.toLocaleString()} DA</span>`;
  }
  
  updateRemainingAmount();
}

// ================= UPDATE CART QUANTITY =================
function updateCartQty(index, newQty) {
  if (newQty < 1) {
    removeFromCart(index);
    return;
  }
  products = getProducts();
  const product = products.find((p) => p.id === cart[index].id);
  if (product && newQty > product.qty) {
    showNotification(`Stock insuffisant! Il reste ${product.qty}`, "error");
    return;
  }
  cart[index].qty = newQty;
  renderCart();
}

// ================= REMOVE FROM CART =================
function removeFromCart(index) {
  cart.splice(index, 1);
  renderCart();
}

// ================= CLEAR CART =================
function clearCart() {
  if (cart.length > 0 && confirm("Vider le panier?")) {
    cart = [];
    renderCart();
    showNotification("Panier vidé", "info");
  }
}

// ================= GENERATE INVOICE HTML =================
function generateInvoiceHTML(sale) {
  const date = new Date(sale.date);
  const dateStr = date.toLocaleDateString('fr-FR');
  const timeStr = date.toLocaleTimeString('fr-FR');
  const invoiceNumber = `FA-${date.getFullYear()}${(date.getMonth() + 1).toString().padStart(2, "0")}${date.getDate().toString().padStart(2, "0")}-${sale.id.toString().slice(-4)}`;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Facture ${invoiceNumber}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          background: #f5f5f5;
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
          padding: 20px;
        }
        .invoice {
          max-width: 800px;
          width: 100%;
          background: white;
          border-radius: 15px;
          box-shadow: 0 10px 40px rgba(0,0,0,0.1);
          overflow: hidden;
        }
        .invoice-header {
          background: linear-gradient(135deg, #ef4444, #b91c1c);
          color: white;
          padding: 30px;
          text-align: center;
        }
        .invoice-header h1 { font-size: 28px; margin-bottom: 5px; }
        .invoice-header p { font-size: 14px; opacity: 0.9; }
        .invoice-body { padding: 30px; }
        .invoice-info {
          display: flex;
          justify-content: space-between;
          margin-bottom: 30px;
          padding-bottom: 20px;
          border-bottom: 2px solid #eee;
          flex-wrap: wrap;
          gap: 15px;
        }
        .info-box h3 { color: #ef4444; margin-bottom: 10px; font-size: 16px; }
        .info-box p { color: #555; font-size: 14px; margin: 5px 0; }
        .table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 30px;
        }
        .table th {
          background: #f8f9fa;
          padding: 12px;
          text-align: left;
          border-bottom: 2px solid #ef4444;
          color: #333;
        }
        .table td {
          padding: 10px 12px;
          border-bottom: 1px solid #eee;
          color: #555;
        }
        .table .total-row { font-weight: bold; background: #f8f9fa; }
        .total-section { text-align: right; margin-top: 20px; padding-top: 20px; border-top: 2px solid #eee; }
        .total-section h2 { color: #ef4444; font-size: 24px; }
        .profit-section { background: #f0fdf4; padding: 15px; border-radius: 10px; margin-top: 20px; text-align: center; }
        .profit-section h3 { color: #22c55e; }
        .payment-details { background: #fff8e1; padding: 15px; border-radius: 10px; margin-top: 15px; }
        .payment-details h3 { color: #f59e0b; margin-bottom: 10px; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #888; font-size: 12px; }
        .btn-print {
          display: block;
          width: 200px;
          margin: 20px auto 0;
          padding: 12px;
          background: #ef4444;
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-size: 16px;
          text-align: center;
        }
        .btn-print:hover { background: #b91c1c; }
        @media print {
          body { background: white; padding: 0; }
          .btn-print { display: none; }
          .invoice { box-shadow: none; }
        }
      </style>
    </head>
    <body>
      <div class="invoice">
        <div class="invoice-header">
          <h1>🧾 Auto Accessoires</h1>
          <p>Facture de vente</p>
        </div>
        <div class="invoice-body">
          <div class="invoice-info">
            <div class="info-box">
              <h3>📄 FACTURE N°</h3>
              <p>${invoiceNumber}</p>
            </div>
            <div class="info-box">
              <h3>📅 DATE</h3>
              <p>${dateStr} à ${timeStr}</p>
            </div>
            <div class="info-box">
              <h3>👤 CLIENT</h3>
              <p>${escapeHtml(sale.clientName || 'Client comptant')}</p>
            </div>
            <div class="info-box">
              <h3>💳 PAIEMENT</h3>
              <p>${sale.paymentMethod}</p>
            </div>
          </div>
          
          <table class="table">
            <thead><tr><th>Référence</th><th>Produit</th><th>Prix unitaire</th><th>Quantité</th><th>Total</th></tr></thead>
            <tbody>
              ${sale.items.map(item => `
                <tr>
                  <td>${escapeHtml(item.reference || '-')}</td>
                  <td>${escapeHtml(item.name)}</td class="profit-cell">
                  <td>${item.salePrice.toLocaleString()} DA</td class="profit-cell">
                  <td>${item.qty}</td class="profit-cell">
                  <td>${(item.salePrice * item.qty).toLocaleString()} DA</td class="profit-cell">
                </tr>
              `).join("")}
              <tr class="total-row">
                <td colspan="4" style="text-align: right;"><strong>TOTAL</strong></td class="profit-cell">
                <td><strong>${sale.total.toLocaleString()} DA</strong></td class="profit-cell">
              </tr>
            </tbody>
          </table>
          
          <div class="payment-details">
            <h3>💰 Détails du paiement</h3>
            <div style="display: flex; justify-content: space-between; padding: 5px 0;">
              <span>Total à payer:</span>
              <strong>${sale.total.toLocaleString()} DA</strong>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 5px 0;">
              <span>Montant payé:</span>
              <strong style="color: #22c55e;">${(sale.paidAmount || 0).toLocaleString()} DA</strong>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 5px 0;">
              <span>Reste à payer:</span>
              <strong style="color: ${(sale.remainingAmount || 0) > 0 ? '#ef4444' : '#22c55e'};">${(sale.remainingAmount || 0).toLocaleString()} DA</strong>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 5px 0;">
              <span>Statut:</span>
              <strong>${sale.paymentStatus}</strong>
            </div>
          </div>
          
          <div class="profit-section">
            <h3>📊 Bénéfice total de cette vente: +${sale.profit.toLocaleString()} DA</h3>
          </div>
        </div>
        <div class="footer">
          <p>Merci de votre confiance !</p>
          <p>Auto Accessoire</p>
        </div>
        <button class="btn-print" onclick="window.print()">🖨️ Imprimer la facture</button>
      </div>
      <script>setTimeout(() => { window.print(); }, 500);</script>
    </body>
    </html>
  `;
}

// ================= CHECK AND CREATE ALERT AFTER SALE =================
function checkAndCreateAlertAfterSale(product, oldQty) {
  let alerts = loadUserData("alerts");
  
  if (product.qty > 0 && product.qty < 5) {
    const existingAlert = alerts.find(a => a.productId === product.id && a.type === "low-stock");
    if (!existingAlert) {
      alerts.unshift({
        id: Date.now() + product.id,
        productId: product.id,
        productName: product.name,
        productRef: product.reference,
        quantity: product.qty,
        type: "low-stock",
        message: `⚠️ Stock bas : ${product.name} (Ref: ${product.reference}) - ${product.qty} unités restantes`,
        date: new Date().toISOString(),
        read: false
      });
    }
  } else if (product.qty === 0) {
    const existingAlert = alerts.find(a => a.productId === product.id && a.type === "out-stock");
    if (!existingAlert) {
      alerts.unshift({
        id: Date.now() + product.id + "-out",
        productId: product.id,
        productName: product.name,
        productRef: product.reference,
        quantity: 0,
        type: "out-stock",
        message: `🔴 Rupture de stock : ${product.name} (Ref: ${product.reference}) - Plus en stock!`,
        date: new Date().toISOString(),
        read: false
      });
    }
  } else if (product.qty >= 5) {
    const lowStockAlert = alerts.find(a => a.productId === product.id && a.type === "low-stock");
    const outStockAlert = alerts.find(a => a.productId === product.id && a.type === "out-stock");
    if (lowStockAlert) alerts = alerts.filter(a => a.id !== lowStockAlert.id);
    if (outStockAlert) alerts = alerts.filter(a => a.id !== outStockAlert.id);
  }
  
  saveUserData("alerts", alerts);
}

// ================= CONFIRM SALE =================
function confirmSale() {
  if (cart.length === 0) {
    showNotification("Panier vide!", "error");
    return;
  }
  
  const paymentLabels = { especes: "Espèces", carte: "Carte bancaire", cheque: "Chèque", credit: "Crédit (Paiement échelonné)" };
  const paymentMethod = document.getElementById("paymentMethod").value;
  let totalAmount = 0, totalProfit = 0;
  
  // Recharger les produits depuis le stock
  products = getProducts();
  
  // Update stock and calculate profit
  cart.forEach(cartItem => {
    const product = products.find(p => p.id === cartItem.id);
    if (product) {
      const oldQty = product.qty;
      product.qty -= cartItem.qty;
      totalAmount += cartItem.salePrice * cartItem.qty;
      totalProfit += (cartItem.salePrice - cartItem.costPrice) * cartItem.qty;
      product.stockValue = product.qty * product.buyPrice;
      checkAndCreateAlertAfterSale(product, oldQty);
    }
  });
  
  // Sauvegarder les produits mis à jour
  saveProducts(products);
  
  // Get payment info
  let paidAmount = parseFloat(document.getElementById("paidAmount").value) || 0;
  const remainingAmount = totalAmount - paidAmount;
  
  if (paidAmount > totalAmount) paidAmount = totalAmount;
  
  let paymentStatus = "";
  let clientName = "";
  
  if (remainingAmount === 0) {
    paymentStatus = "Payé (Comptant)";
  } else if (paidAmount > 0 && remainingAmount > 0) {
    paymentStatus = `Paiement partiel - Reste: ${remainingAmount.toLocaleString()} DA`;
    clientName = document.getElementById("clientName").value.trim();
    if (!clientName) {
      showNotification("Veuillez entrer le nom du client pour le crédit", "error");
      return;
    }
  } else {
    paymentStatus = `Crédit total - Reste: ${remainingAmount.toLocaleString()} DA`;
    clientName = document.getElementById("clientName").value.trim();
    if (!clientName) {
      showNotification("Veuillez entrer le nom du client pour le crédit", "error");
      return;
    }
  }
  
  // Create sale record
  const sale = {
    id: Date.now(),
    date: new Date().toISOString(),
    items: cart.map(item => ({
      id: item.id,
      name: item.name,
      reference: item.reference,
      salePrice: item.salePrice,
      qty: item.qty,
      costPrice: item.costPrice,
      profit: (item.salePrice - item.costPrice) * item.qty,
      fournisseurName: item.fournisseurName
    })),
    total: totalAmount,
    profit: totalProfit,
    paymentMethod: paymentLabels[paymentMethod],
    paidAmount: paidAmount,
    remainingAmount: remainingAmount,
    paymentStatus: paymentStatus,
    clientName: clientName || (remainingAmount === 0 ? "Client comptant" : "")
  };
  
  // Récupérer les ventes existantes et ajouter la nouvelle
  sales = getSales();
  sales.unshift(sale);
  saveSales(sales);
  
  // Clear cart and reset
  cart = [];
  document.getElementById("paidAmount").value = 0;
  document.getElementById("clientName").value = "";
  document.getElementById("clientNameSection").style.display = "none";
  
  // Refresh UI
  loadProducts();
  renderCart();
  loadTodaySales();
  updateTodaySalesTotal();
  
  // Generate and show invoice
  const invoiceHTML = generateInvoiceHTML(sale);
  const invoiceWindow = window.open("", "_blank");
  invoiceWindow.document.write(invoiceHTML);
  invoiceWindow.document.close();
  
  let message = `✅ Vente confirmée! Total: ${totalAmount.toLocaleString()} DA | Payé: ${paidAmount.toLocaleString()} DA`;
  if (remainingAmount > 0) {
    message += ` | Reste: ${remainingAmount.toLocaleString()} DA | Client: ${clientName}`;
  }
  showNotification(message, "success");
}

// ================= LOAD TODAY'S SALES =================
function loadTodaySales() {
  const container = document.getElementById("todaySalesList");
  if (!container) return;

  sales = getSales();
  const today = new Date().toDateString();
  const todaySales = sales.filter(
    (sale) => new Date(sale.date).toDateString() === today,
  );

  if (todaySales.length === 0) {
    container.innerHTML = '<tr><td colspan="8" class="empty">Aucune vente aujourd\'hui</td</tr>';
    return;
  }

  container.innerHTML = "";
  todaySales.forEach((sale) => {
    const profitColor = sale.profit >= 0 ? "#22c55e" : "#ef4444";
    const profitSign = sale.profit >= 0 ? "+" : "";
    const remaining = sale.remainingAmount || 0;
    let statusColor = "#22c55e";
    let statusText = "Payé";
    if (remaining > 0 && sale.paidAmount > 0) {
      statusColor = "#f59e0b";
      statusText = "Partiel";
    } else if (remaining > 0 && sale.paidAmount === 0) {
      statusColor = "#ef4444";
      statusText = "Crédit";
    }
    
    container.innerHTML += `
      <tr>
        <td>${new Date(sale.date).toLocaleTimeString('fr-FR')}</td class="profit-cell">
        <td>${escapeHtml(sale.clientName || 'Client inconnu')}</td class="profit-cell">
        <td>${sale.items.map((i) => `${i.name} x${i.qty}`).join(", ")}</td class="profit-cell">
        <td>${sale.total.toLocaleString()} DA</td class="profit-cell">
        <td style="color: #22c55e;">${(sale.paidAmount || 0).toLocaleString()} DA</td class="profit-cell">
        <td style="color: ${remaining > 0 ? '#ef4444' : '#22c55e'};">${remaining.toLocaleString()} DA</td class="profit-cell">
        <td style="color: ${statusColor};">${statusText}</td class="profit-cell">
        <td>${sale.paymentMethod}</td class="profit-cell">
      </tr>
    `;
  });
}

// ================= UPDATE TODAY'S SALES TOTAL =================
function updateTodaySalesTotal() {
  sales = getSales();
  const today = new Date().toDateString();
  const todaySales = sales.filter(
    (sale) => new Date(sale.date).toDateString() === today,
  );
  const total = todaySales.reduce((sum, sale) => sum + sale.total, 0);
  const span = document.getElementById("todaySales");
  if (span) span.textContent = total.toLocaleString() + " DA";
}

// ================= SEARCH PRODUCTS =================
document.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.getElementById("productSearch");
  if (searchInput) {
    searchInput.addEventListener("input", function () {
      const term = this.value.toLowerCase();
      document.querySelectorAll(".product-item").forEach((item) => {
        const name = item.querySelector("h4")?.innerText.toLowerCase() || "";
        const ref = item.querySelector(".product-ref")?.innerText.toLowerCase() || "";
        item.style.display = (name.includes(term) || ref.includes(term)) ? "flex" : "none";
      });
    });
  }
});

// ================= MODAL FUNCTIONS =================
function closeModal() {
  document.getElementById("priceModal").style.display = "none";
  pendingProduct = null;
  pendingQty = null;
}

window.onclick = function (event) {
  const modal = document.getElementById("priceModal");
  if (event.target === modal) closeModal();
};

// ================= HELPER FUNCTIONS =================
function showNotification(message, type) {
  const colors = { success: "#22c55e", error: "#ef4444", info: "#3b82f6", warning: "#f59e0b" };
  const icons = {
    success: "fa-check-circle",
    error: "fa-exclamation-circle",
    info: "fa-info-circle",
    warning: "fa-triangle-exclamation"
  };
  const div = document.createElement("div");
  div.style.cssText = `position:fixed; bottom:20px; right:20px; background:${colors[type] || colors.info}; color:white; padding:12px 20px; border-radius:10px; display:flex; align-items:center; gap:10px; z-index:9999; animation:slideIn 0.3s ease;`;
  div.innerHTML = `<i class="fa ${icons[type] || icons.info}"></i> ${message}`;
  document.body.appendChild(div);
  setTimeout(() => div.remove(), 3000);
}

function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/[&<>]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[m] || m);
}

// ================= EXPORT FUNCTIONS =================
window.openPriceModal = openPriceModal;
window.confirmAddToCart = confirmAddToCart;
window.updateCartQty = updateCartQty;
window.removeFromCart = removeFromCart;
window.clearCart = clearCart;
window.confirmSale = confirmSale;
window.loadTodaySales = loadTodaySales;
window.closeModal = closeModal;
window.updateRemainingAmount = updateRemainingAmount;