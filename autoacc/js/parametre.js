// ================= PARAMETRES PAGE =================

let pendingNewPassword = null;

// Charger les informations de l'utilisateur
function loadUserInfo() {
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));
  if (!currentUser) {
    window.location.href = "index.html";
    return;
  }
  
  const profileName = document.getElementById("profileName");
  const profileEmail = document.getElementById("profileEmail");
  
  if (profileName) profileName.value = currentUser.name || "";
  if (profileEmail) profileEmail.value = currentUser.email || "";
  
  const users = JSON.parse(localStorage.getItem("users")) || [];
  const user = users.find(u => u.id === currentUser.id);
  const accountCreated = document.getElementById("accountCreated");
  
  if (accountCreated) {
    if (user && user.createdAt) {
      const date = new Date(user.createdAt);
      accountCreated.value = date.toLocaleDateString('fr-FR') + " à " + date.toLocaleTimeString('fr-FR');
    } else {
      accountCreated.value = "Non disponible";
    }
  }
}

// ================= CHANGEMENT MOT DE PASSE AVEC CODE =================

async function sendChangePasswordCode() {
  const newPassword = document.getElementById("newPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;
  
  if (!newPassword || !confirmPassword) {
    showNotification("Veuillez entrer le nouveau mot de passe", "error");
    return;
  }
  
  if (newPassword.length < 6) {
    showNotification("Le mot de passe doit contenir au moins 6 caractères", "error");
    return;
  }
  
  if (newPassword !== confirmPassword) {
    showNotification("Les mots de passe ne correspondent pas", "error");
    return;
  }
  
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));
  if (!currentUser || !currentUser.email) {
    showNotification("Utilisateur non trouvé", "error");
    return;
  }
  
  pendingNewPassword = newPassword;
  
  showNotification("📧 Génération du code de vérification...", "info");
  
  const result = await sendVerificationCode(currentUser.email, 'change');
    
  if (result.success) {
    const codeSection = document.getElementById("codeSection");
    if (codeSection) codeSection.classList.add("show");
    
    const sendBtn = document.getElementById("sendCodeBtn");
    if (sendBtn) {
      sendBtn.style.display = "none";
      sendBtn.disabled = true;
    }
    
    // Stocker temporairement l'email pour la vérification
    sessionStorage.setItem('changePasswordEmail', currentUser.email);
    sessionStorage.setItem('changePasswordNew', newPassword);
  } else {
    showNotification(result.message || "Erreur de génération du code", "error");
  }
}

async function resendChangePasswordCode() {
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));
  if (!currentUser || !currentUser.email) {
    showNotification("Utilisateur non trouvé", "error");
    return;
  }
  
  showNotification("📧 Génération d'un nouveau code...", "info");
  
  const result = await sendVerificationCode(currentUser.email, 'change');
  if (!result.success) {
    showNotification(result.message || "Erreur de génération", "error");
  }
}

async function confirmChangePassword() {
  const code = document.getElementById("verificationCode").value.trim();
  
  if (!code) {
    showNotification("Veuillez entrer le code de vérification", "error");
    return;
  }
  
  const email = sessionStorage.getItem('changePasswordEmail');
  const newPassword = sessionStorage.getItem('changePasswordNew');
  
  if (!email || !newPassword) {
    showNotification("Aucune demande de changement en cours", "error");
    return;
  }
  
  const result = await verifyCode(email, code, 'change');
    
  if (result.success) {
    // Changer le mot de passe
    const users = JSON.parse(localStorage.getItem("users")) || [];
    const currentUser = JSON.parse(localStorage.getItem("currentUser"));
    const userIndex = users.findIndex(u => u.id === currentUser.id);
    
    if (userIndex !== -1) {
      users[userIndex].password = btoa(newPassword);
      localStorage.setItem("users", JSON.stringify(users));
      
      showNotification("✅ Mot de passe modifié avec succès !", "success");
      
      // Réinitialiser les champs
      document.getElementById("newPassword").value = "";
      document.getElementById("confirmPassword").value = "";
      document.getElementById("verificationCode").value = "";
      
      const codeSection = document.getElementById("codeSection");
      if (codeSection) codeSection.classList.remove("show");
      
      const sendBtn = document.getElementById("sendCodeBtn");
      if (sendBtn) {
        sendBtn.style.display = "flex";
        sendBtn.disabled = false;
      }
      
      sessionStorage.removeItem('changePasswordEmail');
      sessionStorage.removeItem('changePasswordNew');
    }
  } else {
    showNotification(result.message || "Code incorrect", "error");
  }
}

// ================= METTRE À JOUR LE PROFIL =================
function updateProfile() {
  const newName = document.getElementById("profileName").value.trim();
  const newEmail = document.getElementById("profileEmail").value.trim();
  
  if (!newName) {
    showNotification("Le nom ne peut pas être vide", "error");
    return;
  }
  
  if (!newEmail) {
    showNotification("L'email ne peut pas être vide", "error");
    return;
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(newEmail)) {
    showNotification("Email invalide", "error");
    return;
  }
  
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));
  const users = JSON.parse(localStorage.getItem("users")) || [];
  
  const existingUser = users.find(u => u.email === newEmail && u.id !== currentUser.id);
  if (existingUser) {
    showNotification("Cet email est déjà utilisé par un autre compte", "error");
    return;
  }
  
  const userIndex = users.findIndex(u => u.id === currentUser.id);
  if (userIndex !== -1) {
    users[userIndex].name = newName;
    users[userIndex].email = newEmail;
    localStorage.setItem("users", JSON.stringify(users));
    
    currentUser.name = newName;
    currentUser.email = newEmail;
    localStorage.setItem("currentUser", JSON.stringify(currentUser));
    
    showNotification("Profil mis à jour avec succès !", "success");
    
    setTimeout(() => {
      loadUserInfo();
    }, 500);
  }
}

// ================= INIT =================
document.addEventListener("DOMContentLoaded", () => {
  const currentUser = localStorage.getItem("currentUser");
  if (!currentUser) {
    window.location.href = "index.html";
    return;
  }
  
  loadUserInfo();
});

// ================= NOTIFICATION =================
function showNotification(message, type) {
  const colors = { success: "#22c55e", error: "#ef4444", info: "#3b82f6", warning: "#f59e0b" };
  const icons = {
    success: "fa-check-circle",
    error: "fa-exclamation-circle",
    info: "fa-info-circle",
    warning: "fa-triangle-exclamation"
  };
  
  const notification = document.createElement("div");
  notification.innerHTML = `<i class="fa ${icons[type]}"></i> <span>${message}</span>`;
  notification.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    background: ${colors[type]};
    color: white;
    padding: 12px 20px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    gap: 10px;
    z-index: 9999;
    animation: slideIn 0.3s ease;
    font-family: 'Inter', sans-serif;
  `;
  document.body.appendChild(notification);
  setTimeout(() => notification.remove(), 3000);
}

// Exposer les fonctions
window.updateProfile = updateProfile;
window.sendChangePasswordCode = sendChangePasswordCode;
window.resendChangePasswordCode = resendChangePasswordCode;
window.confirmChangePassword = confirmChangePassword;