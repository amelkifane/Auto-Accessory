// ================= FOURNISSEURS MANAGEMENT =================

let fournisseurs = [];
let achats = [];
let products = [];

// ================= INIT =================
window.onload = function() {
  // Vérifier si l'utilisateur est connecté
  if (!requireAuth()) return;
  
  loadData();
  renderFournisseursTable();
  updateFournisseursStats();
};

// ================= CHARGEMENT DES DONNÉES =================
function loadData() {
  fournisseurs = loadUserData("fournisseurs");
  achats = loadUserData("achats");
  products = loadUserData("products");
}

function saveFournisseurs() {
  saveUserData("fournisseurs", fournisseurs);
}

function saveAchats() {
  saveUserData("achats", achats);
}

function saveProducts() {
  saveUserData("products", products);
}

// ================= UPDATE STATS =================
function updateFournisseursStats() {
  loadData();
  const totalElem = document.getElementById("totalFournisseurs");
  if (totalElem) totalElem.textContent = fournisseurs.length;
}

// ================= ADD FOURNISSEUR =================
function addFournisseur() {
  const name = document.getElementById("fournisseurName").value.trim();
  const phone = document.getElementById("fournisseurPhone").value.trim();
  const email = document.getElementById("fournisseurEmail").value.trim();
  const address = document.getElementById("fournisseurAddress").value.trim();
  const totalAchats = parseFloat(document.getElementById("totalAchats").value) || 0;
  const montantPaye = parseFloat(document.getElementById("montantPaye").value) || 0;
  const resteAPayer = totalAchats - montantPaye;
  
  if (!name) {
    showNotification("Le nom du fournisseur est obligatoire", "error");
    return;
  }
  
  if (montantPaye > totalAchats) {
    showNotification("Le montant payé ne peut pas dépasser le total des achats", "error");
    return;
  }
  
  loadData();
  
  const newFournisseur = {
    id: Date.now(),
    name: name,
    phone: phone || "",
    email: email || "",
    address: address || "",
    totalAchats: totalAchats,
    totalPaye: montantPaye,
    resteAPayer: resteAPayer,
    createdAt: new Date().toISOString()
  };
  
  fournisseurs.push(newFournisseur);
  saveFournisseurs();
  
  showNotification(`Fournisseur ${name} ajouté avec succès`, "success");
  
  document.getElementById("fournisseurName").value = "";
  document.getElementById("fournisseurPhone").value = "";
  document.getElementById("fournisseurEmail").value = "";
  document.getElementById("fournisseurAddress").value = "";
  document.getElementById("totalAchats").value = "";
  document.getElementById("montantPaye").value = "";
  document.getElementById("resteAPayer").value = "";
  
  renderFournisseursTable();
  updateFournisseursStats();
}

// ================= RENDER FOURNISSEURS TABLE =================
function renderFournisseursTable() {
  const tbody = document.getElementById("fournisseursTableBody");
  if (!tbody) return;
  
  loadData();
  
  if (fournisseurs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="empty-row"><i class="fa fa-truck"></i><p>Aucun fournisseur</p><small>Ajoutez votre premier fournisseur</small>‹/td›‹/tr›`;
    return;
  }
  
  tbody.innerHTML = "";
  
  fournisseurs.forEach(fournisseur => {
    const totalAchats = fournisseur.totalAchats || 0;
    const totalPaye = fournisseur.totalPaye || 0;
    const resteAPayer = fournisseur.resteAPayer || (totalAchats - totalPaye);
    
    const row = tbody.insertRow();
    
    let resteClass = "";
    if (resteAPayer === 0) resteClass = "status-instock";
    else if (resteAPayer > 0) resteClass = "status-out";
    
    row.innerHTML = `
      <td><strong>${escapeHtml(fournisseur.name)}</strong></td>
      <td>${escapeHtml(fournisseur.phone || '-')}</td>
      <td>${escapeHtml(fournisseur.email || '-')}</td>
      <td>${escapeHtml(fournisseur.address || '-')}</td>
      <td style="color: #f59e0b; font-weight: bold;">${totalAchats.toLocaleString()} DA</td class="profit-cell">
      <td style="color: #22c55e;">${totalPaye.toLocaleString()} DA</td class="profit-cell">
      <td><span class="status-badge ${resteClass}">${resteAPayer.toLocaleString()} DA</span></td class="profit-cell">
      <td>
        <div class="action-buttons">
          <button class="btn-print-facture" onclick="printFournisseurFacture(${fournisseur.id})" title="Imprimer la facture">
            <i class="fa fa-print"></i>
          </button>
          <button class="btn-details" onclick="viewFournisseurDetails(${fournisseur.id})" title="Voir détails">
            <i class="fa fa-eye"></i>
          </button>
          <button class="btn-edit" onclick="editFournisseur(${fournisseur.id})" title="Modifier">
            <i class="fa fa-edit"></i>
          </button>
          <button class="btn-delete" onclick="deleteFournisseur(${fournisseur.id})" title="Supprimer">
            <i class="fa fa-trash"></i>
          </button>
        </div>
      </td class="profit-cell">
    `;
  });
}

// ================= VIEW FOURNISSEUR DETAILS =================
function viewFournisseurDetails(id) {
  loadData();
  const fournisseur = fournisseurs.find(f => f.id === id);
  if (!fournisseur) return;
  
  const fournisseurProducts = products.filter(p => p.fournisseurId == id);
  const fournisseurAchats = achats.filter(a => a.fournisseurId == id);
  const totalStockValue = fournisseurProducts.reduce((sum, p) => sum + (p.stockValue || 0), 0);
  
  const detailsHTML = `
    <div style="padding: 20px;">
      <div style="margin-bottom: 25px; text-align: center; border-bottom: 2px solid #ef4444; padding-bottom: 15px;">
        <h2 style="color: #ef4444;">
          <i class="fa fa-truck"></i> ${escapeHtml(fournisseur.name)}
        </h2>
        <div style="display: flex; justify-content: center; gap: 20px; margin-top: 10px; flex-wrap: wrap;">
          <span><i class="fa fa-phone"></i> ${escapeHtml(fournisseur.phone || '-')}</span>
          <span><i class="fa fa-envelope"></i> ${escapeHtml(fournisseur.email || '-')}</span>
          <span><i class="fa fa-map-marker-alt"></i> ${escapeHtml(fournisseur.address || '-')}</span>
        </div>
      </div>
      
      <div style="margin-bottom: 25px;">
        <h3 style="margin-bottom: 15px; color: white; border-left: 3px solid #ef4444; padding-left: 10px;">
          <i class="fa fa-boxes"></i> Liste des produits (${fournisseurProducts.length})
        </h3>
        
        ${fournisseurProducts.length === 0 ? `
          <div style="text-align: center; padding: 40px; color: #9ca3af;">
            <i class="fa fa-box-open" style="font-size: 48px; margin-bottom: 15px;"></i>
            <p>Aucun produit de ce fournisseur</p>
            <small>Ajoutez des produits dans la gestion de stock</small>
          </div>
        ` : `
          <div style="overflow-x: auto;">
            <table style="width: 100%; border-collapse: collapse;" id="productsTable">
              <thead>
                <tr style="background: rgba(239,68,68,0.1);">
                  <th style="padding: 12px; text-align: left;">Référence</th>
                  <th style="padding: 12px; text-align: left;">Produit</th>
                  <th style="padding: 12px; text-align: center;">Quantité</th>
                  <th style="padding: 12px; text-align: right;">Prix d'achat</th>
                  <th style="padding: 12px; text-align: right;">Prix vente</th>
                  <th style="padding: 12px; text-align: right;">Valeur stock</th>
                </tr>
              </thead>
              <tbody>
                ${fournisseurProducts.map(p => `
                  <tr style="border-bottom: 1px solid rgba(239,68,68,0.1);">
                    <td style="padding: 10px;"><strong>${escapeHtml(p.reference)}</strong></td class="profit-cell">
                    <td style="padding: 10px;">${escapeHtml(p.name)}</td class="profit-cell">
                    <td style="padding: 10px; text-align: center;">
                      <span class="${p.qty < 5 ? 'status-low' : 'status-instock'}" style="padding: 3px 10px; border-radius: 20px; font-size: 12px;">
                        ${p.qty}
                      </span>
                    </td class="profit-cell">
                    <td style="padding: 10px; text-align: right;">${p.buyPrice.toLocaleString()} DA</td class="profit-cell">
                    <td style="padding: 10px; text-align: right;">${p.sellPrice.toLocaleString()} DA</td class="profit-cell">
                    <td style="padding: 10px; text-align: right;">${p.stockValue.toLocaleString()} DA</td class="profit-cell">
                  </tr>
                `).join('')}
              </tbody>
              <tfoot>
                <tr style="background: rgba(255,255,255,0.05);">
                  <td colspan="5" style="padding: 12px; text-align: right;"><strong>TOTAL VALEUR STOCK</strong></td class="profit-cell">
                  <td style="padding: 12px; text-align: right;"><strong>${totalStockValue.toLocaleString()} DA</strong></td class="profit-cell">
                </tr>
              </tfoot>
            </table>
          </div>
          
          <div style="text-align: center; margin-top: 20px;">
            <button onclick="printProductsTable(${fournisseur.id})" style="background: #d2691e; border: none; padding: 10px 20px; border-radius: 8px; color: white; cursor: pointer; font-size: 14px;">
              <i class="fa fa-print"></i> Imprimer la liste des produits
            </button>
          </div>
        `}
      </div>
      
      <div>
        <h3 style="margin-bottom: 15px; color: white; border-left: 3px solid #ef4444; padding-left: 10px;">
          <i class="fa fa-history"></i> Historique des achats
        </h3>
        <div style="overflow-x: auto; max-height: 300px; overflow-y: auto;">
          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr style="background: rgba(239,68,68,0.1);">
                <th style="padding: 10px;">Date</th>
                <th style="padding: 10px;">Produit</th>
                <th style="padding: 10px;">Réf</th>
                <th style="padding: 10px; text-align: center;">Qté</th>
                <th style="padding: 10px; text-align: right;">Prix unitaire</th>
                <th style="padding: 10px; text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${fournisseurAchats.map(a => `
                <tr style="border-bottom: 1px solid rgba(239,68,68,0.1);">
                  <td style="padding: 8px;">${new Date(a.date).toLocaleDateString('fr-FR')}</td class="profit-cell">
                  <td style="padding: 8px;">${escapeHtml(a.productName)}</td class="profit-cell">
                  <td style="padding: 8px;">${escapeHtml(a.productReference)}</td class="profit-cell">
                  <td style="padding: 8px; text-align: center;">${a.quantity}</td class="profit-cell">
                  <td style="padding: 8px; text-align: right;">${a.unitPrice.toLocaleString()} DA</td class="profit-cell">
                  <td style="padding: 8px; text-align: right;">${a.totalAmount.toLocaleString()} DA</td class="profit-cell">
                </tr>
              `).join('') || '<tr><td colspan="6" style="padding: 30px; text-align: center;">Aucun achat</td</td>'}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
  
  const modal = document.createElement("div");
  modal.style.cssText = `position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.9);backdrop-filter:blur(5px);z-index:2000;display:flex;justify-content:center;align-items:center;`;
  const content = document.createElement("div");
  content.style.cssText = `background:#1a1f2e;border-radius:20px;max-width:950px;width:95%;max-height:85vh;overflow-y:auto;border:1px solid #ef4444;`;
  content.innerHTML = `
    <div style="position:sticky;top:0;background:#1a1f2e;padding:15px 20px;border-bottom:1px solid rgba(239,68,68,0.2);display:flex;justify-content:space-between;align-items:center;">
      <h2 style="color:white;"><i class="fa fa-truck"></i> Détails Fournisseur</h2>
      <button onclick="this.closest('div').parentElement.parentElement.remove()" style="background:transparent;border:none;color:white;font-size:24px;cursor:pointer;">&times;</button>
    </div>
    ${detailsHTML}
  `;
  modal.appendChild(content);
  document.body.appendChild(modal);
  modal.onclick = e => { if (e.target === modal) modal.remove(); };
}

// ================= PRINT PRODUCTS TABLE =================
function printProductsTable(fournisseurId) {
  loadData();
  const fournisseur = fournisseurs.find(f => f.id === fournisseurId);
  if (!fournisseur) return;
  
  const fournisseurProducts = products.filter(p => p.fournisseurId == fournisseurId);
  const totalStockValue = fournisseurProducts.reduce((sum, p) => sum + (p.stockValue || 0), 0);
  const userName = getCurrentUserName() || "Utilisateur";
  
  const currentDate = new Date().toLocaleDateString('fr-FR');
  const currentTime = new Date().toLocaleTimeString('fr-FR');
  
  const printHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Liste des produits - ${escapeHtml(fournisseur.name)}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          background: white;
          padding: 30px;
        }
        .header {
          text-align: center;
          margin-bottom: 30px;
          padding-bottom: 20px;
          border-bottom: 2px solid #DC143C;
        }
        .header h1 {
          color: #DC143C;
          font-size: 24px;
          margin-bottom: 10px;
        }
        .header p {
          color: #555;
          font-size: 14px;
        }
        .supplier-info {
          background: #f8f9fa;
          padding: 15px;
          border-radius: 10px;
          margin-bottom: 25px;
        }
        .supplier-info h3 {
          color: #DC143C;
          margin-bottom: 10px;
        }
        .supplier-info div {
          display: flex;
          flex-wrap: wrap;
          gap: 20px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 20px;
        }
        th {
          background: #DC143C;
          color: white;
          padding: 12px;
          text-align: left;
        }
        td {
          padding: 10px 12px;
          border-bottom: 1px solid #ddd;
          color: #333;
        }
        .total-row {
          background: #f8f9fa;
          font-weight: bold;
        }
        .footer {
          margin-top: 30px;
          padding-top: 20px;
          text-align: center;
          border-top: 1px solid #ddd;
          font-size: 12px;
          color: #888;
        }
        @media print {
          body { padding: 20px; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1><i class="fa fa-car"></i> Auto Accessoire</h1>
        <p>Liste des produits fournis par le fournisseur</p>
        <p>Date d'impression: ${currentDate} à ${currentTime}</p>
        <p>Utilisateur: ${userName}</p>
      </div>
      
      <div class="supplier-info">
        <h3>📦 Fournisseur: ${escapeHtml(fournisseur.name)}</h3>
        <div>
          <span>📞 ${escapeHtml(fournisseur.phone || 'Téléphone non renseigné')}</span>
          <span>✉️ ${escapeHtml(fournisseur.email || 'Email non renseigné')}</span>
          <span>📍 ${escapeHtml(fournisseur.address || 'Adresse non renseignée')}</span>
        </div>
      </div>
      
      <table>
        <thead>
          <tr><th>Référence</th><th>Produit</th><th style="text-align:center">Quantité</th><th style="text-align:right">Prix d'achat</th><th style="text-align:right">Prix vente</th><th style="text-align:right">Valeur stock</th></tr>
        </thead>
        <tbody>
          ${fournisseurProducts.map(p => `
            <tr>
              <td><strong>${escapeHtml(p.reference)}</strong></td class="profit-cell">
              <td>${escapeHtml(p.name)}</td class="profit-cell">
              <td style="text-align:center">${p.qty}</td class="profit-cell">
              <td style="text-align:right">${p.buyPrice.toLocaleString()} DA</td class="profit-cell">
              <td style="text-align:right">${p.sellPrice.toLocaleString()} DA</td class="profit-cell">
              <td style="text-align:right">${p.stockValue.toLocaleString()} DA</td class="profit-cell">
            </tr>
          `).join('')}
          <tr class="total-row">
            <td colspan="5" style="text-align:right"><strong>TOTAL VALEUR STOCK</strong></td class="profit-cell">
            <td style="text-align:right"><strong>${totalStockValue.toLocaleString()} DA</strong></td class="profit-cell">
          </tr>
        </tbody>
      </table>
      
      <div class="footer">
        <p>Auto Accessoire - Votre spécialiste automobile</p>
      </div>
      
      <div class="no-print" style="text-align:center; margin-top:20px;">
        <button onclick="window.print()" style="background:#DC143C; color:white; border:none; padding:10px 20px; border-radius:8px; cursor:pointer;">🖨️ Imprimer</button>
      </div>
      
      <script>
        setTimeout(function() { window.print(); }, 500);
      </script>
    </body>
    </html>
  `;
  
  const printWindow = window.open("", "_blank");
  printWindow.document.write(printHTML);
  printWindow.document.close();
}

// ================= PRINT FOURNISSEUR FACTURE =================
function printFournisseurFacture(fournisseurId) {
  loadData();
  const fournisseur = fournisseurs.find(f => f.id === fournisseurId);
  if (!fournisseur) return;
  
  const fournisseurProducts = products.filter(p => p.fournisseurId == fournisseurId);
  const totalAchats = fournisseur.totalAchats || 0;
  const totalPaye = fournisseur.totalPaye || 0;
  const resteAPayer = totalAchats - totalPaye;
  const totalStockValue = fournisseurProducts.reduce((sum, p) => sum + (p.stockValue || 0), 0);
  const userName = getCurrentUserName() || "Utilisateur";
  
  const currentDate = new Date().toLocaleDateString('fr-FR');
  const currentTime = new Date().toLocaleTimeString('fr-FR');
  const factureNumber = `F-${fournisseur.id.toString().slice(-6)}-${Date.now().toString().slice(-4)}`;
  
  const factureHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Facture - ${escapeHtml(fournisseur.name)}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: 'Segoe UI', sans-serif;
          background: #f5f5f5;
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
          padding: 20px;
        }
        .invoice {
          max-width: 900px;
          width: 100%;
          background: white;
          border-radius: 15px;
          box-shadow: 0 10px 40px rgba(0,0,0,0.1);
          overflow: hidden;
        }
        .invoice-header {
          background: linear-gradient(135deg, #8B0000, #DC143C);
          color: white;
          padding: 25px 30px;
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
          border-bottom: 2px solid #DC143C;
          flex-wrap: wrap;
          gap: 15px;
        }
        .info-box h3 {
          color: #DC143C;
          margin-bottom: 10px;
          font-size: 16px;
          border-left: 3px solid #DC143C;
          padding-left: 10px;
        }
        .info-box p { color: #555; font-size: 14px; margin: 5px 0; }
        .section-title {
          background: #DC143C;
          color: white;
          padding: 10px 15px;
          margin: 20px 0 15px 0;
          border-radius: 8px;
        }
        .table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
        }
        .table th {
          background: #fff5f5;
          padding: 12px;
          text-align: left;
          border-bottom: 2px solid #DC143C;
          color: #DC143C;
        }
        .table td {
          padding: 10px 12px;
          border-bottom: 1px solid #ddd;
          color: #333;
        }
        .summary-box {
          background: #fff5f5;
          border-radius: 12px;
          padding: 20px;
          margin-top: 20px;
        }
        .summary-row {
          display: flex;
          justify-content: space-between;
          padding: 10px 0;
          border-bottom: 1px solid #ffcdd2;
        }
        .summary-row:last-child { border-bottom: none; }
        .footer {
          background: #DC143C;
          padding: 20px;
          text-align: center;
          color: white;
          font-size: 12px;
        }
        .btn-print {
          display: block;
          width: 200px;
          margin: 20px auto 0;
          padding: 12px;
          background: #DC143C;
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
        }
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
          <h1><i class="fa fa-car"></i> Auto Accessoire</h1>
          <p>Vente et installation d'accessoires automobiles</p>
        </div>
        <div class="invoice-body">
          <div class="invoice-info">
            <div class="info-box">
              <h3>FACTURE FOURNISSEUR</h3>
              <p>N°: ${factureNumber}</p>
              <p>Date: ${currentDate} à ${currentTime}</p>
              <p>Utilisateur: ${userName}</p>
            </div>
            <div class="info-box">
              <h3>FOURNISSEUR</h3>
              <p><strong>${escapeHtml(fournisseur.name)}</strong></p>
              <p>📞 ${escapeHtml(fournisseur.phone || 'Non renseigné')}</p>
              <p>✉️ ${escapeHtml(fournisseur.email || 'Non renseigné')}</p>
              <p>📍 ${escapeHtml(fournisseur.address || 'Non renseigné')}</p>
            </div>
          </div>
          
          <div class="section-title">
            <i class="fa fa-boxes"></i> Liste des produits
          </div>
          
          <table class="table">
            <thead>
              <tr><th>Référence</th><th>Produit</th><th>Quantité</th><th>Prix d'achat</th><th>Valeur stock</th></tr>
            </thead>
            <tbody>
              ${fournisseurProducts.map(p => `
                <tr>
                  <td>${escapeHtml(p.reference)}</td class="profit-cell">
                  <td>${escapeHtml(p.name)}</td class="profit-cell">
                  <td>${p.qty}</td class="profit-cell">
                  <td>${p.buyPrice.toLocaleString()} DA</td class="profit-cell">
                  <td>${p.stockValue.toLocaleString()} DA</td class="profit-cell">
                </tr>
              `).join('')}
              <tr style="background: #fff5f5; font-weight: bold;">
                <td colspan="4" style="text-align: right;">TOTAL VALEUR STOCK</td class="profit-cell">
                <td>${totalStockValue.toLocaleString()} DA</td class="profit-cell">
              </tr>
            </tbody>
          </table>
          
          <div class="summary-box">
            <div class="summary-row"><span>📦 Total des achats:</span><span><strong>${totalAchats.toLocaleString()} DA</strong></span></div>
            <div class="summary-row"><span>💳 Montant payé:</span><span><strong>${totalPaye.toLocaleString()} DA</strong></span></div>
            <div class="summary-row"><span>⏰ Reste à payer:</span><span><strong style="color:${resteAPayer > 0 ? '#c62828' : '#2e7d32'};">${resteAPayer.toLocaleString()} DA</strong></span></div>
          </div>
        </div>
        <div class="footer">
          <p>Auto Accessoire - Votre spécialiste automobile</p>
          <p>Merci pour votre collaboration !</p>
        </div>
        <button class="btn-print" onclick="window.print()">🖨️ Imprimer</button>
      </div>
      <script>setTimeout(function(){ window.print(); }, 500);</script>
    </body>
    </html>
  `;
  
  const printWindow = window.open("", "_blank");
  printWindow.document.write(factureHTML);
  printWindow.document.close();
}

// ================= REFRESH ALL STATS =================
function refreshAllStats() {
  renderFournisseursTable();
  showNotification("Données actualisées", "success");
}

// ================= DELETE FOURNISSEUR =================
function deleteFournisseur(id) {
  loadData();
  const fournisseur = fournisseurs.find(f => f.id === id);
  if (!fournisseur) return;
  
  if (confirm(`Supprimer ${fournisseur.name} ?`)) {
    fournisseurs = fournisseurs.filter(f => f.id !== id);
    saveFournisseurs();
    renderFournisseursTable();
    updateFournisseursStats();
    showNotification(`${fournisseur.name} supprimé`, "info");
  }
}

// ================= EDIT FOURNISSEUR =================
function editFournisseur(id) {
  loadData();
  const fournisseur = fournisseurs.find(f => f.id === id);
  if (!fournisseur) return;
  
  const newName = prompt("Nouveau nom:", fournisseur.name);
  if (newName && newName.trim()) fournisseur.name = newName.trim();
  const newPhone = prompt("Téléphone:", fournisseur.phone);
  if (newPhone !== null) fournisseur.phone = newPhone;
  const newEmail = prompt("Email:", fournisseur.email);
  if (newEmail !== null) fournisseur.email = newEmail;
  const newAddress = prompt("Adresse:", fournisseur.address);
  if (newAddress !== null) fournisseur.address = newAddress;
  
  saveFournisseurs();
  renderFournisseursTable();
  showNotification("Fournisseur modifié", "success");
}

// ================= EXPORT FOURNISSEURS =================
function exportFournisseurs() {
  loadData();
  if (fournisseurs.length === 0) { showNotification("Aucun fournisseur", "error"); return; }
  
  const exportData = fournisseurs.map(f => {
    return { 
      nom: f.name, 
      telephone: f.phone, 
      email: f.email, 
      adresse: f.address, 
      total_achats: f.totalAchats || 0, 
      total_paye: f.totalPaye || 0, 
      reste: (f.totalAchats || 0) - (f.totalPaye || 0) 
    };
  });
  
  const link = document.createElement("a");
  link.href = "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData, null, 2));
  link.download = `fournisseurs_${getCurrentUserName()}_${new Date().toISOString().split("T")[0]}.json`;
  link.click();
  showNotification("Export terminé", "success");
}

// ================= HELPER FUNCTIONS =================
function showNotification(message, type) {
  const colors = { success: "#22c55e", error: "#ef4444", info: "#3b82f6", warning: "#f59e0b" };
  const div = document.createElement("div");
  div.innerHTML = `<i class="fa ${type === "success" ? "fa-check-circle" : "fa-exclamation-circle"}"></i> ${message}`;
  div.style.cssText = `position:fixed;bottom:20px;right:20px;background:${colors[type] || colors.info};color:white;padding:12px 20px;border-radius:10px;display:flex;align-items:center;gap:10px;z-index:9999;animation:slideIn 0.3s ease;`;
  document.body.appendChild(div);
  setTimeout(() => div.remove(), 3000);
}

function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/[&<>]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[m] || m);
}

// ================= EXPORT FUNCTIONS =================
window.addFournisseur = addFournisseur;
window.deleteFournisseur = deleteFournisseur;
window.editFournisseur = editFournisseur;
window.refreshAllStats = refreshAllStats;
window.viewFournisseurDetails = viewFournisseurDetails;
window.exportFournisseurs = exportFournisseurs;
window.printFournisseurFacture = printFournisseurFacture;
window.printProductsTable = printProductsTable;