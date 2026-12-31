# TaskFlow – Analiza i porównanie potoków CI/CD

Repozytorium zawiera część praktyczną oraz badawczą pracy magisterskiej poświęconej projektowaniu, wdrażaniu oraz porównaniu wydajności wybranych platform **CI/CD** (*Continuous Integration / Continuous Delivery*) z wykorzystaniem konteneryzacji i orkiestracji w środowisku **Docker Swarm**.

Projekt obejmuje pełną aplikację webową typu Kanban (**TaskFlow** – klon Trello w stylu *Modern Dark UI*) z bazą danych PostgreSQL, wieloetapowy potok DevSecOps, testy obciążeniowe i audyty UI oraz zautomatyzowane środowisko badawcze (`benchmarks/`) do testów syntetycznych i rzeczywistych.

---

## Status realizacji projektu (Etap konsultacyjny)

| Obszar projektu | Status | Opis |
| :--- | :---: | :--- |
| **Aplikacja (`frontend` + `backend` + DB)** | Zaimplementowano | React (Vite + Nginx), Node.js (Express), PostgreSQL 15, autoryzacja JWT + bcrypt, Drag & Drop |
| **Orkiestracja (`Docker Swarm`)** | Zaimplementowano | Klaster w pliku `docker-stack.yml` (sieć `overlay`, po 2 repliki backend/frontend, *Rolling Updates*) |
| **Testy i bezpieczeństwo (DevSecOps)** | Zaimplementowano | Jest + Supertest, `npm audit`, Trivy (CVE), Cypress E2E, Apache JMeter, Google Lighthouse |
| **Potok 1: Jenkins** | Zaimplementowano | Kontener lokalny, pełny `Jenkinsfile` z powiadomieniami Slack + zakończone badania |
| **Potok 2: GitHub Actions** | Zaimplementowano | Lokalny *self-hosted runner* (`.NET`), workflowy w `.github/workflows/` + zakończone badania |
| **Potok 3: GitLab CI/CD (GitLab Runner)** | Planowane | Kolejny etap porównania (lokalny agent w Go, egzekutor Docker) |
| **Potok 4: Woodpecker CI** | Planowane | Kolejny etap porównania (lekki serwer + agent w Go/SQLite) |
| **Badania porównawcze (`benchmarks`)** | W trakcie (2/4 platformy) | Zebrano komplet danych syntetycznych (10–100 kroków) i rzeczywistych dla **Jenkins** oraz **GitHub Actions** |

---

## Struktura repozytorium

```text
task-manager-cicd/
├── .github/workflows/   # Workflowy GitHub Actions (testy syntetyczne 10–100 oraz potok aplikacji)
├── backend/             # REST API (Node.js + Express), autoryzacja JWT, testy jednostkowe Jest
├── frontend/            # Aplikacja SPA (React + Vite) serwowana przez Nginx (reverse proxy)
├── e2e/                 # Konteneryzowane testy End-to-End w Cypress (tryb headless)
├── benchmarks/          # Generator potoków syntetycznych (Python) oraz konfiguracje dla 4 platform
│   ├── jenkins/         # Jenkinsfile.synthetic (10–100 kroków) oraz Jenkinsfile.app
│   ├── github/          # Wygenerowane szablony workflowów syntetycznych
│   ├── gitlab/          # Wygenerowane szablony dla GitLab CI/CD
│   ├── woodpecker/      # Wygenerowane szablony dla Woodpecker CI
│   └── generate_synthetic.py
├── Jenkinsfile          # Główny potok produkcyjny CI/CD dla Jenkinsa (z wdrożeniem na Swarm i Slack)
├── docker-compose.yml   # Konfiguracja środowiska lokalnego (development / testy)
└── docker-stack.yml     # Konfiguracja wdrożeniowa dla klastra Docker Swarm (stos `taskflow`)
```

---

## Stos technologiczny

* **Backend:** Node.js, Express, JWT (`jsonwebtoken`), `bcryptjs`, `pg` (PostgreSQL driver)
* **Frontend:** React, Vite, Nginx (wieloetapowy build Docker + reverse proxy do API)
* **Baza danych:** PostgreSQL 15 (Alpine) z trwałym wolumenem danych + Adminer (zarządzanie DB)
* **Konteneryzacja i orkiestracja:** Docker, Docker Compose, Docker Swarm (`overlay` network, *Rolling Updates* `start-first` z automatycznym *rollbackiem*)
* **Narzędzia CI/CD:**
  * *Zaimplementowane i przebadane:* **Jenkins** (JVM/Groovy), **GitHub Actions** (Self-Hosted Runner .NET)
  * *W przygotowaniu:* **GitLab CI/CD** (GitLab Runner w Go), **Woodpecker CI** (Go + SQLite)
* **Testy, bezpieczeństwo i wydajność:**
  * Testy jednostkowe API: **Jest + Supertest**
  * Audyt bezpieczeństwa (DevSecOps): **`npm audit`**, **Aqua Trivy** (skanowanie obrazów Docker pod kątem luk CVE)
  * Testy End-to-End: **Cypress** (uruchamiany w kontenerze `cypress/included` po wdrożeniu na Swarm)
  * Testy wydajnościowe i audyt UI: **Apache JMeter** (2000 żądań, 50 użytkowników, 0% błędów, \~205 req/s, APDEX 1.000), **Google Lighthouse** (99/100 Performance)
  * Powiadomienia: **Slack**

---

## Uruchomienie środowiska

### 1. Uruchomienie lokalne (Docker Compose)

Aby uruchomić aplikację wraz z bazą PostgreSQL i panelem Adminer w środowisku lokalnym:

```bash
docker compose up -d --build
```

Po uruchomieniu usługi są dostępne pod adresami:

* **Frontend (TaskFlow):** `http://localhost:3000`
* **Backend API:** `http://localhost:5000`
* **Adminer (baza danych):** `http://localhost:8081`

### 2. Wdrożenie na klastrze Docker Swarm

Inicjalizacja klastra (jeśli nie został wcześniej utworzony) oraz wdrożenie stosu `taskflow`:

```bash
docker swarm init
docker stack deploy --resolve-image never -c docker-stack.yml taskflow
```

Sprawdzenie statusu uruchomionych serwisów i replik (oczekiwane: `1/1` dla `db`, `2/2` dla `backend` i `frontend`):

```bash
docker stack services taskflow
```

---

## Potoki CI/CD oraz badania porównawcze (`benchmarks`)

### Przebieg głównego potoku CI/CD (`Jenkinsfile`)

1. Pobranie kodu źródłowego z repozytorium Git (wyzwalane przez webhook GitHub).
2. Budowanie obrazów kontenerów Docker dla modułów `backend` oraz `frontend` (tagowanie numerem budowy).
3. Uruchomienie testów jednostkowych API (**Jest + Supertest**) wewnątrz zbudowanego kontenera.
4. Audyt zależności produkcyjnych (**`npm audit`**) dla backendu i frontendu.
5. Skanowanie obrazów Docker pod kątem podatności CVE narzędziem **Trivy**.
6. Bezprzestojowe wdrożenie nowej wersji na klaster **Docker Swarm** (`docker stack deploy`, strategia `start-first`).
7. Uruchomienie automatycznych testów End-to-End (**Cypress**) weryfikujących rejestrację, tworzenie/przenoszenie zadań i trwałość zapisu w PostgreSQL.
8. Wysłanie raportu ze statusem wdrożenia na kanał **Slack**.

### Metodologia i zakres badań porównawczych (2 z 4 platform)

Na potrzeby pracy magisterskiej badania prowadzone są w izolowanym środowisku na serwerze Ubuntu Server (w danym momencie uruchomiona jest wyłącznie jedna platforma CI/CD) i dzielą się na dwa bloki:

1. **Badanie syntetyczne:** generowane automatycznie potoki o rosnącej liczbie kroków $N \in \{10, 20, \dots, 100\}$ wykonujących prostą operację `echo 'test'` (3 powtórzenia dla każdego $N$ + 60-sekundowy pomiar stanu spoczynku `idle_60s`), pozwalające wyizolować czysty narzut orkiestratora.
2. **Studium przypadku rzeczywistego:** ujednolicony 5-etapowy potok CI aplikacji TaskFlow (*Build Backend → Build Frontend → Jest → `npm audit` → Trivy*) badany dla **zimnego startu** (wyczyszczony cache Dockera) oraz **ciepłego startu** (3 powtórzenia z cache'em).

Skrypt monitorujący na serwerze próbkuje co `0,5 s` i zapisuje do plików CSV następujące metryki:

* **całkowity czas wykonania potoku** (`duration_s`),
* **średnie i szczytowe zużycie procesora** (`avg_sys_cpu_pct`, `peak_sys_cpu_pct`),
* **zużycie pamięci RAM systemu oraz procesu badanej platformy CI/CD** (`avg_tool_ram_mb`, `peak_tool_ram_mb`),
* **przyrost zajętości dysku** (`disk_delta_kb`).

#### Generowanie potoków syntetycznych

```bash
cd benchmarks
python3 generate_synthetic.py
```

#### Uruchomienie automatycznej serii pomiarowej (na serwerze Ubuntu)

```bash
# Przykład dla Jenkinsa (testy syntetyczne + aplikacja):
~/benchmarks/run_jenkins_benchmarks.sh <LOGIN> <API_TOKEN>
~/benchmarks/run_jenkins_app.sh <LOGIN> <API_TOKEN>

# Przykład dla GitHub Actions (pełna seria):
~/benchmarks/run_github_benchmarks.sh <GITHUB_PAT_TOKEN>
```
