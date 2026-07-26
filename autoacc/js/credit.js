// ================= CREDIT MANAGEMENT =================

let sales = [];
let fournisseurs = [];
let achats = [];
let currentClientDebtId = null;
let currentSupplierId = null;

// ================= INIT =================
window.onload = function() {
  // Vérifier si l'utilisateur est connecté
  if (!requireAuth()) return;
  
  chargerDonnees();
  renderClientCreditTable();
  renderSupplierCreditTable();
  updateCreditStats();
  setupClientSearchListener();
  setupSupplierSearchListener();
};

// ================= CHARGEMENT DES DONNÉES =================
function chargerDonnees() {
  sales = loadUserData("sales");
  fournisseurs = loadUserData("fournisseurs");
  achats = loadUserData("achats");
}

function sauvegarderSales() {
  saveUserData("sales", sales);
}

function sauvegarderFournisseurs() {
  saveUserData("fournisseurs", fournisseurs);
}

// ================= UPDATE CREDIT STATS =================
function updateCreditStats() {
  chargerDonnees();
  
  const clientDebts = sales.filter(sale => (sale.remainingAmount || 0) > 0);
  const totalClientDebt = clientDebts.reduce((sum, d) => sum + (d.remainingAmount || 0), 0);
  
  const supplierDebts = fournisseurs.filter(f => (f.resteAPayer || 0) > 0);
  const totalSupplierDebt = supplierDebts.reduce((sum, f) => sum + (f.resteAPayer || 0), 0);
  
  const totalClientElem = document.getElementById("totalClientDebt");
  const totalSupplierElem = document.getElementById("totalSupplierDebt");
  
  if (totalClientElem) totalClientElem.textContent = totalClientDebt.toLocaleString();
  if (totalSupplierElem) totalSupplierElem.textContent = totalSupplierDebt.toLocaleString();
}

// ================= RENDER CLIENT CREDIT TABLE =================
function renderClientCreditTable(list = null) {
  const tbody = document.getElementById("clientCreditTableBody");
  if (!tbody) return;
  
  chargerDonnees();
  
  let debts = sales.filter(sale => (sale.remainingAmount || 0) > 0);
  if (list !== null) debts = list;
  
  if (debts.length === 0) {
    tbody.innerHTML = `<td><td colspan="7" class="empty-row"><i class="fa fa-credit-card"></i><p>Aucun client endetté</p><small>Les clients avec crédit apparaîtront ici</small><\/td><\/tr>`;
    return;
  }
  
  tbody.innerHTML = "";
  debts.forEach(debt => {
    const row = tbody.insertRow();
    const date = new Date(debt.date).toLocaleDateString('fr-FR');
    const remaining = debt.remainingAmount || 0;
    const paid = debt.paidAmount || 0;
    
    let statusClass = "", statusText = "";
    if (remaining === 0) { statusClass = "status-instock"; statusText = "Payé"; }
    else if (paid > 0 && remaining > 0) { statusClass = "status-low"; statusText = "Paiement partiel"; }
    else { statusClass = "status-out"; statusText = "Non payé"; }
    
    row.innerHTML = `
      <td><strong>${escapeHtml(debt.clientName || 'Client inconnu')}</strong></td>
      <td>${date}</td class="profit-cell">
      <td>${debt.total.toLocaleString()} DA</td class="profit-cell">
      <td style="color: #22c55e;">${paid.toLocaleString()} DA</td class="profit-cell">
      <td style="color: #ef4444; font-weight: bold;">${remaining.toLocaleString()} DA</td class="profit-cell">
      <td><span class="status-badge ${statusClass}">${statusText}</span></td class="profit-cell">
      <td>
        <div class="action-buttons">
          <button class="btn-pay-debt" onclick="openClientPaymentModal(${debt.id})" title="Enregistrer paiement">
            <i class="fa fa-credit-card"></i> Payer
          </button>
          <button class="btn-view-details" onclick="viewClientDebtDetails(${debt.id})" title="Voir détails">
            <i class="fa fa-eye"></i>
          </button>
        </div>
      </td class="profit-cell">
    `;
  });
  updateCreditStats();
}

// ================= RENDER SUPPLIER CREDIT TABLE =================
function renderSupplierCreditTable(list = null) {
  const tbody = document.getElementById("supplierCreditTableBody");
  if (!tbody) return;
  
  chargerDonnees();
  
  let debts = fournisseurs.filter(f => (f.resteAPayer || 0) > 0);
  if (list !== null) debts = list;
  
  if (debts.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-row"><i class="fa fa-truck"></i><p>Aucun fournisseur avec crédit</p><small>Les fournisseurs avec reste à payer apparaîtront ici</small><\/td><\/tr>`;
    return;
  }
  
  tbody.innerHTML = "";
  debts.forEach(fournisseur => {
    const row = tbody.insertRow();
    const totalAchats = fournisseur.totalAchats || 0;
    const totalPaye = fournisseur.totalPaye || 0;
    const resteAPayer = fournisseur.resteAPayer || (totalAchats - totalPaye);
    
    let statusClass = "", statusText = "";
    if (resteAPayer === 0) { statusClass = "status-instock"; statusText = "Payé"; }
    else if (totalPaye > 0 && resteAPayer > 0) { statusClass = "status-low"; statusText = "Paiement partiel"; }
    else { statusClass = "status-out"; statusText = "Non payé"; }
    
    row.innerHTML = `
      <td><strong>${escapeHtml(fournisseur.name)}</strong></td>
      <td>${totalAchats.toLocaleString()} DA</td class="profit-cell">
      <td style="color: #22c55e;">${totalPaye.toLocaleString()} DA</td class="profit-cell">
      <td style="color: #ef4444; font-weight: bold;">${resteAPayer.toLocaleString()} DA</td class="profit-cell">
      <td><span class="status-badge ${statusClass}">${statusText}</span></td class="profit-cell">
      <td>
        <div class="action-buttons">
          <button class="btn-pay-supplier" onclick="openSupplierPaymentModal(${fournisseur.id})" title="Enregistrer paiement">
            <i class="fa fa-credit-card"></i> Payer
          </button>
          <button class="btn-print-supplier" onclick="printSingleSupplierDebt(${fournisseur.id})" title="Imprimer détail">
            <i class="fa fa-print"></i> Imprimer
          </button>
        </div>
      </td class="profit-cell">
    `;
  });
  updateCreditStats();
}

// ================= PRINT CLIENT LIST =================
function printClientList() {
  chargerDonnees();
  const debts = sales.filter(sale => (sale.remainingAmount || 0) > 0);
  
  if (debts.length === 0) {
    showNotification("Aucun client endetté à imprimer", "error");
    return;
  }
  
  const currentDate = new Date().toLocaleDateString('fr-FR');
  const currentTime = new Date().toLocaleTimeString('fr-FR');
  const totalClientDebt = debts.reduce((sum, d) => sum + (d.remainingAmount || 0), 0);
  const userName = getCurrentUserName() || "Utilisateur";
  
  const printHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Liste des clients endettés</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', sans-serif; background: white; padding: 30px; }
        .header { text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid #DC143C; }
        .header h1 { color: #DC143C; font-size: 28px; margin-bottom: 10px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th { background: #DC143C; color: white; padding: 12px; text-align: left; }
        td { padding: 10px 12px; border-bottom: 1px solid #ddd; }
        .total-row { background: #f8f9fa; font-weight: bold; }
        .footer { margin-top: 30px; padding-top: 20px; text-align: center; border-top: 1px solid #ddd; font-size: 12px; color: #888; }
        .btn-print { display: block; width: 200px; margin: 20px auto 0; padding: 10px; background: #DC143C; color: white; border: none; border-radius: 8px; cursor: pointer; }
        @media print { body { padding: 20px; } .btn-print { display: none; } }
      </style>
    </head>
    <body>
      <div class="header">
        <h1><i class="fa fa-car"></i> Auto Accessoire</h1>
        <p>Liste des clients endettés</p>
        <p>Date: ${currentDate} à ${currentTime}</p>
        <p>Utilisateur: ${userName}</p>
      </div>
      </table>
        <thead><tr><th>Client</th><th>Date</th><th>Total achat</th><th>Montant payé</th><th>Reste à payer</th><th>Statut</th></tr></thead>
        <tbody>
          ${debts.map(d => {
            const remaining = d.remainingAmount || 0;
            const paid = d.paidAmount || 0;
            let status = remaining === 0 ? "Payé" : (paid > 0 ? "Paiement partiel" : "Non payé");
            return `<tr>
              <td><strong>${escapeHtml(d.clientName || 'Client inconnu')}</strong></td class="profit-cell">
              <td>${new Date(d.date).toLocaleDateString('fr-FR')}</td class="profit-cell">
              <td>${d.total.toLocaleString()} DA</td class="profit-cell">
              <td style="color:#22c55e">${paid.toLocaleString()} DA</td class="profit-cell">
              <td style="color:#ef4444">${remaining.toLocaleString()} DA</td class="profit-cell">
              <td>${status}</td class="profit-cell">
            </tr>`;
          }).join('')}
          <tr class="total-row"><td colspan="4" style="text-align: right;"><strong>TOTAL CRÉDITS</strong></td class="profit-cell"><td><strong>${totalClientDebt.toLocaleString()} DA</strong></td class="profit-cell"><td></td class="profit-cell"></tr>
        </tbody>
      </table>
      <div class="footer"><p>Auto Accessoire - Votre spécialiste automobile</p></div>
      <button class="btn-print" onclick="window.print()">🖨️ Imprimer</button>
      <script>setTimeout(() => window.print(), 500);</script>
    </body>
    </html>
  `;
  
  const printWindow = window.open("", "_blank");
  printWindow.document.write(printHTML);
  printWindow.document.close();
}

// ================= PRINT SUPPLIER LIST =================
function printSupplierList() {
  chargerDonnees();
  const debts = fournisseurs.filter(f => (f.resteAPayer || 0) > 0);
  
  if (debts.length === 0) {
    showNotification("Aucun fournisseur avec dette à imprimer", "error");
    return;
  }
  
  const currentDate = new Date().toLocaleDateString('fr-FR');
  const currentTime = new Date().toLocaleTimeString('fr-FR');
  const totalSupplierDebt = debts.reduce((sum, f) => sum + (f.resteAPayer || 0), 0);
  const userName = getCurrentUserName() || "Utilisateur";
  
  const printHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Liste des dettes fournisseurs</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', sans-serif; background: white; padding: 30px; }
        .header { text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid #DC143C; }
        .header h1 { color: #DC143C; font-size: 28px; margin-bottom: 10px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th { background: #DC143C; color: white; padding: 12px; text-align: left; }
        td { padding: 10px 12px; border-bottom: 1px solid #ddd; }
        .total-row { background: #f8f9fa; font-weight: bold; }
        .footer { margin-top: 30px; padding-top: 20px; text-align: center; border-top: 1px solid #ddd; font-size: 12px; color: #888; }
        .btn-print { display: block; width: 200px; margin: 20px auto 0; padding: 10px; background: #DC143C; color: white; border: none; border-radius: 8px; cursor: pointer; }
        @media print { body { padding: 20px; } .btn-print { display: none; } }
      </style>
    </head>
    <body>
      <div class="header">
        <h1><i class="fa fa-car"></i> Auto Accessoire</h1>
        <p>Liste des dettes fournisseurs</p>
        <p>Date: ${currentDate} à ${currentTime}</p>
        <p>Utilisateur: ${userName}</p>
      </div>
      <tr>
        <thead><tr><th>Fournisseur</th><th>Total Achats</th><th>Montant Payé</th><th>Reste à Payer</th><th>Statut</th></tr></thead>
        <tbody>
          ${debts.map(f => {
            const total = f.totalAchats || 0;
            const paye = f.totalPaye || 0;
            const reste = f.resteAPayer || 0;
            let status = reste === 0 ? "Payé" : (paye > 0 ? "Paiement partiel" : "Non payé");
            return `<tr>
              <td><strong>${escapeHtml(f.name)}</strong></td class="profit-cell">
              <td>${total.toLocaleString()} DA</td class="profit-cell">
              <td style="color:#22c55e">${paye.toLocaleString()} DA</td class="profit-cell">
              <td style="color:#ef4444">${reste.toLocaleString()} DA</td class="profit-cell">
              <td>${status}</td class="profit-cell">
            </tr>`;
          }).join('')}
          <tr class="total-row"><td colspan="3" style="text-align: right;"><strong>TOTAL DETTES</strong></td class="profit-cell"><td><strong>${totalSupplierDebt.toLocaleString()} DA</strong></td class="profit-cell"><td></td class="profit-cell"></tr>
        </tbody>
      </table>
      <div class="footer"><p>Auto Accessoire - Votre spécialiste automobile</p></div>
      <button class="btn-print" onclick="window.print()">🖨️ Imprimer</button>
      <script>setTimeout(() => window.print(), 500);</script>
    </body>
    </html>
  `;
  
  const printWindow = window.open("", "_blank");
  printWindow.document.write(printHTML);
  printWindow.document.close();
}

// ================= PRINT SINGLE SUPPLIER DEBT =================
function printSingleSupplierDebt(supplierId) {
  chargerDonnees();
  const fournisseur = fournisseurs.find(f => f.id === supplierId);
  if (!fournisseur) return;
  
  const totalAchats = fournisseur.totalAchats || 0;
  const totalPaye = fournisseur.totalPaye || 0;
  const resteAPayer = fournisseur.resteAPayer || 0;
  const fournisseurAchats = achats.filter(a => a.fournisseurId == supplierId);
  const userName = getCurrentUserName() || "Utilisateur";
  
  const currentDate = new Date().toLocaleDateString('fr-FR');
  const currentTime = new Date().toLocaleTimeString('fr-FR');
  
  const printHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Dette Fournisseur - ${escapeHtml(fournisseur.name)}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', sans-serif; background: white; padding: 30px; }
        .header { text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid #DC143C; }
        .header h1 { color: #DC143C; font-size: 28px; margin-bottom: 10px; }
        .supplier-info { background: #f8f9fa; padding: 15px; border-radius: 10px; margin-bottom: 25px; }
        .debt-summary { display: flex; justify-content: space-around; margin-bottom: 25px; flex-wrap: wrap; gap: 15px; }
        .debt-card { background: #f8f9fa; border-radius: 10px; padding: 15px; text-align: center; flex: 1; min-width: 150px; }
        .debt-card.total { background: #ffebee; }
        .debt-card.paid { background: #e8f5e9; }
        .debt-card.remaining { background: #fff3e0; }
        .debt-card h3 { margin-bottom: 10px; }
        .debt-card .amount { font-size: 24px; font-weight: bold; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th { background: #DC143C; color: white; padding: 12px; text-align: left; }
        td { padding: 10px 12px; border-bottom: 1px solid #ddd; }
        .footer { margin-top: 30px; padding-top: 20px; text-align: center; border-top: 1px solid #ddd; font-size: 12px; color: #888; }
        .btn-print { display: block; width: 200px; margin: 20px auto 0; padding: 10px; background: #DC143C; color: white; border: none; border-radius: 8px; cursor: pointer; }
        @media print { body { padding: 20px; } .btn-print { display: none; } }
      </style>
    </head>
    <body>
      <div class="header">
        <h1><i class="fa fa-car"></i> Auto Accessoire</h1>
        <p>État de dette fournisseur</p>
        <p>Date: ${currentDate} à ${currentTime}</p>
        <p>Utilisateur: ${userName}</p>
      </div>
      <div class="supplier-info">
        <h3>📦 Fournisseur: ${escapeHtml(fournisseur.name)}</h3>
        <p><i class="fa fa-phone"></i> ${escapeHtml(fournisseur.phone || 'Non renseigné')}</p>
        <p><i class="fa fa-envelope"></i> ${escapeHtml(fournisseur.email || 'Non renseigné')}</p>
        <p><i class="fa fa-map-marker-alt"></i> ${escapeHtml(fournisseur.address || 'Non renseigné')}</p>
      </div>
      <div class="debt-summary">
        <div class="debt-card total"><h3>Total Achats</h3><div class="amount">${totalAchats.toLocaleString()} DA</div></div>
        <div class="debt-card paid"><h3>Montant Payé</h3><div class="amount" style="color: #22c55e;">${totalPaye.toLocaleString()} DA</div></div>
        <div class="debt-card remaining"><h3>Reste à Payer</h3><div class="amount" style="color: #ef4444;">${resteAPayer.toLocaleString()} DA</div></div>
      </div>
      <h3>📋 Historique des achats</h3>
      <table>
        <thead><tr><th>Date</th><th>Produit</th><th>Réf</th><th>Qté</th><th>Total</th></tr></thead>
        <tbody>${fournisseurAchats.map(a => `<td>${new Date(a.date).toLocaleDateString('fr-FR')}</td><td>${escapeHtml(a.productName)}</td class="profit-cell"><td>${escapeHtml(a.productReference)}</td class="profit-cell"><td>${a.quantity}</td class="profit-cell"><td>${a.totalAmount.toLocaleString()} DA</td class="profit-cell"></tr>`).join('')}</tbody>
      </table>
      <div class="footer"><p>Auto Accessoire - Votre spécialiste automobile</p></div>
      <button class="btn-print" onclick="window.print()">🖨️ Imprimer</button>
      <script>setTimeout(() => window.print(), 500);</script>
    </body>
    </html>
  `;
  
  const printWindow = window.open("", "_blank");
  printWindow.document.write(printHTML);
  printWindow.document.close();
}

// ================= EXPORT SUPPLIER CREDIT DATA =================
function exportSupplierCreditData() {
  chargerDonnees();
  const debts = fournisseurs.filter(f => (f.resteAPayer || 0) > 0);
  if (debts.length === 0) {
    showNotification("Aucune donnée à exporter", "error");
    return;
  }
  const exportData = debts.map(f => ({
    fournisseur: f.name,
    telephone: f.phone,
    email: f.email,
    total_achats: f.totalAchats || 0,
    montant_paye: f.totalPaye || 0,
    reste_a_payer: f.resteAPayer || 0
  }));
  const dataStr = JSON.stringify(exportData, null, 2);
  const link = document.createElement("a");
  link.href = "data:application/json;charset=utf-8," + encodeURIComponent(dataStr);
  link.download = `fournisseurs_credits_${getCurrentUserName()}_${new Date().toISOString().split("T")[0]}.json`;
  link.click();
  showNotification("Export terminé", "success");
}

// ================= CLIENT PAYMENT FUNCTIONS =================
function openClientPaymentModal(saleId) {
  chargerDonnees();
  const sale = sales.find(s => s.id === saleId);
  if (!sale) return;
  
  currentClientDebtId = saleId;
  const remaining = sale.remainingAmount || 0;
  
  const modalClientName = document.getElementById("modalClientName");
  const modalClientTotalDue = document.getElementById("modalClientTotalDue");
  const modalClientAlreadyPaid = document.getElementById("modalClientAlreadyPaid");
  const modalClientRemaining = document.getElementById("modalClientRemaining");
  const clientPaymentAmount = document.getElementById("clientPaymentAmount");
  
  if (modalClientName) modalClientName.textContent = sale.clientName || 'Client inconnu';
  if (modalClientTotalDue) modalClientTotalDue.textContent = sale.total.toLocaleString() + " DA";
  if (modalClientAlreadyPaid) modalClientAlreadyPaid.textContent = (sale.paidAmount || 0).toLocaleString() + " DA";
  if (modalClientRemaining) modalClientRemaining.textContent = remaining.toLocaleString() + " DA";
  if (clientPaymentAmount) clientPaymentAmount.value = remaining;
  
  const clientPaymentModal = document.getElementById("clientPaymentModal");
  if (clientPaymentModal) clientPaymentModal.style.display = "flex";
}

function confirmClientPayment() {
  const amount = parseFloat(document.getElementById("clientPaymentAmount").value);
  
  if (isNaN(amount) || amount <= 0) {
    showNotification("Montant invalide", "error");
    return;
  }
  
  chargerDonnees();
  const sale = sales.find(s => s.id === currentClientDebtId);
  if (!sale) return;
  
  const remaining = sale.remainingAmount || 0;
  
  if (amount > remaining) {
    showNotification(`Le montant dépasse le reste dû (${remaining.toLocaleString()} DA)`, "error");
    return;
  }
  
  const oldPaid = sale.paidAmount || 0;
  sale.paidAmount = oldPaid + amount;
  sale.remainingAmount = sale.total - sale.paidAmount;
  
  if (sale.remainingAmount === 0) {
    sale.paymentStatus = "Payé (Comptant)";
  } else if (sale.paidAmount > 0) {
    sale.paymentStatus = `Paiement partiel - Reste: ${sale.remainingAmount.toLocaleString()} DA`;
  }
  
  sauvegarderSales();
  
  renderClientCreditTable();
  closeClientPaymentModal();
  
  printClientPaymentReceipt(sale, amount);
  
  showNotification(`Paiement client de ${amount.toLocaleString()} DA enregistré`, "success");
}

function printClientPaymentReceipt(sale, amount) {
  const currentDate = new Date().toLocaleDateString('fr-FR');
  const currentTime = new Date().toLocaleTimeString('fr-FR');
  const remaining = sale.remainingAmount || 0;
  const statusText = remaining === 0 ? "COMPTE SOLDÉ" : "PAIEMENT PARTIEL";
  const userName = getCurrentUserName() || "Utilisateur";
  
  const printHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Reçu de paiement - ${escapeHtml(sale.clientName || 'Client')}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', sans-serif; background: white; display: flex; justify-content: center; align-items: center; min-height: 100vh; padding: 20px; }
        .receipt { max-width: 500px; width: 100%; background: white; border-radius: 15px; box-shadow: 0 10px 40px rgba(0,0,0,0.1); overflow: hidden; }
        .receipt-header { background: linear-gradient(135deg, #8B0000, #DC143C); color: white; padding: 25px; text-align: center; }
        .receipt-header h1 { font-size: 24px; margin-bottom: 5px; }
        .receipt-body { padding: 25px; }
        .info-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
        .total-row { font-size: 18px; font-weight: bold; margin-top: 15px; padding-top: 15px; border-top: 2px solid #DC143C; }
        .status { font-weight: bold; }
        .status-solde { color: #22c55e; }
        .status-partiel { color: #f59e0b; }
        .footer { background: #DC143C; color: white; padding: 15px; text-align: center; font-size: 12px; }
        .btn-print { display: block; width: 200px; margin: 20px auto 0; padding: 10px; background: #DC143C; color: white; border: none; border-radius: 8px; cursor: pointer; }
        @media print { body { padding: 0; } .btn-print { display: none; } }
      </style>
    </head>
    <body>
      <div class="receipt">
        <div class="receipt-header">
          <h1><i class="fa fa-receipt"></i> Auto Accessoire</h1>
          <p>Reçu de paiement client</p>
          <p>Utilisateur: ${userName}</p>
        </div>
        <div class="receipt-body">
          <div class="info-row"><strong>Client:</strong><span>${escapeHtml(sale.clientName || 'Client inconnu')}</span></div>
          <div class="info-row"><strong>Date:</strong><span>${currentDate} à ${currentTime}</span></div>
          <div class="info-row"><strong>Facture N°:</strong><span>${sale.id.toString().slice(-8)}</span></div>
          <div class="info-row"><strong>Montant payé:</strong><span style="color:#DC143C; font-weight:bold;">${amount.toLocaleString()} DA</span></div>
          <div class="info-row"><strong>Total dû initial:</strong><span>${sale.total.toLocaleString()} DA</span></div>
          <div class="info-row"><strong>Total déjà payé:</strong><span>${(sale.paidAmount - amount).toLocaleString()} DA</span></div>
          <div class="info-row total-row"><strong>Reste à payer:</strong><span style="color:${remaining > 0 ? '#DC143C' : '#22c55e'}; font-weight:bold;">${remaining.toLocaleString()} DA</span></div>
          <div class="info-row"><strong>Statut:</strong><span class="status ${remaining === 0 ? 'status-solde' : 'status-partiel'}">${statusText}</span></div>
        </div>
        <div class="footer">
          <p>Auto Accessoire - Votre spécialiste automobile</p>
        </div>
        <button class="btn-print" onclick="window.print()">🖨️ Imprimer</button>
      </div>
      <script>setTimeout(() => window.print(), 500);</script>
    </body>
    </html>
  `;
  
  const printWindow = window.open("", "_blank");
  printWindow.document.write(printHTML);
  printWindow.document.close();
}

function closeClientPaymentModal() {
  const modal = document.getElementById("clientPaymentModal");
  if (modal) modal.style.display = "none";
  currentClientDebtId = null;
}

// ================= SUPPLIER PAYMENT FUNCTIONS =================
function openSupplierPaymentModal(supplierId) {
  chargerDonnees();
  const fournisseur = fournisseurs.find(f => f.id === supplierId);
  if (!fournisseur) return;
  
  currentSupplierId = supplierId;
  const resteAPayer = fournisseur.resteAPayer || 0;
  
  const modalSupplierName = document.getElementById("modalSupplierName");
  const modalSupplierTotalDue = document.getElementById("modalSupplierTotalDue");
  const modalSupplierAlreadyPaid = document.getElementById("modalSupplierAlreadyPaid");
  const modalSupplierRemaining = document.getElementById("modalSupplierRemaining");
  const supplierPaymentAmount = document.getElementById("supplierPaymentAmount");
  
  if (modalSupplierName) modalSupplierName.textContent = fournisseur.name;
  if (modalSupplierTotalDue) modalSupplierTotalDue.textContent = (fournisseur.totalAchats || 0).toLocaleString() + " DA";
  if (modalSupplierAlreadyPaid) modalSupplierAlreadyPaid.textContent = (fournisseur.totalPaye || 0).toLocaleString() + " DA";
  if (modalSupplierRemaining) modalSupplierRemaining.textContent = resteAPayer.toLocaleString() + " DA";
  if (supplierPaymentAmount) supplierPaymentAmount.value = resteAPayer;
  
  const supplierPaymentModal = document.getElementById("supplierPaymentModal");
  if (supplierPaymentModal) supplierPaymentModal.style.display = "flex";
}

function confirmSupplierPayment() {
  const amount = parseFloat(document.getElementById("supplierPaymentAmount").value);
  
  if (isNaN(amount) || amount <= 0) {
    showNotification("Montant invalide", "error");
    return;
  }
  
  chargerDonnees();
  const fournisseur = fournisseurs.find(f => f.id === currentSupplierId);
  if (!fournisseur) return;
  
  const resteAPayer = fournisseur.resteAPayer || 0;
  
  if (amount > resteAPayer) {
    showNotification(`Le montant dépasse le reste dû (${resteAPayer.toLocaleString()} DA)`, "error");
    return;
  }
  
  const oldPaye = fournisseur.totalPaye || 0;
  fournisseur.totalPaye = oldPaye + amount;
  fournisseur.resteAPayer = (fournisseur.totalAchats || 0) - fournisseur.totalPaye;
  
  sauvegarderFournisseurs();
  
  renderSupplierCreditTable();
  closeSupplierPaymentModal();
  
  printSupplierPaymentReceipt(fournisseur, amount);
  
  showNotification(`Paiement fournisseur de ${amount.toLocaleString()} DA enregistré`, "success");
}

function printSupplierPaymentReceipt(fournisseur, amount) {
  const currentDate = new Date().toLocaleDateString('fr-FR');
  const currentTime = new Date().toLocaleTimeString('fr-FR');
  const remaining = fournisseur.resteAPayer || 0;
  const totalAchats = fournisseur.totalAchats || 0;
  const totalPaye = fournisseur.totalPaye || 0;
  const statusText = remaining === 0 ? "COMPTE SOLDÉ" : "PAIEMENT PARTIEL";
  const userName = getCurrentUserName() || "Utilisateur";
  
  const printHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Reçu de paiement - ${escapeHtml(fournisseur.name)}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', sans-serif; background: white; display: flex; justify-content: center; align-items: center; min-height: 100vh; padding: 20px; }
        .receipt { max-width: 500px; width: 100%; background: white; border-radius: 15px; box-shadow: 0 10px 40px rgba(0,0,0,0.1); overflow: hidden; }
        .receipt-header { background: linear-gradient(135deg, #8B0000, #DC143C); color: white; padding: 25px; text-align: center; }
        .receipt-header h1 { font-size: 24px; margin-bottom: 5px; }
        .receipt-body { padding: 25px; }
        .info-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
        .total-row { font-size: 18px; font-weight: bold; margin-top: 15px; padding-top: 15px; border-top: 2px solid #DC143C; }
        .status { font-weight: bold; }
        .status-solde { color: #22c55e; }
        .status-partiel { color: #f59e0b; }
        .footer { background: #DC143C; color: white; padding: 15px; text-align: center; font-size: 12px; }
        .btn-print { display: block; width: 200px; margin: 20px auto 0; padding: 10px; background: #DC143C; color: white; border: none; border-radius: 8px; cursor: pointer; }
        @media print { body { padding: 0; } .btn-print { display: none; } }
      </style>
    </head>
    <body>
      <div class="receipt">
        <div class="receipt-header">
          <h1><i class="fa fa-receipt"></i> Auto Accessoire</h1>
          <p>Reçu de paiement fournisseur</p>
          <p>Utilisateur: ${userName}</p>
        </div>
        <div class="receipt-body">
          <div class="info-row"><strong>Fournisseur:</strong><span>${escapeHtml(fournisseur.name)}</span></div>
          <div class="info-row"><strong>Date:</strong><span>${currentDate} à ${currentTime}</span></div>
          <div class="info-row"><strong>Montant payé:</strong><span style="color:#DC143C; font-weight:bold;">${amount.toLocaleString()} DA</span></div>
          <div class="info-row"><strong>Total dû initial:</strong><span>${totalAchats.toLocaleString()} DA</span></div>
          <div class="info-row"><strong>Total déjà payé:</strong><span>${(totalPaye - amount).toLocaleString()} DA</span></div>
          <div class="info-row total-row"><strong>Reste à payer:</strong><span style="color:${remaining > 0 ? '#DC143C' : '#22c55e'}; font-weight:bold;">${remaining.toLocaleString()} DA</span></div>
          <div class="info-row"><strong>Statut:</strong><span class="status ${remaining === 0 ? 'status-solde' : 'status-partiel'}">${statusText}</span></div>
        </div>
        <div class="footer">
          <p>Auto Accessoire - Votre spécialiste automobile</p>
        </div>
        <button class="btn-print" onclick="window.print()">🖨️ Imprimer</button>
      </div>
      <script>setTimeout(() => window.print(), 500);</script>
    </body>
    </html>
  `;
  
  const printWindow = window.open("", "_blank");
  printWindow.document.write(printHTML);
  printWindow.document.close();
}

function closeSupplierPaymentModal() {
  const modal = document.getElementById("supplierPaymentModal");
  if (modal) modal.style.display = "none";
  currentSupplierId = null;
}

// ================= VIEW CLIENT DEBT DETAILS =================
function viewClientDebtDetails(saleId) {
  chargerDonnees();
  const sale = sales.find(s => s.id === saleId);
  if (!sale) return;
  
  const date = new Date(sale.date).toLocaleDateString('fr-FR');
  const time = new Date(sale.date).toLocaleTimeString('fr-FR');
  
  const detailsHTML = `
    <div style="padding: 20px;">
      <h3 style="color: #ef4444; margin-bottom: 20px;"><i class="fa fa-file-invoice"></i> Détails de la facture</h3>
      <div style="display: grid; gap: 15px; margin-bottom: 20px;">
        <div style="display: flex; justify-content: space-between; padding: 10px; background: rgba(255,255,255,0.05); border-radius: 10px;"><span>👤 Client:</span><strong>${escapeHtml(sale.clientName || 'Client inconnu')}</strong></div>
        <div style="display: flex; justify-content: space-between; padding: 10px; background: rgba(255,255,255,0.05); border-radius: 10px;"><span>📅 Date:</span><strong>${date} à ${time}</strong></div>
        <div style="display: flex; justify-content: space-between; padding: 10px; background: rgba(255,255,255,0.05); border-radius: 10px;"><span>💳 Mode de paiement:</span><strong>${sale.paymentMethod}</strong></div>
      </div>
      <h4>📦 Produits:</h4>
      <div style="overflow-x: auto; margin-bottom: 20px;">
        <table style="width: 100%; border-collapse: collapse;">
          <thead><tr style="background: rgba(239,68,68,0.1);"><th>Produit</th><th>Réf</th><th>Qté</th><th>Prix</th><th>Total</th></tr></thead>
          <tbody>${sale.items.map(item => `<tr><td>${escapeHtml(item.name)}</td class="profit-cell"><td>${escapeHtml(item.reference || '-')}</td class="profit-cell"><td>${item.qty}</td class="profit-cell"><td>${item.salePrice.toLocaleString()} DA</td class="profit-cell"><td>${(item.salePrice * item.qty).toLocaleString()} DA</td class="profit-cell"></tr>`).join('')}</tbody>
        </table>
      </div>
      <div style="background: rgba(0,0,0,0.3); border-radius: 12px; padding: 15px;">
        <div style="display: flex; justify-content: space-between; padding: 8px 0;"><span>💰 Total:</span><strong>${sale.total.toLocaleString()} DA</strong></div>
        <div style="display: flex; justify-content: space-between; padding: 8px 0;"><span>💳 Déjà payé:</span><strong style="color: #22c55e;">${(sale.paidAmount || 0).toLocaleString()} DA</strong></div>
        <div style="display: flex; justify-content: space-between; padding: 8px 0; border-top: 1px solid rgba(239,68,68,0.2); margin-top: 5px; padding-top: 10px;"><span>⏰ Reste à payer:</span><strong style="color: #ef4444;">${(sale.remainingAmount || 0).toLocaleString()} DA</strong></div>
      </div>
    </div>
  `;
  
  const modal = document.createElement("div");
  modal.style.cssText = `position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.9);backdrop-filter:blur(5px);z-index:2000;display:flex;justify-content:center;align-items:center;`;
  const content = document.createElement("div");
  content.style.cssText = `background:#1a1f2e;border-radius:20px;max-width:700px;width:95%;max-height:85vh;overflow-y:auto;border:1px solid #ef4444;`;
  content.innerHTML = `<div style="position:sticky;top:0;background:#1a1f2e;padding:15px20px;border-bottom:1px solid rgba(239,68,68,0.2);display:flex;justify-content:space-between;"><h2 style="color:white;"><i class="fa fa-file-invoice"></i> Détails Crédit</h2><button onclick="this.closest('div').parentElement.parentElement.remove()" style="background:transparent;border:none;color:white;font-size:24px;cursor:pointer;">&times;</button></div>${detailsHTML}`;
  modal.appendChild(content);
  document.body.appendChild(modal);
  modal.onclick = e => { if (e.target === modal) modal.remove(); };
}

// ================= SEARCH FUNCTIONS =================
function setupClientSearchListener() {
  const searchInput = document.getElementById("searchClient");
  if (!searchInput) return;
  searchInput.addEventListener("input", function() {
    chargerDonnees();
    const value = this.value.toLowerCase();
    const debts = sales.filter(sale => (sale.remainingAmount || 0) > 0 && (sale.clientName || "").toLowerCase().includes(value));
    renderClientCreditTable(debts);
  });
}

function setupSupplierSearchListener() {
  const searchInput = document.getElementById("searchSupplier");
  if (!searchInput) return;
  searchInput.addEventListener("input", function() {
    chargerDonnees();
    const value = this.value.toLowerCase();
    const debts = fournisseurs.filter(f => (f.resteAPayer || 0) > 0 && f.name.toLowerCase().includes(value));
    renderSupplierCreditTable(debts);
  });
}

// ================= EXPORT CLIENT CREDIT DATA =================
function exportClientCreditData() {
  chargerDonnees();
  const debts = sales.filter(sale => (sale.remainingAmount || 0) > 0);
  if (debts.length === 0) {
    showNotification("Aucune donnée à exporter", "error");
    return;
  }
  const exportData = debts.map(d => ({
    client: d.clientName || 'Client inconnu',
    date: new Date(d.date).toLocaleDateString('fr-FR'),
    total: d.total,
    paye: d.paidAmount || 0,
    reste: d.remainingAmount || 0
  }));
  const dataStr = JSON.stringify(exportData, null, 2);
  const link = document.createElement("a");
  link.href = "data:application/json;charset=utf-8," + encodeURIComponent(dataStr);
  link.download = `clients_credits_${getCurrentUserName()}_${new Date().toISOString().split("T")[0]}.json`;
  link.click();
  showNotification("Export terminé", "success");
}

// ================= HELPER FUNCTIONS =================
function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/[&<>]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[m] || m);
}

// ================= EXPORT GLOBAL FUNCTIONS =================
window.switchTab = function(tab) {
  const tabClients = document.getElementById("tab-clients");
  const tabFournisseurs = document.getElementById("tab-fournisseurs");
  const btnClients = document.querySelector(".tab-btn:first-child");
  const btnFournisseurs = document.querySelector(".tab-btn:last-child");
  if (tab === 'clients') {
    if (tabClients) tabClients.classList.add("active");
    if (tabFournisseurs) tabFournisseurs.classList.remove("active");
    if (btnClients) btnClients.classList.add("active");
    if (btnFournisseurs) btnFournisseurs.classList.remove("active");
  } else {
    if (tabClients) tabClients.classList.remove("active");
    if (tabFournisseurs) tabFournisseurs.classList.add("active");
    if (btnClients) btnClients.classList.remove("active");
    if (btnFournisseurs) btnFournisseurs.classList.add("active");
  }
};

window.openClientPaymentModal = openClientPaymentModal;
window.confirmClientPayment = confirmClientPayment;
window.closeClientPaymentModal = closeClientPaymentModal;
window.openSupplierPaymentModal = openSupplierPaymentModal;
window.confirmSupplierPayment = confirmSupplierPayment;
window.closeSupplierPaymentModal = closeSupplierPaymentModal;
window.viewClientDebtDetails = viewClientDebtDetails;
window.printClientList = printClientList;
window.printSupplierList = printSupplierList;
window.printSingleSupplierDebt = printSingleSupplierDebt;
window.exportClientCreditData = exportClientCreditData;
window.exportSupplierCreditData = exportSupplierCreditData;