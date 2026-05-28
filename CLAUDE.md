# Logistics Fleet Management Dashboard

A localized, data-driven fleet management and fuel-optimization system designed to track, monitor, and optimize a fleet of 60 commercial trucks.

---

## 🛠 Technical Stack
- **Backend:** Python 3.11+ / FastAPI
- **Database / ORM:** SQLite / SQLAlchemy ORM
- **Frontend:** Streamlit (for rapid internal tooling) OR React with Tailwind CSS 
- **Coding Standards:** PEP 8 for Python, modular architecture, explicit type hinting, and comprehensive docstrings.

---

## 📊 System Requirements & Data Schema

### 1. Database Entities
- **Truck Profile:** `truck_id` (PK, e.g., TRK-001), `license_plate`, `model`, `status` (Active, Maintenance, Out of Service).
- **Telemetry / Basics:** `tire_pressure_psi` (tracked per wheel or an array/JSON of pressures), `oil_reserve_level_pct`.
- **Maintenance History:** `last_maintenance_date`, `last_oil_check_date`, `current_mileage`, `mileage_at_last_service`.
- **Fuel Logs:** `transaction_id`, `date`, `gallons_pumped`, `price_per_gallon`, `station_name`, `station_location`.

### 2. Core Features & Views
- **Fleet Executive Overview:** High-level metrics showing operational capacity (Active vs. Down), critical maintenance alerts (low oil, low tire pressure), and recent fuel cost averages.
- **Individual Truck Profiles:** Searchable registry of all 60 trucks. Clicking a profile reveals real-time telemetry, upcoming service needs, and recent routing/fuel history.
- **Fuel Intelligence Engine:** Aggregates recent fuel logs to map out and highlight the most cost-effective diesel locations currently used by the fleet.

---

## 🚀 Claude Code Instructions & Architecture Plan

Act as a Principal Full-Stack Engineer. Build this system incrementally, adhering to the following roadmap. **Do not skip ahead without passing verification steps.**

### Step 1: Database Architecture & Mock Seeding
- Create the core schema models using SQLAlchemy.
- Write a seeding script (`seed.py`) to generate realistic operational data for **exactly 60 trucks** so the dashboard is fully populated upon launch.

### Step 2: REST API Layer (FastAPI)
- Implement endpoints for retrieving all trucks, filtering by status, and fetching specific truck histories.
- Build POST/PATCH endpoints to update real-time telemetry (oil, tire pressure) and log new fuel transactions.

### Step 3: Frontend Interface
- Build a highly readable, scannable interface.
- Prioritize clear data visualization, clean layouts, and high visual contrast for fast decision-making.

### Step 4: Verification & Local Testing
- Provide basic integration tests or local scripts to verify that data mutations flow seamlessly from the front-end down to the SQLite database.