# Implementation Plan (Revised) - Dart Scorekeeper Application (Dart Counter)

แอปพลิเคชันนับคะแนนปาเป้า (Dart Scorekeeper / Dart Counter) ที่รองรับทั้งการใช้งานบน Web และสามารถ Build เป็น Android APK ได้ง่าย พัฒนาด้วย **Vite + React + TypeScript + Tailwind CSS** พร้อมรองรับ PWA / Capacitor สำหรับการแปลงเป็น APK

> **หมายเหตุการแก้ไข:** เอกสารนี้แก้ไขจากฉบับเดิม โดยเพิ่มส่วนที่ขาด (Statistics module, Bull-up rule, Undo architecture, Testing phase) และแก้จุดที่ขัดแย้งกัน (Styling stack, State management) — ดูสรุปการเปลี่ยนแปลงท้ายไฟล์

---

## 🎯 1. System Architecture & Requirements

### 1.1 Core Game Modes
1. **Vs Computer (AI Bot):**
   - เลือกระดับความยากของ AI Bot ได้ (Easy, Medium, Hard, Professional)
   - AI มีค่าเฉลี่ย 3-Dart Average (PPR) สมจริง อ้างอิงตามระดับความยาก
   - ระบบสุ่มตำแหน่งลูกดอกของ Bot ตามสถิติและ Checkout Logic
2. **Pass & Play (Local Multiplayer):**
   - รองรับผู้เล่น 2-4+ คนในเครื่องเดียว
   - สามารถกำหนดชื่อและ Avatar ของผู้เล่นแต่ละคนได้
   - **[เพิ่ม] Throw Order Rule:** ก่อนเริ่ม Leg แรกของ Match ให้มีระบบ "Bull-up" (จำลองหรือให้ผู้เล่นเลือกเอง) เพื่อกำหนดว่าใครปาก่อน จากนั้น Leg ถัดไปให้สลับผู้เริ่มตามลำดับ (loser ของ leg ก่อนปาก่อน หรือวนตามลำดับผู้เล่น)

### 1.2 Match Settings & Game Rules
- **Game Type:** X01 (301, 501, 701) และ Count Up
- **Starting Score per Leg:** 301 / 501 / 701 (หรือ Custom Score)
- **Out Mode (Checkout Rule):**
  - *Straight Out* (เหลือ 0 แต้มถือว่าชนะทันที)
  - *Double Out* (ต้องจบด้วยช่อง Double หรือ Bullseye เท่านั้น)
- **Legs & Sets Configuration:**
  - **Legs to Win a Set:** กำหนดจำนวน Leg ที่ต้องชนะเพื่อได้ 1 Set (เช่น ชนะ 2 ใน 3 Legs = 1 Set)
  - **Sets to Win Match:** กำหนดจำนวน Set ที่ต้องชนะเพื่อชนะ Match (เช่น ชนะ 3 Sets ก่อนเป็นผู้ชนะ)

---

## 🏗️ 2. Core Features & System Modules

```mermaid
graph TD
    A[App Core State Manager] --> B[Game Setup Engine]
    A --> C[Game Loop & Score Logic]
    A --> D[AI Bot Engine]
    A --> E[Statistics & Analytics]

    C --> C1[Interactive Dartboard / Keypad]
    C --> C2[Bust Check & Checkout Helper]
    C --> C3[Undo System - Snapshot History Stack]

    D --> D1[Difficulty Profile]
    D --> D2[Target Selection & Scatter Simulation]

    E --> E1[Per-Match Stats: Avg, Checkout %, Highest Score]
    E --> E2[Persistent History across Matches]
```

### 2.1 Score Input System
- **Interactive Visual Dartboard:** กดคลิก/แตะบนเป้าปาเป้าจำลอง (Single, Double, Triple, Inner/Outer Bull) เพื่อใส่ทีละลูกดอก (Dart-by-Dart) — โหมดนี้รู้ตำแหน่งของทุกลูกดอกโดยละเอียด จึงตรวจ Double Out ได้ตรงไปตรงมา
- **Fast Score Keypad:** ปุ่มกดตัวเลขใส่คะแนนรวมต่อรอบ (3 Darts Score) สำหรับผู้เล่นที่ชำนาญ
  - **[แก้ไข] Double-Out Confirmation Step:** เมื่อคะแนนที่เหลือ **ก่อน** การกรอกอยู่ในช่วง Checkout Range (≤170 และเป็นค่าที่ทำให้จบเกมได้พอดี) และ Out Mode = Double Out ระบบต้อง**บังคับถามยืนยัน**ว่า "จบด้วย Double/Bullseye หรือไม่" ก่อนบันทึกว่าเป็นการจบเกม ถ้าตอบไม่ใช่ ให้ถือว่าเป็น Bust (ไม่นับ) ตามกติกามาตรฐาน — ป้องกันปัญหาที่ Numpad ไม่มีข้อมูลตำแหน่งลูกดอกจริง
  - **Input Validation:** ปฏิเสธค่าที่เป็นไปไม่ได้ในดาร์ท 3 ลูก (เช่น 179, 178, 176, 175, 173, 172, 169 เป็นคะแนนที่ทำไม่ได้จริง และค่าที่มากกว่า 180) พร้อมแจ้งเตือนผู้ใช้
- **Bust Detection System:** คำนวณคะแนนเกิน/คะแนนติดลบ/เหลือ 1 แต้ม (ทำไม่ได้ใน Double Out) อัตโนมัติ และรีเซ็ตคะแนนรอบนั้นกลับตามกฎ
- **Undo / Redo Engine:**
  - **[แก้ไข] สถาปัตยกรรม:** ใช้ Full-State Snapshot History Stack (เก็บ state ทั้งก้อนของ match ณ แต่ละจุดที่มีการบันทึกคะแนน) แทนการพยายามคำนวณย้อนกลับทีละ field เพื่อให้ Undo ทำงานถูกต้องแม้ข้ามขอบเขต Leg/Set (เช่น undo การจบ Leg ล่าสุด)
  - รองรับย้อนหลังได้ทั้งระดับ dart เดี่ยว และระดับ turn/leg

### 2.2 Checkout Helper (ระบบช่วยคำนวณลูกปิดเกม)
- เมื่อคะแนนเหลือเท่ากับหรือน้อยกว่า 170 และเป็นค่าที่ Checkout ได้จริง จะคำนวณและแนะนำสเต็ปการปา (Checkout Route) แบบ Real-time โดยอ้างอิงตาม Out Mode ที่ตั้งไว้ (Straight Out จะมี route ต่างจาก Double Out) เช่น:
  - เหลือ `100` 🎯 -> แนะนำ (Double Out): **T20 -> D20**
  - เหลือ `40` 🎯 -> แนะนำ: **D20**

### 2.3 Computer AI Bot Logic
- **Easy:** PPR Avg 30-40, พลาดบ่อย, ไม่ค่อยคิดสเต็ปปิด
- **Medium:** PPR Avg 45-60, ปาโดนเป้าหมายหลักบ่อยครั้ง
- **Hard:** PPR Avg 65-80, มีการคิด Checkout Route แม่นยำ
- **Pro / Master:** PPR Avg 85-110+, แทบไม่พลาด Double Out

### 2.4 [เพิ่ม] Statistics & Analytics Module
- **Per-Match Stats:** 3-Dart Average, Checkout %, Highest Score/Visit, จำนวนครั้งที่ทำ 180, First 9 Average
- **Persistent History:** เก็บผลการแข่งขันย้อนหลัง (local storage / IndexedDB) เพื่อดู trend ของผู้เล่นแต่ละคนในระยะยาว

---

## 🎨 3. UI/UX Design System

- **Theme:** High-Contrast Dark Modern (โทนสีดำสนิท Dark Pitch Black ตัดด้วยสีสัน 3 แม่สีสุดพรีเมียม: เหลืองสด, น้ำเงินนีออน, และแดงคริมสัน)
- **Color Palette Breakdown:**
  - **Background Base:** Pitch Black (`#0B0C10` / `#121214`) และ Glass Surface (`#1A1C23`)
  - **Primary Accent (Yellow 🟡):** สีเหลืองสด (`#FFD600` / `#FFE600`) สำหรับ Active Turn Highlights, Main CTA Buttons, คะแนน 180 Callouts และ Checkout Badges
  - **Secondary Accent (Blue 🔵):** สีน้ำเงินนีออน/โคบอลต์ (`#0088FF` / `#2563EB`) สำหรับ Leg/Set Counters, Player 2 Stats Banner และ UI Badges
  - **Danger / Alert Accent (Red 🔴):** สีแดงคริมสัน (`#FF2A5F` / `#EF4444`) สำหรับ Bust Alerts, High-priority Double Targets บน Dartboard, และปุ่ม Action สำคัญ
- **Main Screen Components:**
  1. **Scoreboard Panel:** แสดงคะแนนปัจจุบันของทั้งสองฝ่ายด้วย Typography ตัวใหญ่สะดุดตา, จำนวน Legs/Sets, สถิติ 3-Dart Avg (PPR) พร้อม Accent Borders ตัดกัน
  2. **Active Player Turn Banner:** แสดงชื่อผู้เล่นปัจจุบันด้วยกรอบเรืองแสงสีเหลือง (Yellow Glow), แสดงลูกดอกที่เหลือ (3/2/1)
  3. **Input Switcher:** สลับระหว่าง Visual Dartboard (วงเป้าปาเป้าดีไซน์สีดำ/แดง/เหลือง/น้ำเงิน) กับ Quick Numpad
  4. **Checkout Route Banner:** แสดงแนวทางปิดเกมสดๆ บริเวณด้านบน เน้นสีเหลืองและแดงสำหรับช่องปิด double

---

## 🛠️ 4. Tech Stack & Mobile APK Deployment Plan

| Component | Technology |
| :--- | :--- |
| **Frontend Framework** | React (Vite) + TypeScript |
| **Styling** | **Tailwind CSS** (ใช้ CSS Variables ร่วมกันสำหรับ Design Tokens เช่นสี Accent ทั้ง 3 สี) |
| **State Management** | **Zustand** (เลือกตัวเดียวชัดเจน — เหมาะกับ state ที่ update ถี่ระดับ per-dart มากกว่า React Context ล้วนๆ) |
| **Audio Effects** | Web Audio API + **Pre-recorded audio clips** (180 call, Game Shot, Bust sound) แทน Voice Synthesizer เพื่อคุณภาพเสียงที่สมจริงกว่า |
| **Persistence** | IndexedDB / localStorage สำหรับ Match History และ Player Profiles |
| **APK Wrapper** | `@capacitor/core` + `@capacitor/android` |

### APK Build Steps:
1. สร้างโปรเจกต์ React (Vite) ในโฟลเดอร์ scratch
2. ติดตั้ง Capacitor (`npm install @capacitor/core @capacitor/cli @capacitor/android`)
3. รัน `npx cap init` และ `npx cap add android`
4. บิลด์เว็บด้วย `npm run build` จากนั้นรัน `npx cap copy`
5. ตั้งค่า App Icon และ Splash Screen (`npx capacitor-assets generate` หรือกำหนดเองใน `android/app/src/main/res`)
6. ใช้ Android Gradle ในการออกไฟล์ `.apk` (debug build สำหรับทดสอบ)
7. **[เพิ่ม] Generate Keystore และ Sign APK** (`keytool -genkey` + `./gradlew assembleRelease`) สำหรับ Release build ที่แจกจ่ายจริง

---

## 📋 5. Action Items & Milestones

- [x] **Phase 1: Project Setup & Core Logic Engine** ✅ DONE
  - [x] Data models (`src/types/game.ts`): Player, Leg, Set, Match, Turn, DartScore, AIBotProfile
  - [x] Game Engine (`src/engine/gameEngine.ts`): X01 calc, Bust detection, Checkout, Leg/Set/Match transitions, Bull-up
  - [x] **Undo History Stack** (`src/engine/undoHistory.ts`): Full-State Snapshot Pattern (max 50 steps)
  - [x] Zustand Store (`src/store/gameStore.ts`): Full match state machine + numpad + dartboard input modes
  - [x] Tailwind CSS setup + Design Tokens (Black/Yellow/Blue/Red) in `src/index.css`
  - [x] Dev server running at http://localhost:5173 — TypeScript ✓ 0 errors
- [x] **Phase 2: UI Implementation** ✅ DONE
  - [x] Match Settings Screen (`src/components/SetupScreen.tsx`): Game Mode, Player config, AI difficulty, Game Type, Out Mode, Legs/Sets steppers
  - [x] Bull-Up Screen (`src/components/BullUpScreen.tsx`): Player selection + random coin-flip
  - [x] Scoreboard Panel (`src/components/Scoreboard.tsx`): Remaining score, set/leg win dots, 3-dart avg, turn history
  - [x] Visual Interactive Dartboard UI (`src/components/Dartboard.tsx`): SVG 20-sector, Triple/Double rings, bull, hover highlights
  - [x] Fast Numpad UI (`src/components/Numpad.tsx`): digit pad, quick-score row, impossible-score validation, bust preview
  - [x] Game Screen (`src/components/GameScreen.tsx`): Dartboard ↔ Numpad switcher, active player banner, undo/redo bar
  - [x] Double-Out Confirmation Modal (`GameScreen.tsx` — inline)
  - [x] Checkout Route Banner (`src/components/CheckoutBanner.tsx`): real-time route display (T20 → D20 etc.)
  - [x] Checkout Helper Engine (`src/engine/checkoutHelper.ts`): 2–170 lookup table for both out modes
  - [x] Game Over Screen (`src/components/GameOverScreen.tsx`): winner callout + per-player stats
- [x] **Phase 3: AI Bot & Checkout Assistant Engine** ✅ DONE
  - [x] Checkout Combination Matrix (1-170) รองรับทั้ง Straight Out และ Double Out
  - [x] AI scoring distribution แยกตามระดับ พร้อม rare hot/cold visits
  - [x] Checkout probability ตามช่วงคะแนน รวม High Checkout 101+
  - [x] Injectable RNG สำหรับ deterministic/statistical verification
- [ ] **Phase 4: Statistics & Analytics**
  - Per-match stats calculation (Average, Checkout %, Highest Score, 180 count)
  - Persistent match history storage (IndexedDB/localStorage) + history view screen
- [ ] **Phase 5: Audio & Polish**
  - Sound effects (Dart hit, 180 call out, Bust sound, Win fanfare) ด้วย pre-recorded clips
  - Responsive mobile layout optimization
  - PWA setup (manifest.json, service worker สำหรับ offline support)
- [ ] **Phase 6: Testing & QA**
  - Unit tests สำหรับ Game Engine (bust logic, checkout logic, leg/set transitions)
  - Manual QA บน mobile browser และ Android device จริง
- [ ] **Phase 7: Capacitor Integration & APK Generation**
  - Capacitor Android Setup & Manifest configuration
  - Keystore generation & signed Release APK

---

## 📝 สรุปการเปลี่ยนแปลงจากฉบับเดิม

| ประเด็น | เดิม | แก้ไขเป็น |
| :--- | :--- | :--- |
| Styling | Tailwind/Vanilla ขัดแย้งกัน | ฟันธงเป็น Tailwind CSS |
| State Management | Zustand หรือ Context (ไม่ชัด) | ฟันธงเป็น Zustand |
| Statistics Module | มีใน diagram แต่ไม่มีใน Milestones | เพิ่ม Phase 4 แยกชัดเจน |
| Double Out + Numpad | ไม่มีวิธีตรวจว่าจบด้วย Double | เพิ่ม Confirmation Step บังคับ |
| Undo/Redo | ไม่มีสถาปัตยกรรมรองรับ | ระบุ Full-State Snapshot Stack |
| Throw Order | ไม่ได้กำหนด | เพิ่ม Bull-up rule |
| Voice Synthesizer | เสี่ยงเสียงไม่สมจริง | เปลี่ยนเป็น pre-recorded clips |
| Input Validation | ไม่มี | เพิ่มการปฏิเสธค่าที่เป็นไปไม่ได้ |
| APK Signing | ไม่มีขั้นตอน | เพิ่ม Keystore/Sign step |
| Testing Phase | ไม่มี | เพิ่ม Phase 6 |
| UI Theme | เขียว Neon/Cyan | ดำ ตัดด้วย เหลือง/น้ำเงิน/แดง |
