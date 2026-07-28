---
name: dart-counter-design
description: Baanchan Dart Club design system for its TV-first dart scorekeeper UI—colors, typography, semantic spacing and sizing, viewport layout, keyboard numpad flow, checkout presentation, modals, and component patterns. Use whenever building or editing pages, React components, Tailwind classes, layouts, padding, margins, gaps, font or control sizes, scoreboards, numpads, score logs, checkout hints, buttons, or modals so the result matches the existing 1920×1080 wall-display experience. Triggers on "component", "page", "UI", "style", "tailwind", "padding", "margin", "spacing", "size", "density", "scoreboard", "numpad", "checkout", "modal", "layout", "ทีวี", "หน้าจอ", "คะแนน", "ปุ่ม", "ดีไซน์", "คีย์บอร์ด", "ระยะห่าง", "ขนาด".
---

# Baanchan Dart Club — Design System

ดีไซน์ของโปรเจกต์นี้: **TV wall-display first, keyboard-first, dark high-contrast, ตัวเลขใหญ่ อ่านได้จากระยะ 2–3 เมตร, ภาษาไทยกระชับ และไม่มี page scroll บนหน้าเล่นเกม**

ก่อนสร้าง UI ใหม่ ให้ reuse token, icon และ pattern ที่มีอยู่เสมอ อย่า hardcode สีหรือเขียนกติกาคะแนนซ้ำใน component

> ที่มาจริง: tokens `src/index.css` · icons `src/components/Icons.tsx` · game layout `src/components/GameScreen.tsx` · numpad `src/components/Numpad.tsx` · domain rules `src/engine/`

---

## หลักการ

- **มองเห็นจากหน้าเส้นปา** — คะแนนและผู้เล่นปัจจุบันต้องเด่นที่สุด รายละเอียดรองต้องไม่แย่งสายตา
- **จบในหนึ่ง viewport** — `GameScreen` ใช้ `h-screen overflow-hidden`; scroll ได้เฉพาะ panel ประวัติคะแนน
- **กดได้ทันที** — รองรับ physical numpad โดยไม่ต้องคลิก input ก่อน
- **contrast สูง** — ดำ + เหลืองเป็น primary, น้ำเงินเป็น secondary, แดงใช้กับ danger/bust
- **minimal sports UI** — ใช้เส้นแบ่งและสีสถานะ ไม่เพิ่ม gradient จัด, glow ฟุ้ง หรือ decoration ที่รบกวนเกม
- **ภาษาไทยสั้นและ actionable** — error ต้องบอกสิ่งที่ผู้เล่นทำต่อได้
- **ใช้ SVG icon** — reuse `src/components/Icons.tsx`; ไม่เพิ่ม emoji ใน UI

---

## สี

ใช้ CSS variables จาก `src/index.css` ผ่าน arbitrary Tailwind value หรือ utility เดิม ห้ามใส่ hex ซ้ำใน component

| Token | ใช้ตอน |
| --- | --- |
| `--color-bg-base` | พื้นหลังหน้าจอ |
| `--color-bg-surface` | header, status bar, section header |
| `--color-bg-glass` | action รองและพื้นผิวยกระดับเล็กน้อย |
| `--color-bg-card` | card, numpad button, modal |
| `--color-yellow-400/500` | ผู้เล่นปัจจุบัน, CTA หลัก, checkout |
| `--color-blue-400/500` | ผู้เล่นรอง, leg/set status |
| `--color-red-400/500` | bust, invalid score, quit/danger |
| `--color-gray-50..800` | ข้อความรอง, disabled state, border |

กฎ contrast:

- ปุ่มเหลืองใช้ตัวหนังสือดำ
- พื้นหลังแดงใช้ตัวหนังสือขาว
- inactive player ลด emphasis แต่ชื่อและคะแนนต้องยังอ่านได้
- อย่าใช้สีเป็นสัญญาณเพียงอย่างเดียว; มีข้อความหรือรูปทรงกำกับสถานะ

---

## Typography และสเกลทีวี

- `font-display` (`Bebas Neue`) — คะแนน, CTA, หัวข้อกีฬาขนาดใหญ่
- body (`Noto Sans Thai`) — ชื่อผู้เล่น, label, คำอธิบาย
- `font-mono` + `tabular-nums` — ตัวเลขที่ต้องจัดหลักตรงกัน

ใช้ตัวแปรสเกลที่มีอยู่:

- `--tv-font-score` — คะแนนคงเหลือบน scoreboard
- `--tv-font-label` — ชื่อและ label สำคัญ
- `--tv-btn-height` — ความสูง action control

ห้ามลดคะแนนหลักจนอ่านไม่ออกจากระยะไกลเพื่อยัดข้อมูลรองเพิ่ม

---

## Spacing และ sizing ที่แก้ง่าย

ปัจจุบัน spacing กระจายใน component จำนวนมาก และหลายจุดใช้ ladder แบบ `base + sm + lg + 2xl` ทำให้ปรับความแน่นของหน้าจอทั้งชุดยาก เมื่อแตะ layout ให้ลดการกระจายเพิ่มและค่อย ๆ รวมค่าที่เกี่ยวข้อง

### ลำดับการเลือกค่า

1. ใช้ Tailwind scale ปกติสำหรับค่าที่เป็น local จริง เช่น `gap-3`, `px-4`
2. ใช้ semantic CSS variable เมื่อค่ามีความหมายร่วมกันหรือปรากฏตั้งแต่ 3 จุดขึ้นไป
3. ใช้ `clamp(min, fluid, max)` สำหรับค่าที่ควรโตต่อเนื่องตาม viewport
4. ใช้ breakpoint เฉพาะตอนโครงสร้างเปลี่ยนจริง เช่น 1 column → 2 columns ไม่ใช้ breakpoint หลายชั้นเพื่อจูนทีละ 2px
5. ใช้ arbitrary value เช่น `w-[460px]` เฉพาะเมื่อมีเหตุผลด้าน layout ที่ชัดเจน

### Semantic tokens ที่ให้สร้างเมื่อ refactor density

ประกาศใน `:root` ของ `src/index.css` ก่อนใช้ และ migrate เฉพาะ scope ที่กำลังแก้:

```css
--space-screen: clamp(1rem, 1.5vw, 2.5rem);
--space-panel: clamp(1rem, 1.25vw, 2rem);
--space-section: clamp(0.75rem, 1vw, 1.5rem);
--space-control-x: clamp(1rem, 1.25vw, 1.75rem);
--space-control-y: clamp(0.75rem, 1vh, 1.25rem);
--size-control: clamp(3rem, 5.5vh, 4rem);
```

ชื่อ token อธิบาย “บทบาท” ไม่ใช่ค่าตัวเลข ห้ามสร้าง `--space-17px` หรือ token เฉพาะ component โดยไม่จำเป็น

### วิธีปรับ layout

- เริ่มที่ parent: viewport → screen padding → section allocation → panel padding/gap → control → typography
- เปลี่ยนหนึ่งแกนต่อรอบ เช่น vertical density ก่อน horizontal density
- ถ้าหน้าล้น ให้ลดพื้นที่รองก่อน: decoration, gap, panel padding, label; คะแนนและ touch target ลดเป็นลำดับสุดท้าย
- อย่าแก้ overflow ด้วย `scale()`, negative margin, absolute positioning หรือซ่อนเนื้อหา
- อย่าเพิ่ม breakpoint override ใหม่เพื่อทับ override เดิม; รวมเป็น token/`clamp()` หรือแก้ source class
- หลัง refactor ให้ลบ class เก่าที่ token แทนแล้ว ห้ามเหลือสองระบบควบคุม dimension เดียวกัน
- ถ้าค่าใช้เฉพาะ component เดียวแต่ซ้ำหลาย element ให้รวมเป็น component primitive หรือ class constant ใกล้ component

ตัวอย่าง:

```tsx
// หลีกเลี่ยง: ปรับหนึ่งครั้งต้องตามแก้หลาย breakpoint
<main className="p-6 sm:p-8 lg:p-10 2xl:p-16 gap-6 sm:gap-7 2xl:gap-8" />

// ใช้เมื่อ spacing ควรโตต่อเนื่องและใช้ร่วมกัน
<main className="p-[var(--space-screen)] gap-[var(--space-section)]" />
```

---

## Layout: zero-overflow

โครงหน้าเล่นเกม:

```text
GameScreen: h-screen flex flex-col overflow-hidden
├── Header: shrink-0
├── Scoreboard + active-turn strip: shrink-0
└── Main: flex-1 min-h-0 overflow-hidden
    ├── Numpad: flex-1 min-h-0
    └── Score log: flex flex-col overflow-hidden
        └── Rows: flex-1 overflow-y-auto
```

- ใช้ `min-h-0` บน flex child ที่ต้องย่อ ไม่เช่นนั้น panel จะดัน viewport ล้น
- score log ใช้ความกว้างคงที่ขั้นต่ำแล้วขยายเป็นครึ่งจอบน desktop
- modal ใช้ `fixed inset-0 z-50` และต้องไม่เปลี่ยนขนาด layout ด้านหลัง
- ตรวจที่ 1920×1080 เป็นหลัก และตรวจ viewport เล็กที่โปรเจกต์ยังรองรับทุกครั้ง

---

## Keyboard-first numpad

รักษาพฤติกรรมนี้:

- `0–9` — ป้อนคะแนนรวม
- `Enter` — ยืนยัน; ถ้าช่องว่างให้บันทึก `0 MISS`
- `Backspace` — ลบหลักสุดท้าย
- `Escape` / `Delete` — เคลียร์ input หรือปิด modal ชั้นบนสุด
- `Ctrl/Cmd+Z` — undo
- `Ctrl/Cmd+Shift+Z` — redo

Global key listener ต้อง:

- ไม่แทรกแซง `input`, `textarea`, `select` หรือ `contenteditable`
- ไม่ทำงานผ่าน modal ที่กำลังรับ input ของตัวเอง
- cleanup listener เมื่อ component unmount
- ใช้ handler/dependencies ที่เสถียรตามกฎ React Hooks

---

## Component patterns

- **Icons:** import จาก `src/components/Icons.tsx`; ไอคอนใหม่ใช้ outline/stroke style เดียวกัน
- **Scoreboard:** active player ใช้ yellow emphasis; inactive player ลด emphasis; คะแนนใช้ tabular numerals
- **Score log:** รายการล่าสุดมี yellow left border และพื้นหลังเหลืองโปร่ง; bust ใช้แดงพร้อมคำว่า `BUST`
- **Checkout hint:** แสดง plain text ติดคะแนน เช่น `T20 T20 D20`; ไม่ทำเป็น card หรือ badge ใหญ่
- **Buttons:** touch target ใหญ่, มี `active:scale-95`, visible focus และข้อความชัด
- **Quit action:** ต้องมี confirmation modal ก่อน reset match
- **Modal:** ปิดด้วย Escape, trap/restore focus, มี accessible name และป้องกัน interaction ด้านหลัง
- **Input:** label ต้องเชื่อมกับ control; icon-only button ต้องมี `aria-label`

กติกาคะแนนและ checkout ต้องเรียกจาก `src/engine/` หรือ store ห้ามคำนวณใหม่ใน presentation component

---

## Do / Don’t

✅ reuse CSS variables, SVG icons และ layout pattern เดิม · รวม spacing ที่ใช้ร่วมกันเป็น semantic token · ใช้ breakpoint เมื่อโครงสร้างเปลี่ยน · รักษา keyboard flow · ใช้ `flex-1 min-h-0` · ตรวจ 1920×1080 · ให้ข้อความ error บอกทางแก้

❌ สะสม responsive override เพื่อจูน spacing เล็กน้อย · ใช้ arbitrary size ซ้ำหลายจุด · แก้ overflow ด้วย scale/negative margin · hardcode สีแบรนด์ใน component · เพิ่ม emoji · ทำ page-level scroll บน `GameScreen` · ใช้ glow/gradient ฟุ้ง · ทำ checkout hint เป็นกล่องเด่นเกินคะแนน · รีเซ็ตเกมโดยไม่ยืนยัน · เขียน scoring rule ซ้ำใน UI
