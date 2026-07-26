# Auto Accessoire

Application web de gestion pour un commerce d'accessoires automobiles : stock, ventes, crédits clients, fournisseurs, alertes et suivi des profits. Interface entièrement en français, en HTML/CSS/JavaScript pur (aucun framework, aucun serveur requis).

## Fonctionnalités

- **Authentification** — inscription, connexion, mot de passe oublié, compte de démonstration (`index.html`)
- **Dashboard** — vue d'ensemble de l'activité (`dashboard.html`)
- **Gestion du stock** — ajout, modification, suivi des produits (`stock.html`)
- **Ventes** — enregistrement et historique des ventes (`ventes.html`)
- **Crédits** — suivi des paiements à crédit des clients (`credit.html`)
- **Fournisseurs** — gestion des fournisseurs et achats (`fournisseurs.html`)
- **Profit** — calcul et visualisation des bénéfices (`profit.html`)
- **Alertes** — notifications de stock bas (`notifications.html`)
- **Paramètres** — configuration du compte (`parametre.html`)
- **Thème clair / sombre** avec mémorisation du choix
- **PWA** — installable et utilisable hors-ligne grâce au service worker (`sw.js`) et au `manifest.json`

## Structure du projet

```
autoacc/
├── index.html              # Page de connexion / inscription
├── dashboard.html
├── stock.html
├── ventes.html
├── credit.html
├── fournisseurs.html
├── profit.html
├── notifications.html
├── parametre.html
├── manifest.json            # Configuration PWA
├── sw.js                     # Service worker (cache / hors-ligne)
├── css/
│   └── style.css             # Styles de l'ensemble de l'application
└── js/
    ├── auth.js                # Authentification et gestion des comptes
    ├── utils.js                # Fonctions utilitaires (utilisateur courant, etc.)
    ├── theme.js                # Gestion du thème clair/sombre
    ├── app.js                  # Logique commune
    ├── dashboard.js
    ├── stock.js
    ├── ventes.js
    ├── credit.js
    ├── fournisseurs.js
    ├── profit.js
    ├── notifications.js
    └── parametre.js
```

## Technologies

- HTML5 / CSS3
- JavaScript (vanilla, sans framework)
- [Font Awesome](https://fontawesome.com/) pour les icônes
- Police [Inter](https://fonts.google.com/specimen/Inter) (Google Fonts)
- `localStorage` pour la persistance des données (aucune base de données ni backend)

## Installation et utilisation

Aucune installation n'est nécessaire, le projet est 100 % frontend.

1. Télécharger ou cloner le projet
2. Ouvrir `index.html` dans un navigateur (double-clic, ou via un petit serveur local pour un meilleur support PWA, par exemple `npx serve .` ou l'extension "Live Server" de VS Code)
3. Se connecter avec le compte de démonstration, ou créer un nouveau compte

### Compte de démonstration

| Email | Mot de passe |
|---|---|
| `admin@auto.com` | `admin123` |

## Stockage des données

Toutes les données (comptes, produits, ventes, crédits, fournisseurs, alertes) sont stockées localement dans le `localStorage` du navigateur, par utilisateur. Il n'y a pas de serveur ni de base de données externe : les données restent sur l'appareil et le navigateur utilisés.

⚠️ Vider les données du site dans le navigateur supprime définitivement les données de l'application.

## Notes

- Projet conçu pour fonctionner hors-ligne une fois chargé une première fois (grâce au service worker).
- Le thème (clair/sombre) et les préférences sont mémorisés automatiquement.
