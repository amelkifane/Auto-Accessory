// ================= STOCK MANAGEMENT =================

// ================= INIT =================
window.onload = function () {
  if (!requireAuth()) return;
  loadFournisseursInSelect();
  renderStockTable();
  updateStats();
  setupSearchListener();
  checkLowStock();
};

// ================= CHARGEMENT DES DONNÉES =================
function getProducts() {
  return loadUserData("products");
}

function getFournisseurs() {
  return loadUserData("fournisseurs");
}

function getAchats() {
  return loadUserData("achats");
}

function saveProducts(products) {
  saveUserData("products", products);
}

function saveFournisseurs(fournisseurs) {
  saveUserData("fournisseurs", fournisseurs);
}

function saveAchats(achats) {
  saveUserData("achats", achats);
}

// ================= LOAD FOURNISSEURS IN SELECT =================
function loadFournisseursInSelect() {
  const select = document.getElementById("fournisseurSelect");
  if (!select) return;
  const fournisseurs = getFournisseurs();
  select.innerHTML = '<option value="">Sélectionner un fournisseur</option>';
  fournisseurs.forEach((f) => {
    const option = document.createElement("option");
    option.value = f.id;
    option.textContent = `${f.name} ${f.phone ? `- ${f.phone}` : ""}`;
    select.appendChild(option);
  });
}

// ================= UPDATE STATS =================
function updateStats() {
  const totalProductsElem = document.getElementById("totalProducts");
  const lowStockCountElem = document.getElementById("lowStockCount");
  const products = getProducts();
  if (totalProductsElem) totalProductsElem.textContent = products.length;
  const lowStock = products.filter((p) => p.qty < 5 && p.qty > 0).length;
  const outOfStock = products.filter((p) => p.qty === 0).length;
  if (lowStockCountElem) lowStockCountElem.textContent = lowStock + outOfStock;
}

// ================= CHECK LOW STOCK =================
function checkLowStock() {
  const products = getProducts();
  const lowStock = products.filter((p) => p.qty < 5 && p.qty > 0);
  const outOfStock = products.filter((p) => p.qty === 0);
  if (lowStock.length > 0 || outOfStock.length > 0) {
    createStockAlerts(lowStock, outOfStock);
  }
}

function createStockAlerts(lowStock, outOfStock) {
  let alerts = loadUserData("alerts");
  lowStock.forEach((product) => {
    const existingAlert = alerts.find(
      (a) => a.productId === product.id && a.type === "low-stock",
    );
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
        read: false,
      });
    }
  });
  outOfStock.forEach((product) => {
    const existingAlert = alerts.find(
      (a) => a.productId === product.id && a.type === "out-stock",
    );
    if (!existingAlert) {
      alerts.unshift({
        id: Date.now() + product.id,
        productId: product.id,
        productName: product.name,
        productRef: product.reference,
        quantity: 0,
        type: "out-stock",
        message: `🔴 Rupture de stock : ${product.name} (Ref: ${product.reference}) - Plus en stock!`,
        date: new Date().toISOString(),
        read: false,
      });
    }
  });
  saveUserData("alerts", alerts);
}

// ================= ADD PRODUCT =================
function addProduct() {
  const reference = document.getElementById("reference").value.trim();
  const name = document.getElementById("name").value.trim();
  const buyPrice = parseFloat(document.getElementById("buyPrice").value);
  const sellPrice = parseFloat(document.getElementById("sellPrice").value);
  const qty = parseInt(document.getElementById("qty").value);
  const fournisseurId = document.getElementById("fournisseurSelect").value;

  if (!reference || !name || !buyPrice || !sellPrice || !qty) {
    showNotification("Veuillez remplir tous les champs", "error");
    return;
  }
  if (qty <= 0) {
    showNotification("La quantité doit être positive", "error");
    return;
  }
  if (sellPrice <= buyPrice) {
    showNotification(
      "⚠️ Attention: Le prix de vente est inférieur ou égal au prix d'achat",
      "warning",
    );
  }

  let fournisseurs = getFournisseurs();
  const fournisseur = fournisseurs.find((f) => f.id == fournisseurId);
  if (!fournisseur) {
    showNotification("Veuillez sélectionner un fournisseur", "error");
    return;
  }

  let products = getProducts();
  const existingProduct = products.find((p) => p.reference === reference);
  const totalAmount = buyPrice * qty;

  if (existingProduct) {
    existingProduct.qty += qty;
    existingProduct.buyPrice = buyPrice;
    existingProduct.sellPrice = sellPrice;
    existingProduct.profitPerUnit = sellPrice - buyPrice;
    existingProduct.stockValue = existingProduct.qty * buyPrice;
    existingProduct.lastUpdate = new Date().toISOString();
    showNotification(`Quantité ajoutée à ${existingProduct.name}`, "success");
  } else {
    const newProduct = {
      id: Date.now(),
      reference: reference,
      name: name,
      buyPrice: buyPrice,
      sellPrice: sellPrice,
      profitPerUnit: sellPrice - buyPrice,
      qty: qty,
      stockValue: buyPrice * qty,
      fournisseurId: fournisseurId,
      fournisseurName: fournisseur.name,
      createdAt: new Date().toISOString(),
      lastUpdate: new Date().toISOString(),
    };
    products.push(newProduct);
    showNotification(`Produit ${name} ajouté avec succès`, "success");
  }

  let achats = getAchats();
  const newAchat = {
    id: Date.now(),
    date: new Date().toISOString(),
    fournisseurId: fournisseurId,
    fournisseurName: fournisseur.name,
    productReference: reference,
    productName: name,
    quantity: qty,
    unitPrice: buyPrice,
    totalAmount: totalAmount,
    paidAmount: totalAmount,
    remainingAmount: 0,
    status: "payé",
    createdAt: new Date().toISOString(),
  };
  achats.unshift(newAchat);
  updateFournisseurStats(fournisseurId, totalAmount, totalAmount);
  saveProducts(products);
  saveAchats(achats);
  renderStockTable();
  updateStats();
  clearForm();
  checkLowStock();
}

function updateFournisseurStats(fournisseurId, totalAchat, paidAmount) {
  let fournisseurs = getFournisseurs();
  const fournisseur = fournisseurs.find((f) => f.id == fournisseurId);
  if (fournisseur) {
    let achats = getAchats();
    const fournisseurAchats = achats.filter(
      (a) => a.fournisseurId == fournisseurId,
    );
    const totalAchats = fournisseurAchats.reduce(
      (sum, a) => sum + (a.totalAmount || 0),
      0,
    );
    const totalPaye = fournisseurAchats.reduce(
      (sum, a) => sum + (a.paidAmount || 0),
      0,
    );
    fournisseur.totalAchats = totalAchats;
    fournisseur.totalPaye = totalPaye;
    fournisseur.resteAPayer = totalAchats - totalPaye;
    saveFournisseurs(fournisseurs);
  }
}

// ================= RENDER TABLE =================
function renderStockTable(list = null) {
  const tbody = document.getElementById("stockTableBody");
  if (!tbody) return;
  let products = getProducts();
  if (list !== null) products = list;
  if (products.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" class="empty-row"><i class="fa fa-box-open"></i><p>Aucun produit en stock</p><small>Ajoutez votre premier produit</small></td></tr>`;
    return;
  }
  tbody.innerHTML = "";
  products.forEach((product) => {
    const row = tbody.insertRow();
    let statusClass = "",
      statusText = "",
      statusIcon = "";
    if (product.qty === 0) {
      statusClass = "status-out";
      statusText = "Rupture";
      statusIcon = "fa-circle-exclamation";
    } else if (product.qty < 5) {
      statusClass = "status-low";
      statusText = "Stock bas";
      statusIcon = "fa-triangle-exclamation";
    } else {
      statusClass = "status-instock";
      statusText = "En stock";
      statusIcon = "fa-check-circle";
    }
    const profitColor = product.profitPerUnit >= 0 ? "#22c55e" : "#ef4444";
    const profitSign = product.profitPerUnit >= 0 ? "+" : "";
    row.innerHTML = `
      <td><strong>${escapeHtml(product.reference)}</strong></td>
      <td><strong>${escapeHtml(product.name)}</strong></td>
      <td>${product.buyPrice.toLocaleString()} DA</td>
      <td>${product.sellPrice.toLocaleString()} DA</td>
      <td style="color: ${profitColor};">${profitSign}${product.profitPerUnit.toLocaleString()} DA</td>
      <td>${product.qty}</td>
      <td>${product.stockValue.toLocaleString()} DA</td>
      <td><span class="status-badge ${statusClass}"><i class="fa ${statusIcon}"></i> ${statusText}</span></td>
      <td><div class="action-buttons"><button class="btn-delete" onclick="deleteProduct(${product.id})"><i class="fa fa-trash"></i></button></div></td>
    `;
  });
}

// ================= DELETE PRODUCT =================
function deleteProduct(id) {
  if (confirm("Voulez-vous vraiment supprimer ce produit ?")) {
    let products = getProducts();
    const product = products.find((p) => p.id === id);
    products = products.filter((p) => p.id !== id);
    saveProducts(products);
    let alerts = loadUserData("alerts");
    alerts = alerts.filter((a) => a.productId !== id);
    saveUserData("alerts", alerts);
    renderStockTable();
    updateStats();
    showNotification(`${product.name} a été supprimé`, "info");
    const searchInput = document.getElementById("searchInput");
    if (searchInput) {
      searchInput.value = "";
      clearSearch();
    }
  }
}

// ================= SEARCH =================
function setupSearchListener() {
  const searchInput = document.getElementById("searchInput");
  if (!searchInput) return;
  searchInput.addEventListener("input", function () {
    const value = this.value.toLowerCase();
    const suggestionsBox = document.getElementById("suggestions");
    const clearBtn = document.getElementById("clearSearchBtn");
    if (value === "") {
      if (suggestionsBox) suggestionsBox.classList.remove("active");
      if (clearBtn) clearBtn.style.display = "none";
      renderStockTable();
      return;
    }
    if (clearBtn) clearBtn.style.display = "flex";
    const products = getProducts();
    const filtered = products.filter(
      (p) =>
        p.name.toLowerCase().includes(value) ||
        p.reference.toLowerCase().includes(value),
    );
    if (suggestionsBox && filtered.length > 0) {
      suggestionsBox.innerHTML = "";
      suggestionsBox.classList.add("active");
      filtered.forEach((product) => {
        const li = document.createElement("li");
        li.innerHTML = `<i class="fa fa-box"></i><div><strong>${escapeHtml(product.name)}</strong><small style="display: block; color: #9ca3af;">Ref: ${escapeHtml(product.reference)}</small></div><span style="color:#ef4444; margin-left:auto">${product.qty} en stock</span>`;
        li.style.display = "flex";
        li.style.alignItems = "center";
        li.style.gap = "10px";
        li.onclick = () => {
          searchInput.value = product.name;
          suggestionsBox.classList.remove("active");
          renderStockTable([product]);
        };
        suggestionsBox.appendChild(li);
      });
    } else if (suggestionsBox) {
      suggestionsBox.classList.remove("active");
    }
    renderStockTable(filtered);
  });
}

// ================= CLEAR SEARCH =================
function clearSearch() {
  const searchInput = document.getElementById("searchInput");
  const suggestionsBox = document.getElementById("suggestions");
  const clearBtn = document.getElementById("clearSearchBtn");
  if (searchInput) searchInput.value = "";
  if (suggestionsBox) suggestionsBox.classList.remove("active");
  if (clearBtn) clearBtn.style.display = "none";
  renderStockTable();
}

function clearForm() {
  document.getElementById("reference").value = "";
  document.getElementById("name").value = "";
  document.getElementById("buyPrice").value = "";
  document.getElementById("sellPrice").value = "";
  document.getElementById("qty").value = "";
}

function exportData() {
  const products = getProducts();
  if (products.length === 0) {
    showNotification("Aucun produit à exporter", "error");
    return;
  }
  const dataStr = JSON.stringify(products, null, 2);
  const dataUri =
    "data:application/json;charset=utf-8," + encodeURIComponent(dataStr);
  const exportFileName = `stock_${getCurrentUserName()}_${new Date().toISOString().split("T")[0]}.json`;
  const linkElement = document.createElement("a");
  linkElement.setAttribute("href", dataUri);
  linkElement.setAttribute("download", exportFileName);
  linkElement.click();
  showNotification("Export terminé", "success");
}

function getProductsByFournisseur(fournisseurId) {
  const products = getProducts();
  return products.filter((p) => p.fournisseurId == fournisseurId);
}

// ================= PRINT =================
function openPrintModal() {
  const modal = document.getElementById("printModal");
  if (modal) modal.style.display = "flex";
}

function closePrintModal() {
  const modal = document.getElementById("printModal");
  if (modal) modal.style.display = "none";
}

function printStock(type) {
  closePrintModal();
  const products = getProducts();
  if (products.length === 0) {
    showNotification("Aucun produit à imprimer", "error");
    return;
  }
  const currentDate = new Date().toLocaleDateString("fr-FR");
  const currentTime = new Date().toLocaleTimeString("fr-FR");
  const userName = getCurrentUserName() || "Utilisateur";
  let title = "",
    headers = [],
    rows = [];
  const totalProducts = products.length;
  const totalQuantity = products.reduce((sum, p) => sum + p.qty, 0);
  const totalStockValue = products.reduce(
    (sum, p) => sum + (p.stockValue || 0),
    0,
  );
  const totalSellValue = products.reduce(
    (sum, p) => sum + p.sellPrice * p.qty,
    0,
  );
  switch (type) {
    case "sell":
      title = "LISTE DES PRODUITS AVEC PRIX DE VENTE";
      headers = [
        "Référence",
        "Produit",
        "Quantité",
        "Prix de vente",
        "Valeur de vente",
      ];
      rows = products.map((p) => [
        p.reference,
        p.name,
        p.qty,
        p.sellPrice.toLocaleString() + " DA",
        (p.sellPrice * p.qty).toLocaleString() + " DA",
      ]);
      break;
    case "buy":
      title = "LISTE DES PRODUITS AVEC PRIX D'ACHAT";
      headers = [
        "Référence",
        "Produit",
        "Quantité",
        "Prix d'achat",
        "Valeur d'achat",
      ];
      rows = products.map((p) => [
        p.reference,
        p.name,
        p.qty,
        p.buyPrice.toLocaleString() + " DA",
        p.stockValue.toLocaleString() + " DA",
      ]);
      break;
    case "qty":
      title = "LISTE DES PRODUITS AVEC QUANTITÉS";
      headers = ["Référence", "Produit", "Quantité", "Statut"];
      rows = products.map((p) => [
        p.reference,
        p.name,
        p.qty,
        p.qty === 0 ? "Rupture" : p.qty < 5 ? "Stock bas" : "En stock",
      ]);
      break;
    default:
      title = "LISTE COMPLÈTE DU STOCK";
      headers = [
        "Référence",
        "Produit",
        "Quantité",
        "Prix d'achat",
        "Prix vente",
        "Bénéfice/unité",
        "Valeur stock",
      ];
      rows = products.map((p) => [
        p.reference,
        p.name,
        p.qty,
        p.buyPrice.toLocaleString() + " DA",
        p.sellPrice.toLocaleString() + " DA",
        (p.profitPerUnit >= 0 ? "+" : "") +
          p.profitPerUnit.toLocaleString() +
          " DA",
        p.stockValue.toLocaleString() + " DA",
      ]);
      break;
  }
  const printHTML = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${title} - Auto Accessoire</title><style>*{margin:0;padding:0;box-sizing:border-box;}body{font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background:white;padding:30px;}.header{text-align:center;margin-bottom:30px;padding-bottom:20px;border-bottom:3px solid #DC143C;}.header h1{color:#DC143C;font-size:28px;margin-bottom:10px;}.summary{background:#f8f9fa;border-radius:10px;padding:15px;margin-bottom:25px;display:flex;justify-content:space-around;flex-wrap:wrap;gap:15px;}.summary-item{text-align:center;}.summary-item .value{font-size:18px;font-weight:bold;color:#DC143C;}table{width:100%;border-collapse:collapse;margin-top:20px;}th{background:#DC143C;color:white;padding:12px;text-align:left;}td{padding:10px 12px;border-bottom:1px solid #ddd;}.total-row{background:#f8f9fa;font-weight:bold;}.footer{margin-top:30px;text-align:center;font-size:12px;color:#888;}.status-low{color:#f59e0b;}.status-out{color:#ef4444;}.profit-negative{color:#ef4444;}</style></head><body><div class="header"><h1>Auto Accessoire</h1><p>Date: ${currentDate} à ${currentTime}</p><p>Utilisateur: ${userName}</p><h2>${title}</h2></div><div class="summary"><div class="summary-item"><div class="value">${totalProducts}</div><div>Produits</div></div><div class="summary-item"><div class="value">${totalQuantity}</div><div>Quantité totale</div></div><div class="summary-item"><div class="value">${totalStockValue.toLocaleString()} DA</div><div>Valeur stock</div></div></div><table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}<tr class="total-row"><td colspan="${headers.length - 1}" style="text-align:right;">TOTAL</td><td><strong>${type === "sell" ? totalSellValue.toLocaleString() + " DA" : totalStockValue.toLocaleString() + " DA"}</strong></td></tr></tbody></table><div class="footer"><p>Auto Accessoire</p></div><div style="text-align:center;margin-top:20px;"><button onclick="window.print()" style="background:#DC143C;color:white;border:none;padding:10px 20px;border-radius:8px;cursor:pointer;">Imprimer</button></div></body></html>`;
  const printWindow = window.open("", "_blank");
  printWindow.document.write(printHTML);
  printWindow.document.close();
}

function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/[&<>]/g, function (m) {
    if (m === "&") return "&amp;";
    if (m === "<") return "&lt;";
    if (m === ">") return "&gt;";
    return m;
  });
}

// ================= TÉLÉCHARGEMENT DES LISTES (CSV/Excel) =================

function downloadStockList(type) {
  closePrintModal();
  const products = getProducts();
  if (products.length === 0) {
    showNotification("Aucun produit à télécharger", "error");
    return;
  }

  const dateStr = new Date().toISOString().split("T")[0];
  let headers = [];
  let rows = [];
  let filename = "";

  switch (type) {
    case "sell":
      headers = [
        "Référence",
        "Produit",
        "Quantité",
        "Prix de vente",
        "Valeur de vente",
      ];
      rows = products.map((p) => [
        p.reference,
        p.name,
        p.qty,
        p.sellPrice,
        p.sellPrice * p.qty,
      ]);
      filename = `stock_prix_vente_${dateStr}`;
      break;
    case "buy":
      headers = [
        "Référence",
        "Produit",
        "Quantité",
        "Prix d'achat",
        "Valeur d'achat",
      ];
      rows = products.map((p) => [
        p.reference,
        p.name,
        p.qty,
        p.buyPrice,
        p.stockValue,
      ]);
      filename = `stock_prix_achat_${dateStr}`;
      break;
    case "qty":
      headers = ["Référence", "Produit", "Quantité", "Statut"];
      rows = products.map((p) => [
        p.reference,
        p.name,
        p.qty,
        p.qty === 0 ? "Rupture" : p.qty < 5 ? "Stock bas" : "En stock",
      ]);
      filename = `stock_quantites_${dateStr}`;
      break;
    default: // full
      headers = [
        "Référence",
        "Produit",
        "Quantité",
        "Prix d'achat",
        "Prix vente",
        "Bénéfice/unité",
        "Valeur stock",
      ];
      rows = products.map((p) => [
        p.reference,
        p.name,
        p.qty,
        p.buyPrice,
        p.sellPrice,
        p.profitPerUnit,
        p.stockValue,
      ]);
      filename = `stock_complet_${dateStr}`;
      break;
  }

  // إنشاء محتوى CSV
  let csvContent = headers.join(";") + "\n";

  rows.forEach((row) => {
    csvContent += row.join(";") + "\n";
  });

  // إضافة BOM لـ UTF-8 باش Excel يقراها مزيان
  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  // إنشاء رابط التحميل
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  showNotification(`✅ تم تحميل ${products.length} منتج`, "success");
}

// ================= استيراد PDF منسق مع إمكانية تعديل العناوين =================

let extractedData = [];
let extractedHeaders = [];
let selectedTableIndex = 0;
let isProcessingStructuredPDF = false;

function openStructuredPDFScanner() {
  const oldModal = document.getElementById("structuredPdfModal");
  if (oldModal) oldModal.remove();

  const modal = document.createElement("div");
  modal.id = "structuredPdfModal";
  modal.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0,0,0,0.85);
    backdrop-filter: blur(5px);
    z-index: 10000;
    display: flex;
    justify-content: center;
    align-items: center;
    animation: modalFadeIn 0.3s ease;
  `;

  modal.innerHTML = `
    <div style="
      background: #1a1f2e;
      border-radius: 20px;
      padding: 30px;
      max-width: 900px;
      width: 95%;
      max-height: 95vh;
      overflow-y: auto;
      border: 1px solid #ef4444;
      box-shadow: 0 20px 60px rgba(0,0,0,0.6);
    ">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 2px solid rgba(239,68,68,0.3); padding-bottom: 15px;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <i class="fa fa-file-pdf" style="color: #ef4444; font-size: 28px;"></i>
          <h3 style="color: white; margin: 0;">📄 استيراد من PDF - تعديل العناوين</h3>
        </div>
        <button onclick="closeStructuredPDFScanner()" style="
          background: none;
          border: none;
          color: #9ca3af;
          font-size: 28px;
          cursor: pointer;
          transition: 0.3s;
        " onmouseover="this.style.color='#ef4444'" onmouseout="this.style.color='#9ca3af'">&times;</button>
      </div>

      <div style="text-align: center; padding: 10px 0;">
        <!-- رفع الملف -->
        <div style="
          border: 2px dashed rgba(239,68,68,0.3);
          border-radius: 15px;
          padding: 25px 20px;
          margin-bottom: 15px;
          transition: 0.3s;
          background: rgba(239,68,68,0.05);
        " id="structuredDropZone">
          <i class="fa fa-cloud-upload-alt" style="font-size: 36px; color: #ef4444; margin-bottom: 10px;"></i>
          <p style="color: #d1d5db; margin-bottom: 8px;">اسحب وأفلت ملف PDF هنا أو</p>
          <button onclick="document.getElementById('structuredPdfInput').click()" style="
            background: #ef4444;
            color: white;
            border: none;
            padding: 10px 28px;
            border-radius: 10px;
            cursor: pointer;
            font-weight: 600;
            transition: 0.3s;
          " onmouseover="this.style.background='#dc2626'" onmouseout="this.style.background='#ef4444'">
            <i class="fa fa-upload"></i> اختر ملف PDF
          </button>
          <input type="file" id="structuredPdfInput" accept=".pdf" style="display: none;" />
        </div>

        <div id="structuredPdfStatus" style="color: #9ca3af; min-height: 30px; margin: 8px 0;"></div>

        <!-- اختيار الجدول -->
        <div id="structuredTableSelector" style="display: none; margin: 10px 0;">
          <label style="color: #d1d5db; font-size: 14px;">
            <i class="fa fa-table"></i> اختر الجدول المناسب:
          </label>
          <select id="structuredTableSelect" style="
            background: #2d3348;
            color: white;
            border: 1px solid #ef4444;
            border-radius: 8px;
            padding: 8px 15px;
            margin-left: 10px;
            font-size: 14px;
            cursor: pointer;
          " onchange="previewStructuredTable(this.value)"></select>
          <span id="structuredTableCount" style="color: #9ca3af; font-size: 12px; margin-left: 10px;"></span>
        </div>

        <!-- معاينة الجدول -->
        <div id="structuredPreview" style="
          margin-top: 15px;
          max-height: 250px;
          overflow-y: auto;
          display: none;
          border: 1px solid #2d3348;
          border-radius: 10px;
          background: #0f1320;
          padding: 10px;
        "></div>

        <!-- تعيين العناوين -->
        <div id="structuredMapping" style="
          margin-top: 15px;
          display: none;
          background: #0f1320;
          border-radius: 10px;
          padding: 15px;
          border: 1px solid #2d3348;
        ">
          <h4 style="color: white; margin-bottom: 10px; text-align: center;">
            <i class="fa fa-edit"></i> حدد أي عمود يقابل كل حقل:
          </h4>
          <div id="mappingFields">
            <!-- سيتم تعبئتها بواسطة JavaScript -->
          </div>
          <div style="margin-top: 10px; text-align: center; color: #6b7280; font-size: 11px;">
            <i class="fa fa-info-circle"></i> اختر العمود المناسب لكل حقل. الحقول الإجبارية: Produit و Quantité
          </div>
        </div>

        <div id="structuredActions" style="margin-top: 15px; display: none; gap: 10px; justify-content: center; flex-wrap: wrap;">
          <button onclick="importStructuredTables()" id="structuredImportBtn" style="
            background: #22c55e;
            color: white;
            border: none;
            padding: 12px 35px;
            border-radius: 10px;
            cursor: pointer;
            font-weight: 600;
            transition: 0.3s;
            font-size: 15px;
          " onmouseover="this.style.background='#16a34a'" onmouseout="this.style.background='#22c55e'">
            <i class="fa fa-download"></i> إضافة المنتجات للمخزون
          </button>
          <button onclick="closeStructuredPDFScanner()" style="
            background: #6b7280;
            color: white;
            border: none;
            padding: 12px 30px;
            border-radius: 10px;
            cursor: pointer;
            font-weight: 600;
          ">
            إلغاء
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  // أحداث السحب والإفلات
  const dropZone = document.getElementById("structuredDropZone");
  if (dropZone) {
    dropZone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropZone.style.borderColor = "#ef4444";
      dropZone.style.background = "rgba(239,68,68,0.15)";
    });
    dropZone.addEventListener("dragleave", () => {
      dropZone.style.borderColor = "rgba(239,68,68,0.3)";
      dropZone.style.background = "rgba(239,68,68,0.05)";
    });
    dropZone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropZone.style.borderColor = "rgba(239,68,68,0.3)";
      dropZone.style.background = "rgba(239,68,68,0.05)";
      const files = e.dataTransfer.files;
      if (files.length > 0 && files[0].type === "application/pdf") {
        document.getElementById("structuredPdfInput").files = files;
        extractStructuredTablesFromPDF(files[0]);
      } else {
        showNotification("⚠️ يرجى رفع ملف PDF صحيح", "warning");
      }
    });
  }

  const fileInput = document.getElementById("structuredPdfInput");
  if (fileInput) {
    fileInput.addEventListener("change", function (e) {
      const file = e.target.files[0];
      if (file && file.type === "application/pdf") {
        extractStructuredTablesFromPDF(file);
      } else {
        showNotification("⚠️ يرجى اختيار ملف PDF صحيح", "error");
      }
    });
  }
}

function closeStructuredPDFScanner() {
  const modal = document.getElementById("structuredPdfModal");
  if (modal) modal.remove();
  extractedData = [];
  extractedHeaders = [];
  selectedTableIndex = 0;
}

async function extractStructuredTablesFromPDF(file) {
  if (isProcessingStructuredPDF) return;
  isProcessingStructuredPDF = true;

  const statusDiv = document.getElementById("structuredPdfStatus");
  const previewDiv = document.getElementById("structuredPreview");
  const actionsDiv = document.getElementById("structuredActions");
  const selectorDiv = document.getElementById("structuredTableSelector");
  const mappingDiv = document.getElementById("structuredMapping");

  if (statusDiv) {
    statusDiv.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: center; gap: 10px;">
        <i class="fa fa-spinner fa-spin" style="color: #ef4444;"></i>
        <span>جاري قراءة الملف واستخراج الجداول...</span>
      </div>
    `;
  }
  if (previewDiv) previewDiv.style.display = "none";
  if (actionsDiv) actionsDiv.style.display = "none";
  if (selectorDiv) selectorDiv.style.display = "none";
  if (mappingDiv) mappingDiv.style.display = "none";

  try {
    const arrayBuffer = await file.arrayBuffer();

    if (typeof pdfjsLib === "undefined") {
      await loadPDFJS();
    }

    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let allTables = [];

    const maxPages = Math.min(pdf.numPages, 50);
    for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();

      const items = textContent.items.map((item) => ({
        text: item.str.trim(),
        x: Math.round(item.transform[4]),
        y: Math.round(item.transform[5]),
      }));

      const table = detectStructuredTable(items);
      if (table && table.length > 0) {
        allTables.push({
          page: pageNum,
          data: table,
          rowCount: table.length,
        });
      }
    }

    // فلترة الجداول التي تحتوي على 2 أعمدة على الأقل
    const validTables = allTables.filter((t) => {
      const headers = Object.keys(t.data[0] || {});
      return headers.length >= 2;
    });

    if (validTables.length === 0) {
      if (statusDiv) {
        statusDiv.innerHTML = `
          <div style="display: flex; align-items: center; justify-content: center; gap: 10px; color: #f59e0b;">
            <i class="fa fa-exclamation-triangle"></i>
            <span>⚠️ لم يتم العثور على جداول في هذا الملف</span>
          </div>
        `;
      }
      return;
    }

    extractedData = validTables;
    selectedTableIndex = 0;

    if (selectorDiv) {
      selectorDiv.style.display = "block";
      const select = document.getElementById("structuredTableSelect");
      if (select) {
        select.innerHTML = validTables
          .map(
            (t, i) =>
              `<option value="${i}">📄 الصفحة ${t.page} - ${t.rowCount} صف</option>`,
          )
          .join("");
      }
      const countSpan = document.getElementById("structuredTableCount");
      if (countSpan) {
        countSpan.textContent = `(${validTables.length} جدول)`;
      }
    }

    previewStructuredTable(0);

    if (statusDiv) {
      statusDiv.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: center; gap: 10px; color: #22c55e;">
          <i class="fa fa-check-circle"></i>
          <span>✅ تم استخراج <strong>${validTables.length}</strong> جدول من الملف</span>
        </div>
      `;
    }

    if (actionsDiv) actionsDiv.style.display = "flex";
  } catch (error) {
    if (statusDiv) {
      statusDiv.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: center; gap: 10px; color: #ef4444;">
          <i class="fa fa-exclamation-circle"></i>
          <span>خطأ: ${error.message}</span>
        </div>
      `;
    }
    console.error("Error extracting structured tables:", error);
  } finally {
    isProcessingStructuredPDF = false;
  }
}

function detectStructuredTable(items) {
  if (items.length === 0) return [];

  const rows = {};
  const tolerance = 10;

  items.forEach((item) => {
    let foundRow = false;
    for (let key in rows) {
      if (Math.abs(item.y - parseFloat(key)) < tolerance) {
        rows[key].push(item);
        foundRow = true;
        break;
      }
    }
    if (!foundRow) {
      rows[item.y] = [item];
    }
  });

  const sortedY = Object.keys(rows).sort(
    (a, b) => parseFloat(a) - parseFloat(b),
  );
  if (sortedY.length < 2) return [];

  const tableData = [];
  let headers = [];
  let headerFound = false;

  for (let y of sortedY) {
    const rowItems = rows[y].sort((a, b) => a.x - b.x);
    const rowTexts = rowItems.map((item) => item.text);

    if (!headerFound && rowTexts.length >= 2) {
      headers = rowTexts;
      headerFound = true;
    } else if (headerFound) {
      const obj = {};
      headers.forEach((header, i) => {
        obj[header] = rowTexts[i] || "";
      });
      const hasData = Object.values(obj).some(
        (val) => val && val.trim() !== "",
      );
      if (hasData) {
        tableData.push(obj);
      }
    }
  }

  if (!headerFound && sortedY.length > 0) {
    const firstY = sortedY[0];
    headers = rows[firstY].sort((a, b) => a.x - b.x).map((item) => item.text);
    if (headers.length >= 2) {
      headerFound = true;
      for (let i = 1; i < sortedY.length; i++) {
        const y = sortedY[i];
        const rowItems = rows[y].sort((a, b) => a.x - b.x);
        const rowTexts = rowItems.map((item) => item.text);
        const obj = {};
        headers.forEach((header, j) => {
          obj[header] = rowTexts[j] || "";
        });
        const hasData = Object.values(obj).some(
          (val) => val && val.trim() !== "",
        );
        if (hasData) {
          tableData.push(obj);
        }
      }
    }
  }

  return tableData;
}

function previewStructuredTable(index) {
  const previewDiv = document.getElementById("structuredPreview");
  const mappingDiv = document.getElementById("structuredMapping");
  if (!previewDiv) return;

  const tables = extractedData;
  if (!tables || tables.length === 0 || index >= tables.length) {
    previewDiv.style.display = "none";
    if (mappingDiv) mappingDiv.style.display = "none";
    return;
  }

  const tableData = tables[index].data;
  selectedTableIndex = index;

  if (!tableData || tableData.length === 0) {
    previewDiv.style.display = "none";
    if (mappingDiv) mappingDiv.style.display = "none";
    return;
  }

  const headers = Object.keys(tableData[0]);
  extractedHeaders = headers;

  // عرض المعاينة
  let html = `
    <h4 style="color: white; margin-bottom: 8px; text-align: center; font-size: 14px;">
      📋 معاينة الجدول (${tableData.length} صف)
    </h4>
    <div style="border: 1px solid #2d3348; border-radius: 8px; overflow: auto; max-height: 200px;">
      <table style="width: 100%; border-collapse: collapse; font-size: 11px; color: #e5e7eb; min-width: 400px;">
        <thead>
          <tr style="background: rgba(239,68,68,0.2); position: sticky; top: 0;">
            ${headers.map((h) => `<th style="padding: 6px 8px; border: 1px solid #2d3348; text-align: right; white-space: nowrap;">${escapeHtml(h)}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
          ${tableData
            .slice(0, 5)
            .map(
              (row, i) => `
            <tr style="${i % 2 === 0 ? "background: rgba(255,255,255,0.02);" : "background: rgba(255,255,255,0.05);"}">
              ${headers.map((h) => `<td style="padding: 4px 8px; border: 1px solid #2d3348; text-align: right; max-width: 120px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(String(row[h] || "-"))}</td>`).join("")}
            </tr>
          `,
            )
            .join("")}
          ${tableData.length > 5 ? `<tr><td colspan="${headers.length}" style="text-align: center; padding: 6px; color: #6b7280; font-size: 11px;">... و ${tableData.length - 5} صف آخر</td></tr>` : ""}
        </tbody>
      </table>
    </div>
  `;

  previewDiv.innerHTML = html;
  previewDiv.style.display = "block";

  // عرض واجهة تعيين العناوين
  if (mappingDiv) {
    mappingDiv.style.display = "block";
    const fieldsContainer = document.getElementById("mappingFields");
    if (fieldsContainer) {
      const fieldConfigs = [
        { key: "reference", label: "🔖 Référence", required: false },
        { key: "name", label: "📦 Produit", required: true },
        { key: "buyPrice", label: "💰 Prix d'achat", required: false },
        { key: "sellPrice", label: "🏷️ Prix de vente", required: false },
        { key: "qty", label: "📊 Quantité", required: true },
      ];

      let mappingHTML = "";
      fieldConfigs.forEach((field) => {
        mappingHTML += `
          <div style="display: flex; flex-direction: column; gap: 4px;">
            <label style="color: #d1d5db; font-size: 12px; ${field.required ? "font-weight: bold;" : ""}">
              ${field.label} ${field.required ? '<span style="color: #ef4444;">*</span>' : ""}
            </label>
            <select id="mapping_${field.key}" 
                    data-field="${field.key}"
                    style="
              background: #2d3348;
              color: white;
              border: 1px solid ${field.required ? "#ef4444" : "#2d3348"};
              border-radius: 6px;
              padding: 6px 10px;
              font-size: 12px;
              cursor: pointer;
            ">
              <option value="">-- غير محدد --</option>
              ${headers.map((h) => `<option value="${escapeHtml(h)}">${escapeHtml(h)}</option>`).join("")}
            </select>
          </div>
        `;
      });

      fieldsContainer.innerHTML = mappingHTML;

      // إضافة حدث onChange لكل select لتحديث الخيارات
      document.querySelectorAll("#mappingFields select").forEach((select) => {
        select.addEventListener("change", function () {
          updateMappingOptions();
        });
      });

      // محاولة التعرف التلقائي على العناوين
      setTimeout(() => {
        autoDetectMapping(headers);
        updateMappingOptions();
      }, 100);
    }
  }

  const importBtn = document.getElementById("structuredImportBtn");
  if (importBtn) {
    importBtn.innerHTML = `<i class="fa fa-download"></i> إضافة ${tableData.length} منتج للمخزون`;
  }
}

// دالة تحديث الخيارات في الـ selects (بحيث لا يمكن اختيار نفس العمود مرتين)
function updateMappingOptions() {
  // جمع كل القيم المختارة حالياً
  const selectedValues = {};
  const allSelects = document.querySelectorAll("#mappingFields select");

  allSelects.forEach((select) => {
    const field = select.getAttribute("data-field");
    if (select.value) {
      selectedValues[field] = select.value;
    }
  });

  // تحديث كل select
  allSelects.forEach((select) => {
    const currentValue = select.value;
    const field = select.getAttribute("data-field");

    // حفظ جميع الخيارات الأصلية
    const options = select.querySelectorAll("option");
    const headerOptions = Array.from(options).filter((opt) => opt.value !== "");

    // إخفاء/إظهار الخيارات حسب القيم المختارة في الحقول الأخرى
    headerOptions.forEach((option) => {
      const optionValue = option.value;
      let isSelectedElsewhere = false;

      // التحقق إذا كان هذا العمود مختاراً في حقل آخر
      for (let [otherField, otherValue] of Object.entries(selectedValues)) {
        if (otherField !== field && otherValue === optionValue) {
          isSelectedElsewhere = true;
          break;
        }
      }

      // إظهار أو إخفاء الخيار
      option.style.display = isSelectedElsewhere ? "none" : "block";
    });

    // إذا كانت القيمة الحالية مخفية (مختارة في حقل آخر)، نعيد تعيينها
    if (currentValue) {
      const currentOption = select.querySelector(
        `option[value="${currentValue}"]`,
      );
      if (currentOption && currentOption.style.display === "none") {
        select.value = "";
      }
    }
  });
}

function autoDetectMapping(headers) {
  const patterns = {
    reference: ["référence", "reference", "ref", "code", "رقم", "مرجع"],
    name: [
      "produit",
      "nom",
      "name",
      "product",
      "désignation",
      "designation",
      "article",
      "المنتج",
      "الاسم",
      "libellé",
    ],
    buyPrice: [
      "prix d'achat",
      "achat",
      "buy",
      "prix d'achat",
      "pa",
      "سعر الشراء",
      "شراء",
    ],
    sellPrice: ["prix de vente", "vente", "sell", "pv", "سعر البيع", "بيع"],
    qty: [
      "quantité",
      "quantite",
      "qty",
      "qté",
      "qte",
      "stock",
      "الكمية",
      "عدد",
    ],
  };

  for (let [key, patternList] of Object.entries(patterns)) {
    const select = document.getElementById(`mapping_${key}`);
    if (!select) continue;

    for (let header of headers) {
      const headerLower = header.toLowerCase().trim();
      if (
        patternList.some(
          (p) =>
            headerLower.includes(p.toLowerCase()) ||
            p.toLowerCase().includes(headerLower),
        )
      ) {
        // التحقق من أن العمود غير مستخدم في حقل آخر
        let isUsed = false;
        for (let [otherKey, otherPattern] of Object.entries(patterns)) {
          if (otherKey !== key) {
            const otherSelect = document.getElementById(`mapping_${otherKey}`);
            if (otherSelect && otherSelect.value === header) {
              isUsed = true;
              break;
            }
          }
        }
        if (!isUsed) {
          select.value = header;
          break;
        }
      }
    }
  }
}

function importStructuredTables() {
  const tables = extractedData;
  if (!tables || tables.length === 0) {
    showNotification("⚠️ لا توجد بيانات لاستيرادها", "warning");
    return;
  }

  const tableData = tables[selectedTableIndex]?.data || [];
  if (tableData.length === 0) {
    showNotification("⚠️ لا توجد منتجات في هذا الجدول", "warning");
    return;
  }

  // جمع التعيينات من المستخدم
  const mapping = {};
  const fieldKeys = ["reference", "name", "buyPrice", "sellPrice", "qty"];
  const usedColumns = new Set();

  for (let key of fieldKeys) {
    const select = document.getElementById(`mapping_${key}`);
    if (select && select.value) {
      mapping[key] = select.value;
      usedColumns.add(select.value);
    }
  }

  // التحقق من الحقول الإجبارية
  if (!mapping.name) {
    showNotification('⚠️ يجب تحديد عمود "Produit"', "error");
    return;
  }
  if (!mapping.qty) {
    showNotification('⚠️ يجب تحديد عمود "Quantité"', "error");
    return;
  }

  // التحقق من عدم تكرار الأعمدة
  if (usedColumns.size !== Object.keys(mapping).length) {
    showNotification("⚠️ لا يمكن استخدام نفس العمود لأكثر من حقل", "error");
    return;
  }

  let addedCount = 0;
  const products = getProducts();
  let fournisseurs = getFournisseurs();
  let fournisseurId = fournisseurs.length > 0 ? fournisseurs[0].id : null;
  let fournisseurName =
    fournisseurs.length > 0 ? fournisseurs[0].name : "Import PDF";

  tableData.forEach((row, index) => {
    let name = String(row[mapping.name] || "").trim();
    let qty =
      parseInt(String(row[mapping.qty] || "0").replace(/[^0-9]/g, "")) || 0;

    let reference = "";
    if (mapping.reference) {
      reference = String(row[mapping.reference] || "").trim();
    }
    if (!reference) {
      reference = "PDF-" + Date.now() + "-" + index;
    }

    let buyPrice = 0;
    let sellPrice = 0;

    if (mapping.buyPrice) {
      buyPrice =
        parseFloat(
          String(row[mapping.buyPrice])
            .replace(/[^0-9.,]/g, "")
            .replace(",", "."),
        ) || 0;
    }
    if (mapping.sellPrice) {
      sellPrice =
        parseFloat(
          String(row[mapping.sellPrice])
            .replace(/[^0-9.,]/g, "")
            .replace(",", "."),
        ) || 0;
    }

    if (!name) {
      return;
    }

    if (qty <= 0) {
      qty = 1;
    }

    const existingIndex = products.findIndex((p) => p.reference === reference);
    if (existingIndex !== -1) {
      products[existingIndex].qty += qty;
      products[existingIndex].stockValue =
        products[existingIndex].qty * products[existingIndex].buyPrice;
      products[existingIndex].lastUpdate = new Date().toISOString();
    } else {
      products.push({
        id: Date.now() + Math.random() * 1000 + index,
        reference: reference,
        name: name,
        buyPrice: buyPrice,
        sellPrice: sellPrice,
        profitPerUnit: sellPrice - buyPrice,
        qty: qty,
        stockValue: buyPrice * qty,
        fournisseurId: fournisseurId,
        fournisseurName: fournisseurName,
        createdAt: new Date().toISOString(),
        lastUpdate: new Date().toISOString(),
      });
    }
    addedCount++;
  });

  saveProducts(products);
  renderStockTable();
  updateStats();
  checkLowStock();
  closeStructuredPDFScanner();
  showNotification(`✅ تمت إضافة ${addedCount} منتج للمخزون بنجاح!`, "success");

  extractedData = [];
  extractedHeaders = [];
  selectedTableIndex = 0;
}

// ================= تحميل مكتبة PDF.js =================

function loadPDFJS() {
  return new Promise((resolve, reject) => {
    if (typeof pdfjsLib !== "undefined") {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    script.onload = () => {
      if (typeof pdfjsLib !== "undefined") {
        pdfjsLib.GlobalWorkerOptions.workerSrc =
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      }
      resolve();
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

// ================= STYLES =================
const style = document.createElement("style");
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  @keyframes modalFadeIn {
    from { opacity: 0; transform: scale(0.95); }
    to { opacity: 1; transform: scale(1); }
  }
`;
document.head.appendChild(style);

// ================= EXPORTS =================
window.addProduct = addProduct;
window.deleteProduct = deleteProduct;
window.clearSearch = clearSearch;
window.exportData = exportData;
window.getProductsByFournisseur = getProductsByFournisseur;
window.openPrintModal = openPrintModal;
window.closePrintModal = closePrintModal;
window.printStock = printStock;
window.downloadStockList = downloadStockList;
window.logout = logout;
window.openStructuredPDFScanner = openStructuredPDFScanner;
window.closeStructuredPDFScanner = closeStructuredPDFScanner;
window.importStructuredTables = importStructuredTables;
window.previewStructuredTable = previewStructuredTable;
