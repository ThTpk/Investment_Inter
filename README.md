# แพลตฟอร์มสรุปแผนการลงทุนหุ้นสหรัฐฯ ครบ 3 กลยุทธ์ (US Investment Platform)

แดชบอร์ดภาษาไทยสำหรับแผนการลงทุนหุ้นสหรัฐอเมริกา (NYSE / NASDAQ) สกุลเงิน **`$ USD`** ครบ 3 กลยุทธ์ในหน้าเดียว พร้อมกราฟราคา Interactive 126 วันทำการ, เครื่องคำนวณงบลงทุนแบบ Real-time, ตาราง WACC / Ke & Key Indicators และ Financial Projection 3 สถานการณ์ (ดี Bull / ปานกลาง Base / แย่ Bear)

- **หน้าเว็บ (GitHub Pages):** https://thtpk.github.io/Investment_Inter/
- **Repository:** https://github.com/ThTpk/Investment_Inter
- **แพลตฟอร์มหุ้นไทย (SET):** https://thtpk.github.io/SET_Investment/

---

## 3 กลยุทธ์บนแพลตฟอร์ม

1. **ระยะกลาง 6 เดือน (Balanced Core 80/20)** — แหล่งข้อมูล `./data/us_pm_final_plan.json`
   - พอร์ตหลัก 6 หุ้น (`MSFT 16%, V 16%, JPM 14%, UNH 14%, XOM 12%, META 8%`) + เงินสดสำรองใน US T-Bill 20% (~4.1% ต่อปี)
   - หุ้นจับตา (`NVDA, ETN`) และหุ้นคัดออก (`COST, AMZN`)
   - พร้อมแผนเข้าซื้อ 3 ไม้, จุด Stop Loss / Take Profit 1–2, นโยบายเงินสดไดนามิกตาม S&P 500, กฎเหล็กบริหารความเสี่ยง 6 ข้อ, ข้อควรระวังสำคัญ 5 ข้อ และประมาณการปี 2570 (FY2027E)
2. **ระยะยาว 3–5 ปี+ (Quality Value & Moat)** — แหล่งข้อมูล `./data/us_long_term_plan.json`
   - พอร์ตหลัก Top 6 Core 90% (`MSFT 20%, GOOGL 17%, JPM 15%, UNH 14%, ETN 12%, XOM 12%`) + เงินสดสำรอง T-Bill 10% + Watchlist 4 บริษัท (`SPGI, V, HD, PG`)
   - ประเมิน Economic Moat (Wide/Narrow), มูลค่าแท้จริง DCF/DDM + Historical Band, Margin of Safety, Buy Zone และประมาณการรายปี FY27E–FY30E พร้อม 3Y/5Y CAGR
3. **หุ้นนอกสายตา (US Hidden Gems & Value Trap Audit)** — แหล่งข้อมูล `./data/us_hidden_gems_plan.json`
   - คัดกรองหุ้นนอก S&P 100 ด้วยการตรวจงบเชิงลึก 6 ด้าน (6-Pillar Forensic Audit)
   - Top 6 ผ่านเกณฑ์ (`MLI 20%, LRN 20%, CROX 18%, HRMY 15%, IESC 14%, EVTC 13%`), Watchlist 2 (`PRGS, AIR`) และกล่องเตือนคัดออก 2 หุ้นกับดักมูลค่า (`INMD, UFPI`) พร้อมการวิเคราะห์เพดานสภาพคล่อง (`~$42.9M USD` ใน 5 วันทำการ)

---

## ข้อควรทราบสำหรับนักลงทุนไทยที่ลงทุนหุ้นสหรัฐฯ
- **ภาษีหัก ณ ที่จ่ายเงินปันผลสหรัฐฯ (US Dividend Withholding Tax):** เงินปันผลจากหุ้นสหรัฐฯ จะถูกหักภาษี ณ ที่จ่าย **15%** (กรณีนักลงทุนไทยยื่นแบบฟอร์ม **W-8BEN** เพื่อใช้สิทธิอนุสัญญาภาษีซ้อนไทย–สหรัฐฯ) หรือ **30%** หากไม่ได้ยื่น W-8BEN ตัวเลข Dividend Yield บนหน้าเว็บเป็นอัตราก่อนหักภาษี (Gross Yield)
- **ความเสี่ยงอัตราแลกเปลี่ยน (USD/THB FX Risk):** ผลตอบแทนทุกตัวเลขแสดงในสกุลเงินดอลลาร์สหรัฐ (`$ USD`) นักลงทุนที่คิดผลตอบแทนกลับเป็นเงินบาทควรพิจารณาความผันผวนของค่าเงิน USD/THB ควบคู่ไปด้วย

---

## โครงสร้างไฟล์ (Static Site — ไม่ต้อง Build)
- `index.html` — โครงสร้างหน้าเว็บภาษาไทยครบ 3 กลยุทธ์ + Detail Drawer
- `styles.css` — สไตล์รองรับ Light / Dark Mode และหน้าจอมือถือ 375px
- `app.js` — แอปพลิเคชันกลยุทธ์ระยะกลาง 6 เดือน + โมดูลกลาง (USD Formatter, Theme, Drawer)
- `strategies.js` — สลับ 3 กลยุทธ์ + กลยุทธ์ระยะยาว 3–5 ปี+ และ US Hidden Gems
- `data/us_pm_final_plan.json`, `data/us_long_term_plan.json`, `data/us_hidden_gems_plan.json` — แหล่งข้อมูลจริง (Single Source of Truth)
- `.nojekyll` — เปิดใช้งาน static hosting บน GitHub Pages โดยตรง

> ข้อมูลทั้งหมดจัดทำเพื่อการศึกษาและวิเคราะห์เท่านั้น ไม่ใช่คำแนะนำการซื้อขายหลักทรัพย์อย่างเป็นทางการ ผู้ลงทุนควรตรวจสอบข้อมูลล่าสุดและรับผิดชอบการตัดสินใจด้วยตนเอง
