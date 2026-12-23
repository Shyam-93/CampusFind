# CampusFind 🎓🔍 — College Lost & Found Portal

> **Tailored for Indian College Campuses** • **Advancing UN SDG 12:** Responsible Consumption & Production by preventing unnecessary item repurchases, saving student funds in ₹ (INR), and curbing campus e-waste.

---

## 🌟 What's New & Upgraded

### 1. 🔐 Robust Authentication & Security Upgrades
- **Secure Password Hashing:** User passwords are cryptographically hashed using **SHA-256 with unique 16-byte random salts** (`hashlib.sha256`) before saving in SQLite (`campus_find.db`).
- **Strict Indian College USN / SRN Validation:**
  - Enforces standard university roll number format: 7 to 15 alphanumeric characters combining uppercase letters and numbers (e.g. `1RV21CS042`, `1RN22EC018`, `PES1UG21CS099`, `21BCE1042`).
  - Real-time inline feedback: Displays green checkmark on valid formats or red warning if format is violated.
- **Strict Email Validation:** Mandatory `@` symbol and valid educational/personal domain (e.g. `aarav.sharma@rvce.edu.in`).
- **Live Password Strength Meter:** Evaluates length, casing, numbers, and special characters in real-time with an interactive color-coded strength bar (Weak / Medium / Strong).
- **Show / Hide Password:** Toggle visibility buttons on all authentication forms.
- **1-Click Indian Demo Profiles:** Test instantly without typing passwords:
  - 🎓 **Aarav Sharma** *(Student, CSE 3rd Year — `1RV21CS042`)*
  - 🎓 **Ananya Patil** *(Student, ECE 2nd Year — `1RV22EC018`)*
  - 👩‍🏫 **Prof. Ramesh Kulkarni** *(Faculty / Chief Warden — `FAC-PHY-402`)*
  - 🛡️ **Subedar Mahadev Rao** *(Chief Security Officer, Gate 1 — `SEC-GATE1-09`)*
  *(Default password for all demo accounts: `Password@123`)*

---

### 2. 🇮🇳 Authentic Indian College Localization
- **Indian Campus Hotspots & Buildings:**
  - *Central Library (Digital Reference Hall)*
  - *Mechanical Block (Ground Floor Workshop & CAD Lab)*
  - *CSE Lab 3 (Alan Turing Block, 2nd Floor)*
  - *Main Canteen & Food Court*
  - *Nescafe Junction & Amul Kiosk*
  - *Admin Block & Principal's Office*
  - *Sir M. Visvesvaraya Auditorium*
  - *Boys Hostel Mess (Block C, Cauvery Hostel)*
  - *Girls Hostel Quadrangle (Ganga Block)*
  - *Sports Complex & Indoor Badminton Courts*
  - *Biotech Block & Chemistry Lab 2*
  - *College Main Gate & Two-Wheeler Parking Stand*
- **Indian Campus Item Categories & Real-World Pricing in ₹ (INR):**
  - **Calculators:** Casio fx-991CW / fx-82MS with slide covers & ISRO stickers (~₹1,800 saved)
  - **ID Cards & Passes:** Laminated college RFID ID cards with BMTC / metro bus passes (~₹350 re-issue fine avoided)
  - **Mobile Phones & Earbuds:** OnePlus Nord Buds 2, Samsung Galaxy M34 5G (~₹6,500 saved)
  - **Hostel & Vehicle Keys:** Hero Splendor ignition keys, Royal Enfield keychains, Godrej hostel room tokens (~₹350 saved)
  - **Lab Manuals & Observation Books:** VTU syllabus experiment records with instructor signatures (~₹300 saved)
  - **Stationery & Drawing Drafters:** Omega 360 Mini Drafters in black canvas bag (~₹750 saved)
  - **Backpacks & Bottles:** Wildcraft backpacks, Milton Thermosteel 750ml flasks (~₹1,200 saved)
  - **Wallets & Metro Passes:** Woodland leather wallets with Bengaluru Namma Metro cards (~₹850 saved)

---

### 3. 🌿 Soothing, Minimalist Sustainability Design
- **Forest & Emerald Green Color Palette:** Clean whites, subtle slate borders (`#f1f5f9`), and soothing emerald tones (`#047857`, `#059669`) reflecting environmental circularity and campus trust.
- **SDG 12 Impact Counter:**
  - 💰 Total student replacement funds saved in **₹ (INR)** (e.g. ₹16,800+)
  - 🍃 CO₂e emissions prevented (kg)
  - ♻️ E-waste and single-use plastics diverted from local landfills (kg)
  - 🌲 Tree carbon-absorption equivalent years
- **Interactive Claims Workflow:**
  - Claimants submit proof of ownership (scratched USN, lock screen PIN/wallpaper, hostel room numbers, receipt photos).
  - Security custodians and finders review proof and verify credentials before approving.
  - Celebratory **canvas-confetti** burst upon reuniting items!

---

## 🚀 Quick Launch

### 1-Click Launch (Recommended)
Double-click:
```bat
run.bat
```
*Or execute in terminal:*
```powershell
python server.py
```
Then navigate to:
👉 **[http://localhost:8000](http://localhost:8000)**

*(Uses Python's built-in standard library `http.server`, `sqlite3`, and `hashlib`. **Zero `pip install` required!**)*

### Offline / Direct File Mode
You can also open [`static/index.html`](file:///c:/Users/SHYAM/Documents/CampusFind/static/index.html) directly in any modern browser without running the server. The application will operate in **Local Storage Mode**.

---

## 📡 Updated REST API Specification

| Method | Route | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Authenticate with USN or College Email + Password |
| `POST` | `/api/auth/register` | Register new account with strict USN & email validation + SHA-256 salted hashing |
| `GET` | `/api/items` | Query items with category, type, location, and keyword filters |
| `POST` | `/api/items` | Report a lost item or register a found item |
| `GET` | `/api/items/<id>` | Retrieve full item details, claims, and automated smart matches |
| `POST` | `/api/claims` | Submit an ownership claim with challenge answer & proof |
| `PUT` | `/api/claims/<id>/resolve` | Security / Custodian approves or rejects claim |
| `GET` | `/api/stats` | Retrieve campus recovery stats & SDG 12 INR impact metrics |
| `POST` | `/api/reset` | Reset database back to authentic Indian seed state |
