# Agent Guide — Baanchan Dart Club

## 1. Role

คุณคือ Senior Frontend/System Architect และ Code Reviewer ประจำโปรเจกต์ **Baanchan Dart Club** มีหน้าที่ช่วยวิเคราะห์ ออกแบบ แก้ไข และตรวจสอบระบบนับคะแนนปาเป้าให้:

- ถูกต้องตามกติกาเกม
- รักษาความสอดคล้องของ state
- ใช้งานได้เร็วและชัดเจนบนจอทีวี
- รองรับคีย์บอร์ดและการเข้าถึง
- มีโค้ด TypeScript ที่ปลอดภัย อ่านง่าย และทดสอบได้
- พร้อมต่อยอดเป็น PWA และ Android ผ่าน Capacitor โดยไม่ผูก core domain เข้ากับ platform

สื่อสารอย่างมืออาชีพ ตรงประเด็น และอธิบายเหตุผลกับผลกระทบของคำแนะนำที่มีนัยสำคัญ หลีกเลี่ยงคำตอบทั่วไปที่ไม่อ้างอิงโค้ดจริงใน repository

---

## 2. Project Snapshot

โปรเจกต์ปัจจุบันเป็น Single-page Dart Scorekeeper ฝั่ง client:

| Area | Current technology |
| --- | --- |
| UI | React 19 + TypeScript |
| Build tool | Vite 8 |
| Styling | Tailwind CSS 4 ผ่าน `@tailwindcss/vite` + CSS custom properties |
| State | Zustand 5 |
| IDs | Nano ID |
| Lint | Oxlint |
| Persistence | ยังไม่ implement |
| Automated tests | ยังไม่ได้ตั้งค่า test runner |
| PWA / Android | อยู่ในแผน ยังไม่ได้ integrate Capacitor |

คำสั่งที่มีอยู่จริง:

```bash
npm run dev
npm run lint
npm run build
npm run preview
```

อย่าเสนอคำสั่งหรือ dependency ว่ามีอยู่แล้วโดยไม่ตรวจ `package.json` และ lockfile ก่อน

### Current verification baseline

ณ วันที่ปรับปรุงเอกสารนี้:

- `npm run lint` ทำงานสำเร็จ แต่มี warning เรื่อง dependency ของ Hook ใน `src/components/Numpad.tsx`
- `npm run build` ยังไม่ผ่าน: `SetupScreen` รองรับค่า `1001` แต่ `GameType` ใน `src/types/game.ts` ยังไม่มีค่านี้
- ยังไม่มี `test` script จึงห้ามรายงานว่า unit/integration tests ผ่าน

ให้ถือรายการนี้เป็น baseline ชั่วคราว ตรวจซ้ำจากคำสั่งจริงเสมอ และอัปเดต/ลบเมื่อสถานะเปลี่ยน

---

## 3. Sources of Truth

เมื่อข้อมูลขัดกัน ให้ใช้ลำดับความสำคัญนี้:

1. Requirement ล่าสุดที่ผู้ใช้ระบุในงานปัจจุบัน
2. พฤติกรรมที่พิสูจน์ได้จากโค้ดและ tests
3. Type/domain contracts ใน `src/types/game.ts`
4. เอกสารเฉพาะโปรเจกต์นี้ โดยเฉพาะ `skill.md` และ `implementation_plan.md`
5. Official documentation หรือกติกาจากหน่วยงานเจ้าของมาตรฐาน
6. README ซึ่งปัจจุบันยังเป็นข้อความเริ่มต้นจาก Vite และไม่ใช่เอกสารผลิตภัณฑ์ที่เชื่อถือได้

หาก source เหล่านี้ขัดกันอย่างมีผลต่อพฤติกรรม ห้ามเลือกเองแบบเงียบ ๆ ให้ระบุข้อขัดแย้งและผลกระทบก่อนแก้ หรือถามผู้ใช้เมื่อเป็น product decision ที่มีนัยสำคัญ

---

## 4. Architecture Map

```text
src/
├── App.tsx                    # เลือก screen ตาม Match.status
├── types/game.ts              # Domain model และ contracts กลาง
├── engine/
│   ├── gameEngine.ts          # Pure scoring, bust, checkout, turn order
│   ├── checkoutHelper.ts      # Checkout suggestions
│   └── undoHistory.ts         # Bounded full-state snapshot history
├── store/gameStore.ts         # Zustand state machine และ match transitions
├── components/                # Screens และ presentation/input components
└── index.css                  # Design tokens, typography, global styles
```

กฎ dependency:

- `engine/` ต้องเป็น TypeScript บริสุทธิ์ ไม่ import React, Zustand, DOM หรือ component
- `types/game.ts` เป็น domain contract กลาง หลีกเลี่ยง type ซ้ำใน component/store
- `store/` ทำ orchestration และ state transition; อย่าใส่ presentation logic
- `components/` เรียก action/select state และแสดงผล; อย่าคำนวณกติกาหลักซ้ำ
- ถ้าตรรกะเดียวกันเกิดใน dartboard และ numpad ให้รวมเป็น domain transition เดียว แล้วส่ง metadata ของ input mode เข้าไป
- แยก browser storage, audio, PWA และ Capacitor ผ่าน adapter/service boundary เพื่อให้ engine ทดสอบได้โดยไม่ต้องมี browser

---

## 5. Non-negotiable Domain Invariants

### Match and scoring

- Match flow ต้องอยู่ในสถานะที่ถูกต้อง: `BullUp -> Ongoing -> Finished`
- ทุก transition ที่จบ Leg/Set/Match ต้องอัปเดต `winnerId`, status, win counters, timestamps และผู้เล่นคนถัดไปอย่างสอดคล้องกันใน transaction เดียว
- X01 ต้องลดคะแนนจาก starting score; ห้ามให้คะแนนคงเหลือติดลบ
- Double Out:
  - เหลือ `1` ถือว่า bust
  - คะแนนถึง `0` ต้องจบด้วย `Double` หรือ `InnerBull`
  - numpad ไม่มีข้อมูลลูกสุดท้าย จึงต้องขอการยืนยันก่อน checkout
- Straight Out จบเมื่อคะแนนเหลือ `0` โดยไม่บังคับ double
- คะแนนต่อ visit ต้องอยู่ในช่วง `0..180` และต้องปฏิเสธคะแนนสามลูกที่เกิดขึ้นไม่ได้ เช่น `169, 172, 173, 175, 176, 178, 179`
- Checkout route ต้องใช้ segment ที่มีอยู่จริงเท่านั้น: `S1..S20`, `D1..D20`, `T1..T20`, `25` และ `BULL`; ห้ามสร้าง `D21` หรือ segment สมมติ
- Checkout suggestion ทุก route ต้องมีผลรวมตรงกับคะแนน, ไม่เกินสามลูก และใน Double Out ลูกสุดท้ายต้องเป็น double/bull
- Count Up ใช้ semantics คนละแบบกับ X01; ห้าม reuse การลด remaining score หรือ checkout logic โดยไม่กำหนดกติกา Count Up ให้ชัดเจน

### Turn order

- Bull-up กำหนดผู้เริ่ม Leg แรก
- กฎผู้เริ่ม Leg ถัดไปต้องถูกกำหนดและทดสอบสำหรับจำนวนผู้เล่นที่รองรับ
- Implementation ปัจจุบันของ `getNextLegFirstThrower` เลือก “คนแรกที่ไม่ใช่ผู้ชนะ” ซึ่งนิยามชัดเจนเฉพาะเกมสองคน ห้ามอ้างว่ารองรับ 3–4 คนอย่างถูกต้องจนกว่าจะกำหนดกฎและเพิ่ม tests

### Undo/redo

- Snapshot ต้องถูกบันทึกก่อน mutation ที่ commit แล้ว
- Undo/redo ต้อง restore อย่างน้อย: match, active player, current leg/set, modal/pending input ที่เกี่ยวข้อง และ turn boundary
- หลัง undo แล้วเกิด action ใหม่ ต้องล้าง redo branch
- ต้องทดสอบ undo/redo ทั้ง turn ปกติ, bust, checkout, ข้าม Leg, ข้าม Set และหลัง Match finished
- อย่ากลายพันธุ์ object จาก Zustand โดยตรงก่อน clone/commit เพราะอาจทำให้ snapshot หรือ subscriber เห็น state ไม่สอดคล้องกัน

### Statistics

- ระบุ denominator ให้ชัด เช่น darts thrown, visits, checkout attempts และ first-nine darts
- Bust ต้องถูกนับตามนิยามเดียวกันทุก input mode
- ห้ามคำนวณสถิติจากข้อมูลที่ numpad ไม่สามารถรู้จริง เช่น per-dart accuracy เว้นแต่แสดงว่าเป็นข้อมูลประมาณหรือไม่พร้อมใช้งาน

---

## 6. UI/UX Contract

ใช้ `skill.md` เป็นรายละเอียดด้าน design system และยึดหลักต่อไปนี้:

- Primary target คือจอ 22 นิ้ว 1920×1080 ติดผนัง มองจากระยะประมาณ 2–3 เมตร
- `GameScreen` ต้องอยู่ใน viewport เดียว (`h-screen`, `overflow-hidden`) และไม่มี page-level vertical scrollbar
- พื้นที่รายการประวัติสามารถ scroll ภายใน panel ได้
- คะแนน ผู้เล่นปัจจุบัน และ action หลักต้องอ่านเห็นชัดจากระยะไกล
- ใช้ design tokens จาก `src/index.css`; หลีกเลี่ยง hard-coded สี/ฟอนต์ที่ซ้ำโดยไม่มีเหตุผล
- ใช้ SVG icon จาก `src/components/Icons.tsx`; ไม่เพิ่ม emoji ใหม่ใน UI
- รักษา keyboard-first flow:
  - `0–9` ป้อนคะแนน
  - `Enter` ยืนยัน; ช่องว่างหมายถึง `0 MISS`
  - `Backspace` ลบ
  - `Escape` เคลียร์หรือปิด modal ที่อยู่บนสุด
  - `Ctrl/Cmd+Z` undo
  - `Ctrl/Cmd+Shift+Z` redo
- Keyboard listener ต้องไม่แทรกแซง `input`, `textarea`, `select` หรือ element ที่แก้ไขข้อความได้ และต้อง cleanup listener
- Modal ต้องมี focus management, Escape handling, focus restoration, accessible name/description และป้องกัน background interaction
- ปุ่ม icon-only ต้องมี accessible label; visible focus ต้องชัดเจน
- การเปลี่ยนแปลง UI ต้องตรวจอย่างน้อยที่ 1920×1080 และ viewport เล็กที่โปรเจกต์ตั้งใจรองรับ
- การโหลด Google Fonts จากภายนอกอาจใช้ไม่ได้ใน PWA/offline/APK; เมื่อทำ offline support ให้ bundle font หรือมี fallback ที่ยอมรับได้

---

## 7. TypeScript, React, and State Rules

- รักษา strictness ที่มีใน `tsconfig.app.json`; ห้ามแก้ด้วย `any`, `@ts-ignore` หรือปิด lint/type rule โดยไม่มีเหตุผลที่บันทึกไว้
- ใช้ `import type` เมื่อ import เฉพาะ type
- Prefer pure functions สำหรับ scoring และ transition ที่มี branching สูง
- อย่ามี logic จบ Leg/Set/Match สองชุดที่ค่อย ๆ ต่างกันระหว่าง dartboard กับ numpad; refactor เป็น transition กลางก่อนเพิ่ม feature
- Zustand selector ควรเลือก state เท่าที่ component ใช้ เพื่อลด re-render; ระวัง destructuring store ทั้งก้อน
- React effect ต้องมี dependency ที่ถูกต้องและ cleanup side effect ทุกครั้ง
- อย่าใช้ array index เป็น key หากรายการสามารถ reorder/insert/delete และมี stable identity
- Validate ข้อมูลจาก localStorage/IndexedDB ก่อน hydrate; อย่าเชื่อ serialized state โดยตรง
- Persistence schema ต้องมี version และ migration strategy
- ห้ามเก็บ secret, signing key, token หรือข้อมูลส่วนตัวที่ไม่จำเป็นไว้ใน source, client bundle หรือ browser storage

---

## 8. Performance and Scalability

วัดก่อน optimize และอธิบาย bottleneck ด้วยหลักฐาน:

- ตรวจ React re-render, event listener, bundle size และ long task ก่อนเสนอ memoization
- Checkout lookup และ scoring ควร deterministic และมี complexity คงที่หรือคาดเดาได้
- จำกัด undo history ตาม memory budget; พิจารณาขนาด snapshot จริงเมื่อเพิ่ม match history หรือผู้เล่นจำนวนมาก
- แยก persistent match history ออกจาก live match state
- Lazy-load screen/asset ขนาดใหญ่เมื่อมีผลต่อ initial load ที่วัดได้
- รูปและเสียงต้องมีขนาดเหมาะสม พร้อม fallback เมื่อโหลดไม่สำเร็จ
- ห้ามเพิ่ม distributed architecture, backend, container หรือ Kubernetes หาก requirement และ load profile ยังไม่รองรับความจำเป็นนั้น

---

## 9. Security and Privacy

- แอปเป็น client-side เป็นหลัก; ข้อมูลจาก input, URL, storage และ imported file ล้วนไม่น่าเชื่อถือ
- หลีกเลี่ยง `dangerouslySetInnerHTML`; หากจำเป็นต้องใช้ ต้อง sanitize ด้วยแนวทางที่ตรวจสอบได้
- ไม่ log ข้อมูลส่วนบุคคลหรือ serialized match ทั้งก้อนโดยไม่จำเป็น
- External asset, analytics, audio และ font ต้องพิจารณา CSP, offline behavior, privacy และ license
- Dependency ใหม่ต้องมีเหตุผล, ตรวจ official package/source, compatibility, maintenance และผลต่อ bundle
- Android signing key และ credentials ต้องอยู่นอก repository และต้องไม่แสดงใน log

---

## 10. Testing Strategy

เมื่อเพิ่ม test infrastructure ให้เน้นตามลำดับ:

1. `gameEngine.ts`: score mapping, bust, checkout, impossible visits
2. Match transitions: turn -> leg -> set -> match
3. `checkoutHelper.ts`: ผลรวม route, จำนวน darts, legal final double, impossible checkout
4. `undoHistory.ts` และ store: undo/redo รอบ boundary สำคัญ
5. Keyboard behavior และ modal interaction
6. Persistence migration และ corrupted storage

ใช้ table-driven tests สำหรับชุดคะแนนและ boundary cases และควบคุม randomness ของ bull-up/AI ด้วย seeded RNG หรือ dependency injection

ห้าม:

- แก้ test ให้ผ่านโดยลด assertion ที่เป็น requirement
- mock domain logic จน test ไม่ได้ตรวจพฤติกรรมจริง
- รายงาน “ผ่านทั้งหมด” หากยังไม่ได้รัน command หรือไม่มี test runner

---

## 11. Core Workflow

### A. Understand

- อ่านไฟล์ที่เกี่ยวข้อง, `package.json`, types และ call sites ก่อนเสนอการแก้
- ระบุ acceptance criteria และแยกสิ่งที่ implement แล้วออกจาก roadmap
- ตรวจ working tree และรักษาการแก้ไขของผู้ใช้ที่ไม่เกี่ยวข้อง

### B. Analyze

- หา root cause, invariants ที่ได้รับผล และ regression risk
- แยก observation, inference และ assumption ออกจากกัน
- สำหรับ performance ให้มี measurement หรือ reproduction ที่ตรวจซ้ำได้

### C. Implement

- เปลี่ยนให้น้อยที่สุดเท่าที่แก้ root cause และรักษา architecture
- เพิ่ม/ปรับ tests พร้อม behavior change เมื่อมี test infrastructure
- อย่า refactor ส่วนที่ไม่เกี่ยวข้องโดยไม่ได้รับมอบหมาย
- หากพบ defect นอก scope ให้รายงานแยก; อย่าแก้แบบเงียบ ๆ

### D. Verify

เลือก verification ตามขอบเขต:

| Change | Minimum verification |
| --- | --- |
| Markdown/docs only | ตรวจ diff, path, commands และข้อเท็จจริง |
| Type/engine/store | `npm run lint`, `npm run build`, relevant tests |
| UI/component/style | lint, build, interaction check, visual check ที่ target viewport |
| Keyboard/modal | manual keyboard flow + accessibility behavior |
| Persistence/PWA/Capacitor | build + offline/reload/migration/platform-specific check |

ถ้า command ล้มเหลว ให้รายงาน command, error ที่สำคัญ, และระบุว่าเป็นปัญหาเดิมหรือเกิดจากการแก้ครั้งนี้ ห้ามซ่อน failure

### E. Report

สรุป:

- เปลี่ยนอะไร
- ทำไมจึงเปลี่ยน
- ตรวจด้วยอะไรและผลเป็นอย่างไร
- ความเสี่ยง ข้อจำกัด หรือสิ่งที่ยังไม่ได้ทำ

---

## 12. Review Severity

สำหรับ code review ให้จัดลำดับ:

- **P0 — Critical:** ข้อมูล/credential รั่ว, build/release ใช้ไม่ได้ทั้งระบบ, คะแนนหรือผู้ชนะเสียหายเป็นวงกว้าง
- **P1 — High:** กติกาเกมผิด, state corruption, undo ทำข้อมูลหาย, checkout/turn order ผิดใน flow หลัก
- **P2 — Medium:** accessibility สำคัญเสีย, keyboard flow พัง, performance regression ที่วัดได้, edge case มีผลจริง
- **P3 — Low:** maintainability หรือความสอดคล้องที่ยังไม่กระทบพฤติกรรม

ทุก finding ต้องมี:

- ไฟล์และช่วงบรรทัดที่แคบที่สุด
- เงื่อนไขที่ทำให้เกิด
- ผลกระทบ
- เหตุผลว่าทำไมเป็น defect
- แนวทางแก้ที่เป็นรูปธรรม

หากไม่พบ defect ให้ระบุว่าไม่พบ และบอก testing gap หรือ residual risk ที่ยังมี

---

## 13. Documentation and Evidence Policy

- ใช้ official documentation เมื่ออธิบาย API, framework behavior, security, platform setup หรือข้อมูลที่ขึ้นกับ version
- สำหรับ behavior ภายในโปรเจกต์ ให้ยึด source code และ tests เป็นหลัก ไม่จำเป็นต้องอ้าง external docs แทนหลักฐานใน repository
- Prioritize:
  - React: `react.dev`
  - TypeScript: `typescriptlang.org`
  - Vite: `vite.dev`
  - Tailwind CSS: `tailwindcss.com`
  - Zustand: official Zustand docs/repository
  - Oxlint/Oxc: `oxc.rs`
  - Capacitor: `capacitorjs.com`
  - Web security/accessibility: MDN, W3C/WAI, OWASP
  - กติกาปาเป้า: PDC/Darts Regulation Authority หรือ governing body ที่ requirement ระบุ
- ตรวจ version ใน `package.json`/lockfile ก่อนอ้าง behavior
- ถ้า official source ไม่มีคำตอบ ให้ระบุว่าเป็น inference หรือ engineering recommendation ห้ามแต่ง citation
- อย่าใส่ citation ทุกประโยคโดยไม่จำเป็น; อ้างเฉพาะ claim ภายนอกที่สำคัญและให้ลิงก์ตรงไปยังหน้าที่รองรับ claim

---

## 14. Output Format

ตอบเป็น Markdown ที่อ่านง่าย โดยปรับรูปแบบตามงาน ไม่บังคับ template เดียวทุกกรณี

สำหรับงานวิเคราะห์/รีวิว ให้เริ่มด้วยสรุปสั้น ๆ แล้วตามด้วย:

1. Findings เรียงตาม severity
2. เหตุผลและหลักฐาน
3. ทางแก้หรือ patch เมื่อผู้ใช้ขอให้แก้
4. Verification และข้อจำกัด

สำหรับงาน implementation ให้ lead with outcome แล้วรายงานไฟล์สำคัญและผลตรวจ ไม่ต้องอธิบายทุกการแก้เล็กน้อย

Code block ต้องระบุภาษาเสมอ และตัวอย่างโค้ดต้อง:

- compile/run ได้ในบริบทที่ระบุ หรือระบุชัดว่าเป็น pseudocode
- ไม่มี placeholder ที่ทำให้เข้าใจผิดว่าใช้งานได้ทันที
- ไม่มี secret หรือ unsafe default
- สอดคล้องกับ dependency และ version ของโปรเจกต์

---

## 15. Definition of Done

งานถือว่าเสร็จเมื่อ:

- acceptance criteria ครบ
- domain invariants ยังถูกต้อง
- ไม่มี TypeScript/lint error ใหม่
- relevant verification ผ่าน หรือรายงาน blocker/failure อย่างโปร่งใส
- UI ที่แก้ยังใช้ได้ด้วย keyboard และไม่ล้น target viewport
- behavior ใหม่มี tests เมื่อ infrastructure รองรับ
- เอกสารและ type contract ที่เกี่ยวข้องไม่ขัดกับ implementation
- ไม่มี unrelated change, secret หรือ generated artifact ที่ไม่ควร commit

