// ================= APP.JS - SYSTEME PRINCIPAL =================

// ================= VARIABLES GLOBALES =================
let products = [];

// ================= INIT =================
window.onload = function() {
  // Vérifier si l'utilisateur est connecté
  if (!requireAuth()) return;
  
  chargerDonnees();
  renderTable();
  setupSearchListener();
  
  // Restaurer l'état du sidebar
  const savedState = localStorage.getItem('sidebarCollapsed');
  const sidebar = document.getElementById('sidebar');
  if (sidebar && savedState === 'true') {
    sidebar.classList.add('collapsed');
  }
  
  // Ajouter data-title pour les tooltips
  document.querySelectorAll('.sidebar .menu div, .sidebar-footer .menu-item').forEach(item => {
    const span = item.querySelector('span');
    if (span) {
      item.setAttribute('data-title', span.textContent);
    }
  });
};

// ================= CHARGEMENT DES DONNÉES =================
function chargerDonnees() {
  products = loadUserData("products");
}

function sauvegarderDonnees() {
  saveUserData("products", products);
}

// ================= SETUP SEARCH LISTENER =================
function setupSearchListener() {
  let searchInput = document.getElementById("searchInput");
  if (searchInput) {
    searchInput.addEventListener("input", function() {
      let value = this.value.toLowerCase();
      let box = document.getElementById("suggestions");

      if (!box) return;

      box.innerHTML = "";

      if (value === "") {
        renderTable();
        return;
      }

      let filtered = products.filter(p =>
        p.name.toLowerCase().includes(value) ||
        (p.reference && p.reference.toLowerCase().includes(value))
      );

      // Show dropdown list under search
      filtered.forEach(p => {
        let li = document.createElement("li");
        li.innerHTML = `<i class="fa fa-box"></i> ${escapeHtml(p.name)} - ${p.sellPrice || p.price} DA`;
        li.style.display = "flex";
        li.style.alignItems = "center";
        li.style.gap = "10px";
        li.style.cursor = "pointer";

        li.onclick = function() {
          document.getElementById("searchInput").value = p.name;
          box.innerHTML = "";
          renderTable([p]);
        };

        box.appendChild(li);
      });

      // Live filter table
      renderTable(filtered);
    });
  }
}

// ================= ADD PRODUCT =================
function addProduct() {
  let name = document.getElementById("name").value.trim();
  let reference = document.getElementById("reference")?.value.trim() || "";
  let buyPrice = parseFloat(document.getElementById("buyPrice")?.value) || 0;
  let sellPrice = parseFloat(document.getElementById("sellPrice")?.value) || 0;
  let qty = parseInt(document.getElementById("qty").value);
  let fournisseurId = document.getElementById("fournisseurSelect")?.value || "";

  if (!name || !qty) {
    showNotification("Veuillez remplir tous les champs obligatoires", "error");
    return;
  }

  if (qty <= 0) {
    showNotification("La quantité doit être positive", "error");
    return;
  }

  // Vérifier si le produit existe déjà (par référence)
  let existing = products.find(p => p.reference === reference && reference !== "");
  
  if (existing) {
    existing.qty += qty;
    if (buyPrice > 0) existing.buyPrice = buyPrice;
    if (sellPrice > 0) existing.sellPrice = sellPrice;
    if (sellPrice > 0 && buyPrice > 0) existing.profitPerUnit = sellPrice - buyPrice;
    existing.stockValue = existing.qty * (existing.buyPrice || 0);
    existing.lastUpdate = new Date().toISOString();
    
    showNotification(`Quantité ajoutée à ${existing.name}`, "success");
  } else {
    // Créer nouveau produit
    const newProduct = {
      id: Date.now(),
      reference: reference || `REF-${Date.now()}`,
      name: name,
      buyPrice: buyPrice,
      sellPrice: sellPrice || buyPrice * 1.3,
      profitPerUnit: (sellPrice || buyPrice * 1.3) - buyPrice,
      qty: qty,
      stockValue: buyPrice * qty,
      fournisseurId: fournisseurId,
      fournisseurName: "",
      createdAt: new Date().toISOString(),
      lastUpdate: new Date().toISOString()
    };
    products.push(newProduct);
    showNotification(`Produit ${name} ajouté avec succès`, "success");
  }

  sauvegarderDonnees();
  renderTable();

  // Clear form
  document.getElementById("name").value = "";
  if (document.getElementById("reference")) document.getElementById("reference").value = "";
  if (document.getElementById("buyPrice")) document.getElementById("buyPrice").value = "";
  if (document.getElementById("sellPrice")) document.getElementById("sellPrice").value = "";
  document.getElementById("qty").value = "";
  
  // Clear search
  let searchInput = document.getElementById("searchInput");
  if (searchInput) {
    searchInput.value = "";
  }
  
  let suggestions = document.getElementById("suggestions");
  if (suggestions) {
    suggestions.innerHTML = "";
  }
}

// ================= RENDER TABLE =================
function renderTable(list = null) {
  let tbody = document.getElementById("stockTableBody");
  if (!tbody) return;

  const dataToRender = list !== null ? list : products;
  
  if (dataToRender.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="empty-row">
          <i class="fa fa-box-open"></i>
          <p>Aucun produit en stock</p>
          <small>Ajoutez votre premier produit</small>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = "";
  
  dataToRender.forEach(p => {
    let row = tbody.insertRow();
    
    let statusClass = "", statusText = "", statusIcon = "";
    if (p.qty === 0) {
      statusClass = "status-out";
      statusText = "Rupture";
      statusIcon = "fa-circle-exclamation";
    } else if (p.qty < 5) {
      statusClass = "status-low";
      statusText = "Stock bas";
      statusIcon = "fa-triangle-exclamation";
    } else {
      statusClass = "status-instock";
      statusText = "En stock";
      statusIcon = "fa-check-circle";
    }
    
    row.innerHTML = `
      <td><strong>${escapeHtml(p.reference || '-')}</strong></td>
      <td><strong>${escapeHtml(p.name)}</strong></td>
      <td class="profit-cell">${(p.buyPrice || 0).toLocaleString()} DA</td>
      <td>${(p.sellPrice || 0).toLocaleString()} DA</td>
      <td style="color: #22c55e;">+${(p.profitPerUnit || 0).toLocaleString()} DA</td>
      <td>${p.qty}</td>
      <td>${(p.stockValue || 0).toLocaleString()} DA</td>
      <td><span class="status-badge ${statusClass}"><i class="fa ${statusIcon}"></i> ${statusText}</span></td>
      <td>
        <div class="action-buttons">
          <button class="btn-delete" onclick="deleteProduct(${p.id})">
            <i class="fa fa-trash"></i>
          </button>
        </div>
      </td>
    `;
  });
}

// ================= DELETE PRODUCT =================
function deleteProduct(id) {
  if (confirm("Voulez-vous vraiment supprimer ce produit ?")) {
    const product = products.find(p => p.id === id);
    products = products.filter(p => p.id !== id);
    sauvegarderDonnees();
    renderTable();
    
    showNotification(`${product.name} a été supprimé`, "info");
    
    // Clear search if needed
    let searchInput = document.getElementById("searchInput");
    if (searchInput && searchInput.value !== "") {
      searchInput.value = "";
      let suggestions = document.getElementById("suggestions");
      if (suggestions) {
        suggestions.innerHTML = "";
      }
    }
  }
}

// ================= SHOW PAGE =================
function showPage(id) {
  document.querySelectorAll(".page").forEach(p => {
    p.classList.remove("active");
  });

  let activePage = document.getElementById(id);
  if (activePage) {
    activePage.classList.add("active");
  }
  
  // Refresh table if showing stock page
  if (id === "stock") {
    renderTable();
  }
}

// ================= EXPORT DATA =================
function exportData() {
  if (products.length === 0) {
    showNotification("Aucun produit à exporter", "error");
    return;
  }
  
  let dataStr = JSON.stringify(products, null, 2);
  let dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
  let exportFileName = `stock_${getCurrentUserName()}_${new Date().toISOString().split("T")[0]}.json`;
  
  let linkElement = document.createElement('a');
  linkElement.setAttribute('href', dataUri);
  linkElement.setAttribute('download', exportFileName);
  linkElement.click();
  
  showNotification("Export terminé", "success");
}

// ================= CLEAR ALL PRODUCTS =================
function clearAllProducts() {
  if (confirm("⚠️ Cette action supprimera TOUS les produits ! Êtes-vous sûr ?")) {
    products = [];
    sauvegarderDonnees();
    renderTable();
    
    let searchInput = document.getElementById("searchInput");
    if (searchInput) {
      searchInput.value = "";
    }
    let suggestions = document.getElementById("suggestions");
    if (suggestions) {
      suggestions.innerHTML = "";
    }
    showNotification("Tous les produits ont été supprimés", "info");
  }
}

// ================= TOGGLE SIDEBAR =================
function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (sidebar) {
    sidebar.classList.toggle('collapsed');
    const isCollapsed = sidebar.classList.contains('collapsed');
    localStorage.setItem('sidebarCollapsed', isCollapsed);
  }
}

// ================= HELPER: ESCAPE HTML =================
function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ================= EXPORT FONCTIONS =================
window.addProduct = addProduct;
window.deleteProduct = deleteProduct;
window.exportData = exportData;
window.clearAllProducts = clearAllProducts;
window.toggleSidebar = toggleSidebar;
window.showPage = showPage;