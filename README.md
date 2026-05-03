# 🌳 Family Tree App

Une application web interactive pour construire et visualiser votre arbre familial en temps réel.

![Python](https://img.shields.io/badge/Python-3.12-blue?logo=python)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111-green?logo=fastapi)
![D3.js](https://img.shields.io/badge/D3.js-7.9-orange?logo=d3.js)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker)

---

## ✨ Fonctionnalités

- ➕ Ajouter des personnes (nom, genre, année de naissance)
- 🔗 Créer des relations familiales (père, mère, fils, fille, oncle, tante, cousin...)
- 🌳 **Vue arbre hiérarchique vertical** avec bandes de génération animées
- 🔀 **Vue graphe libre** interactive (nœuds déplaçables)
- 💾 Persistance automatique en JSON
- 🗑 Suppression de membres

---

## 🛠 Prérequis

- [Docker](https://docs.docker.com/get-docker/) + [Docker Compose](https://docs.docker.com/compose/install/)
- Un navigateur web

> **Windows / WSL** : l'application tourne dans un conteneur Docker dans WSL, aucune installation Python requise sur la machine hôte.

---

## 🚀 Installation & Lancement

### 1. Cloner le repo

```bash
git clone https://github.com/aminebouz/family-tree.git
cd family-tree
```

### 2. Créer les dossiers de données

```bash
mkdir -p data output
```

### 3. Builder et lancer

```bash
docker compose up --build
```

### 4. Ouvrir l'application

```
http://localhost:8000
```

> Le premier build télécharge l'image Python et installe les dépendances (~2 min). Les lancements suivants sont instantanés.

---

## 📁 Structure du projet

```
family-tree/
├── backend/
│   ├── app/
│   │   ├── family_tree.py   # Logique métier
│   │   ├── models.py        # Modèles de données & relations
│   │   └── storage.py       # Persistance JSON
│   ├── main.py              # API FastAPI
│   └── requirements.txt
├── frontend/
│   ├── index.html           # Interface utilisateur
│   ├── app.js               # Logique D3.js & appels API
│   └── style.css            # Thème dark
├── data/                    # Données persistantes (ignoré par git)
├── docker-compose.yml
└── Dockerfile
```

---

## 🧭 Utilisation

### Ajouter une personne
1. Onglet **Personne** → renseigner le nom, genre et année de naissance (optionnel)
2. Cliquer **➕ Ajouter**

### Créer une relation
1. Onglet **Relation** → choisir Personne A, le type de lien, Personne B
2. Cliquer **🔗 Lier**
3. La relation **inverse est automatique** (ex : si A est père de B → B est automatiquement enfant de A)

### Visualisation
| Bouton | Vue |
|--------|-----|
| 🌳 Arbre | Arbre hiérarchique vertical par génération |
| 🔀 Graphe | Graphe libre avec nœuds déplaçables |

> 💡 La vue **Arbre** se construit à partir des relations `père`, `mère`, `fils`, `fille`, `grand-père`, `grand-mère`. Les autres relations (oncle, cousin...) apparaissent en vue **Graphe**.

---

## 🔗 Relations supportées

| Relation | Inverse automatique |
|----------|-------------------|
| père / mère | enfant |
| fils / fille | parent |
| grand-père / grand-mère | petit-enfant |
| petit-fils / petite-fille | grand-parent |
| oncle / tante | neveu/nièce |
| neveu / nièce | oncle/tante |
| frère / sœur | frère/sœur |
| mari / femme | femme/mari |
| cousin / cousine | cousin/cousine |

---

## 🐳 Commandes Docker utiles

```bash
# Lancer en arrière-plan
docker compose up -d

# Voir les logs
docker compose logs -f

# Arrêter
docker compose down

# Rebuilder après modification du code
docker compose up --build
```

---

## 🛠 Stack technique

| Couche | Technologie |
|--------|-------------|
| Backend | Python 3.12 + FastAPI |
| Frontend | HTML / CSS / JavaScript vanilla |
| Visualisation | D3.js v7 |
| Persistance | JSON (fichier local) |
| Déploiement | Docker + Docker Compose |

---
