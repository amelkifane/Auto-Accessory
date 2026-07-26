// ================= AUTHENTIFICATION SYSTEM =================

let users = JSON.parse(localStorage.getItem("users")) || [];

let pendingSignup = null;
let pendingReset = null;
let pendingChange = null;
let currentAction = null;

// ================= HELPER =================
function getUserDataKey(userId, type) {
  return `user_${userId}_${type}`;
}

// ================= ADMIN PAR DÉFAUT =================
if (users.length === 0) {
  const adminId = Date.now();
  users.push({
    id: adminId,
    name: "Administrateur",
    email: "admin@auto.com",
    password: btoa("admin123"),
    createdAt: new Date().toISOString(),
  });
  localStorage.setItem("users", JSON.stringify(users));

  [
    "products",
    "sales",
    "fournisseurs",
    "achats",
    "alerts",
    "deletedAlerts",
  ].forEach((t) => {
    localStorage.setItem(getUserDataKey(adminId, t), JSON.stringify([]));
  });
}

// ================= VÉRIFICATION (MODE DÉMO - 100% FRONTEND) =================
// Projet frontend only : aucun serveur d'email n'est appelé.
// Un code est généré localement et affiché directement à l'écran.
function generateDemoCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function showDemoVerificationCode(code) {
  const existing = document.getElementById("demoCodeBox");
  if (existing) existing.remove();
  const box = document.createElement("div");
  box.id = "demoCodeBox";
  box.innerHTML = `
    <i class="fa fa-shield-halved" style="font-size:22px; flex-shrink:0;"></i>
    <div style="flex:1;">
      <div style="font-size:11px; opacity:.85; margin-bottom:2px;">Mode démo (projet frontend) — aucun email n'est envoyé</div>
      <div style="font-size:12px; opacity:.95;">Votre code de vérification :</div>
      <div style="font-size:26px; font-weight:800; letter-spacing:6px;">${code}</div>
    </div>
    <button onclick="document.getElementById('demoCodeBox').remove()" style="background:rgba(255,255,255,.2); border:none; color:white; width:26px; height:26px; border-radius:50%; cursor:pointer; flex-shrink:0;">&times;</button>`;
  box.style.cssText = `position:fixed; top:20px; left:50%; transform:translateX(-50%); display:flex; align-items:center; gap:12px; background:linear-gradient(135deg,#DC143C,#a30f2e); color:white; padding:14px 18px; border-radius:14px; z-index:99999; box-shadow:0 10px 30px rgba(0,0,0,.35); font-family:'Inter',sans-serif; max-width:92vw;`;
  document.body.appendChild(box);
  setTimeout(() => {
    if (document.getElementById("demoCodeBox")) box.remove();
  }, 20000);
}

async function sendVerificationCode(email, type) {
  await new Promise((r) => setTimeout(r, 350)); // simule une latence réseau
  const code = generateDemoCode();
  localStorage.setItem(
    `verif_${type}_${email}`,
    JSON.stringify({ code, expires: Date.now() + 10 * 60 * 1000 }),
  );
  showDemoVerificationCode(code);
  return { success: true, message: "Code généré (mode démo)" };
}

async function verifyCode(email, code, type) {
  await new Promise((r) => setTimeout(r, 250));
  const raw = localStorage.getItem(`verif_${type}_${email}`);
  if (!raw) {
    return { success: false, message: "Aucun code en attente, redemandez-en un" };
  }
  const stored = JSON.parse(raw);
  if (Date.now() > stored.expires) {
    localStorage.removeItem(`verif_${type}_${email}`);
    return { success: false, message: "Code expiré, redemandez-en un" };
  }
  if (code !== stored.code) {
    return { success: false, message: "Code incorrect" };
  }
  localStorage.removeItem(`verif_${type}_${email}`);
  return { success: true, message: "Code vérifié" };
}

// ================= NOTIFICATION =================
function showNotification(msg, type) {
  const colors = {
    success: "#22c55e",
    error: "#ef4444",
    info: "#3b82f6",
    warning: "#f59e0b",
  };
  const icons = {
    success: "fa-check-circle",
    error: "fa-exclamation-circle",
    info: "fa-info-circle",
    warning: "fa-triangle-exclamation",
  };
  const div = document.createElement("div");
  div.innerHTML = `<i class="fa ${icons[type]}"></i> ${msg}`;
  div.style.cssText = `position:fixed; bottom:20px; right:20px; background:${colors[type]}; color:white; padding:12px 20px; border-radius:10px; display:flex; align-items:center; gap:10px; z-index:9999; animation:slideIn 0.3s ease; font-family:'Inter';`;
  document.body.appendChild(div);
  setTimeout(() => div.remove(), 3000);
}

// ================= FORMULAIRES =================
function showLoginForm() {
  const loginForm = document.getElementById("loginForm");
  const signupForm = document.getElementById("signupForm");
  if (loginForm) loginForm.classList.add("active");
  if (signupForm) signupForm.classList.remove("active");
  clearErrors();
  closeAllModals();
}

function showSignupForm() {
  const loginForm = document.getElementById("loginForm");
  const signupForm = document.getElementById("signupForm");
  if (signupForm) signupForm.classList.add("active");
  if (loginForm) loginForm.classList.remove("active");
  clearErrors();
  closeAllModals();
}

function clearErrors() {
  document.querySelectorAll(".auth-error, .auth-success").forEach((el) => {
    el.classList.remove("show");
    el.innerHTML = "";
  });
}

function togglePassword(inputId, icon) {
  const input = document.getElementById(inputId);
  if (!input) return;
  if (input.type === "password") {
    input.type = "text";
    icon.classList.remove("fa-eye-slash");
    icon.classList.add("fa-eye");
  } else {
    input.type = "password";
    icon.classList.remove("fa-eye");
    icon.classList.add("fa-eye-slash");
  }
}

// ================= LOGIN =================
function handleLogin() {
  const email = document.getElementById("loginEmail").value.trim();
  const pwd = document.getElementById("loginPassword").value;
  const errDiv = document.getElementById("loginError");

  errDiv.classList.remove("show");
  errDiv.innerHTML = "";

  if (!email || !pwd) {
    errDiv.innerHTML = "Veuillez remplir tous les champs";
    errDiv.classList.add("show");
    return;
  }

  const user = users.find((u) => u.email === email);
  if (!user || atob(user.password) !== pwd) {
    errDiv.innerHTML = "Email ou mot de passe incorrect";
    errDiv.classList.add("show");
    return;
  }

  localStorage.setItem(
    "currentUser",
    JSON.stringify({ id: user.id, name: user.name, email: user.email }),
  );
  showNotification(`✅ Bienvenue ${user.name} !`, "success");
  setTimeout(() => (window.location.href = "dashboard.html"), 800);
}

// ================= SIGNUP =================
async function handleSignup() {
  const name = document.getElementById("signupName").value.trim();
  const email = document.getElementById("signupEmail").value.trim();
  const pwd = document.getElementById("signupPassword").value;
  const confirm = document.getElementById("signupConfirmPassword").value;
  const errDiv = document.getElementById("signupError");

  errDiv.classList.remove("show");
  errDiv.innerHTML = "";

  if (!name || !email || !pwd || !confirm) {
    errDiv.innerHTML = "Veuillez remplir tous les champs";
    errDiv.classList.add("show");
    return;
  }
  if (pwd.length < 6) {
    errDiv.innerHTML = "Mot de passe trop court (minimum 6 caractères)";
    errDiv.classList.add("show");
    return;
  }
  if (pwd !== confirm) {
    errDiv.innerHTML = "Les mots de passe ne correspondent pas";
    errDiv.classList.add("show");
    return;
  }
  if (users.find((u) => u.email === email)) {
    errDiv.innerHTML = "Cet email est déjà utilisé";
    errDiv.classList.add("show");
    return;
  }

  showNotification("📧 Envoi du code de vérification...", "info");
  const res = await sendVerificationCode(email, "signup");

  if (res.success) {
    pendingSignup = { name, email, password: pwd };
    currentAction = "signup";
    showVerificationModal("signup");
    showNotification("✅ Code envoyé à votre adresse email", "success");
  } else {
    errDiv.innerHTML = res.message;
    errDiv.classList.add("show");
  }
}

// ================= CHANGEMENT MOT DE PASSE (PARAMETRES) =================
async function sendChangePasswordCode(email, newPassword) {
  if (!email) {
    showNotification("Email non trouvé", "error");
    return false;
  }

  if (!newPassword || newPassword.length < 6) {
    showNotification("Mot de passe trop court (minimum 6 caractères)", "error");
    return false;
  }

  pendingChange = { email, newPassword };
  currentAction = "change";

  showNotification("📧 Envoi du code de vérification...", "info");
  const res = await sendVerificationCode(email, "change");

  if (res.success) {
    showNotification("✅ Code envoyé à votre adresse email", "success");
    return true;
  } else {
    showNotification(res.message || "Erreur d'envoi", "error");
    pendingChange = null;
    currentAction = null;
    return false;
  }
}

async function confirmChangePassword(code) {
  if (!code) {
    showNotification("Veuillez entrer le code de vérification", "error");
    return false;
  }

  if (!pendingChange || currentAction !== "change") {
    showNotification("Aucune demande de changement en cours", "error");
    return false;
  }

  const res = await verifyCode(pendingChange.email, code, "change");

  if (res.success) {
    const currentUser = JSON.parse(localStorage.getItem("currentUser"));
    const usersList = JSON.parse(localStorage.getItem("users")) || [];

    const userIndex = usersList.findIndex((u) => u.id === currentUser.id);
    if (userIndex !== -1) {
      usersList[userIndex].password = btoa(pendingChange.newPassword);
      localStorage.setItem("users", JSON.stringify(usersList));

      showNotification("✅ Mot de passe modifié avec succès !", "success");

      pendingChange = null;
      currentAction = null;
      return true;
    }
  } else {
    showNotification(res.message || "Code incorrect", "error");
  }
  return false;
}

function resetChangePassword() {
  pendingChange = null;
  currentAction = null;
}

// ================= MODALES =================
function showVerificationModal(type) {
  const modal = document.getElementById("verificationModal");
  if (!modal) return;

  const title = modal.querySelector(".modal-header h3");
  const text = modal.querySelector(".modal-body p");

  if (type === "signup") {
    if (title) title.innerHTML = "Confirmation d'inscription";
    if (text)
      text.innerHTML =
        "Entrez le code affiché à l'écran pour valider votre inscription";
  } else if (type === "reset") {
    if (title) title.innerHTML = "Réinitialisation du mot de passe";
    if (text)
      text.innerHTML =
        "Entrez le code affiché à l'écran pour réinitialiser votre mot de passe";
  } else if (type === "change") {
    if (title) title.innerHTML = "Changement du mot de passe";
    if (text)
      text.innerHTML =
        "Entrez le code affiché à l'écran pour confirmer le changement";
  }

  modal.style.display = "flex";
  const codeInput = document.getElementById("verificationCode");
  if (codeInput) codeInput.value = "";
}

function closeVerificationModal() {
  const modal = document.getElementById("verificationModal");
  if (modal) modal.style.display = "none";
}

function showForgotPasswordModal() {
  const modal = document.getElementById("forgotPasswordModal");
  if (modal) modal.style.display = "flex";
}

function closeForgotPasswordModal() {
  const modal = document.getElementById("forgotPasswordModal");
  if (modal) modal.style.display = "none";
}

function showResetPasswordModal() {
  const modal = document.getElementById("resetPasswordModal");
  if (modal) modal.style.display = "flex";
}

function closeResetPasswordModal() {
  const modal = document.getElementById("resetPasswordModal");
  if (modal) modal.style.display = "none";
}

function closeAllModals() {
  closeVerificationModal();
  closeForgotPasswordModal();
  closeResetPasswordModal();
}

// ================= CONFIRMATION CODE =================
async function confirmVerification() {
  const code = document.getElementById("verificationCode").value.trim();
  if (!code) {
    showNotification("Veuillez entrer le code de vérification", "error");
    return;
  }

  if (currentAction === "signup" && pendingSignup) {
    const res = await verifyCode(pendingSignup.email, code, "signup");
    if (res.success) {
      closeVerificationModal();
      const newId = Date.now();
      const newUser = {
        id: newId,
        name: pendingSignup.name,
        email: pendingSignup.email,
        password: btoa(pendingSignup.password),
        createdAt: new Date().toISOString(),
      };
      users.push(newUser);
      localStorage.setItem("users", JSON.stringify(users));

      [
        "products",
        "sales",
        "fournisseurs",
        "achats",
        "alerts",
        "deletedAlerts",
      ].forEach((t) => {
        localStorage.setItem(getUserDataKey(newId, t), JSON.stringify([]));
      });

      showNotification(
        "✅ Compte créé avec succès ! Redirection...",
        "success",
      );
      setTimeout(() => {
        showLoginForm();
        document.getElementById("loginEmail").value = pendingSignup.email;
        pendingSignup = null;
        currentAction = null;
      }, 1500);
    } else {
      showNotification(res.message, "error");
    }
  }

  if (currentAction === "reset" && pendingReset) {
    const res = await verifyCode(pendingReset.email, code, "reset");
    if (res.success) {
      closeVerificationModal();
      showResetPasswordModal();
    } else {
      showNotification(res.message, "error");
    }
  }

  if (currentAction === "change" && pendingChange) {
    const res = await verifyCode(pendingChange.email, code, "change");
    if (res.success) {
      closeVerificationModal();
      const currentUser = JSON.parse(localStorage.getItem("currentUser"));
      const usersList = JSON.parse(localStorage.getItem("users")) || [];

      const userIndex = usersList.findIndex((u) => u.id === currentUser.id);
      if (userIndex !== -1) {
        usersList[userIndex].password = btoa(pendingChange.newPassword);
        localStorage.setItem("users", JSON.stringify(usersList));

        showNotification("✅ Mot de passe modifié avec succès !", "success");

        // Réinitialiser les champs dans parametre.html
        const newPasswordInput = document.getElementById("newPassword");
        const confirmPasswordInput = document.getElementById("confirmPassword");
        const codeInput = document.getElementById("verificationCode");
        const codeSection = document.getElementById("codeSection");
        const sendBtn = document.getElementById("sendCodeBtn");

        if (newPasswordInput) newPasswordInput.value = "";
        if (confirmPasswordInput) confirmPasswordInput.value = "";
        if (codeInput) codeInput.value = "";
        if (codeSection) codeSection.classList.remove("show");
        if (sendBtn) {
          sendBtn.style.display = "flex";
          sendBtn.disabled = false;
        }

        pendingChange = null;
        currentAction = null;
      }
    } else {
      showNotification(res.message, "error");
    }
  }
}

async function resendVerificationCode() {
  if (currentAction === "signup" && pendingSignup) {
    const res = await sendVerificationCode(pendingSignup.email, "signup");
    showNotification(
      res.success ? "✅ Nouveau code envoyé" : res.message,
      res.success ? "success" : "error",
    );
  }
  if (currentAction === "reset" && pendingReset) {
    const res = await sendVerificationCode(pendingReset.email, "reset");
    showNotification(
      res.success ? "✅ Nouveau code envoyé" : res.message,
      res.success ? "success" : "error",
    );
  }
  if (currentAction === "change" && pendingChange) {
    const res = await sendVerificationCode(pendingChange.email, "change");
    showNotification(
      res.success ? "✅ Nouveau code envoyé" : res.message,
      res.success ? "success" : "error",
    );
  }
}

// ================= MOT DE PASSE OUBLIÉ =================
async function sendResetCode() {
  const email = document.getElementById("resetEmail").value.trim();
  if (!email) {
    showNotification("Veuillez entrer votre adresse email", "error");
    return;
  }

  const user = users.find((u) => u.email === email);
  if (!user) {
    showNotification("Aucun compte trouvé avec cet email", "error");
    return;
  }

  const res = await sendVerificationCode(email, "reset");
  if (res.success) {
    closeForgotPasswordModal();
    pendingReset = { email };
    currentAction = "reset";
    showVerificationModal("reset");
    showNotification("✅ Code envoyé à votre adresse email", "success");
  } else {
    showNotification(res.message, "error");
  }
}

function confirmResetPassword() {
  const newPwd = document.getElementById("newPasswordReset").value;
  const confirm = document.getElementById("confirmPasswordReset").value;

  if (!newPwd || !confirm) {
    showNotification("Veuillez remplir tous les champs", "error");
    return;
  }
  if (newPwd.length < 6) {
    showNotification("Mot de passe trop court (minimum 6 caractères)", "error");
    return;
  }
  if (newPwd !== confirm) {
    showNotification("Les mots de passe ne correspondent pas", "error");
    return;
  }
  if (!pendingReset) {
    showNotification("Aucune demande en cours", "error");
    return;
  }

  const idx = users.findIndex((u) => u.email === pendingReset.email);
  if (idx !== -1) {
    users[idx].password = btoa(newPwd);
    localStorage.setItem("users", JSON.stringify(users));
    closeResetPasswordModal();
    showNotification("✅ Mot de passe réinitialisé avec succès !", "success");
    setTimeout(() => {
      showLoginForm();
      pendingReset = null;
      currentAction = null;
    }, 1500);
  }
}

// ================= HELPERS GLOBAUX =================
function getCurrentUserId() {
  const cu = JSON.parse(localStorage.getItem("currentUser"));
  return cu ? cu.id : null;
}

function getCurrentUserName() {
  const cu = JSON.parse(localStorage.getItem("currentUser"));
  return cu ? cu.name : null;
}

function getCurrentUserEmail() {
  const cu = JSON.parse(localStorage.getItem("currentUser"));
  return cu ? cu.email : null;
}

function loadUserData(type) {
  const id = getCurrentUserId();
  if (!id) return [];
  const data = localStorage.getItem(`user_${id}_${type}`);
  return data ? JSON.parse(data) : [];
}

function saveUserData(type, data) {
  const id = getCurrentUserId();
  if (!id) return false;
  localStorage.setItem(`user_${id}_${type}`, JSON.stringify(data));
  return true;
}

function requireAuth() {
  if (!getCurrentUserId()) {
    window.location.href = "index.html";
    return false;
  }
  return true;
}

function logout() {
  localStorage.removeItem("currentUser");
  showNotification("Déconnexion réussie !", "info");
  setTimeout(() => (window.location.href = "index.html"), 500);
}

// ================= ANIMATION =================
const style = document.createElement("style");
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
`;
document.head.appendChild(style);

// ================= EXPORTS =================
window.showLoginForm = showLoginForm;
window.showSignupForm = showSignupForm;
window.togglePassword = togglePassword;
window.handleLogin = handleLogin;
window.handleSignup = handleSignup;
window.logout = logout;
window.loadUserData = loadUserData;
window.saveUserData = saveUserData;
window.requireAuth = requireAuth;
window.showForgotPasswordModal = showForgotPasswordModal;
window.closeForgotPasswordModal = closeForgotPasswordModal;
window.closeVerificationModal = closeVerificationModal;
window.closeResetPasswordModal = closeResetPasswordModal;
window.confirmVerification = confirmVerification;
window.resendVerificationCode = resendVerificationCode;
window.sendResetCode = sendResetCode;
window.confirmResetPassword = confirmResetPassword;
window.sendChangePasswordCode = sendChangePasswordCode;
window.confirmChangePassword = confirmChangePassword;
window.resetChangePassword = resetChangePassword;
window.getCurrentUserEmail = getCurrentUserEmail;
