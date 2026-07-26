// ================= NOTIFICATIONS SYSTEM =================

console.log("✅ Fichier notifications.js chargé");

let products = [];
let deletedAlerts = [];

// ================= INIT =================
window.onload = function() {
  console.log("✅ Page prête");
  
  // Vérifier si l'utilisateur est connecté
  if (!requireAuth()) return;
  
  chargerDonnees();
  afficherTableauAlertes();
  
  setInterval(() => {
    chargerDonnees();
    afficherTableauAlertes();
  }, 3000);
};

// ================= CHARGEMENT DES DONNÉES =================
function chargerDonnees() {
  try {
    products = loadUserData("products");
    deletedAlerts = loadUserData("deletedAlerts") || [];
    console.log("📦 Produits:", products.length, "Alertes supprimées:", deletedAlerts.length);
  } catch(e) {
    console.error("❌ Erreur:", e);
    products = [];
    deletedAlerts = [];
  }
}

function sauvegarderDeletedAlerts() {
  saveUserData("deletedAlerts", deletedAlerts);
}

// ================= AFFICHER TABLEAU DES ALERTES =================
function afficherTableauAlertes() {
  chargerDonnees();
  const tbody = document.getElementById("alertsTableBody");
  if (!tbody) return;
  
  // Produits avec stock bas (<5)
  const alerteProduits = products.filter(p => p.qty < 5);
  
  // Exclure les produits qui ont été supprimés manuellement
  const alerteAffichees = alerteProduits.filter(p => !deletedAlerts.includes(p.id));
  
  const compteur = document.getElementById("alertCount");
  if (compteur) {
    compteur.textContent = alerteAffichees.length;
    compteur.style.color = alerteAffichees.length > 0 ? "#ef4444" : "white";
  }
  
  if (alerteAffichees.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-row"><i class="fa fa-check-circle"></i><p>Aucune alerte</p><small>Tous les stocks sont bons</small>‹/td›‹/tr›`;
    return;
  }
  
  tbody.innerHTML = "";
  alerteAffichees.forEach(p => {
    let classe = "", texte = "", couleur = "", icone = "";
    if (p.qty === 0) { 
      classe = "status-out"; 
      texte = "Rupture"; 
      couleur = "#ef4444";
      icone = "fa-circle-exclamation";
    } else { 
      classe = "status-low"; 
      texte = "Stock bas"; 
      couleur = "#f59e0b";
      icone = "fa-triangle-exclamation";
    }
    
    tbody.innerHTML += `<tr>
      <td><strong>${escapeHtml(p.name)}</strong></td>
      <td>${p.buyPrice?.toLocaleString() || 0} DA</td class="profit-cell">
      <td class="profit-cell" style="color:${couleur}; font-weight:bold">${p.qty} unités</td class="profit-cell">
      <td><span class="status-badge ${classe}"><i class="fa ${icone}"></i> ${texte}</span></td class="profit-cell">
      <td>
        <button class="btn-view-product" onclick="voirProduit(${p.id})"><i class="fa fa-eye"></i> Voir</button>
        <button class="btn-delete-alert" onclick="supprimerAlerte(${p.id})"><i class="fa fa-trash"></i> Supprimer</button>
       </td class="profit-cell">
    </tr>`;
  });
}

// ================= SUPPRIMER UNE ALERTE =================
function supprimerAlerte(productId) {
  if (confirm("Voulez-vous supprimer cette alerte ?")) {
    chargerDonnees();
    
    // إضافة المنتج إلى قائمة المحذوفات
    if (!deletedAlerts.includes(productId)) {
      deletedAlerts.push(productId);
      sauvegarderDeletedAlerts();
    }
    
    // تحديث العرض
    afficherTableauAlertes();
    
    showNotification("✅ Alerte supprimée", "success");
  }
}

// ================= SUPPRIMER TOUTES LES ALERTES =================
function deleteAllAlerts() {
  if (confirm("⚠️ Voulez-vous supprimer TOUTES les alertes ?")) {
    chargerDonnees();
    
    // إضافة جميع المنتجات التي عندها stock bas إلى قائمة المحذوفات
    const produitsAlerte = products.filter(p => p.qty < 5);
    produitsAlerte.forEach(p => {
      if (!deletedAlerts.includes(p.id)) {
        deletedAlerts.push(p.id);
      }
    });
    
    sauvegarderDeletedAlerts();
    
    // تحديث العرض
    afficherTableauAlertes();
    
    showNotification("✅ Toutes les alertes ont été supprimées", "success");
  }
}

// ================= VOIR PRODUIT =================
function voirProduit(id) {
  // Sauvegarder l'ID du produit à voir
  localStorage.setItem("viewProductId", id);
  window.location.href = "stock.html";
}

// ================= HELPER =================
function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/[&<>]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[m] || m));
}

// ================= EXPORTER LES FONCTIONS =================
window.voirProduit = voirProduit;
window.supprimerAlerte = supprimerAlerte;
window.deleteAllAlerts = deleteAllAlerts;