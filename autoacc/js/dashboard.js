// ================= DASHBOARD SYSTEM =================

let products = [];
let sales = [];

// ================= INIT =================
window.onload = function() {
  // Vérifier si l'utilisateur est connecté
  if (!requireAuth()) return;
  
  updateStats();
  setInterval(updateStats, 5000);
};

// ================= CHARGEMENT DES DONNÉES =================
function getProducts() {
  return loadUserData("products");
}

function getSales() {
  return loadUserData("sales");
}

// ================= UPDATE STATS =================
function updateStats() {
  products = getProducts();
  sales = getSales();
  
  // Afficher le nom de l'utilisateur connecté
  const userName = getCurrentUserName();
  const welcomeSpan = document.getElementById("userName");
  if (welcomeSpan && userName) {
    welcomeSpan.textContent = userName;
  }
  
  // Total products
  let totalProductsElem = document.getElementById("totalProducts");
  if (totalProductsElem) {
    totalProductsElem.textContent = products.length;
  }
  
  // Total sales
  let totalSales = 0;
  sales.forEach(sale => {
    totalSales += sale.total || 0;
  });
  
  let totalSalesElem = document.getElementById("totalSales");
  if (totalSalesElem) {
    totalSalesElem.textContent = totalSales.toLocaleString() + " DA";
  }
  
  // Alert count (stock bas + rupture)
  let lowStockCount = products.filter(p => p.qty < 5 && p.qty > 0).length;
  let outOfStockCount = products.filter(p => p.qty === 0).length;
  let alertCount = lowStockCount + outOfStockCount;
  
  let alertCountElem = document.getElementById("alertCount");
  if (alertCountElem) {
    alertCountElem.textContent = alertCount;
    alertCountElem.style.color = alertCount > 0 ? "#ef4444" : "#22c55e";
  }
  
  // Today's sales
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  let todaySales = 0;
  sales.forEach(sale => {
    const saleDate = new Date(sale.date);
    if (saleDate >= today && saleDate < tomorrow) {
      todaySales += sale.total || 0;
    }
  });
  
  let todaySalesElem = document.getElementById("todaySales");
  if (todaySalesElem) {
    todaySalesElem.textContent = todaySales.toLocaleString() + " DA";
  }
  
  // Today's profit
  let todayProfit = 0;
  sales.forEach(sale => {
    const saleDate = new Date(sale.date);
    if (saleDate >= today && saleDate < tomorrow) {
      todayProfit += sale.profit || 0;
    }
  });
  
  let todayProfitElem = document.getElementById("todayProfit");
  if (todayProfitElem) {
    todayProfitElem.textContent = "+" + todayProfit.toLocaleString() + " DA";
    todayProfitElem.style.color = "#22c55e";
  }
  
  // Total profit
  let totalProfit = 0;
  sales.forEach(sale => {
    totalProfit += sale.profit || 0;
  });
  
  let totalProfitElem = document.getElementById("totalProfit");
  if (totalProfitElem) {
    totalProfitElem.textContent = "+" + totalProfit.toLocaleString() + " DA";
    totalProfitElem.style.color = "#22c55e";
  }
}

// ================= SHOW DASHBOARD PAGE =================
function showDashboard(page) {
  const pages = {
    'home': 'dashboard.html',
    'stock': 'stock.html',
    'ventes': 'ventes.html',
    'notifications': 'notifications.html',
    'profit': 'profit.html',
    'fournisseurs': 'fournisseurs.html',
    'credit': 'credit.html',
    'parametre': 'parametre.html'
  };
  
  if (page === 'home') {
    updateStats();
    return;
  }
  
  if (pages[page]) {
    document.body.style.opacity = '0';
    setTimeout(() => {
      window.location.href = pages[page];
    }, 300);
  }
}

// ================= REFRESH DATA =================
function refreshData() {
  products = getProducts();
  sales = getSales();
  updateStats();
  showNotification("Données actualisées", "success");
}

// ================= EXPORT FUNCTIONS =================
window.showDashboard = showDashboard;
window.refreshData = refreshData;