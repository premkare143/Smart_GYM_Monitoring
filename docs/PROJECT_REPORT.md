# Smart Gym Management System — Comprehensive Project Report, System Architecture & Consolidated Implementation Specification

---

## Document Control & Metadata

| Attribute | Details |
| :--- | :--- |
| **Project Title** | Smart Gym Management System (SGMS) |
| **Document Version** | 3.0 (Consolidated Implementation Plan & System Architecture) |
| **Publication Date** | October 2026 |
| **Document Type** | Software Requirements Specification, System Architecture & Operational Implementation Plan |
| **Target Audience** | Academic Evaluators, System Architects, Full-Stack Developers, QA Engineers, Data Scientists |
| **Platforms Covered** | React 18 Web Portal, Flutter 3.x Android App, Node.js/Express REST API (Port 5000), Python FastAPI ML Microservice (Port 8000), MongoDB 7.x + GridFS |

---

## Table of Contents
1. [Executive Summary & Abstract](#1-executive-summary--abstract)
2. [Problem Statement & Motivation](#2-problem-statement--motivation)
3. [Software Requirements Specification (SRS)](#3-software-requirements-specification-srs)
4. [High-Level System Architecture](#4-high-level-system-architecture)
5. [Core Architectural Enhancements & Problem Solutions](#5-core-architectural-enhancements--problem-solutions)
   - 5.1 [End-to-End Profile Pre-Population Architecture](#51-end-to-end-profile-pre-population-architecture)
   - 5.2 [Standardized Member Health Issues & Fitness Catalogs](#52-standardized-member-health-issues--fitness-catalogs)
   - 5.3 [Standardized Trainer & Dietitian Specializations](#53-standardized-trainer--dietitian-specializations)
   - 5.4 [Mobile Virtual Device UX & Multi-Step Screen Partitioning](#54-mobile-virtual-device-ux--multi-step-screen-partitioning)
   - 5.5 [Two-Tier Password Security & Strict Owner-Gated Reset Architecture](#55-two-tier-password-security--strict-owner-gated-reset-architecture)
   - 5.6 [Member Supplement Preference & Clinical Safety Gating](#56-member-supplement-preference--clinical-safety-gating)
   - 5.7 [Structured Diet Plan Meal Timings & Workout Alignment](#57-structured-diet-plan-meal-timings--workout-alignment)
   - 5.8 [Event-Driven Multi-Tier Notification Architecture](#58-event-driven-multi-tier-notification-architecture)
   - 5.9 [Member Fitness Progress Tracking Module](#59-member-fitness-progress-tracking-module)
6. [Detailed System Workflows & Mermaid Sequence Diagrams](#6-detailed-system-workflows--mermaid-sequence-diagrams)
   - 6.1 [User Creation & First-Time Login Sequence](#61-user-creation--first-time-login-sequence)
   - 6.2 [Password Reset Application & Owner Gate Sequence](#62-password-reset-application--owner-gate-sequence)
   - 6.3 [ML Plan Recommendation Generation & Staff Review Sequence](#63-ml-plan-recommendation-generation--staff-review-sequence)
   - 6.4 [Supplement Preference Onboarding & Delivery Sequence](#64-supplement-preference-onboarding--delivery-sequence)
   - 6.5 [Hierarchical Notification Dispatch & Retrieval Sequence](#65-hierarchical-notification-dispatch--retrieval-sequence)
7. [Database Schema & Data Dictionary](#7-database-schema--data-dictionary)
   - 7.1 [Entity Relationship Diagram](#71-entity-relationship-diagram)
   - 7.2 [Detailed Schema Definitions & Models](#72-detailed-schema-definitions--models)
8. [RESTful API Endpoints & Contract Matrix](#8-restful-api-endpoints--contract-matrix)
9. [UI/UX Layout Specifications & Responsive Design](#9-uiux-layout-specifications--responsive-design)
   - 9.1 [Mobile Virtual Device Optimization Principles](#91-mobile-virtual-device-optimization-principles)
   - 9.2 [React Staff Suggestion Modals & Plan Editors](#92-react-staff-suggestion-modals--plan-editors)
   - 9.3 [Flutter Supplement Preference Onboarding & Meal Timing Display](#93-flutter-supplement-preference-onboarding--meal-timing-display)
10. [Machine Learning Pipeline, Dataset Architecture & Separate Models](#10-machine-learning-pipeline-dataset-architecture--separate-models)
    - 10.1 [ML Directory & Storage Architecture](#101-ml-directory--storage-architecture)
    - 10.2 [Dataset Acquisition & Normalization Pipeline](#102-dataset-acquisition--normalization-pipeline)
    - 10.3 [Diet Recommendation Model Architecture](#103-diet-recommendation-model-architecture)
    - 10.4 [Workout Recommendation Model Architecture](#104-workout-recommendation-model-architecture)
    - 10.5 [FastAPI ML Microservice Specifications](#105-fastapi-ml-microservice-specifications)
11. [Phased Implementation Roadmap (Phases 10 through 17)](#11-phased-implementation-roadmap-phases-10-through-17)
12. [Verification, Testing & Security Audit](#12-verification-testing--security-audit)
13. [Risks, Assumptions & Architectural Constraints](#13-risks-assumptions--architectural-constraints)

---

## 1. Executive Summary & Abstract

The **Smart Gym Management System (SGMS)** is an enterprise-grade, privacy-centric gym management ecosystem engineered to bridge the operational gap between Gym Owners, Personal Trainers, Registered Dietitians, and Gym Members. Built entirely on an on-premise local architecture (Node.js, Express, MongoDB 7.x with GridFS, React 18 web dashboards, Flutter Android mobile client, and a dedicated Python FastAPI machine learning microservice), SGMS operates without dependency on third-party cloud services or paid APIs.

This comprehensive report unifies the baseline functional features already implemented and audited with the complete pending target architecture:
1. **Zero-Redundancy Profile Onboarding:** Eliminates repetitive data entry upon initial login by seamlessly pre-populating fields entered by the Owner (Name, Age, Gender, Profession, Mobile) across Member and Staff applications.
2. **Catalog-Driven Medical & Fitness Data Capture:** Replaces error-prone manual typing with curated multi-select chip catalogs for health conditions and fitness goals.
3. **Standardized Professional Specialization Matching:** Establishes fixed specialization catalogs for Trainers and Dietitians to eliminate inconsistent free-text labels.
4. **Virtual Device Keyboard-Adaptive Multi-Step UI:** Partitions the mobile onboarding flow into an isolated multi-step wizard, preventing layout overflow (`RenderFlex overflowed`) and broken scroll physics on Android virtual devices.
5. **Strict Owner-Gated Password Recovery:** Enforces a secure two-tier credential recovery architecture wherein the Owner is strictly prevented from generating a new password unless an active "Password Reset Application" has been submitted by the user.
6. **Decoupled Machine Learning Recommendation Microservice:** Two distinct, independently trained ML models for Diet and Workout recommendations hosted on FastAPI (port 8000), utilizing local nutritional, supplement, and exercise datasets to generate draft plans for professional review.
7. **Member-Gated Supplement Personalization:** An explicit Member opt-in (`wantsSupplements: Yes | No`) ensuring supplement guidance (e.g., whey protein, creatine) is only considered when requested, strictly segregated from food meals, and validated against medical contraindications.
8. **Clinical Diet Plan Timings:** Comprehensive scheduling fields for every meal (Clock Time, Time Category, Workout Relation, and Meal Category) with pre/post workout adaptation.
9. **Event-Driven Hierarchical Notifications & Member Progress Tracking:** In-app notification center for Owner, Trainers, Dietitians, and Members, combined with daily weight, body-fat %, and routine adherence tracking.

---

## 2. Problem Statement & Motivation

### 2.1 Limitations of Traditional Gym Management Systems
Most traditional fitness management systems suffer from high data redundancy, fragmented communication channels, unconstrained free-text fields, and unverified automated recommendations:

- **Redundant Data Entry Frustration:** Owners capture member demographics during registration. When members first log in, they encounter blank screens and must re-enter their entire profile, leading to dissatisfaction and data divergence.
- **Unstructured Health & Goal Data:** Manual typing of medical conditions (e.g., "knee pain", "ACL tear left") produces unstandardized records unsuitable for algorithmic plan generation.
- **Staff Specialization Ambiguity:** Unconstrained staff profiles lead to vague titles (e.g., "gym expert") instead of standardized competencies (e.g., "Strength & Conditioning", "Sports Nutrition").
- **Mobile Emulator Keyboard Overflow:** Attempting to render an entire intake form on a single mobile screen causes the soft keyboard to obstruct input fields, triggering `RenderFlex overflowed` crashes on virtual Android devices.
- **Administrative Overreach:** Unconstrained password reset tools allow administrators to reset user passwords at any time without a formal request, violating segregation of duties.
- **Monolithic or Black-Box Plan Generation:** Attempting to use a single unverified model for both diet and exercise recommendations produces clinical errors, ignores dietary preferences, and bypasses essential human professional review.
- **Uncontrolled Supplement Marketing:** Commercial fitness apps frequently push unneeded supplements to every user regardless of consent, age, or medical risk.

---

## 3. Software Requirements Specification (SRS)

### 3.1 User Roles & Personas
- **Gym Owner (Super Administrator):** Pre-seeded system administrator responsible for user account provisioning, time slot creation, trainer/dietitian verification, plan review and approval, reassignment handling, and gated password reset approval.
- **Personal Trainer (Staff):** Fitness professional who manages assigned members, requests AI workout suggestions, fine-tunes exercises, sets, reps, and rest periods, and uploads professional certifications to GridFS.
- **Registered Dietitian (Staff):** Nutrition expert automatically assigned to members based on workout shift alignment; requests AI diet suggestions, customizes meal schedules, timings, and optional supplements, and submits plans for Owner review.
- **Gym Member (Client):** Mobile app user who logs in via a 10-digit mobile number, verifies pre-filled personal demographics, selects medical conditions from catalogs, controls supplement preference, books conflict-free trainer time slots, and tracks diet/workout routines.

### 3.2 Functional Requirements Matrix

| ID | Requirement Title | Target User | Description | Status |
| :--- | :--- | :--- | :--- | :--- |
| **FR-01** | Profile Pre-Population | Member / Staff | All details captured by Owner during account creation automatically pre-populate upon initial login. | **Verified** |
| **FR-02** | Catalog-Driven Health Input | Member | Medical conditions and health issues selected from a standardized multi-choice catalog without manual typing. | **Verified** |
| **FR-03** | Standardized Goal Selection | Member | Fitness objectives selected via standardized category chips. | **Verified** |
| **FR-04** | Standardized Specializations | Trainer / Dietitian | Professional competencies selected from fixed domain catalogs. | **Verified** |
| **FR-05** | Partitioned Onboarding Wizard | Member | Mobile onboarding partitioned into 6 isolated, viewport-safe screens. | **Verified** |
| **FR-06** | Conflict-Free Slot Booking | Member | Members choose active trainer slots; concurrent duplicate bookings are rejected with HTTP 409. | **Verified** |
| **FR-07** | Automatic Dietitian Matching | System | Dietitian is automatically matched based on member slot shift (`morning`/`evening`/`both`) and lowest active member load. | **Verified** |
| **FR-08** | Plan Approval Gate | Owner | Plans drafted by staff remain hidden from members until formally approved by the Owner. | **Verified** |
| **FR-09** | Security Question Recovery | Member / Staff | Self-service password recovery via security question and hashed answer verification. | **Verified** |
| **FR-10** | Gated Password Reset Flow | Owner / User | Owner cannot generate a new password unless an active "Password Reset Application" is pending. | **Verified** |
| **FR-11** | Decoupled ML Recommendation | Trainer / Dietitian | Separate ML models generate draft workout and diet plans via local FastAPI service (Port 8000). | **Phase 10-13** |
| **FR-12** | Human Review & Edit Gate | Trainer / Dietitian | Staff must review and edit ML-generated draft plans before assigning to members. | **Phase 14** |
| **FR-13** | Supplement Preference Gating | Member | Member explicitly opts in/out of supplement recommendations (`wantsSupplements`). | **Phase 13, 15** |
| **FR-14** | Diet Plan Meal Timing | Dietitian / Member | Meals and supplements support clock time, time category, workout relation, and meal category. | **Phase 13, 15** |
| **FR-15** | Hierarchical Notifications | All Roles | Real-time in-app notification center for approvals, assignments, and requests. | **Phase 16** |
| **FR-16** | Member Progress Tracking | Member / Staff | Members log daily weight and body fat %; view progress charts. | **Phase 16** |

---

## 4. High-Level System Architecture

SGMS employs a decoupled, multi-tier client-server architecture running 100% locally with zero cloud dependencies:

```mermaid
graph TD
    subgraph Client Tier
        A[Flutter Mobile App<br/>Android Virtual Device / Phone]
        B[React 18 Web Portal<br/>Owner & Staff Dashboards]
    end

    subgraph Application & Gateway Tier
        C[Express.js REST API Server<br/>Port 5000]
        D[JWT Authentication Middleware]
        E[Role-Based Access Control - RBAC]
        F[Business Logic Controllers]
        G[ML Client Gateway Service]
        N[Notification Helper Service]
    end

    subgraph Machine Learning Tier
        ML_API[FastAPI ML Microservice<br/>Port 8000]
        M1[Diet Recommendation Model<br/>k-NN + Macro Optimizer]
        M2[Workout Recommendation Model<br/>Rule-Gated Biomechanical Filter]
        ML_API --> M1
        ML_API --> M2
    end

    subgraph Data & Storage Tier
        H[(MongoDB 7.x Local Instance<br/>Port 27017)]
        I[(GridFS Bucket: 'documents')]
        DS_RAW[(Local Raw Datasets<br/>43 Files in ml_service/datasets/raw/)]
        DS_PROC[(Local Clean Parquet<br/>ml_service/datasets/processed/)]
    end

    A -->|HTTP / JSON - Auth Bearer| C
    B -->|HTTP / JSON - Auth Bearer| C
    C --> D --> E --> F
    F -->|Mongoose ODM| H
    F -->|GridFS Stream| I
    F --> G
    F --> N
    N -->|Insert Notification Document| H
    G -->|Internal HTTP JSON| ML_API
    M1 -->|Trained from| DS_PROC
    M2 -->|Trained from| DS_PROC
    DS_PROC -->|Cleaned from| DS_RAW
```

---

## 5. Core Architectural Enhancements & Problem Solutions

### 5.1 End-to-End Profile Pre-Population Architecture
- **Problem:** Users previously encountered blank onboarding forms upon their first login and were forced to re-type demographics already provided during registration.
- **Solution:** Fields captured during Owner account creation (First Name, Last Name, Mobile, Gender, Age, Profession, Email) are stored in the MongoDB `User` document with `profileSubmitted: false`. Upon initial authentication, Flutter and React pre-populate form controllers directly from the authenticated user token payload.

### 5.2 Standardized Member Health Issues & Fitness Catalogs
- **Problem:** Free-text typing of medical conditions and goals led to typographical errors and unstandardized data incompatible with algorithmic processing.
- **Solution:** Standardized multi-select chip catalogs:
  - *Health Issues:* Hypertension, Hypotension, Diabetes Type 1, Diabetes Type 2, Thyroid Disorder, High Cholesterol, Asthma, Chronic Bronchitis, Shortness of Breath, Lower Back Pain, Knee Osteoarthritis / Ligament Issues, Cervical Spondylosis, Shoulder Impingement, Frozen Shoulder, PCOS / PCOD, Hernia, Post-Surgery Rehabilitation, None (Medically Fit).
  - *Fitness Categories:* Fat Loss & Toning, Muscle Hypertrophy, Strength & Powerlifting, General Fitness & Stamina, Post-Injury Rehabilitation, Flexibility & Mobility.

### 5.3 Standardized Trainer & Dietitian Specializations
- **Problem:** Staff free-text specialization entry produced inconsistent categorization.
- **Solution:** Fixed domain-specific catalogs:
  - *Trainer:* Strength & Conditioning, Bodybuilding & Hypertrophy, CrossFit & Functional Training, Weight Loss & HIIT, Calisthenics & Bodyweight, Injury Rehab & Posture, Senior & Youth Fitness, Yoga & Mobility.
  - *Dietitian:* Weight Management & Fat Loss, Sports & Athletic Nutrition, Muscle Gain & Hypertrophy Diets, Clinical & Metabolic Nutrition, PCOS / PCOD & Hormonal Balance, Keto & Low-Carb Nutrition, Vegan & Plant-Based Diets, Gut Health & Digestive Wellness.

### 5.4 Mobile Virtual Device UX & Multi-Step Screen Partitioning
- **Problem:** Monolithic intake forms on Android virtual devices caused soft keyboard overlap, triggering `RenderFlex overflowed by N pixels` crashes.
- **Solution:** 6-Step Partitioned Wizard:
  1. `MemberProfileScreen` (Personal Info)
  2. `HealthInformationScreen` (Standardized Medical Chips)
  3. `GoalsInfoScreen` (Fitness Goals & Supplement Preference)
  4. `SecuritySetupScreen` (Password Recovery Setup)
  5. `TrainerSlotScreen` (Conflict-Free Slot Grid)
  6. `ProfileReviewScreen` (Atomic Final Confirmation)

### 5.5 Two-Tier Password Security & Strict Owner-Gated Reset Architecture
- **Problem:** Lack of member self-service recovery and unconstrained administrator password resets.
- **Solution:** 
  - *Tier 1 (Self-Service):* Security question selection with bcrypt-hashed answer verification. Lockout enforced after 5 failed attempts.
  - *Tier 2 (Owner-Gated Fallback):* User submits formal `PasswordResetRequest`. The Owner portal strictly locks the "Generate Password" action unless an active `pending` request exists for that specific user.

### 5.6 Member Supplement Preference & Clinical Safety Gating
- **Problem:** Commercial systems push dietary supplements indiscriminately without explicit consent, dosage justification, or medical contraindication checking.
- **Solution:**
  - Members are prompted during onboarding (Step 3: Goals): *"Do you want supplement recommendations?"* (`Yes` / `No`).
  - If `No` is selected, the ML recommendation engine and Dietitian plan interface strictly prohibit supplement inclusions.
  - If `Yes` is selected, candidate supplements (e.g., Creatine, Whey Protein) are suggested based on evidence-graded datasets (`verified-supplement-evidence` + `suppdb`), evaluated against member allergies and contraindications (e.g., no creatine for renal conditions, no milk protein for dairy allergies), and kept in a distinct section separate from food meals.
  - Dietitians must review dosages, timings, and safety warnings before assigning.

### 5.7 Structured Diet Plan Meal Timings & Workout Alignment
- **Problem:** Standard diet plans lack timing context, leaving members confused about when to eat relative to their workout session.
- **Solution:** Every meal item supports:
  - `mealCategory`: Breakfast, Morning Snack, Lunch, Evening Snack, Dinner, Late Snack.
  - `timeCategory`: Morning, Afternoon, Evening, Night.
  - `specificTime`: e.g., "07:30 AM", "06:45 PM".
  - `workoutRelation`: Before Workout, After Workout, Not Workout-Related.
  - Automatically aligns pre/post workout meals to the member's booked trainer shift (`morning` vs. `evening`).

### 5.8 Event-Driven Multi-Tier Notification Architecture
- **Problem:** Users lack situational awareness regarding plan approvals, change request outcomes, and staff reassignments.
- **Solution:** A centralized local `Notification` schema triggered by backend business events. Both React (navigation bell with dropdown) and Flutter (AppBar badge and inbox screen) provide real-time status indicators.

### 5.9 Member Fitness Progress Tracking Module
- **Problem:** Member physical progress cannot be tracked or evaluated against assigned plans.
- **Solution:** Full integration of `Progress.js` with dedicated backend routes (`/api/progress`) and Flutter UI allowing members to log body weight (kg), body fat (%), and adherence notes.

---

## 6. Detailed System Workflows & Mermaid Sequence Diagrams

### 6.1 User Creation & First-Time Login Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Owner
    participant Web as React Owner Portal
    participant API as Express API Server
    participant DB as MongoDB
    actor Member
    participant App as Flutter Mobile App

    Owner->>Web: Fills Name, Age, Gender, Profession, Mobile
    Web->>API: POST /api/owner/users (role='member')
    API->>DB: User.create({ profileSubmitted: false, ... })
    DB-->>API: User Document Created
    API-->>Web: 201 Created (userId, tempPassword)
    Web-->>Owner: Displays Initial Credentials

    Note over Member, App: First-Time Login Experience
    Member->>App: Logs in with Mobile & tempPassword
    App->>API: POST /api/auth/login
    API-->>App: 200 OK (JWT, User Object with profileSubmitted=false)
    App->>App: Detects profileSubmitted == false
    App->>App: Navigates to MemberProfileScreen
    Note over App: Pre-populates Name, Age, Gender, Profession, Mobile
    Member->>App: Verifies pre-filled data & taps 'Next'
```

### 6.2 Password Reset Application & Owner Gate Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User as Member / Staff
    participant App as Mobile / Web Client
    participant API as Express API Server
    participant DB as MongoDB
    actor Owner
    participant Portal as React Owner Portal

    User->>App: Cannot answer security question
    User->>App: Clicks 'Apply for New Password'
    App->>API: POST /api/auth/apply-password-reset { userId, reason }
    API->>DB: PasswordResetRequest.create({ status: 'pending' })
    DB-->>API: Created
    API-->>App: 201 Created ("Application submitted to Owner")

    Note over Owner, Portal: Owner Authorization Gate
    Owner->>Portal: Navigates to 'Password Requests' Tab
    Portal->>API: GET /api/owner/password-requests?status=pending
    API->>DB: PasswordResetRequest.find({ status: 'pending' })
    DB-->>API: Returns Pending List
    API-->>Portal: Renders Pending Requests Table
    Owner->>Portal: Clicks 'Approve & Generate Password'
    Portal->>API: POST /api/owner/password-requests/:id/generate
    API->>API: Generates Secure Random Password
    API->>DB: Updates User password hash & Request status='approved'
    API-->>Portal: 200 OK { tempPassword }
    Portal-->>Owner: Displays New Password for Member Handover
```

### 6.3 ML Plan Recommendation Generation & Staff Review Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Staff as Trainer / Dietitian
    participant Web as React Staff Portal
    participant API as Express REST API (:5000)
    participant ML as FastAPI Service (:8000)
    participant DB as MongoDB
    actor Owner

    Staff->>Web: Clicks "Generate AI Suggestion" for Member
    Web->>API: GET /api/recommendations/{workout|diet}/:memberId
    API->>DB: Load Member Profile (Goals, Health, Shift, wantsSupplements)
    API->>ML: POST /api/v1/recommend/{workout|diet} (Member Profile Payload)
    ML->>ML: Execute k-NN / Heuristic Optimizer & Contraindication Filters
    ML-->>API: 200 OK (Draft Structured Plan JSON)
    API-->>Web: Returns Suggestion Payload
    Web-->>Staff: Displays Suggestion Modal with Editable Tables
    Staff->>Web: Fine-tunes sets/reps or meal timings/dosages
    Staff->>Web: Clicks "Assign Plan to Member"
    Web->>API: POST /api/{workout-plans|diet-plans} { status: 'pending' }
    API->>DB: Plan Document Created (status='pending')
    API->>DB: Create Notification for Owner ("New Plan Pending Approval")
    API-->>Web: 201 Created
    Note over Owner: Owner Reviews & Approves Plan in Owner Dashboard
    Owner->>API: PATCH /api/owner/plans/:id/approve
    API->>DB: Plan status updated to 'approved'
    API->>DB: Create Notification for Member ("Your Plan is Ready")
```

### 6.4 Supplement Preference Onboarding & Delivery Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Member
    participant Flutter as Flutter App (Goals Step)
    participant API as Express REST API (:5000)
    participant DB as MongoDB
    actor Dietitian
    participant Web as React Staff Dashboard
    participant ML as FastAPI Service (:8000)

    Member->>Flutter: Onboarding Step 3 (GoalsInfoScreen)
    Note over Member, Flutter: Prompt: "Do you want supplement recommendations?"
    Member->>Flutter: Toggles "Yes" or "No"
    Flutter->>API: POST /api/member/profile { ..., wantsSupplements: true/false }
    API->>DB: User.updateOne({ _id }, { wantsSupplements })

    Note over Dietitian, Web: Diet Plan Creation
    Dietitian->>Web: Clicks "Generate AI Diet Suggestion" for Member
    Web->>API: GET /api/recommendations/diet/:memberId
    API->>DB: Fetch Member Profile (including wantsSupplements)
    API->>ML: POST /api/v1/recommend/diet { ..., wantsSupplements }
    
    alt wantsSupplements == false
        ML-->>API: Returns Food Meals ONLY (supplements: [])
    else wantsSupplements == true
        ML-->>API: Returns Food Meals AND Evidence-Graded Supplement Draft
    end
    API-->>Web: Suggestion Draft Payload
    Web-->>Dietitian: Renders Modal with Meals + Editable Supplements Section
    Dietitian->>Web: Verifies clinical safety warnings, adjusts timings, clicks Assign
    Web->>API: POST /api/diet-plans { meals, supplements, status: "pending" }
```

### 6.5 Hierarchical Notification Dispatch & Retrieval Sequence

```mermaid
sequenceDiagram
    autonumber
    actor System as Backend Event Trigger
    participant Helper as notificationHelper.js
    participant DB as MongoDB (Notification)
    actor Client as Flutter App / React Web
    participant API as Express REST API

    System->>Helper: createNotification(recipientId, title, message, category, relatedId)
    Helper->>DB: Notification.create({ recipient, title, message, category, relatedId })
    DB-->>Helper: Stored
    
    Note over Client, API: User Checks Dashboard
    Client->>API: GET /api/notifications
    API->>DB: Notification.find({ recipient }).sort({ createdAt: -1 })
    DB-->>API: Return Notification List & Unread Count
    API-->>Client: 200 OK { notifications, unreadCount }
    Client-->>Client: Update Bell Badge Icon
    Client->>API: PATCH /api/notifications/:id/read
    API->>DB: Notification.updateOne({ _id }, { isRead: true })
    API-->>Client: 200 OK
```

---

## 7. Database Schema & Data Dictionary

### 7.1 Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ TimeSlot : "books / conducts"
    User ||--o{ WorkoutPlan : "creates / assigned_to"
    User ||--o{ DietPlan : "creates / assigned_to"
    User ||--o{ ChangeRequest : "submits"
    User ||--o{ AssignmentHistory : "tracks"
    User ||--o{ PasswordResetRequest : "applies_for"
    User ||--o{ Notification : "receives"
    User ||--o{ Progress : "logs"

    User {
        string userId PK "Mobile number or admin ID"
        string password "bcrypt hash (select: false)"
        string role "owner | trainer | dietitian | member"
        string name
        string surname
        number age
        string gender "male | female | other"
        string profession
        string mobile UK
        string email
        string[] healthIssues "Standardized catalog chips"
        string[] fitnessCategories "Standardized goal chips"
        string[] specializations "Standardized professional chips"
        string securityQuestion
        string securityAnswer "bcrypt hash (select: false)"
        boolean profileSubmitted "Pre-population tracking flag"
        boolean wantsSupplements "Explicit member opt-in"
        string assignmentStatus "active | pending_trainer | pending_dietitian | reassignment_pending"
        objectId assignedTrainer FK
        objectId assignedDietitian FK
        objectId assignedTimeSlot FK
    }

    DietPlan {
        objectId _id PK
        objectId member FK
        objectId dietitian FK
        string status "pending | under_review | approved"
        string source "manual | ml"
        object[] meals "Array of mealSchema"
        object[] supplements "Array of supplementItemSchema"
        boolean supplementsApproved
        string notes
        date finalizedAt
    }

    WorkoutPlan {
        objectId _id PK
        objectId member FK
        objectId trainer FK
        string status "pending | under_review | approved"
        string source "manual | ml"
        object schedule "Day-indexed workout routines"
        string notes
        date finalizedAt
    }

    Notification {
        objectId _id PK
        objectId recipient FK
        string title
        string message
        string category "plan_assigned | plan_approved | change_request | reassignment | general"
        objectId relatedId "e.g. planId"
        boolean isRead
        date createdAt
    }

    Progress {
        objectId _id PK
        objectId member FK
        date date
        number weightKg
        number bodyFat
        boolean followedWorkoutPlan
        boolean followedDietPlan
        string note
    }

    PasswordResetRequest {
        objectId _id PK
        objectId user FK
        string userId
        string role
        string reason
        string status "pending | approved | rejected"
        objectId resolvedBy FK
        date resolvedAt
        boolean tempPasswordGenerated
    }

    TimeSlot {
        objectId _id PK
        objectId trainerId FK
        string day "Monday - Saturday"
        string startTime "e.g. 06:00"
        string endTime "e.g. 07:00"
        string shift "morning | evening"
        boolean isBooked
        objectId bookedBy FK
        boolean isActive
    }
```

### 7.2 Detailed Schema Definitions & Models

#### A. Updated User Schema (`backend/models/User.js`)
```javascript
// Additions to member profile section:
wantsSupplements: {
  type: Boolean,
  default: false, // Default: NO. Explicit opt-in required
},
```

#### B. Updated DietPlan Schema (`backend/models/DietPlan.js`)
```javascript
const mealItemSchema = new mongoose.Schema(
  {
    food: { type: String, required: true },
    quantityGrams: { type: Number, required: true },
    calories: { type: Number, required: true },
    proteinG: { type: Number, required: true },
    carbsG: { type: Number, required: true },
    fatG: { type: Number, required: true },
  },
  { _id: false }
);

const mealSchema = new mongoose.Schema(
  {
    mealName: { type: String, required: true }, // e.g. "Pre-Workout Oatmeal"
    mealCategory: {
      type: String,
      enum: ["Breakfast", "Morning Snack", "Lunch", "Evening Snack", "Dinner", "Late Snack"],
      required: true,
    },
    specificTime: { type: String, default: "" }, // e.g. "07:30 AM"
    timeCategory: {
      type: String,
      enum: ["Morning", "Afternoon", "Evening", "Night"],
      required: true,
    },
    workoutRelation: {
      type: String,
      enum: ["Before Workout", "After Workout", "Not Workout-Related"],
      default: "Not Workout-Related",
    },
    items: [mealItemSchema],
    totalCalories: { type: Number, default: 0 },
  },
  { _id: false }
);

const supplementItemSchema = new mongoose.Schema(
  {
    supplementName: { type: String, required: true }, // e.g. "Creatine Monohydrate"
    dosage: { type: String, required: true },         // e.g. "5g"
    specificTime: { type: String, default: "" },      // e.g. "06:30 AM"
    timeCategory: {
      type: String,
      enum: ["Morning", "Afternoon", "Evening", "Night"],
      required: true,
    },
    workoutRelation: {
      type: String,
      enum: ["Before Workout", "After Workout", "Not Workout-Related"],
      default: "Not Workout-Related",
    },
    instructions: { type: String, default: "" },     // e.g. "Consume with 300ml water"
    safetyWarnings: { type: String, default: "" },   // e.g. "Drink at least 3L water daily"
  },
  { _id: false }
);

const dietPlanSchema = new mongoose.Schema(
  {
    member: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    dietitian: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: ["pending", "under_review", "approved"],
      default: "pending",
    },
    source: { type: String, enum: ["manual", "ml"], default: "manual" },
    meals: [mealSchema],
    supplements: [supplementItemSchema], // Strictly separate from meals
    supplementsApproved: { type: Boolean, default: false },
    notes: { type: String, default: "" },
    finalizedAt: { type: Date },
  },
  { timestamps: true }
);
```

#### C. Notification Schema (`backend/models/Notification.js`)
```javascript
const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    category: {
      type: String,
      enum: ["plan_assigned", "plan_approved", "change_request", "reassignment", "general"],
      required: true,
    },
    relatedId: { type: mongoose.Schema.Types.ObjectId, default: null },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);
```

---

## 8. RESTful API Endpoints & Contract Matrix

| Method | Endpoint | Access Role | Description |
| :---: | :--- | :---: | :--- |
| `POST` | `/api/auth/login` | Public | Authenticates user; returns JWT token and full profile for pre-population. |
| `POST` | `/api/auth/reset-via-question` | Public | Tier 1 self-service password reset using security question and hashed answer. |
| `POST` | `/api/auth/apply-password-reset` | Public | Tier 2 fallback application; submits formal request to Owner (`status: pending`). |
| `GET` | `/api/owner/password-requests` | Owner | Lists all pending password reset applications. |
| `POST` | `/api/owner/password-requests/:id/generate` | Owner | **Strict Gate:** Generates temporary password only for active pending applications. |
| `POST` | `/api/owner/users` | Owner | Creates Member/Staff with Name, Age, Gender, Profession, Mobile, and Specialization. |
| `GET` | `/api/catalogs/health-issues` | Public | Returns standardized catalog of medical conditions and health issues. |
| `GET` | `/api/catalogs/fitness-categories` | Public | Returns standardized catalog of fitness goals and categories. |
| `GET` | `/api/catalogs/specializations` | Public | Returns standardized trainer and dietitian specialization catalogs. |
| `POST` | `/api/member/profile` | Member | Submits completed multi-step profile including `wantsSupplements`. |
| `POST` | `/api/member/select-trainer-slot` | Member | Atomically reserves time slot and triggers shift-aligned dietitian auto-match. |
| `GET` | `/api/recommendations/workout/:memberId` | Trainer | Queries FastAPI `:8000`; returns AI draft workout plan based on member profile. |
| `GET` | `/api/recommendations/diet/:memberId` | Dietitian | Queries FastAPI `:8000`; returns AI draft diet plan & gated supplements. |
| `POST` | `/api/diet-plans` | Dietitian | Creates/updates diet plan with structured meal timings and supplements. |
| `GET` | `/api/notifications` | All Roles | Lists user notifications sorted newest-first. |
| `PATCH` | `/api/notifications/:id/read` | All Roles | Marks a single notification as read. |
| `PATCH` | `/api/notifications/read-all` | All Roles | Marks all user notifications as read. |
| `POST` | `/api/progress` | Member | Records daily weight, body fat %, and adherence notes. |
| `GET` | `/api/progress/member/:memberId` | Member/Staff | Retrieves historical progress logs. |

---

## 9. UI/UX Layout Specifications & Responsive Design

### 9.1 Mobile Virtual Device Optimization Principles
1. **Zero Monolithic Screens:** Multi-page intake forms are strictly divided into single-purpose steps.
2. **Keyboard-Aware Scroll Architecture:**
   ```dart
   Scaffold(
     resizeToAvoidBottomInset: true,
     body: SafeArea(
       child: SingleChildScrollView(
         physics: const BouncingScrollPhysics(),
         padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
         child: Column(...),
       ),
     ),
     bottomNavigationBar: PinnedNavigationFooter(),
   )
   ```
3. **Chip Selection Instead of Free-Text:** Eliminates continuous on-screen keyboard visibility during health and goal selection steps.

### 9.2 React Staff Suggestion Modals & Plan Editors
1. **`WorkoutSuggestionModal.js`:**
   - Displays Member Goal, Experience, and Medical Restrictions as header badges.
   - Generates 6-day split (Monday through Saturday).
   - Interactive table: allows Trainer to add/remove exercises, change sets, reps, and rest intervals.
   - Action: "Assign Workout Plan" commits plan directly to the Owner approval queue.
2. **`DietSuggestionModal.js`:**
   - Displays Member BMR, TDEE, Caloric Target, and Diet Preference.
   - **Supplement Gating Banner:** Clearly indicates if Member opted in (`wantsSupplements: Yes`) or opted out (`wantsSupplements: No`).
   - If opted out: The supplement section is completely hidden.
   - If opted in: Renders editable supplement cards (Supplement Name, Dosage, Timing, Safety Warnings).
   - Meal table allows adjusting clock time, time category (`Morning`, `Afternoon`, `Evening`, `Night`), and workout relation (`Pre-Workout`, `Post-Workout`, `Non-Workout Related`).

### 9.3 Flutter Supplement Preference Onboarding & Meal Timing Display
1. **`GoalsInfoScreen.dart` (Step 3 of Onboarding):**
   - Supplement opt-in card:
     ```
     ┌────────────────────────────────────────────────────────┐
     │  Do you want supplement recommendations?               │
     │  Your dietitian can suggest verified supplements       │
     │  matching your fitness objectives.                     │
     │                                                        │
     │         [   NO   ]             [  (YES)  ]             │
     └────────────────────────────────────────────────────────┘
     ```
2. **`DietPlanScreen.dart`:**
   - Chronological meal cards displaying:
     - Timing badge: `07:30 AM` • `Pre-Workout` • `Morning`.
     - Meal Category: `Breakfast`.
     - Food items list with portion size (grams) and macro chips (Calories, Protein, Carbs, Fat).
   - Dedicated **"Approved Supplements"** section (rendered only if approved supplements exist):
     - Distinct color-coded card styling.
     - Displays dosage, administration instructions, and dietitian safety warnings.

---

## 10. Machine Learning Pipeline, Dataset Architecture & Separate Models

### 10.1 ML Directory & Storage Architecture

```text
ml_service/
├── datasets/
│   ├── raw/                            # Original downloaded datasets (read-only)
│   │   ├── anuvaad_indb/               # Anuvaad_INDB_2024.11.xlsx (1.06 MB)
│   │   ├── indian_nutrition_data/      # 22 category JSON files (PrabhuBNG)
│   │   ├── lindsayjaacks_indb/         # INDB.xlsx, recipes.xlsx, FCTs, etc. (2.18 MB)
│   │   ├── suppdb/                     # suppdb_sample.csv, interactions_sample.csv
│   │   ├── verified_supplement_evidence/# 7 evidence CSVs + croissant.json
│   │   └── workout/                    # Raw open-source exercise dataset
│   └── processed/                      # Cleaned, standardized training sets
│       ├── clean_indian_foods.parquet  # Standardized 100g nutritional vectors
│       ├── clean_supplements.parquet   # Evidence-graded supplement dosages & rules
│       └── clean_exercises.parquet     # Exercises tagged with muscles, goals, levels
├── models/
│   ├── diet_model.pkl                  # Serialized Diet Recommendation Model
│   ├── workout_model.pkl               # Serialized Workout Recommendation Model
│   └── encoders.pkl                    # Feature encoders and scalers
├── prepare_diet_data.py                # Dataset extraction, cleaning, and normalization
├── prepare_workout_data.py             # Workout dataset extraction and cleaning
├── train_diet.py                       # Diet recommendation model training & evaluation
├── train_workout.py                    # Workout recommendation model training & evaluation
├── app.py                              # FastAPI endpoints, Pydantic schemas, inference
└── requirements.txt                    # fastapi, uvicorn, scikit-learn, pandas, numpy
```

### 10.2 Dataset Acquisition & Normalization Pipeline

A total of **43 raw dataset files** have been verified and downloaded into `ml_service/datasets/raw/`:
- **Anuvaad Solutions INDB:** Comprehensive regional Indian recipe database.
- **Lindsay Jaacks INDB Repository:** 10 Excel and Stata datasets (`INDB.xlsx`, `recipes.xlsx`, etc.).
- **PrabhuBNG Indian Nutrition Data:** 22 category JSON files covering millets, legumes, meat, dairy, vegetables, etc. (CC0 1.0 Universal).
- **SuppDB:** `suppdb_sample.csv` and `interactions_sample.csv` (CC BY-NC 4.0).
- **Verified Supplement Evidence:** 7 evidence CSVs covering condition-ingredient, bioavailability, and top picks (MIT / CC-BY-4.0).
- **Workout Dataset:** Sourced from verified open-source exercise catalogs (MIT / CC0) containing exercise mechanics, primary/secondary muscles, and equipment requirements.

#### Preprocessing Decisions:
- Standardize all food nutritional metrics to **per 100g edible portion**.
- Clean text fields, strip special characters, and tag food items with categorical filters: `is_veg`, `is_non_veg`, `is_vegan`, `is_dairy`, `is_nut`, `is_gluten`.
- Compile supplement evidence matrix matching fitness goals and dietary restrictions against clinical contraindications.

### 10.3 Diet Recommendation Model Architecture

1. **Caloric Target & Macronutrient Optimizer:**
   - BMR computed via Mifflin-St Jeor formula using member age, gender, height, and weight.
   - TDEE derived from workout shift and activity factor.
   - Target calories adjusted for fitness goal:
     - Weight Loss: TDEE − 500 kcal
     - Weight Gain: TDEE + 400 kcal
     - Maintenance: TDEE ± 0 kcal
2. **Food Item Recommendation (k-NN / Constrained Optimizer):**
   - Candidate pool: `clean_indian_foods.parquet`.
   - Hard filters applied before matching:
     - Dietary preference filter (`veg`, `non-veg`, `vegan`).
     - Medical & allergy exclusion filter (e.g., exclude high-GI foods for diabetes; exclude dairy for lactose intolerance).
   - Meal allocation: 4–5 meals per day (Breakfast, Morning Snack, Lunch, Evening Snack, Dinner) with automated timing recommendations anchored to member slot shift.
3. **Supplement Recommendation Component (Conditional):**
   - Active **only** if `wantsSupplements === true`.
   - Matches candidate supplements from `clean_supplements.parquet` based on member goal.
   - Verifies safety rules (e.g., no creatine for renal issues; check whey protein for milk allergy).

### 10.4 Workout Recommendation Model Architecture

1. **Training Split Generation:**
   - Evaluates Member Goal and Experience Level:
     - Beginner / General Fitness: 3-Day Full Body or 4-Day Upper/Lower Split.
     - Intermediate / Hypertrophy: 4 to 5-Day Push/Pull/Legs (PPL) Split.
     - Advanced: 5 to 6-Day Body-Part Target Split.
2. **Biomechanical Contraindication Filter:**
   - Excludes exercises incompatible with member's `healthIssues` and `injuries`:
     - *Lower Back Pain:* Remove spinal-loading squats/deadlifts; substitute with chest-supported rows and leg press.
     - *Knee Ligament Issues:* Remove high-impact plyometrics; substitute with low-impact quad/hamstring strengthening.
     - *Shoulder Impingement:* Substitute overhead barbell press with neutral-grip dumbbell movements.
3. **Volume and Intensity Allocation:**
   - Hypertrophy: 3–4 sets, 8–12 reps, 60–90s rest.
   - Fat Loss / Conditioning: 3–4 sets, 12–15 reps, 45–60s rest.
   - Strength: 4–5 sets, 3–6 reps, 120–180s rest.

### 10.5 FastAPI ML Microservice Specifications
- Running locally on `http://127.0.0.1:8000`.
- Lifespan startup event loads `diet_model.pkl` and `workout_model.pkl` into memory.
- Enforces strict Pydantic schemas: `WorkoutRecommendationRequest/Response` and `DietRecommendationRequest/Response`.
- `/health` endpoint reports model readiness and latency.

---

## 11. Phased Implementation Roadmap (Phases 10 through 17)

```
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                            PHASED IMPLEMENTATION ROADMAP                                    │
├──────────┬─────────────────────────────────────┬────────────────────────────────────────────┤
│ Phase    │ Title & Focus Area                  │ Key Deliverables                           │
├──────────┼─────────────────────────────────────┼────────────────────────────────────────────┤
│ Phase 10 │ Dataset Preprocessing & Workout     │ prepare_diet_data.py, clean parquet files, │
│          │ Dataset Acquisition                 │ acquired open-source workout dataset.      │
├──────────┼─────────────────────────────────────┼────────────────────────────────────────────┤
│ Phase 11 │ Separate ML Models Development      │ train_diet.py, train_workout.py,           │
│          │ & Training                          │ diet_model.pkl, workout_model.pkl.         │
├──────────┼─────────────────────────────────────┼────────────────────────────────────────────┤
│ Phase 12 │ FastAPI Microservice Implementation │ app.py on port 8000, Pydantic schemas,     │
│          │                                     │ /api/v1/recommend endpoints, health check. │
├──────────┼─────────────────────────────────────┼────────────────────────────────────────────┤
│ Phase 13 │ Backend ML Client & Timings         │ mlClient.js, DietPlan meal timings update, │
│          │ Integration                         │ User wantsSupplements field update.        │
├──────────┼─────────────────────────────────────┼────────────────────────────────────────────┤
│ Phase 14 │ React Staff Suggestion Modals       │ WorkoutSuggestionModal.js, DietSuggestion  │
│          │ & Plan Editors                      │ Modal.js with timing & supplement controls.│
├──────────┼─────────────────────────────────────┼────────────────────────────────────────────┤
│ Phase 15 │ Flutter Supplement Onboarding       │ GoalsInfoScreen supplement opt-in,         │
│          │ & Diet Plan Redesign                │ DietPlanScreen chronological schedule.     │
├──────────┼─────────────────────────────────────┼────────────────────────────────────────────┤
│ Phase 16 │ Hierarchical Notifications &        │ Notification.js, notificationController,   │
│          │ Progress Module Integration         │ progressController, React bell, Flutter UI.│
├──────────┼─────────────────────────────────────┼────────────────────────────────────────────┤
│ Phase 17 │ Full-Stack Regression Testing       │ Expanded test.js, widget_test.dart,        │
│          │ & Documentation Finalization        │ 0-regression verification, updated docs.   │
└──────────┴─────────────────────────────────────┴────────────────────────────────────────────┘
```

---

## 12. Verification, Testing & Security Audit

### 12.1 Automated Integration Test Suite Baseline
The existing system has been verified with:
- **Backend Integration Tests:** 62 passing tests (`npm test`).
- **Flutter Analyzer:** 0 issues found (`flutter analyze`).
- **Flutter Widget Tests:** Passed (`flutter test`).
- **Production Build:** React frontend compiles cleanly (`npm run build`).

### 12.2 New Acceptance Test Matrix

| Test Item | Verification Method | Expected Result |
| :--- | :--- | :--- |
| **Model Separation** | Python test script | `diet_model.pkl` and `workout_model.pkl` load independently into memory. |
| **Supplement Opt-Out Gating** | FastAPI test | Request with `wantsSupplements: false` returns `supplements: []`. |
| **Supplement Opt-In Verification** | FastAPI test | Request with `wantsSupplements: true` returns candidate supplements with dosage and warnings. |
| **Meal Timing Persistence** | Backend integration test | `specificTime`, `timeCategory`, `workoutRelation` persist and return in `/api/diet-plans`. |
| **Staff Review Gate** | React Web test | Staff can modify exercises or meal timings before assigning plan. |
| **Owner Approval Gate** | Backend test | Member receives `null` for plan until Owner approves it. |
| **Notification Dispatch** | Backend test | Notification document created upon plan assignment and change request submission. |
| **Mobile Viewport Safety** | Flutter emulator test | Step 3 supplement opt-in and diet plan screen render without `RenderFlex overflow`. |
| **Zero Regression** | `npm test` | All 62 original integration tests continue to pass alongside new tests. |

---

## 13. Risks, Assumptions & Architectural Constraints

1. **Local Architecture Constraint:** 100% on-premise execution. No third-party cloud APIs (OpenAI, AWS, Firebase) are permitted.
2. **Fixed Port Allocation:**
   - Express REST API: `http://localhost:5000` (Android emulator connects via `http://10.0.2.2:5000`).
   - React Web Portal: `http://localhost:3000`.
   - FastAPI ML Microservice: `http://localhost:8000`.
   - MongoDB Instance: `mongodb://127.0.0.1:27017`.
3. **Dataset Licensing Compliance:** All datasets utilized (INDB, PrabhuBNG, SuppDB, Verified Supplement Evidence, and Workout) are checked for permissive licensing (CC0, MIT, CC BY-NC) and retained in original format under `ml_service/datasets/raw/`.
4. **Clinical Advisory Role:** Recommendations generated by machine learning models are strictly advisory drafts. Every plan must be reviewed, adjusted, and approved by a qualified professional (Trainer, Dietitian) and the Gym Owner before delivery to members.

---

**Report Certification:** Approved for System Implementation  
**Document End**
