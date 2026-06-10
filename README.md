# Shipping Visual Information System

> **Shanghai Maritime University · Shipping Application Software Development Course Project**

<div align="center">
  <img src="Images/系统主页.png" alt="System Dashboard" width="800"/>
  <p><em>Fig 1: System Dashboard</em></p>
</div>

## Overview

Shipping Visual Information System is a comprehensive digital management platform for modern shipping enterprises. Built with **Vue 3 + TypeScript** on the frontend and **RESTful Node.js** on the backend, it adopts a **three-tier separation architecture** comprising presentation layer, service layer, and MySQL database layer. The system integrates core modules including ship档案 management, cargo transport dispatch, crew resource management, route planning & visualization, real-time trajectory tracking, and multi-dimensional statistical analysis.

The system aims to solve problems common in traditional shipping management — information silos, data redundancy, and low query efficiency — by digitalizing the full workflow. It strictly follows national and industry standards including **GB/T 2659.1-2022**, **JT/T 470-2002**, **GB/T 7407-2024**, and **JT/T 697.6-2014**.

| Core Module | Description |
|-------------|-------------|
| Authentication | JWT-based identity verification and role-based access control |
| Ship Management | Full lifecycle management of ship profiles, maintenance records, and certificates |
| Cargo Management | Integrated management of cargo information and transport orders |
| Crew Management | Crew profiles, certificate monitoring, scheduling, and attendance |
| Route Management | Route planning, voyage plans, and dispatch instructions |
| Statistical Analysis | Multi-dimensional data statistics with ECharts visualization |
| Trajectory Visualization | Real-time tracking and historical replay of ship trajectories via AMap |

## Quick Start

### Prerequisites

- **Node.js** >= 18.x
- **npm** >= 9.x
- **MySQL** >= 8.0
- A modern web browser

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/shippingmanagement.git
cd shippingmanagement
```

### 2. MySQL Database Setup

#### 2.1 Create the Database

```sql
CREATE DATABASE shipping DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

#### 2.2 Import Schema & Data

Run the schema script provided in the project root, then import the complete dataset from `./dataset`:

```bash
mysql -u root -p shipping < schema.sql
```

#### 2.3 ER Diagram

<div align="center">
  <img src="Images/ER.jpg" alt="ER Diagram" width="700"/>
  <p><em>Fig 2: Entity-Relationship Diagram</em></p>
</div>

### 3. Configure Environment Variables

#### Backend

Copy the backend environment template and fill in your values:

```bash
cp backend/.env.example backend/.env
```

#### Frontend

Copy the frontend environment template and fill in your values:

```bash
cp frontend/.env.example frontend/.env
```

> **Get an AMap Key**: Register at [AMap Open Platform](https://lbs.amap.com/), create an application, and select "Web端(JS API)" as the service type.

### 4. Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 5. Start the Services

#### Start Backend

```bash
cd backend
npm run dev
```

The backend server will run at `http://localhost:3000`:

```
==================================================
Shipping Management System Backend Started
Server: http://localhost:3000
Environment: development
Database: MySQL (shipping)
==================================================
```

#### Start Frontend (new terminal)

```bash
cd frontend
npm run dev
```

The frontend dev server will run at `http://localhost:5173`. Open this URL in your browser to access the login page.

### 6. Login

> First-time users can register an account on the registration page, or use preset database records to log in directly.

---

## Feature Preview

<div align="center">
  <img src="Images/系统主页.png" alt="Dashboard" width="800"/>
  <p><em>Fig 3: System Dashboard</em></p>
</div>

> The dashboard serves as the system home page for login/logout. First-time users can register via the "Register" tab.

<div align="center">
  <img src="Images/船舶管理页.png" alt="Ship Management" width="800"/>
  <p><em>Fig 4: Ship Management</em></p>
</div>

> The Ship Management module provides full lifecycle management of ship profiles with card-based display, search & filter, CRUD operations, and detail dialogs for maintenance records and certificates.

<div align="center">
  <img src="Images/轨迹可视化页.png" alt="Trajectory Visualization" width="800"/>
  <p><em>Fig 5: Trajectory Visualization</em></p>
</div>

> The Trajectory Visualization module leverages the AMap JavaScript API for real-time tracking and historical replay of ship voyages, supporting route filtering, port markers, polyline rendering, ship position markers, and timeline playback controls.

<div align="center">
  <img src="Images/统计分析页.png" alt="Statistical Analysis" width="800"/>
  <p><em>Fig 6: Statistical Analysis</em></p>
</div>

> The Statistical Analysis module provides multi-dimensional data statistics and chart visualization, including order status distribution, crew position composition, port throughput rankings, and certificate expiry alerts to support management decision-making.

---

## Testing

Run frontend unit tests (powered by Vitest):

```bash
cd frontend
npm test
```

Tests cover core logic including trajectory interpolation in `trackMath.ts`.

---

## Further Improvements

This project was developed as a course project for "Shipping Application Software Development" at Shanghai Maritime University. While it implements the core functional framework of a shipping management system, there is still room for optimization and expansion. Fork, contribute, and Star are welcome!
