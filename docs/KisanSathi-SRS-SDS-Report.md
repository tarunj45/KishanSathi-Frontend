# CS400M MINOR PROJECT

# Kisan Sathi
### An AI-Assisted Crop Advisory Platform for Smallholder Farmers

## SRS + SDS Report

**BY**

Tarun Jangid — BTECH/25130/23
Shruti Sania — BTECH/25120/23

**Under the guidance of**
Dr. Santosh Kumar Aggarwal
(Assistant Professor)

---

**DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING**
**BIRLA INSTITUTE OF TECHNOLOGY, MESRA**
**OFF-CAMPUS, RANCHI**

**SEPTEMBER-2026**

---

## 1. Introduction

### Purpose

Kisan Sathi exists because of a fairly simple observation: the data a farmer needs to make good decisions already exists somewhere — a weather forecast, a mandi rate, a district-wise soil recommendation — but it's scattered across government portals, mostly in English, and built for someone sitting at a desktop, not a farmer standing in a field with a budget Android phone. This project pulls that scattered information into one place and turns it into advice a smallholder can actually act on: what to sow, when to irrigate, whether a leaf spot is a disease worth worrying about, and whether today's mandi price is worth selling into. It's meant to work in Hindi as easily as English, and it's meant to keep giving useful answers even when the network isn't cooperating.

### Scope

1. The system will allow farmer registration and login, secured through email-based verification.
2. A guided onboarding flow will capture the farmer's district, soil type, land size, irrigation source and location once, and reuse it everywhere.
3. Twelve advisory modules will be reachable from a single dashboard — crop recommendation, disease detection, weather, market prices, crop calendar, irrigation planning, pest alerts, expense tracking, profit estimation, voice assistant, notifications, and a farm profile.
4. The interface will be fully bilingual (English/Hindi) with a voice option for farmers who find typing difficult.
5. The application will be installable to a phone's home screen as a Progressive Web App, without needing a Play Store listing.
6. Out of scope for this version: payments or e-commerce, loans/insurance integration, IoT sensor hardware, and multiple user roles — the current build is farmer-only, and advisory rather than a certified agronomic prescription.

### Users of the System

1. **Farmer (primary user)** — manages his or her own farm profile, uses all twelve advisory modules, reports pests, and tracks expenses/profit.
2. **Guest** — can view the public landing/marketing pages and the login/signup screens, but cannot reach the portal without an account.
3. **External systems** — Weather API, the Agmarknet market-price data source, an AI vision/LLM service for disease diagnosis and the voice assistant, and an SMTP service for sending verification emails.

### Technology Stack

1. **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Lucide icons, Recharts for graphs.
2. **Backend:** Next.js API routes under `src/app/api` for server-side work such as authentication and verification; a typed `lib/` layer (clients + hooks) keeps data access out of the UI components.
3. **Data layer:** A mock-data layer stands in for a live database during development/demo, structured so it can be swapped for a real backend without rewriting screens.
4. **Services:** Nodemailer for email verification, Web Speech API for the voice assistant, and a fallback chain of AI services for disease diagnosis and crop advice.
5. **Deployment:** Vercel, chosen mainly because it's free at this scale and pairs naturally with Next.js.

---

## 2. Software Requirements (SRS Part)

### 2.1 Functional Requirements

The system shall allow a user to register using their mobile number or email address, verify their identity through email-based verification, and maintain a secure session throughout their use of the platform. Every portal route is protected behind login so that only authenticated farmers can access advisory features.

During onboarding, the system captures a complete farm profile — including the farmer's district, soil type, land size, and irrigation source — and reuses this context across every module so the farmer never has to re-enter it.

The dashboard is designed to answer "what should I care about today?" in a single glance. It summarises the current weather, pending tasks, latest market prices, and active alerts all on one screen, serving as the daily-use hub that links out to all twelve modules.

For crop advisory, the system ranks crop suggestions based on the farmer's soil type, the current season, and their district, drawing on agronomic data and AI-assisted reasoning. If the farmer suspects a plant disease, they can upload a leaf photograph and the system will return a disease name, a confidence score, and a recommended treatment — all powered by a fallback chain so that even if the primary AI service is down, the farmer still gets a useful answer.

Weather intelligence provides a 7-day forecast along with farm-specific advisories — for instance, "delay irrigation, rain expected tomorrow" — pulled from the Open-Meteo API and contextualised against the farmer's crop and location.

The market prices module shows live mandi modal prices sourced from Agmarknet, accompanied by a trend chart and a simple sell-or-hold hint so the farmer can time their sales better. The crop calendar takes a crop name and sowing date and generates a full season of dated, tickable tasks — from land preparation through harvest — that the farmer can check off as they go.

Irrigation planning goes beyond guesswork: it computes a daily soil-water balance using the crop coefficient, growth stage, soil water-holding capacity, and forecasted rainfall, then expresses the result as pump run-hours the farmer can directly act on.

The pest alerts module lets farmers report pest sightings in their area. These reports are coarsened to village or district level for privacy and then surfaced to nearby farmers as active outbreak alerts, creating a community early-warning network.

Expense tracking allows the farmer to log costs by category and crop, with the system rolling everything up into monthly totals and breakdowns. The profit calculator combines those costs with expected yield and the current market price to estimate the margin before harvest — giving the farmer a clear picture of whether the season is on track financially.

The voice assistant accepts spoken questions and answers back in Hindi or English, using the Web Speech API for speech-to-text and text-to-speech, with the same AI fallback chain behind it. Finally, the system offers a full English/Hindi toggle on every screen so the entire interface can be used in either language.

### 2.2 Non-Functional Requirements

The interface is designed to be usable on screens as small as 360 pixels wide, with large tap targets and icon-led inputs so that farmers using low-cost Android phones can navigate comfortably. First meaningful paint is kept fast even on 3G connections, with skeleton loaders shown instead of blank screens so the farmer always knows the app is working.

Reliability is treated as a first-class concern: every AI-driven feature has a defined fallback path — primary AI service, then secondary service, then a local rule-based engine — so the farmer never lands on an error page or a dead spinner. Security is handled sensibly: passwords are hashed, and the farmer's location is coarsened to village or district level before it's shared with any external service.

The application runs on any evergreen browser (Chrome, Edge, Firefox, Safari) and installs as a Progressive Web App directly to the phone's home screen — no Play Store listing required. The entire system is designed to run comfortably within free hosting tiers during development and demo, keeping the total running cost at zero.

### 2.3 Constraints

1. Needs a working internet connection for authentication, live weather, and live mandi prices — offline write support is not yet implemented.
2. Best experienced on Chrome, Edge or Firefox; the voice assistant quietly hides itself on browsers that don't support the Web Speech API rather than breaking.
3. Runs comfortably on Vercel's free hosting tier for demo purposes.
4. Mandi price data reflects the most recently published figures from the source, not live minute-by-minute rates.

---

## 3. System Design (SDS Part)

### 3.1 System Architecture

Kisan Sathi follows a client–server, API-driven architecture. The frontend is a Next.js 14 App-Router application written in TypeScript. Route groups keep concerns separated cleanly: `(auth)` handles login and signup, `(portal)` holds the twelve authenticated modules, and `onboarding`/`welcome` handle first-time setup. API routes under `src/app/api` take care of server-side work such as authentication and verification.

**Data flow (conceptual):**

```
[Farmer's Browser / PWA]  →  [Next.js App Router + API Routes]  →  [Typed lib/ client layer]  →  [Weather API / Agmarknet / AI Vision-LLM / Mock data]
```

The intelligence layer is deliberately built as a fallback chain — a primary AI service is tried first, a secondary AI service is tried if that fails, and a local rule-based knowledge base is the last resort — so the farmer always gets some answer instead of a spinner or an error.

### 3.2 Module Design

1. **Auth & Onboarding** — sign-up via mobile/email, email verification, and a one-time farm-profile capture.
2. **Dashboard** — answers "what should I care about today?" in a single glance — weather, tasks, prices, alerts.
3. **Crop Advisory** — ranks crop suggestions against soil, season and district.
4. **Disease Detection** — takes a leaf photograph and returns a disease name, a confidence score, and a treatment.
5. **Weather Intelligence** — 7-day forecast plus farm-specific advisories (e.g. delay irrigation, rain expected).
6. **Market Prices** — live mandi rates with a trend line and a simple sell/hold hint.
7. **Crop Calendar** — turns crop + sowing date into a dated, tickable task list for the whole season.
8. **Irrigation Planning** — a water-balance calculation expressed as pump run-hours, not a guess.
9. **Pest Alerts** — farmers report sightings; nearby farmers see active outbreaks near them.
10. **Expense Tracker** — logs costs by category and crop, rolled up into monthly totals.
11. **Profit Calculator** — combines cost, expected yield and market price into an estimated margin.
12. **Voice Assistant** — accepts spoken questions and answers back, in Hindi or English.
13. **Notifications** — consolidates reminders from every module into one actionable feed.
14. **Profile & Settings** — edit farm details, switch language, manage preferences.

### 3.3 Database Design

**Entities:** User / FarmProfile, Crop, Calendar Task, Expense, Pest Report, Notification.

**Relationships:** One farmer maps to many calendar tasks, many expenses, many pest reports and many notifications.

**Schema outline (conceptual):**

- **User** (UserID, Name, Email, PasswordHash, District, Soil, LandSize, IrrigationSource, Coordinates)
- **Crop / CalendarTask** (TaskID, UserID, CropName, SowingDate, TaskDate, Status)
- **Expense** (ExpenseID, UserID, Category, Crop, Amount, Date)
- **PestReport** (ReportID, UserID, PestType, Location, Date)
- **Notification** (NotificationID, UserID, Type, Message, Read)

### 3.4 User Interface Design

The interface is built mobile-first: large tap targets, icon-led navigation, and generous whitespace so it stays legible on a small, low-cost screen. The home page sets the tone — a clear value statement, a single primary call-to-action ("Go to dashboard"), and trust markers aimed squarely at the target user (works on low-end phones, English + Hindi, free to start).

1. **Login / Signup** — email or mobile entry, verification screen.
2. **Onboarding** — short guided form for district, soil, land size, irrigation source.
3. **Dashboard** — the daily-use hub linking out to all twelve modules.
4. **Navigation flow:** Landing → Login/Signup → Verification → Onboarding → Dashboard → individual modules → Logout.

---

### 3.5 Data Flow Diagrams (DFD)

#### DFD Level 0 — Context Diagram

Shows Kisan Sathi as a single process with all external entities.

```mermaid
flowchart TB
    Farmer([Farmer])
    Guest([Guest User])
    Weather[[Open-Meteo Weather API]]
    Market[[Agmarknet / data.gov.in]]
    AIVision[[AI Vision / LLM Service]]
    Mail[[SMTP Mail Service]]

    System((0. Kisan Sathi System))

    Guest -->|Sign-up / Login request| System
    System -->|Verification request| Mail
    Mail -->|Verification email| Guest

    Farmer -->|Profile, crop, sowing date, leaf photo, expenses, pest report, voice query| System
    System -->|Advisory, diagnosis, schedule, prices, alerts, notifications| Farmer

    System -->|Location / forecast query| Weather
    Weather -->|7-day forecast data| System

    System -->|Crop + district query| Market
    Market -->|Mandi price records| System

    System -->|Leaf image / question + context| AIVision
    AIVision -->|Diagnosis / advisory text| System
```

#### DFD Level 1 — Major Processes

Breaks the system into its main processes and data stores.

```mermaid
flowchart TB
    Farmer([Farmer])
    Guest([Guest])
    Weather[[Weather API]]
    Market[[Market API]]
    AIVision[[AI Vision / LLM]]
    Mail[[SMTP Mail]]

    P1((1.0 Authentication & Verification))
    P2((2.0 Onboarding & Profile))
    P3((3.0 Advisory Engine))
    P4((4.0 Disease Detection))
    P5((5.0 Weather & Market))
    P6((6.0 Planning: Calendar & Irrigation))
    P7((7.0 Pest Alerts))
    P8((8.0 Expense & Profit))
    P9((9.0 Voice Assistant))
    P10((10.0 Notifications))

    D1[(D1 Users)]
    D2[(D2 Farm Profiles)]
    D3[(D3 Calendar Tasks)]
    D4[(D4 Expenses)]
    D5[(D5 Pest Reports)]
    D6[(D6 Notifications)]

    Guest -->|credentials| P1
    P1 -->|Verification send| Mail
    Mail -->|Verification| Guest
    P1 <-->|user record| D1
    P1 -->|verified user| P2

    Farmer -->|profile details| P2
    P2 <-->|profile record| D2

    Farmer -->|soil, season, district| P3
    P3 <-->|read profile| D2
    P3 -->|crop question + context| AIVision
    AIVision -->|ranked crops / advice| P3
    P3 -->|recommendations| Farmer

    Farmer -->|leaf photo| P4
    P4 -->|image| AIVision
    AIVision -->|disease + confidence| P4
    P4 -->|diagnosis + treatment| Farmer

    Farmer -->|location / crop| P5
    P5 -->|forecast query| Weather
    Weather -->|forecast| P5
    P5 -->|price query| Market
    Market -->|prices| P5
    P5 -->|weather & prices| Farmer

    Farmer -->|crop + sowing date, plot data| P6
    P6 <-->|tasks| D3
    P6 <-->|read profile| D2
    P6 -->|forecast for water balance| P5
    P6 -->|calendar & irrigation schedule| Farmer

    Farmer -->|pest sighting| P7
    P7 <-->|reports| D5
    P7 -->|nearby outbreaks| Farmer

    Farmer -->|cost entry, yield, price| P8
    P8 <-->|expenses| D4
    P8 -->|totals & estimated margin| Farmer

    Farmer -->|spoken question| P9
    P9 -->|text + context| AIVision
    AIVision -->|answer| P9
    P9 -->|spoken answer| Farmer

    P3 -->|events| P10
    P6 -->|due tasks| P10
    P5 -->|price/weather alerts| P10
    P7 -->|outbreak alerts| P10
    P10 <-->|notifications| D6
    P10 -->|consolidated alerts| Farmer
```

#### DFD Level 2 — Process 4.0 (Disease Detection, with Fallback Chain)

Expands the most AI-heavy process to show the graceful-degradation logic.

```mermaid
flowchart TB
    Farmer([Farmer])
    AIVision[[Primary AI Vision API]]
    LocalModel[[Local Model Ensemble]]
    KB[(Disease Knowledge Base)]

    P41((4.1 Capture & Validate Image))
    P42((4.2 Call Primary Vision API))
    P43((4.3 Local Model Inference))
    P44((4.4 Knowledge-Base Lookup))
    P45((4.5 Format Result & Confidence))

    Farmer -->|leaf photo| P41
    P41 -->|validated image| P42
    P42 -->|image| AIVision
    AIVision -->|diagnosis| P45
    P42 -.->|API missing / failed| P43
    P43 -->|image| LocalModel
    LocalModel -->|prediction| P45
    P43 -.->|model unavailable| P44
    P44 <-->|symptom match| KB
    P44 -->|best-guess advice| P45
    P45 -->|disease name, confidence, treatment| Farmer
```

---

### 3.6 Sequence Diagrams

#### Seq 1 — Sign-up with Email Verification

```mermaid
sequenceDiagram
    actor G as Guest
    participant UI as Next.js UI
    participant API as API Route (/api/auth)
    participant Mail as SMTP Mail Service
    participant DB as Users Store

    G->>UI: Enter name, email/mobile, password
    UI->>UI: Validate input (auth-validation)
    UI->>API: POST /auth/send-verification {email}
    API->>Mail: Send verification email
    Mail-->>G: Verification email delivered
    API-->>UI: 200 OK (Verification sent)
    G->>UI: Enter received verification code
    UI->>API: POST /auth/verify {email, code}
    API->>API: Check code validity & expiry
    alt Code correct
        API->>DB: Create user record
        DB-->>API: User created
        API-->>UI: 200 Verified + session
        UI-->>G: Redirect to Onboarding
    else Code wrong/expired
        API-->>UI: 400 Invalid Code
        UI-->>G: Show error, allow resend
    end
```

#### Seq 2 — Onboarding (Farm Profile Capture)

```mermaid
sequenceDiagram
    actor F as Farmer
    participant UI as Onboarding Page
    participant Hook as use-farm-profile
    participant Client as profile client (lib)
    participant DB as Farm Profiles Store

    F->>UI: Enter district, soil, land size, irrigation source
    F->>UI: Allow geolocation (optional)
    UI->>UI: Validate fields
    UI->>Hook: saveProfile(data)
    Hook->>Client: persist profile
    Client->>DB: Store farm profile
    DB-->>Client: Saved
    Client-->>Hook: Success
    Hook-->>UI: Profile ready
    UI-->>F: Redirect to Dashboard
```

#### Seq 3 — Disease Detection with Fallback Chain

```mermaid
sequenceDiagram
    actor F as Farmer
    participant UI as Disease Page
    participant Svc as Detection Service
    participant AI as Primary Vision API
    participant Local as Local Model Ensemble
    participant KB as Knowledge Base

    F->>UI: Upload leaf photo
    UI->>Svc: analyze(image)
    Svc->>AI: Send image for diagnosis
    alt Primary AI responds
        AI-->>Svc: {disease, confidence, reasoning}
    else AI missing or fails
        Svc->>Local: Run local inference
        alt Local model available
            Local-->>Svc: {disease, confidence}
        else Local unavailable
            Svc->>KB: Symptom lookup
            KB-->>Svc: Best-guess advice
        end
    end
    Svc->>Svc: Format result; flag if low confidence
    Svc-->>UI: {disease, confidence, treatment}
    UI-->>F: Show diagnosis + treatment (or "uncertain")
```

#### Seq 4 — Weather Intelligence

```mermaid
sequenceDiagram
    actor F as Farmer
    participant UI as Weather Page
    participant WI as weather-intelligence (lib)
    participant Geo as Open-Meteo Geocoding
    participant Fc as Open-Meteo Forecast
    participant Prof as Farm Profile

    F->>UI: Open Weather Intelligence
    UI->>Prof: Read district / coordinates
    Prof-->>UI: Location
    UI->>WI: getForecast(location)
    WI->>Geo: Resolve coordinates (if only district)
    Geo-->>WI: lat, lon
    WI->>Fc: Request 7-day forecast
    Fc-->>WI: Temp, rainfall, WMO codes
    WI->>WI: Derive farm advisories (spray/irrigate/harvest windows)
    WI-->>UI: Forecast + advisories
    UI-->>F: Show 7-day weather + advice
```

#### Seq 5 — Market Prices

```mermaid
sequenceDiagram
    actor F as Farmer
    participant UI as Market Page
    participant MC as market client (lib)
    participant Agmark as Agmarknet API
    participant Prof as Farm Profile

    F->>UI: Open Market Prices
    UI->>Prof: Read crops + district
    Prof-->>UI: Crops, district
    UI->>MC: getPrices(crop, district)
    MC->>Agmark: Query modal price records
    Agmark-->>MC: Price rows (most recent date)
    MC->>MC: Compute trend + sell/hold hint
    MC-->>UI: Prices + trend + chart data
    UI-->>F: Show mandi rates (Recharts trend)
```

#### Seq 6 — Crop Calendar Generation

```mermaid
sequenceDiagram
    actor F as Farmer
    participant UI as Calendar Page
    participant CC as crop-calendar-client (lib)
    participant Prof as Farm Profile
    participant DB as Calendar Tasks Store

    F->>UI: Enter crop + sowing date
    UI->>Prof: Read soil / location
    Prof-->>UI: Context
    UI->>CC: generateCalendar(crop, sowingDate, context)
    CC->>CC: Map growth stages to dated tasks
    CC->>DB: Save task list
    DB-->>CC: Saved
    CC-->>UI: Dated, tickable tasks
    UI-->>F: Show season calendar
    F->>UI: Tick completed task
    UI->>DB: Update task status
```

#### Seq 7 — Irrigation Planning (Water Balance)

```mermaid
sequenceDiagram
    actor F as Farmer
    participant UI as Irrigation Page
    participant IC as irrigation-client (lib)
    participant WI as weather-intelligence
    participant Prof as Farm Profile

    F->>UI: Enter crop, growth stage, plot & pump details
    UI->>Prof: Read soil type, irrigation source
    Prof-->>UI: Soil water-holding, method
    UI->>WI: Get forecast rainfall (ETo signals)
    WI-->>UI: Rainfall + evapotranspiration data
    UI->>IC: computeSchedule(inputs)
    IC->>IC: Daily soil-water balance (Kc, stage, WHC, rainfall)
    IC->>IC: Convert deficit to pump run-hours
    IC-->>UI: Irrigation schedule (run-hours per day)
    UI-->>F: Show when & how long to irrigate
```

#### Seq 8 — Community Pest Alerts

```mermaid
sequenceDiagram
    actor F as Farmer
    participant UI as Pest Page
    participant PC as pest-client (lib)
    participant DB as Pest Reports Store
    participant N as Notifications

    F->>UI: Report pest sighting (type, date)
    UI->>PC: submitReport(type, location)
    PC->>PC: Coarsen location to village/district
    PC->>DB: Save pest report
    DB-->>PC: Saved
    PC->>N: Trigger nearby outbreak alerts
    PC-->>UI: Report accepted
    F->>UI: View nearby outbreaks
    UI->>PC: getNearbyOutbreaks(radius)
    PC->>DB: Query reports within radius
    DB-->>PC: Active outbreaks
    PC-->>UI: Outbreak list
    UI-->>F: Show alerts near farm
```

#### Seq 9 — Expense Tracking & Profit Estimation

```mermaid
sequenceDiagram
    actor F as Farmer
    participant UI as Expense/Profit Page
    participant EC as expense-client (lib)
    participant MC as market client
    participant DB as Expenses Store

    F->>UI: Add cost (category, crop, amount, date)
    UI->>EC: saveExpense(entry)
    EC->>DB: Store expense
    DB-->>EC: Saved
    EC-->>UI: Updated totals
    UI-->>F: Monthly totals + breakdown
    F->>UI: Estimate profit (expected yield)
    UI->>EC: getTotalCost(crop)
    EC->>DB: Sum costs for crop
    DB-->>EC: Total cost
    UI->>MC: getPrice(crop)
    MC-->>UI: Current market price
    UI->>UI: margin = (yield × price) − cost
    UI-->>F: Estimated margin before harvest
```

#### Seq 10 — Voice Assistant

```mermaid
sequenceDiagram
    actor F as Farmer
    participant UI as Voice Page
    participant STT as Web Speech (STT)
    participant VS as Assistant Service
    participant LLM as Primary LLM
    participant Alt as Secondary LLM
    participant Rules as Offline Rule Engine
    participant TTS as Web Speech (TTS)
    participant Prof as Farm Profile

    F->>UI: Tap mic, speak question (Hindi/English)
    UI->>STT: Capture speech
    STT-->>UI: Transcribed text
    UI->>Prof: Read farm context
    Prof-->>UI: Soil, district, crop
    UI->>VS: ask(text + context)
    VS->>LLM: Question + context
    alt Primary LLM responds
        LLM-->>VS: Answer
    else Primary fails
        VS->>Alt: Retry with secondary LLM
        alt Secondary responds
            Alt-->>VS: Answer
        else Secondary fails
            VS->>Rules: Offline rule lookup
            Rules-->>VS: Fallback answer
        end
    end
    VS-->>UI: Advisory answer
    UI->>TTS: Speak answer
    TTS-->>F: Spoken response (Hindi/English)
```

---

## 4. Conclusion

1. Kisan Sathi brings twelve otherwise-scattered advisory tools into one bilingual, mobile-first, installable web app — the kind of single tool that would normally take four or five separate apps to replicate.
2. Its main benefits are automation of routine calculations (irrigation hours, profit margin), a central place for farm records, and round-the-clock access from a phone the farmer already owns.
3. The fallback-chain design for every AI feature means the app keeps giving usable advice even when a network call or an AI service fails — reliability mattered as much to us as the features themselves.
4. Current limitation: The system is currently online-first and advisory rather than a certified agronomic prescription; treatments, dosages and irrigation figures are meant to be confirmed against local practice.
5. Future scope: Offline-first sync (queue data locally, sync when connectivity returns) is our top priority, along with a live FastAPI/PostgreSQL backend, a hosted disease-classification model (MobileNetV2/ViT), more regional languages, SMS/WhatsApp alerts for feature-phone users, and cooperative/extension-officer dashboards.

---

## 5. References

1. Government of India — Agmarknet / data.gov.in market price data.
2. Open-Meteo — free weather and geocoding APIs.
3. PlantVillage — public leaf-disease image dataset, referenced for the disease-detection approach.
4. Next.js Documentation — https://nextjs.org/docs
5. React and TypeScript official documentation.
6. Tailwind CSS Documentation.
7. Standard agronomic references for crop coefficients and soil water-holding values (irrigation module).

---

**Faculty Mentor**
Dr. Santosh Kumar Aggarwal
Assistant Professor
Computer Science and Engineering

*(Signature with date)*
