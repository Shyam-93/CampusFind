# Campus Find — System Design & Feature Specification Document
**Version:** 2.4.0  
**Status:** Approved for Production Architecture  
**Target Platform:** Web (Desktop & Mobile Responsive)  
**Authors:** Principal Software Architect & Lead Full-Stack Product Designer  
**Initiative Alignment:** United Nations Sustainable Development Goal 12 (*Responsible Consumption and Production*)

---

## 1. Executive Summary & Vision

### 1.1 Problem Statement
Across higher education institutions, thousands of personal items—ranging from high-value electronics (laptops, smartphones, wireless earbuds) to academic essentials (scientific calculators, student RFID ID cards, lab observation manuals, and hostel keys)—are misplaced each semester. Existing campus lost-and-found mechanisms suffer from major structural deficiencies:
1. **Physical Fragmentation:** Lost property is scattered across uncoordinated collection points (individual departmental offices, library circulation desks, sports complexes, security guard booths).
2. **Low Recovery Rate (< 18%):** Lack of centralized searchability forces students to incur premature financial replacement expenses.
3. **Environmental Waste & Premature Repurchasing:** Every unrecovered calculator or smart card directly contributes to accelerated electronic and plastic waste, driving landfill congestion.
4. **Fraud & False Claims:** Unstructured social media posts or noticeboards reveal identifying marks, inviting fraudulent ownership claims.

### 1.2 Product Vision
**Campus Find** is a unified, secure, real-time campus property recovery platform that bridges students, faculty, and campus security officers. It transforms campus lost-and-found into a transparent, circular micro-economy where every successfully recovered belonging avoids unnecessary consumption and repurchases.

### 1.3 Target Audience & User Personas
* **Students:** The primary report creators and claimants. Require quick reporting, intuitive search, ownership verification, and instant notifications.
* **Faculty & Academic Staff:** Turn in misplaced examination scripts, calculators, or notebooks found in lecture halls and research laboratories.
* **Campus Security & Department Custodians:** Maintain administrative custody of physical assets at official campus security posts, review submitted ownership claims, and log physical handoffs.
* **Campus Sustainability Committee / Administrative Leadership:** Track institution-wide sustainability KPIs, waste diversion tonnage, and student funds saved in local currency ($/₹).

### 1.4 SDG 12 Sustainability Engine (Circular Economy)
Campus Find embeds **UN SDG 12 (Target 12.5: Substantially reduce waste generation through prevention, reduction, recycling, and reuse)** directly into its core telemetry:
* **Avoided Replacement Capital:** Quantifies economic value preserved by students.
* **Prevented Embedded Carbon (CO₂e):** Computes embodied carbon emissions avoided by eliminating virgin material extraction and transportation.
* **Landfill & E-Waste Diversion:** Tracks electronic and single-use plastic weight diverted from municipal landfills.
* **Unclaimed Asset Repurposing Pipeline:** Items left unclaimed after a university-mandated grace period (e.g., 90 days) are systematically cataloged for donation to underprivileged schools or university library reserve collections.

---

## 2. Core Features & Functional Specifications

```
+-------------------------------------------------------------------------------+
|                             CAMPUS FIND ECOSYSTEM                             |
+-----------------------+-------------------------------+-----------------------+
|    STUDENT & STAFF    |      CAMPUS SECURITY DESK     |     ADMIN & ESG HUB   |
+-----------------------+-------------------------------+-----------------------+
| - Domain Auth / USN   | - Physical Custody Logging    | - Institutional KPIs  |
| - Report Lost / Found | - Ownership Proof Verification| - SDG 12 Telemetry    |
| - Smart Match Alerts  | - Identity Challenge Review   | - Audit Trail Logs    |
| - Claim Initiation    | - Secure Release Authorization| - Donation Pipeline   |
+-----------------------+-------------------------------+-----------------------+
```

### 2.1 User Authentication & Role-Based Access Control (RBAC)
* **Campus Domain Verification:** Self-service registration restricted strictly to authenticated university domain email addresses (`@institution.edu`, `@dept.institution.ac.in`).
* **Institutional Roll / USN Validation:** Enforces alphanumeric university identification formats (e.g., University Seat Number / Student Roll Number) with regex-driven input validation.
* **Cryptographic Security:** Passwords hashed with high-cost key-derivation functions (Argon2id or salted PBKDF2/SHA-256) with session token management via secure, `HttpOnly`, `SameSite=Strict` cookies.
* **Role Hierarchy:**
  * `STUDENT`: Can report lost/found items, claim items, view personal recovery history.
  * `FACULTY_STAFF`: Can report items, transfer custody to security, view departmental recovery.
  * `SECURITY_OFFICER`: Custody desk authority; can log physical vault intake, review claims, inspect verification challenge answers, and authorize item releases.
  * `CAMPUS_ADMIN`: Full access to user management, custody post definitions, system audit logs, and institutional SDG reports.

### 2.2 Item Reporting Workflow
The application supports two dedicated intake pathways:

```
[Lost Item Pathway]
User Misplaces Item --> Fills Report Lost Form --> Automated Match Scanner Runs --> Notification if Matched

[Found Item Pathway]
Good Samaritan Finds Item --> Fills Register Found Form --> Selects Official Custody Desk 
                         --> Sets Secret Challenge Question --> Item Cataloged as Active
```

#### Detailed Intake Data Schema
| Attribute | Lost Item Report | Found Item Report | Purpose / Constraint |
|---|:---:|:---:|---|
| **Title** | Required | Required | Concise item identification (e.g., "Casio fx-991CW Calculator"). |
| **Category** | Required | Required | Selectable standard taxonomy (Electronics, IDs, Keys, Books, etc.). |
| **Occurrence Date & Time** | Required | Required | Exact or estimated window when lost or discovered. |
| **Campus Location** | Required | Required | Standard campus building/zone (e.g., "Central Library - 2nd Floor"). |
| **Location Sub-detail** | Optional | Optional | Free-text micro-location (e.g., "Desk 42 near elevator"). |
| **Physical Description** | Required | Required | General condition, color, brand, exterior indicators. |
| **Image Upload** | Optional | Recommended | Compressed, sanitized photo (EXIF metadata stripped). |
| **Custody Holding Desk** | N/A | Required | Designated safe location where physical item was deposited. |
| **Secret Verification Challenge**| N/A | Recommended | Identifying trait withheld from public listing to verify real owner. |
| **Contact Phone Privacy** | Configurable | Configurable | Phone number masked until verified claim is authorized. |
| **Estimated Market Value** | Optional | Estimated | Used to calibrate SDG 12 replacement savings metrics. |

### 2.3 Smart Matching Engine & Live Search
* **Automated Match Scoring Pipeline:** When a new report is filed, an asynchronous background worker cross-references active listings in the opposing category using a composite similarity matrix:
  $$\text{Score} = w_{\text{cat}} \cdot S_{\text{cat}} + w_{\text{loc}} \cdot S_{\text{loc}} + w_{\text{time}} \cdot S_{\text{time}} + w_{\text{text}} \cdot S_{\text{text}}$$
  * Category Match ($w = 0.35$): Exact match on normalized taxonomy.
  * Spatial Proximity ($w = 0.25$): Building hierarchy distance or coordinates.
  * Temporal Closeness ($w = 0.15$): Decay curve over absolute difference in occurrence timestamps ($e^{-\lambda \Delta t}$).
  * Textual/Token Similarity ($w = 0.25$): Cosine similarity over Trigram or Embedding vectors (e.g., pgvector / TF-IDF).
* **Threshold Alerting:** If $\text{Score} \ge 0.70$, high-confidence match pills appear directly in the item detail view, notifying both parties.
* **Instant Faceted Filtering:** Client-side and server-side filtering by:
  * Status (`ALL`, `ACTIVE_LOST`, `ACTIVE_FOUND`, `CLAIM_PENDING`, `REUNITED`).
  * Campus Zone & Building.
  * Date range picker.
  * Full-text search with debounce (250ms) across title, tags, and location.

### 2.4 Claim & Verification Workflow
To eliminate social engineering and fraudulent asset collection:
1. **Initiation:** Claimant discovers potential item in the public catalog and initiates claim.
2. **Challenge Response:** Claimant must answer the finder's *Secret Verification Challenge* (e.g., "What is the lock screen wallpaper?" or "What sticker is inside the battery cover?").
3. **Ownership Proof Submission:** Claimant supplies supplementary corroboration (purchase invoice screenshot, serial number record, photo of student ID card, or distinctive scratch details).
4. **Security Custodian Review:** The designated security desk officer inspects the claim via the administrative review portal.
5. **In-Person Release Protocol:**
   * Claimant presents university ID in person at the custody desk.
   * Security officer confirms physical match and clicks "Approve & Mark Reunited".
   * System triggers real-time celebratory feedback (confetti animation), transitions item status to `REUNITED`, and increments SDG 12 metrics.

### 2.5 User Dashboard & Telemetry
* **My Property Tracker:** Segmented tabs displaying:
  * *Active Lost Reports* (with match badges).
  * *Items Turned In* (found reports with custody confirmation).
  * *Claims Pending Review* (status updates from security).
  * *Archived Recoveries* (reunited items).
* **Personal SDG 12 Impact Widget:** Real-time counters showing personal financial savings, CO₂ offsets, and accumulated campus sustainability karma points.

---

## 3. System Architecture & Tech Stack Recommendation

### 3.1 High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph ClientLayer["Presentation Layer (Client)"]
        SPA["Progressive Web App / SPA\n(Next.js / React + Tailwind CSS)"]
        State["Client State & Cache\n(TanStack Query / Zustand)"]
        SPA <--> State
    end

    subgraph GatewayLayer["Edge & Gateway Layer"]
        CDN["Global Edge CDN / Cloudflare"]
        WAF["Web Application Firewall\n(DDoS & Rate Limiting)"]
        ReverseProxy["API Gateway / Nginx Reverse Proxy"]
        CDN --> WAF --> ReverseProxy
    end

    subgraph AppLayer["Application Layer (Stateless Microservices)"]
        AuthSvc["Auth & RBAC Service\n(OAuth2 / JWT / Argon2)"]
        ItemSvc["Item & Listings Service\n(FastAPI / Node.js)"]
        MatchingSvc["Smart Matching Engine\n(Celery / Redis Queue)"]
        ClaimSvc["Claim & Custody Service"]
        SDGSvc["SDG Telemetry & Analytics Engine"]
    end

    subgraph StorageLayer["Data & Persistence Layer"]
        RDBMS[("Primary PostgreSQL 16\n(ACID Relational Storage)")]
        VectorDB[("pgvector / Vector Search\n(Text Embeddings)")]
        RedisCache[("Redis 7 Cluster\n(Session Store, Rate Limits, Queues)")]
        BlobStore[("S3-Compatible Object Store\n(MinIO / Cloudflare R2 / AWS S3)")]
    end

    ClientLayer <-->|HTTPS / WSS / JSON| GatewayLayer
    ReverseProxy <--> AuthSvc
    ReverseProxy <--> ItemSvc
    ReverseProxy <--> ClaimSvc
    ReverseProxy <--> SDGSvc

    ItemSvc -->|Publish Event| RedisCache
    RedisCache -->|Consume Event| MatchingSvc
    MatchingSvc <--> VectorDB

    AuthSvc <--> RDBMS
    ItemSvc <--> RDBMS
    ClaimSvc <--> RDBMS
    SDGSvc <--> RDBMS

    ItemSvc <--> BlobStore
    AuthSvc <--> RedisCache
```

### 3.2 Recommended Technology Stack

| Layer | Recommended Technology | Architectural Justification |
|---|---|---|
| **Frontend Framework** | **Next.js 14 / React 18** (TypeScript) | Server-Side Rendering (SSR) for fast initial paint; static site generation for static documentation; rich client-side interactivity. |
| **Styling & UI Components** | **Tailwind CSS + Headless UI / Radix UI** | Zero-runtime CSS, built-in dark mode class management, accessible keyboard navigation, responsive mobile-first utilities. |
| **State Management & Data Fetching** | **TanStack Query (React Query) + Zustand** | Declarative asynchronous cache invalidation, automated background refetching, and zero-boilerplate local UI state. |
| **Backend API Framework** | **Python (FastAPI) or Node.js (NestJS)** | FastAPI delivers automatic OpenAPI docs, strict Pydantic validation, native async performance, and seamless integration with ML libraries. |
| **Relational Database** | **PostgreSQL 16** | Robust ACID transactions for ownership transfers; JSONB for flexible attributes; `pgvector` extension for semantic search embeddings. |
| **Caching & Message Broker** | **Redis 7** | Sub-millisecond session storage, sliding-window rate limiting, and pub/sub task queue for asynchronous match processing. |
| **Media & Blob Storage** | **Cloudflare R2 or AWS S3 + ImageKit CDN** | S3-compatible, edge-cached, automatic WebP/AVIF transcoding, and isolation of user-uploaded binaries. |
| **Containerization & CI/CD** | **Docker + GitHub Actions + Kubernetes/Nomad** | Reproducible builds, multi-stage lightweight Alpine containers, automated unit/integration test gates. |

---

## 4. Database Schema Design

### 4.1 Entity-Relationship Model (Mermaid ERD)

```mermaid
erDiagram
    USERS ||--o{ ITEMS : "reports"
    USERS ||--o{ CLAIMS : "submits"
    USERS ||--o{ AUDIT_LOGS : "triggers"
    CATEGORIES ||--o{ ITEMS : "classifies"
    CUSTODY_DESKS ||--o{ ITEMS : "holds"
    ITEMS ||--o{ CLAIMS : "receives"
    ITEMS ||--o{ MATCH_SUGGESTIONS : "source_item"
    ITEMS ||--o{ MATCH_SUGGESTIONS : "matched_item"
    CLAIMS ||--o{ AUDIT_LOGS : "generates"

    USERS {
        uuid id PK
        string email UK
        string usn_roll_number UK
        string full_name
        enum role
        string department
        string phone_number
        string password_hash
        string salt
        int sustainability_points
        timestamp created_at
        timestamp updated_at
    }

    CATEGORIES {
        int id PK
        string slug UK
        string display_name
        numeric avg_new_cost_usd
        numeric embodied_co2_kg
        numeric e_waste_kg
        boolean is_active
    }

    CUSTODY_DESKS {
        int id PK
        string name UK
        string campus_zone
        string building
        string room_number
        string operational_hours
        string contact_extension
    }

    ITEMS {
        uuid id PK
        enum type
        enum status
        int category_id FK
        uuid reported_by_user_id FK
        int custody_desk_id FK
        string title
        text description
        string campus_location
        string location_sub_detail
        timestamp occurrence_timestamp
        string image_url
        string secret_challenge_question
        string secret_challenge_answer_hash
        numeric estimated_value
        boolean is_phone_private
        timestamp created_at
        timestamp updated_at
    }

    CLAIMS {
        uuid id PK
        uuid item_id FK
        uuid claimant_user_id FK
        enum status
        text proof_description
        string proof_attachment_url
        text verification_challenge_response
        uuid reviewed_by_user_id FK
        text reviewer_notes
        timestamp created_at
        timestamp resolved_at
    }

    MATCH_SUGGESTIONS {
        uuid id PK
        uuid lost_item_id FK
        uuid found_item_id FK
        numeric confidence_score
        jsonb score_breakdown
        boolean is_dismissed
        timestamp created_at
    }

    AUDIT_LOGS {
        bigint id PK
        uuid user_id FK
        string action_type
        string target_entity
        string target_entity_id
        jsonb change_diff
        string ip_address
        string user_agent
        timestamp created_at
    }
```

### 4.2 Data Dictionaries & DDL Specifications

#### Table: `users`
```sql
CREATE TYPE user_role AS ENUM ('STUDENT', 'FACULTY_STAFF', 'SECURITY_OFFICER', 'CAMPUS_ADMIN');

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    usn_roll_number VARCHAR(32) UNIQUE NOT NULL,
    full_name VARCHAR(128) NOT NULL,
    role user_role NOT NULL DEFAULT 'STUDENT',
    department VARCHAR(128) NOT NULL,
    phone_number VARCHAR(24),
    password_hash VARCHAR(255) NOT NULL,
    salt VARCHAR(64) NOT NULL,
    sustainability_points INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_usn ON users(usn_roll_number);
```

#### Table: `items`
```sql
CREATE TYPE item_type AS ENUM ('LOST', 'FOUND');
CREATE TYPE item_status AS ENUM ('ACTIVE', 'CLAIM_PENDING', 'REUNITED', 'DONATED', 'DISPOSED');

CREATE TABLE items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type item_type NOT NULL,
    status item_status NOT NULL DEFAULT 'ACTIVE',
    category_id INT NOT NULL REFERENCES categories(id),
    reported_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    custody_desk_id INT REFERENCES custody_desks(id),
    title VARCHAR(180) NOT NULL,
    description TEXT NOT NULL,
    campus_location VARCHAR(128) NOT NULL,
    location_sub_detail VARCHAR(128),
    occurrence_timestamp TIMESTAMPTZ NOT NULL,
    image_url TEXT,
    secret_challenge_question TEXT,
    secret_challenge_answer_hash VARCHAR(255),
    estimated_value NUMERIC(10, 2) DEFAULT 0.00,
    is_phone_private BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_items_status_type ON items(status, type);
CREATE INDEX idx_items_category ON items(category_id);
CREATE INDEX idx_items_location ON items(campus_location);
CREATE INDEX idx_items_created ON items(created_at DESC);
```

#### Table: `claims`
```sql
CREATE TYPE claim_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');

CREATE TABLE claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    claimant_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status claim_status NOT NULL DEFAULT 'PENDING',
    proof_description TEXT NOT NULL,
    proof_attachment_url TEXT,
    verification_challenge_response TEXT,
    reviewed_by_user_id UUID REFERENCES users(id),
    reviewer_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMPTZ
);

CREATE INDEX idx_claims_item ON claims(item_id);
CREATE INDEX idx_claims_claimant ON claims(claimant_user_id);
CREATE INDEX idx_claims_status ON claims(status);
```

---

## 5. API Endpoints Design

All endpoints follow RESTful conventions, serialize requests/responses in JSON, and return standard HTTP status codes.

```
Base URL: https://api.campusfind.institution.edu/api/v1
Authentication: Bearer <JWT_ACCESS_TOKEN> via Authorization header or Secure Cookie
```

### 5.1 Item Management

#### `GET /api/v1/items`
Query catalog items with faceted filtering and pagination.

* **Query Parameters:**
  * `type` (optional): `LOST` | `FOUND`
  * `status` (optional, default: `ACTIVE`): `ACTIVE` | `CLAIM_PENDING` | `REUNITED`
  * `category` (optional): category slug (e.g., `calculators`)
  * `location` (optional): string location filter
  * `q` (optional): text search term
  * `page` (optional, default: 1): integer
  * `limit` (optional, default: 20, max: 100): integer

* **Response Payload (`200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "id": "8f1a2380-496a-493e-862d-0453ff54b41a",
      "type": "FOUND",
      "status": "ACTIVE",
      "title": "Casio fx-991CW Scientific Calculator",
      "category": {
        "id": 1,
        "name": "Calculators",
        "slug": "calculators"
      },
      "campus_location": "Central Library",
      "location_sub_detail": "Ground floor study cubicle 14",
      "occurrence_timestamp": "2026-11-14T09:30:00Z",
      "image_url": "https://cdn.campusfind.institution.edu/items/img_991cw.webp",
      "has_challenge_question": true,
      "custody_desk": {
        "id": 2,
        "name": "Central Library Circulation Desk"
      },
      "estimated_value": 25.00,
      "created_at": "2026-11-14T10:15:00Z"
    }
  ],
  "pagination": {
    "current_page": 1,
    "per_page": 20,
    "total_records": 48,
    "total_pages": 3
  }
}
```

---

#### `POST /api/v1/items`
Submit a new lost or found property report.

* **Request Payload (`201 Created`):**
```json
{
  "type": "FOUND",
  "category_id": 1,
  "custody_desk_id": 2,
  "title": "Casio fx-991CW Scientific Calculator",
  "description": "Black casing, clean display. Contains a sticker on the slide cover.",
  "campus_location": "Central Library",
  "location_sub_detail": "Ground floor study cubicle 14",
  "occurrence_timestamp": "2026-11-14T09:30:00Z",
  "image_url": "https://cdn.campusfind.institution.edu/items/temp_upload_12.webp",
  "secret_challenge_question": "What sticker is placed on the black slide cover?",
  "secret_challenge_answer": "ISRO Launch Vehicle mission emblem",
  "estimated_value": 25.00,
  "is_phone_private": true
}
```

* **Response Payload (`201 Created`):**
```json
{
  "success": true,
  "message": "Item report registered successfully.",
  "data": {
    "id": "8f1a2380-496a-493e-862d-0453ff54b41a",
    "status": "ACTIVE",
    "potential_matches_count": 2,
    "sustainability_points_awarded": 25
  }
}
```

---

### 5.2 Ownership Claim Workflow

#### `POST /api/v1/claims`
Initiate an ownership claim against an active found item.

* **Request Payload (`201 Created`):**
```json
{
  "item_id": "8f1a2380-496a-493e-862d-0453ff54b41a",
  "proof_description": "My initials 'AS' are etched lightly with a compass on the back battery casing.",
  "verification_challenge_response": "ISRO Launch Vehicle mission emblem",
  "proof_attachment_url": "https://cdn.campusfind.institution.edu/proofs/receipt_casio.pdf"
}
```

* **Response Payload (`201 Created`):**
```json
{
  "success": true,
  "message": "Ownership claim logged and queued for custodian review.",
  "data": {
    "claim_id": "45d8b8e0-32df-42b7-a0e2-63b7156976ce",
    "status": "PENDING",
    "custody_desk_location": "Central Library Circulation Desk (Hours: 08:00 - 20:00)"
  }
}
```

---

#### `PUT /api/v1/claims/{id}/resolve`
*(Role Required: `SECURITY_OFFICER` or `CAMPUS_ADMIN`)* Authorize or decline claim.

* **Request Payload (`200 OK`):**
```json
{
  "status": "APPROVED",
  "reviewer_notes": "Verified student ID card #1RV21CS042 and physical inscription on casing. Item released to claimant."
}
```

* **Response Payload (`200 OK`):**
```json
{
  "success": true,
  "message": "Claim approved. Item marked as safely REUNITED.",
  "data": {
    "claim_id": "45d8b8e0-32df-42b7-a0e2-63b7156976ce",
    "item_id": "8f1a2380-496a-493e-862d-0453ff54b41a",
    "item_status": "REUNITED",
    "sdg12_impact_recorded": {
      "avoided_replacement_cost": 25.00,
      "prevented_co2_kg": 8.0,
      "diverted_ewaste_kg": 0.15
    }
  }
}
```

---

### 5.3 SDG 12 Analytics Telemetry

#### `GET /api/v1/analytics/sdg12`
Fetches real-time campus circular economy and environmental footprint metrics.

* **Response Payload (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "total_cataloged_items": 1420,
    "total_reunited_items": 1184,
    "overall_recovery_rate_pct": 83.38,
    "cumulative_savings_usd": 29600.00,
    "cumulative_co2_avoided_kg": 9472.50,
    "cumulative_ewaste_diverted_kg": 355.20,
    "tree_absorption_equivalent_years": 436.5,
    "smartphone_charges_offset": 1146172,
    "category_breakdown": [
      {
        "category": "Calculators",
        "reunited_count": 312,
        "saved_usd": 7800.00,
        "co2_avoided_kg": 2496.0
      },
      {
        "category": "Mobile Phones & Earbuds",
        "reunited_count": 184,
        "saved_usd": 16560.00,
        "co2_avoided_kg": 6440.0
      }
    ]
  }
}
```

---

## 6. Non-Functional Requirements & Security Architecture

### 6.1 Data Privacy & Personal Identifiable Information (PII) Safeguards
* **Zero Exposure of Secret Verification Answers:** Finder verification answers are hashed using cryptographically secure hashing algorithms (`SHA-256` with item salt). Raw challenge answers are never exposed through client-side API payloads.
* **Phone Number & Personal Contact Masking:** Student phone numbers and residential hostel room numbers are stored encrypted at rest (`AES-256-GCM`) and hidden in the public interface until a verified match is authorized by campus security.
* **Automated Expiry & Right to Erasure:** Items that reach terminal statuses (`REUNITED` or `DONATED`) have all private images and claimant ownership proof documents automatically purged from storage buckets after 30 days.

### 6.2 Image Upload Pipeline & File Sanitization
To prevent Remote Code Execution (RCE), malicious SVG scripts, or malware payloads:
1. **Client-Side Pre-processing:** Images are downscaled to a max bounding box ($1600 \times 1200$) and converted to WebP before transmission.
2. **Strict MIME & Magic Byte Validation:** The server reads binary magic headers (`FF D8 FF` for JPEG, `89 50 4E 47` for PNG) rejecting dangerous file formats (e.g., `.svg`, `.exe`, `.html`, `.php`).
3. **EXIF Metadata Stripping:** All Geolocation GPS tags, camera serial numbers, and device fingerprints are stripped via image buffer sanitization (e.g., using `sharp` or `Pillow`).
4. **Isolated Cloud Storage:** Uploaded binaries reside on a sandboxed CDN bucket served with `Content-Disposition: inline` and strict `Content-Security-Policy: default-src 'none'`.

```
[Uploaded Image Buffer] 
       |
       v
Magic Byte Header Check (JPEG/PNG/WebP only)
       |
       v
Strip EXIF Metadata & Geotags
       |
       v
Compress & Re-encode to WebP (Quality 82)
       |
       v
Upload to S3 with Random Hash UUID Key
```

### 6.3 Rate Limiting, Threat Mitigation & WAF
* **Global Rate Limiting:** Managed via Redis token-bucket middleware:
  * Public Browse & Search: 120 requests / minute per IP.
  * Form Intake (`POST /items`): 10 requests / hour per user.
  * Claim Submissions (`POST /claims`): 5 requests / hour per user (mitigates brute-force guessing of secret verification answers).
  * Authentication Endpoints (`/api/v1/auth/*`): 5 failed attempts per 15-minute window before exponential backoff and IP lock.
* **Cross-Site Request Forgery (CSRF) & Injection Defenses:**
  * Strict anti-CSRF token exchange on state-modifying requests.
  * Strict Content Security Policy (`CSP`) headers, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`.
  * Parameterized SQL queries via ORM/query builder eliminating SQL injection risks.

### 6.4 Usability, Responsiveness & Accessibility (a11y)
* **Mobile-First Responsive Design:** Fluid layouts optimized for touch devices down to 320px viewport width (standard student smartphone usage), utilizing thumb-accessible bottom app navigation.
* **WCAG 2.1 Level AA Compliance:**
  * Minimum color contrast ratios $\ge 4.5:1$ across both light and dark color schemes.
  * Focus rings and visible keyboard tab order across all interactive controls and modal dialogs.
  * Native semantic ARIA labels (`aria-expanded`, `aria-modal`, `aria-describedby`) for screen readers.
* **Dark Mode Ergonomics:** Custom high-contrast dark theme utilizing deep slate canvases (`#0f172a`, `#1e293b`) paired with forest green accents (`#10b981`, `#059669`) preventing eye strain during evening library study sessions.

---

## 7. Implementation Roadmap & Release Milestones

```mermaid
gantt
    title Campus Find Engineering Implementation Phases
    dateFormat  YYYY-MM-DD
    section Phase 1: Core Foundation
    DB Schema & Migrations       :2026-12-01, 10d
    Auth Service & Domain Check  :2026-12-05, 12d
    Item CRUD REST APIs          :2026-12-15, 14d
    section Phase 2: Frontend & UX
    UI Component Library (Tailwind):2026-12-20, 12d
    SPA Views & Dark Mode        :2027-01-02, 14d
    Search & Faceted Filters     :2027-01-12, 10d
    section Phase 3: Workflows & Matching
    Claim & Custody Module       :2027-01-20, 14d
    Smart Matching Async Engine  :2027-01-28, 12d
    Image Sanitization Pipeline  :2027-02-05, 8d
    section Phase 4: Production Readiness
    Security Audit & Pen-Testing :2027-02-12, 10d
    Load Testing & Performance   :2027-02-20, 7d
    Pilot Launch at Main Campus  :2027-03-01, 14d
```

| Phase | Milestone Name | Key Deliverables | Success Criteria |
|---|---|---|---|
| **Phase 1** | **Core Foundation** | Relational DB schemas, domain authentication, basic REST endpoints. | Zero dependency conflicts, 100% unit test coverage on auth & validation. |
| **Phase 2** | **Frontend & Discovery** | Next.js/Tailwind SPA views, dark mode toggle, catalog search, faceted filter. | Sub-1.2s Largest Contentful Paint (LCP) on 4G mobile connections. |
| **Phase 3** | **Custody & Matching** | Security custodian dashboard, claims handoff, secret challenge system, automated match scanner. | End-to-end claim resolution verified by security test officers. |
| **Phase 4** | **Launch & Telemetry** | SDG 12 analytics dashboard, OWASP Top 10 security audit, campus pilot rollout. | Over 70% recovery rate achieved across pilot residence halls and library. |

---

## 8. Conclusion
The **Campus Find** platform provides a scalable, auditable, and resilient solution to campus asset recovery. By combining modern full-stack web standards, cryptographically sound ownership verification, and an active commitment to **UN SDG 12 Responsible Consumption**, the platform delivers both immediate utility to campus members and measurable sustainability impact to the wider university ecosystem.

