# Commandes de développement local, et mise en ligne sur le serveur (docs/136) : les images
# sont construites par GitHub Actions, `make deploy` les fait tourner sur le serveur.

SHELL := /bin/bash
PG_BIN ?= $(shell brew --prefix postgresql@17 2>/dev/null)/bin

# Le serveur de jobA1 (VPS Infomaniak). Changeable à la volée :
#   make deploy SERVER=ubuntu@1.2.3.4 SSH_KEY=~/.ssh/autre_cle
SERVER ?= ubuntu@179.237.122.64
SSH_KEY ?= ~/.ssh/jobbot
REMOTE_DIR ?= joba1
PROD := SERVER=$(SERVER) SSH_KEY=$(SSH_KEY) REMOTE_DIR=$(REMOTE_DIR) bash deploy/prod/mac.sh

.PHONY: deploy deploy-install prod-etat prod-logs prod-ssh prod-reglages prod-mot-de-passe prod-sauvegardes prod-restaurer
.PHONY: geonames-maj setup migrate update dev demo demo-image demo-image-stop test lint openapi check-openapi check mesure-pourquoi extension changelog changelog-check decisions audit-telephone audit-controles audit-grille audit-panneaux audit-rendez-vous audit-libelle audit-menu audit-tri test-affichage poids css-inutilise code-mort test-journal-caddy

setup: ## installe les dépendances et crée les bases jobbot et jobbot_test
	@command -v uv >/dev/null || { echo "uv manquant : brew install uv"; exit 1; }
	@test -x "$(PG_BIN)/psql" || { echo "PostgreSQL manquant : brew install postgresql@17 && brew services start postgresql@17"; exit 1; }
	@test -f .env || cp .env.example .env
	cd backend && uv sync
	cd frontend && npm install
	@for db in jobbot jobbot_test; do \
		"$(PG_BIN)/psql" -d postgres -Atc "SELECT 1 FROM pg_database WHERE datname = '$$db'" | grep -q 1 \
			|| { "$(PG_BIN)/createdb" $$db && echo "base $$db créée"; }; \
	done
	@mkdir -p data

migrate: ## applique les migrations
	cd backend && uv run jobbot migrate

check: ## vérifie configuration et base
	cd backend && uv run jobbot check

update: ## met la plateforme à jour : maintenance annoncée, git pull, dépendances, migrations (docs/79)
	@cd backend && uv run jobbot maintenance on "Mise à jour de jobA1" \
		|| echo "(maintenance pas annoncée : version d'avant 0.65)"
	git pull --ff-only
	cd backend && uv sync
	cd frontend && npm install --no-audit --no-fund
	cd backend && uv run jobbot migrate
	cd backend && uv run jobbot maintenance off
	@echo "Mise à jour faite. Redémarre make dev (Ctrl-C, puis make dev) pour charger la nouvelle version ; si la base a changé, la page de maintenance reste affichée jusque-là."
	@echo "En cas d'échec d'une étape : la maintenance reste annoncée ; « cd backend && uv run jobbot maintenance off » la lève."

dev: ## lance api + worker + frontend (http://localhost:5173), Ctrl-C arrête tout
	@trap 'kill 0' INT TERM EXIT; \
	(cd backend && uv run jobbot api) & \
	(cd backend && uv run jobbot worker) & \
	(cd frontend && npm run dev) & \
	wait

# Démo en local (docs/72, complément 0.59.1) : sa propre base, des données fictives recalées
# sur le jour, et ses propres ports (API 8200, interface 5200), à côté de make dev. Ni IA, ni
# boîte e-mail, ni notifications, ni worker.
DEMO_DB := jobbot_demo
DEMO_ENV := JOBBOT_DEMO=true JOBBOT_DATABASE_URL=postgresql+psycopg://localhost:5432/$(DEMO_DB) \
	JOBBOT_API_PORT=8200 JOBBOT_ANTHROPIC_API_KEY= JOBBOT_IMAP_USER= JOBBOT_IMAP_PASSWORD= \
	JOBBOT_NTFY_TOPIC= JOBBOT_STORAGE_PATH=../data/demo
DEMO_OPEN ?= open

demo: ## démo en local, données fictives (http://localhost:5200), Ctrl-C arrête tout
	@"$(PG_BIN)/psql" -d postgres -Atc "SELECT 1 FROM pg_database WHERE datname = '$(DEMO_DB)'" \
		| grep -q 1 || { "$(PG_BIN)/createdb" $(DEMO_DB) && echo "base $(DEMO_DB) créée"; }
	cd backend && $(DEMO_ENV) uv run jobbot migrate && $(DEMO_ENV) uv run jobbot demo-seed
	@trap 'kill 0' INT TERM EXIT; \
	(cd backend && $(DEMO_ENV) uv run jobbot api) & \
	(cd frontend && JOBBOT_DEV_API_URL=http://127.0.0.1:8200 npm run dev -- --port 5200) & \
	(until curl -sf -o /dev/null http://localhost:5200; do sleep 1; done; $(DEMO_OPEN) http://localhost:5200) & \
	wait

# La démo en ligne (docs/77) essayée sur ton ordinateur, dans Docker, comme sur le serveur.
DEMO_LOCAL := cd deploy/demo && DEMO_DOMAIN=http://localhost DEMO_HTTP_PORT=8280 DEMO_HTTPS_PORT=8643 \
	DEMO_PUBLIC_URL=http://localhost:8280 docker compose -p joba1-demo-local

demo-image: changelog ## la démo en ligne dans Docker, sur http://localhost:8280 (make demo-image-stop pour l'arrêter)
	$(DEMO_LOCAL) up -d --build --wait
	@echo "Démo : http://localhost:8280"

demo-image-stop: ## arrête la démo Docker locale et efface ses données
	$(DEMO_LOCAL) down -v

test: test-audit changelog-check ## tests backend (base jobbot_test), frontend, audit des règles et historique
	cd backend && uv run pytest
	cd frontend && npm run -s test && npm run -s typecheck && npm run -s poids

test-audit: ## les audits trouvent ce qu'ils doivent trouver : texte collé au bord, débordement et cibles sur téléphone (navigateur requis)
	cd backend && uv run --with playwright --with pytest --with fonttools --with brotli pytest -q ../frontend/scripts/test_regles.py ../frontend/scripts/test_telephone.py ../frontend/scripts/test_controles.py

# Les mêmes contrôles que la CI (tests.yml, audit-telephone.yml, affichage.yml), à lancer avant chaque push : interface, historique,
# puis les audits ordinateur et téléphone sur la démo déjà lancée (make demo ; DEMO_URL). Tout est lancé même après
# un échec, comme dans la CI, et la commande échoue à la fin s'il y en a eu un. Le test d'affichage lance sa propre démo
# à heure figée (base jobbot_e2e, ports 8300 et 5300 ; E2E_DATABASE_URL).
audits-ci: ## avant chaque push : tests, types, lint, poids (et son écart avec main), historique, puis tous les audits CI ordinateur et téléphone (DEMO_URL)
	@echec=0; \
	for etape in "cd frontend && npm run -s test" "cd frontend && npm run -s typecheck" "cd frontend && npm run -s lint" \
		"cd frontend && npm run -s poids:ci" "sh frontend/scripts/poids-delta.sh" "$(MAKE) -s changelog-check" "$(MAKE) -s i18n-check" "$(MAKE) -s test-audit" \
		"AUDIT_FORMAT=telephone $(MAKE) -s -k audit-telephone audit-grille audit-controles audit-rendez-vous audit-menu audit-libelle audit-tri" \
		"AUDIT_FORMAT=ordinateur $(MAKE) -s -k audit-grille audit-controles audit-panneaux audit-rendez-vous audit-menu audit-libelle audit-tri" \
		"$(MAKE) -s test-affichage"; do \
		echo "== $$etape"; sh -c "$$etape" || { echo "ÉCHEC : $$etape"; echec=1; }; \
	done; exit $$echec

audit-telephone: ## l'audit téléphone sur la démo (320, 360, 390 px ; DEMO_URL, par défaut http://localhost:5200)
	cd backend && uv run --with playwright python ../frontend/scripts/telephone.py $(or $(DEMO_URL),http://localhost:5200)

audit-grille: ## grille de 4, alignements et cibles de 44 px sur les écrans téléphone du lot 18 (audit-grille.js, 390 px ; DEMO_URL)
	cd backend && uv run --with playwright python ../frontend/scripts/grille.py $(or $(DEMO_URL),http://localhost:5200)

audit-controles: ## rangées de contrôles de même hauteur et listes dont le texte ne passe pas sous le chevron (1440, 320, 360, 390 px ; DEMO_URL)
	cd backend && uv run --with playwright python ../frontend/scripts/controles.py $(or $(DEMO_URL),http://localhost:5200)

audit-panneaux: ## panneau « Ajouter » : fenêtre modale, focus gardé, Échap et clic à l'extérieur, focus rendu au bouton (1440 px ; DEMO_URL)
	cd backend && uv run --with playwright python ../frontend/scripts/panneaux.py $(or $(DEMO_URL),http://localhost:5200)

audit-rendez-vous: ## « Nouveau rendez-vous » : choix de la date sans défilement horizontal (1440 à 320 px), ajout annoncé et sélectionné, échec jamais silencieux (DEMO_URL)
	cd backend && uv run --with playwright python ../frontend/scripts/rendezvous.py $(or $(DEMO_URL),http://localhost:5200)

audit-menu: ## menu « Candidatures » depuis Mes alertes, Préparer et Relances : la liste des offres (1440 et 390 px ; DEMO_URL)
	cd backend && uv run --with playwright python ../frontend/scripts/menu.py $(or $(DEMO_URL),http://localhost:5200)

audit-libelle: ## libellé flottant des champs : bordure interrompue, aucun trait derrière les lettres (repos, focus, erreur ; clair et sombre ; DEMO_URL)
	cd backend && uv run --with playwright --with pillow python ../frontend/scripts/libelle.py $(or $(DEMO_URL),http://localhost:5200)

test-affichage: ## test d'affichage (frontend/e2e) : 8 écrans × 4 formats, captures de référence et contrôles a à h, démo à heure figée ; ARGS=--update-snapshots pour reprendre les références
	sh scripts/affichage.sh $(ARGS)

audit-tri: ## trier 3 offres (garder, écarter, garder) : boutons, clavier, « Annuler », « C’est trié ! » (390 et 1440 px ; DEMO_URL)
	cd backend && uv run --with playwright python ../frontend/scripts/tri.py $(or $(DEMO_URL),http://localhost:5200)

changelog: ## assemble CHANGELOG.md depuis changelog.d/ (hors de git ; numéros dans l'ordre des fusions)
	python3 scripts/changelog.py

decisions: ## assemble docs/mobile/DECISIONS.md depuis docs/decisions/ (hors de git)
	python3 scripts/decisions.py

changelog-check: ## vérifie les fichiers de changelog.d/ et de docs/decisions/, l'assemblage et les numéros de docs/
	python3 -m unittest discover -s scripts -q
	python3 scripts/changelog.py --check
	python3 scripts/decisions.py --check
	python3 scripts/docs_numeros.py

i18n-check: ## les catalogues de langue : complets, variables, pluriels, pas de « ß », glossaire de docs/i18n/ (docs/147)
	cd frontend && node scripts/i18n-check.mjs

poids: ## le budget de poids : JS, CSS et images, brut, gzip et brotli (docs/performance.md)
	cd frontend && npm run -s poids

css-inutilise: ## le CSS inutilisé sur Accueil, Candidatures et Bilan (couverture de Chrome ; DEMO_URL d'un build servi, docs/performance.md ; ARGS=--strict échoue s'il reste une règle « à retirer »)
	cd frontend && node scripts/css-inutilise.mjs $(or $(DEMO_URL),http://localhost:4173) $(ARGS)

code-mort: ## le code mort, bloquant comme en CI : knip (interface) et vulture avec ses exceptions (scripts/code_mort_serveur.py) ; le CSS : make css-inutilise ARGS=--strict
	cd frontend && npx knip --no-progress
	python3 scripts/code_mort_serveur.py --strict

lint: ## ruff, mypy, eslint
	cd backend && uv run ruff check . && uv run ruff format --check . && uv run mypy src tests
	cd frontend && npm run -s lint

test-journal-caddy: ## le journal d'accès de Caddy masque les identifiants et la query string (caddy requis ; CADDY=…)
	sh deploy/test-journal-caddy.sh

geonames-maj: ## met à jour, à la main, les numéros postaux suisses du filtre Distance (GeoNames, une fois par an) : make geonames-maj COMMIT=…
	sh scripts/geonames_maj.sh "$(COMMIT)"

openapi: ## régénère le contrat OpenAPI et les types du frontend
	cd backend && uv run jobbot openapi > ../frontend/src/api/openapi.json
	cd frontend && npm run -s openapi

check-openapi: openapi ## échoue si les types du frontend ne correspondent plus au backend
	git diff --exit-code -- frontend/src/api

# Seulement ce que l'extension utilise : ni le relevé de Job-Room, ni le script de relevé, ni
# les textes de la boutique (docs/71 §6).
EXTENSION_FILES := manifest.json background.js popup.html popup.css popup.js fill.js fill-job-room.js annonce.js alert-selectors.js alertes.js page-joba1.js figtree.woff2 icons

extension: ## paquet de l'extension pour la boutique de Mozilla (extension/web-ext-artifacts/)
	cd extension && mkdir -p web-ext-artifacts \
		&& version=$$(node -p "require('./manifest.json').version") \
		&& rm -f web-ext-artifacts/joba1-$$version.zip \
		&& zip -q -X -r web-ext-artifacts/joba1-$$version.zip $(EXTENSION_FILES) \
		&& echo "extension/web-ext-artifacts/joba1-$$version.zip"

# ---------- Le serveur (docs/136) : depuis le Mac ----------

deploy: ## met le serveur à jour : le dernier commit de main dont tests et images ont réussi (REF=… pour un autre)
	@$(PROD) deploy

deploy-install: ## première installation sur le serveur : make deploy-install DOMAIN=app.joba1.ch
	@DOMAIN=$(DOMAIN) $(PROD) install

prod-etat: ## état de la plateforme et de la démo sur le serveur, mémoire et disque
	@$(PROD) etat

prod-logs: ## journal en direct (SERVICES="api worker web" par défaut)
	@SERVICES="$(SERVICES)" $(PROD) logs

prod-ssh: ## ouvre un terminal sur le serveur
	@$(PROD) ssh

prod-reglages: ## modifie les réglages de la plateforme (jobbot.env), puis relance l'API et le worker
	@$(PROD) reglages

prod-mot-de-passe: ## crée le compte de l'exploitant ou change son mot de passe
	@$(PROD) mot-de-passe

mesure-pourquoi: ## coût de la ligne « Pourquoi » du CV (cv-v2 contre cv-v1) sur 5 CV fictifs, avec la clé de l'IA du .env (payant, hors plafond ; chiffres seulement)
	cd backend && uv run jobbot mesure-pourquoi --lancer

prod-comparer-notes: ## notes score-v7 et score-v8 du même lot d'offres du serveur, côte à côte (LIMIT=20 ; rien n'est écrit dans les notes)
	@LIMIT="$(LIMIT)" $(PROD) comparer-notes

prod-sauvegardes: ## copie les sauvegardes du serveur sur le Mac, puis efface les copies de plus de 6 mois (DEST=…, par défaut ~/Documents/joba1-sauvegardes-serveur)
	@DEST="$(DEST)" $(PROD) sauvegardes

prod-restaurer: ## remet la plateforme du serveur à une sauvegarde : make prod-restaurer FICHIER=…
	@FICHIER="$(FICHIER)" $(PROD) restaurer
