// ================= UTILS POUR DONNÉES UTILISATEUR =================

// Récupérer l'ID de l'utilisateur connecté
function getCurrentUserId() {
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));
  return currentUser ? currentUser.id : null;
}

// Récupérer le nom de l'utilisateur connecté
function getCurrentUserName() {
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));
  return currentUser ? currentUser.name : null;
}

// Récupérer l'email de l'utilisateur connecté
function getCurrentUserEmail() {
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));
  return currentUser ? currentUser.email : null;
}

// Générer la clé de stockage pour un type de données
function getUserDataKey(dataType) {
  const userId = getCurrentUserId();
  return `user_${userId}_${dataType}`;
}

// Charger les données de l'utilisateur
function loadUserData(dataType) {
  const userId = getCurrentUserId();
  if (!userId) return [];
  const key = getUserDataKey(dataType);
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

// Sauvegarder les données de l'utilisateur
function saveUserData(dataType, data) {
  const userId = getCurrentUserId();
  if (!userId) return false;
  const key = getUserDataKey(dataType);
  localStorage.setItem(key, JSON.stringify(data));
  return true;
}

// Vérifier si l'utilisateur est connecté
function isUserLoggedIn() {
  return getCurrentUserId() !== null;
}

// Rediriger vers login si non connecté
function requireAuth() {
  if (!isUserLoggedIn()) {
    window.location.href = "index.html";
    return false;
  }
  return true;
}

// Déconnexion
function logout() {
  localStorage.removeItem("currentUser");
  window.location.href = "index.html";
}

// Afficher notification
function showNotification(message, type) {
  const notification = document.createElement("div");
  const icons = {
    success: "fa-check-circle",
    error: "fa-exclamation-circle",
    info: "fa-info-circle",
    warning: "fa-triangle-exclamation",
  };
  const colors = {
    success: "#22c55e",
    error: "#ef4444",
    info: "#3b82f6",
    warning: "#f59e0b",
  };

  notification.innerHTML = `<i class="fa ${icons[type] || icons.info}"></i> <span>${message}</span>`;
  notification.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    background: ${colors[type] || colors.info};
    color: white;
    padding: 12px 20px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    gap: 10px;
    z-index: 9999;
    animation: slideIn 0.3s ease;
    font-family: 'Inter', sans-serif;
    box-shadow: 0 5px 15px rgba(0,0,0,0.2);
  `;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.remove();
  }, 3000);
}

