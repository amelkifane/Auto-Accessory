// ================= PROFIT SYSTEM =================

let sales = [];

// ================= INIT =================
window.onload = function() {
  // Vérifier si l'utilisateur est connecté
  if (!requireAuth()) return;
  
  updateProfitStats();
  // Refresh every minute
  setInterval(updateProfitStats, 60000);
};

// ================= CHARGEMENT DES DONNÉES =================
function getSales() {
  return loadUserData("sales");
}

// ================= UPDATE PROFIT STATS =================
function updateProfitStats() {
  sales = getSales();
  
  // Get current date
  const now = new Date();
  
  // Calculate today profit
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  // Calculate this week profit (from Monday to Sunday)
  const startOfWeek = new Date(now);
  const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
  const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  startOfWeek.setDate(now.getDate() - diffToMonday);
  startOfWeek.setHours(0, 0, 0, 0);
  
  // Calculate this month profit
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  startOfMonth.setHours(0, 0, 0, 0);
  
  let dayProfit = 0;
  let weekProfit = 0;
  let monthProfit = 0;
  let totalProfit = 0;
  
  sales.forEach(sale => {
    const saleDate = new Date(sale.date);
    const saleProfit = sale.profit || 0;
    
    // Total profit
    totalProfit += saleProfit;
    
    // Day profit
    if (saleDate >= today && saleDate < tomorrow) {
      dayProfit += saleProfit;
    }
    
    // Week profit
    if (saleDate >= startOfWeek) {
      weekProfit += saleProfit;
    }
    
    // Month profit
    if (saleDate.getMonth() === now.getMonth() && saleDate.getFullYear() === now.getFullYear()) {
      monthProfit += saleProfit;
    }
  });
  
  // Update DOM
  const dayProfitElem = document.getElementById("dayProfit");
  const weekProfitElem = document.getElementById("weekProfit");
  const monthProfitElem = document.getElementById("monthProfit");
  const totalProfitElem = document.getElementById("totalProfit");
  
  if (dayProfitElem) dayProfitElem.textContent = dayProfit.toLocaleString() + " DA";
  if (weekProfitElem) weekProfitElem.textContent = weekProfit.toLocaleString() + " DA";
  if (monthProfitElem) monthProfitElem.textContent = monthProfit.toLocaleString() + " DA";
  if (totalProfitElem) totalProfitElem.textContent = totalProfit.toLocaleString() + " DA";
  
  // Update date labels
  const todayStr = today.toLocaleDateString('fr-FR');
  const dayDateElem = document.getElementById("dayDate");
  if (dayDateElem) dayDateElem.textContent = todayStr;
  
  const weekStartStr = startOfWeek.toLocaleDateString('fr-FR');
  const weekEnd = new Date(startOfWeek);
  weekEnd.setDate(startOfWeek.getDate() + 6);
  const weekEndStr = weekEnd.toLocaleDateString('fr-FR');
  const weekDateElem = document.getElementById("weekDate");
  if (weekDateElem) weekDateElem.textContent = `${weekStartStr} au ${weekEndStr}`;
  
  const monthName = now.toLocaleString('fr', { month: 'long', year: 'numeric' });
  const monthDateElem = document.getElementById("monthDate");
  if (monthDateElem) monthDateElem.textContent = monthName;
  
  // Update table
  updateProfitTable();
}

// ================= UPDATE PROFIT TABLE =================
function updateProfitTable() {
  const tbody = document.getElementById("profitTableBody");
  if (!tbody) return;
  
  sales = getSales();
  
  if (sales.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty">Aucune vente enregistrée</td</tr>';
    return;
  }
  
  tbody.innerHTML = "";
  // Sort by date descending (most recent first)
  sales.sort((a, b) => new Date(b.date) - new Date(a.date));
  
  sales.forEach(sale => {
    const date = new Date(sale.date).toLocaleDateString('fr-FR') + " " + new Date(sale.date).toLocaleTimeString('fr-FR');
    const productsList = sale.items.map(item => `${item.name} x${item.qty}`).join(", ");
    
    const row = tbody.insertRow();
    row.innerHTML = `
      <td>${date}</td>
      <td title="${escapeHtml(productsList)}">${escapeHtml(productsList.substring(0, 40))}${productsList.length > 40 ? "..." : ""}</td>
      <td>${sale.total.toLocaleString()} DA</td class="profit-cell">
      <td class="profit-cell" style="color: #22c55e;">+${(sale.profit || 0).toLocaleString()} DA</td class="profit-cell">
    `;
  });
}

// ================= EXPORT PROFIT DATA =================
function exportProfitData() {
  sales = getSales();
  
  if (sales.length === 0) {
    showNotification("Aucune donnée à exporter", "error");
    return;
  }
  
  // Get current stats
  const dayProfitElem = document.getElementById("dayProfit");
  const weekProfitElem = document.getElementById("weekProfit");
  const monthProfitElem = document.getElementById("monthProfit");
  const totalProfitElem = document.getElementById("totalProfit");
  
  const dayProfit = dayProfitElem ? dayProfitElem.textContent : "0 DA";
  const weekProfit = weekProfitElem ? weekProfitElem.textContent : "0 DA";
  const monthProfit = monthProfitElem ? monthProfitElem.textContent : "0 DA";
  const totalProfit = totalProfitElem ? totalProfitElem.textContent : "0 DA";
  
  const userName = getCurrentUserName() || "Utilisateur";
  
  const data = {
    exportDate: new Date().toISOString(),
    user: userName,
    summary: {
      dayProfit: dayProfit,
      weekProfit: weekProfit,
      monthProfit: monthProfit,
      totalProfit: totalProfit
    },
    sales: sales
  };
  
  const dataStr = JSON.stringify(data, null, 2);
  const dataUri = "data:application/json;charset=utf-8," + encodeURIComponent(dataStr);
  const fileName = `profit_${userName}_${new Date().toISOString().split("T")[0]}.json`;
  
  const link = document.createElement("a");
  link.setAttribute("href", dataUri);
  link.setAttribute("download", fileName);
  link.click();
  
  showNotification("Export terminé", "success");
}

// ================= HELPER FUNCTIONS =================
function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/[&<>]/g, function(m) {
    if (m === "&") return "&amp;";
    if (m === "<") return "&lt;";
    if (m === ">") return "&gt;";
    return m;
  });
}

// ================= EXPORT FUNCTIONS =================
window.exportProfitData = exportProfitData;