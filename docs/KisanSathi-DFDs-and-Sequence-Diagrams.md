# Kisan Sathi — Data Flow Diagrams & Sequence Diagrams

All diagrams are written in Mermaid syntax. Paste into any Mermaid renderer (or draw.io with Mermaid import) to export as images.

---

## Data Flow Diagrams (DFD)

### DFD Level 0 — Context Diagram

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

---

### DFD Level 1 — Major Processes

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

---

### DFD Level 2 — Process 4.0 (Disease Detection, with Fallback Chain)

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

## Sequence Diagrams

### Seq 1 — Sign-up with Email Verification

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

---

### Seq 2 — Onboarding (Farm Profile Capture)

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

---

### Seq 3 — Disease Detection with Fallback Chain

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

---

### Seq 4 — Weather Intelligence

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

---

### Seq 5 — Market Prices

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

---

### Seq 6 — Crop Calendar Generation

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

---

### Seq 7 — Irrigation Planning (Water Balance)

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

---

### Seq 8 — Community Pest Alerts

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

---

### Seq 9 — Expense Tracking & Profit Estimation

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

---

### Seq 10 — Voice Assistant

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
