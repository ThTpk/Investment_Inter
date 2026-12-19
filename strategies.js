/* ==========================================================================
   US Equity Investment Platform — 3-Strategy Switcher + Long-Term & Hidden Gems
   Strategies:
     1. medium       -> ./data/us_pm_final_plan.json (managed by app.js)
     2. long-term    -> ./data/us_long_term_plan.json
     3. hidden-gems  -> ./data/us_hidden_gems_plan.json
   ========================================================================== */

(() => {
  'use strict';

  const S = {
    activeStrategy: 'medium',
    ltData: null,
    hgData: null,
    ltBudget: 100000,
    hgBudget: 100000,
    ltSymbol: 'MSFT',
    ltTf: '6M',
    ltShowVal: true,
    ltShowEma: false,
    ltTab: 'moat_val',
    ltProjMetric: '1y',
    ltProjSc: 'all',
    ltProjStock: 'ALL',
    hgSymbol: 'MLI',
    hgTf: '6M',
    hgShowFv: true,
    hgShowEma: true,
    hgTab: 'audit',
    hgProjMetric: '1y',
    hgProjSc: 'all',
    hgProjStock: 'ALL',
    charts: {
      ltAlloc: null,
      ltMos: null,
      ltExplorer: null,
      ltMinis: {},
      ltProj: null,
      hgAlloc: null,
      hgAudit: null,
      hgExplorer: null,
      hgMinis: {},
      hgProj: null,
      customDrawer: null
    }
  };

  const LT_PALETTE = ['#0d9488', '#0f4c81', '#2563eb', '#6366f1', '#d97706', '#059669', '#64748b'];
  const HG_PALETTE = ['#4f46e5', '#0d9488', '#2563eb', '#059669', '#d97706', '#7c3aed'];

  const NAV_BY_STRATEGY = {
    medium: [
      { href: '#overview', label: 'KPI' },
      { href: '#charts', label: 'กราฟพอร์ต' },
      { href: '#stock-prices', label: 'กราฟราคาหุ้น' },
      { href: '#core-portfolio', label: 'พอร์ตหลัก 6 หุ้น' },
      { href: '#wacc-indicators', label: 'WACC & ตัวชี้วัด' },
      { href: '#projections', label: 'ประมาณการ 2570' },
      { href: '#watchlist', label: 'จับตา & คัดออก' },
      { href: '#risk-roadmap', label: 'แผน 6 เดือน' },
      { href: '#macro-sources', label: 'มหภาค & อ้างอิง' }
    ],
    'long-term': [
      { href: '#lt-hero', label: 'งบ & สรุปพอร์ต' },
      { href: '#lt-kpi', label: 'KPI & MOS' },
      { href: '#lt-prices', label: 'กราฟราคา 10 หุ้น' },
      { href: '#lt-moat', label: 'คูเมือง & ตัวชี้วัด' },
      { href: '#lt-projections', label: 'ประมาณการ 2570 & 3–5Y' }
    ],
    'hidden-gems': [
      { href: '#hg-hero', label: 'งบ & สภาพคล่อง' },
      { href: '#hg-kpi', label: 'KPI & ตรวจงบ' },
      { href: '#hg-prices', label: 'กราฟราคา 10 หุ้น' },
      { href: '#hg-audit', label: 'ตรวจ 6 ด้าน & คัดออก' },
      { href: '#hg-projections', label: 'ประมาณการ 2570–2571' }
    ]
  };

  const PILLAR_LABELS = {
    earnings_quality: '1. คุณภาพกำไรและกระแสเงินสด (Earnings Quality)',
    debt_and_dilution: '2. โครงสร้างหนี้และการเพิ่มทุน (Debt & Dilution)',
    trading_liquidity: '3. สภาพคล่องการซื้อขาย (Trading Liquidity)',
    governance_and_ownership: '4. ธรรมาภิบาลและผู้ถือหุ้น (Governance & Ownership)',
    business_durability_and_growth: '5. ความทนทานธุรกิจและ ROIC (Business Durability)',
    rerating_catalysts_1_3y: '6. ตัวเร่งปรับมูลค่า 1–3 ปี (Re-rating Catalysts)'
  };

  const U = () => window.US_PLAN_SHARED;
  const esc = (v) => (U() ? U().escapeHtml(v) : String(v ?? ''));
  const fmtUsd = (v, d = 0) => (U() ? U().fmtUsd(v, d) : String(v ?? '—'));
  const fmtPrice = (v) => (U() ? U().fmtPrice(v) : String(v ?? '—'));
  const fmtNum = (v, d = 2) => (U() ? U().fmtNum(v, d) : String(v ?? '—'));
  const fmtPct = (v, plus = false, d = 2) => (U() ? U().fmtPct(v, plus, d) : String(v ?? '—'));
  const fmtRatio = (v, suffix = 'x') => (U() ? U().fmtRatio(v, suffix) : String(v ?? '—'));
  const fmtBnUsd = (v, d = 2) => (U() ? U().fmtBnUsd(v, d) : String(v ?? '—'));
  const fmtMUsd = (v, d = 1) => (U() ? U().fmtMUsd(v, d) : String(v ?? '—'));
  const fmtThaiDate = (s) => (U() ? U().fmtThaiDate(s) : String(s ?? '—'));
  const fmtShortDate = (s) => (U() ? U().fmtShortDate(s) : String(s ?? ''));
  function addMonthsThai(isoStr, addMonths) {
    if (!isoStr) return '—';
    const parts = String(isoStr).split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return isoStr;
    const d = new Date(Date.UTC(parts[0], parts[1] - 1 + addMonths, parts[2]));
    const iso = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    return fmtThaiDate(iso);
  }
  const colors = () => (U() ? U().getChartColors() : { text: '#334155', muted: '#64748b', grid: 'rgba(15,23,42,0.08)', tooltipBg: '#0f172a', tooltipBorder: '#1e293b', surface: '#ffffff' });

  function sliceTf(arr, tf) {
    const n = tf === '1M' ? 21 : tf === '3M' ? 63 : 126;
    if (!Array.isArray(arr) || arr.length <= n) return arr || [];
    return arr.slice(arr.length - n);
  }

  function destroyCh(key) {
    if (S.charts[key]) {
      S.charts[key].destroy();
      S.charts[key] = null;
    }
  }

  function destroyMap(mapKey) {
    Object.values(S.charts[mapKey]).forEach((ch) => {
      if (ch && typeof ch.destroy === 'function') ch.destroy();
    });
    S.charts[mapKey] = {};
  }

  function moatBadge(rating) {
    const r = String(rating || '');
    const cls = r.toLowerCase().includes('wide') ? 'moat-wide' : 'moat-narrow';
    return `<span class="moat-badge ${cls}">${esc(r || 'Narrow')} Moat</span>`;
  }

  function pillarBadge(status) {
    const st = String(status || '').toUpperCase();
    const cls = st === 'PASS' ? 'pillar-pass' : st === 'FAIL' ? 'pillar-fail' : 'pillar-watch';
    return `<span class="pillar-status ${cls}">${esc(st)}</span>`;
  }

  function isLtFinancial(c) {
    return c?.wacc_roic?.methodology_type === 'financial_roe_ke';
  }

  // ---------- Strategy Switcher & URL Hash ----------
  function parseStrategyFromHash() {
    const h = window.location.hash || '';
    const m = h.match(/strategy=(medium|long-term|hidden-gems)/);
    return m ? m[1] : null;
  }

  function updateNavLinks(strategy) {
    const nav = document.getElementById('navLinks');
    if (!nav) return;
    const links = NAV_BY_STRATEGY[strategy] || NAV_BY_STRATEGY.medium;
    nav.innerHTML = links.map((l) => `<a href="${l.href}">${esc(l.label)}</a>`).join('');
  }

  async function switchStrategy(strategy, updateHash = true) {
    if (!['medium', 'long-term', 'hidden-gems'].includes(strategy)) strategy = 'medium';
    S.activeStrategy = strategy;

    document.querySelectorAll('.strategy-tab').forEach((btn) => {
      const active = btn.dataset.strategy === strategy;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    document.getElementById('strategyViewMedium')?.classList.toggle('hidden', strategy !== 'medium');
    document.getElementById('strategyViewLongTerm')?.classList.toggle('hidden', strategy !== 'long-term');
    document.getElementById('strategyViewHiddenGems')?.classList.toggle('hidden', strategy !== 'hidden-gems');

    updateNavLinks(strategy);

    if (updateHash) {
      try {
        history.replaceState(null, '', `#strategy=${strategy}`);
      } catch (_) {
        window.location.hash = `strategy=${strategy}`;
      }
    }

    if (strategy === 'long-term') {
      await ensureLongTermLoaded();
    } else if (strategy === 'hidden-gems') {
      await ensureHiddenGemsLoaded();
    }
  }

  // ==========================================================================
  // STRATEGY 2: LONG-TERM 3–5Y+ (QUALITY VALUE & MOAT)
  // ==========================================================================
  async function ensureLongTermLoaded() {
    if (S.ltData) {
      renderLtCharts();
      renderLtExplorer();
      renderLtMiniCharts();
      renderLtProjectionChart();
      return;
    }
    try {
      const res = await fetch('./data/us_long_term_plan.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      S.ltData = await res.json();
      renderLtAll();
    } catch (err) {
      const box = document.getElementById('loadError');
      if (box) {
        box.classList.remove('hidden');
        box.textContent = `ไม่สามารถโหลดข้อมูลแผนระยะยาวได้ (./data/us_long_term_plan.json): ${err.message}`;
      }
      console.error('Failed to load us_long_term_plan.json:', err);
    }
  }

  function renderLtAll() {
    const d = S.ltData;
    const pm = d.recommended_portfolio.portfolio_weighted_metrics;
    const wa = d.wacc_assumptions;

    document.getElementById('ltDateBadge').textContent = `ข้อมูล ณ ${fmtThaiDate(d.metadata.data_as_of_date)}`;
    document.getElementById('ltHeroSubtitle').textContent = d.recommended_portfolio.allocation_rationale;
    document.getElementById('ltWaccMetaNote').textContent =
      `Rf (US 10Y) ${wa.risk_free_rate_pct}% · US ERP ${wa.equity_risk_premium_pct}% · Fed ${wa.fed_funds_rate_pct} · Wide Moat ${pm.wide_moat_share_of_equity_pct.toFixed(1)}% ของส่วนหุ้น`;

    const sc = pm.scenario_expected_returns;
    document.getElementById('ltHeroStrip').innerHTML = `
      <div class="set-strip-item">
        <span class="strip-label">ROIC vs Spot WACC (Non-Bank)</span>
        <strong class="strip-value num">${pm.weighted_roic_latest_non_bank_pct.toFixed(2)}% vs ${pm.weighted_dataset_spot_wacc_non_bank_pct.toFixed(2)}%</strong>
        <span class="strip-sub num" style="color:#6ee7b7">Spread +${pm.weighted_roic_minus_spot_wacc_non_bank_pct.toFixed(2)}% · Moat ${pm.weighted_moat_score_10.toFixed(2)}/10</span>
      </div>
      <div class="set-strip-divider"></div>
      <div class="set-strip-item">
        <span class="strip-label">ส่วนเผื่อความปลอดภัย (MOS)</span>
        <strong class="strip-value num">${pm.weighted_margin_of_safety_pct.toFixed(2)}%</strong>
        <span class="strip-sub num">Upside Base FV ${fmtPct(pm.weighted_upside_to_base_fv_pct, true)} · Fwd P/E ${pm.weighted_forward_pe.toFixed(1)}x</span>
      </div>
      <div class="set-strip-divider"></div>
      <div class="set-strip-item">
        <span class="strip-label">3Y CAGR พอร์ตรวม (Base / Bull)</span>
        <strong class="strip-value num">${fmtPct(sc.base.total_portfolio_3y_cagr_pct, true)} / ${fmtPct(sc.bull.total_portfolio_3y_cagr_pct, true)}</strong>
        <span class="strip-sub num">Bear ${fmtPct(sc.bear.total_portfolio_3y_cagr_pct, true)} · 5Y Base ${fmtPct(sc.base.total_portfolio_5y_cagr_pct, true)}</span>
      </div>
    `;

    renderLtBudgetViews();
    renderLtPortfolioNote();
    renderLtKpis();
    renderLtCharts();
    renderLtStockSelector();
    renderLtExplorer();
    renderLtMiniCharts();
    renderLtCoreAndWatchlistCards();
    renderLtIndicatorsTable();
    renderLtProjStockPills();
    renderLtProjectionChart();
    renderLtProjectionCards();
  }

  function renderLtBudgetViews() {
    if (!S.ltData) return;
    const pm = S.ltData.recommended_portfolio.portfolio_weighted_metrics;
    const eqUsd = S.ltBudget * (pm.equity_weight_pct / 100);
    const cashUsd = S.ltBudget * (pm.cash_tbill_reserve_pct / 100);
    const cashYieldUsd = S.ltBudget * (pm.weighted_regular_div_yield_total_port_pct / 100);
    const shYieldUsd = eqUsd * (pm.weighted_total_shareholder_yield_equity_pct / 100);

    document.getElementById('ltCalcSummary').innerHTML = `
      <div class="calc-stat">
        <span class="calc-stat-label">ส่วนหุ้น Core 6 ตัว (${pm.equity_weight_pct}%)</span>
        <strong class="calc-stat-val num">${fmtUsd(eqUsd)}</strong>
      </div>
      <div class="calc-stat">
        <span class="calc-stat-label">เงินสดสำรอง T-Bill (${pm.cash_tbill_reserve_pct}%)</span>
        <strong class="calc-stat-val num">${fmtUsd(cashUsd)}</strong>
      </div>
      <div class="calc-stat">
        <span class="calc-stat-label">ปันผล+ดอกเบี้ย T-Bill/ปี (${pm.weighted_regular_div_yield_total_port_pct.toFixed(2)}%)</span>
        <strong class="calc-stat-val num text-emerald">${fmtUsd(cashYieldUsd)}</strong>
      </div>
      <div class="calc-stat">
        <span class="calc-stat-label">รวมผลตอบแทนผู้ถือหุ้น+ซื้อหุ้นคืน (${pm.weighted_total_shareholder_yield_equity_pct.toFixed(2)}%)</span>
        <strong class="calc-stat-val num text-blue">${fmtUsd(shYieldUsd)}</strong>
      </div>
    `;

    renderLtCoreAndWatchlistCards();
    if (S.charts.ltAlloc) renderLtAllocChart();
  }

  function renderLtPortfolioNote() {
    const el = document.getElementById('ltPortfolioNote');
    if (!el || !S.ltData) return;
    const d = S.ltData;
    const asOf = d.metadata?.data_as_of_date || '2026-12-17';
    const rp = d.recommended_portfolio;
    const pm = rp.portfolio_weighted_metrics;
    const sc = pm.scenario_expected_returns;
    const coreStr = (rp.core_holdings || []).map((h) => `${h.symbol} ${h.weight_pct}%`).join(', ');
    const watchStr = (d.watchlist || []).map((w) => w.symbol).join(', ');
    const startThai = fmtThaiDate(asOf);
    const m3Thai = addMonthsThai(asOf, 3);
    const m6Thai = addMonthsThai(asOf, 6);

    el.innerHTML = `
      <div class="port-note-head">
        <div class="port-note-title-wrap">
          <span class="port-note-kicker">Recommended Portfolio Note · หุ้นสหรัฐฯ ระยะยาว 3–5 ปี+</span>
          <h3 class="port-note-title">📌 หมายเหตุพอร์ตแนะนำ (Quality Value &amp; Moat) &amp; รอบทบทวน 3 / 6 เดือน</h3>
        </div>
        <div class="port-note-milestones num">
          <span class="milestone-pill">เริ่มแผน: ${esc(startThai)}</span>
          <span class="milestone-pill milestone-pill-3m">เช็กผล 3 เดือน: ${esc(m3Thai)}</span>
          <span class="milestone-pill milestone-pill-6m">Rebalance 6 เดือน: ${esc(m6Thai)}</span>
        </div>
      </div>
      <div class="port-note-grid">
        <div class="port-note-col port-note-col-1">
          <div class="port-note-col-head">
            <span class="port-note-num">1</span>
            <h4 class="port-note-col-title">แนวทางจัดพอร์ตแนะนำ (Why &amp; How)</h4>
          </div>
          <p class="port-note-body">
            จัดสรร<strong>หุ้น Compounders ${pm.equity_weight_pct}% ข้าม 6 กลุ่ม GICS</strong> (${esc(coreStr)}) คู่กับ<strong>เงินสด/US T-Bill ${pm.cash_tbill_reserve_pct}% (${pm.cash_tbill_yield_assumption_pct.toFixed(2)}%)</strong> โดยเป็น Wide Moat ถึง <strong>${pm.wide_moat_share_of_equity_pct.toFixed(1)}%</strong> ของส่วนหุ้น, <strong>MOS เฉลี่ย ${pm.weighted_margin_of_safety_pct.toFixed(2)}%</strong> และ <strong>ROIC−WACC Spread +${pm.weighted_roic_minus_spot_wacc_non_bank_pct.toFixed(2)}%</strong>
          </p>
          <p class="port-note-body">
            ทยอยสะสมเมื่อราคาอยู่ใน <strong>Buy Zone</strong> รับผลตอบแทนผู้ถือหุ้นรวมซื้อหุ้นคืน <strong>~${pm.weighted_total_shareholder_yield_equity_pct.toFixed(2)}%</strong> และสำรอง T-Bill ${pm.cash_tbill_reserve_pct}% รอจังหวะตลาดปรับฐาน
          </p>
        </div>

        <div class="port-note-col port-note-col-2">
          <div class="port-note-col-head">
            <span class="port-note-num">2</span>
            <h4 class="port-note-col-title">เช็กพอยต์ครบ 3 เดือน &amp; 6 เดือน (Return vs Plan)</h4>
          </div>
          <ul class="port-note-list">
            <li>ตรวจ <strong>Total Return จริง ($ USD)</strong> เทียบแผน 1Y Base <strong class="num">${fmtPct(sc.base.total_portfolio_1y_fy2027e_roi_pct, true)}</strong> (Bull <span class="num">${fmtPct(sc.bull.total_portfolio_1y_fy2027e_roi_pct, true)}</span> / Bear <span class="num">${fmtPct(sc.bear.total_portfolio_1y_fy2027e_roi_pct, true)}</span>) และเส้นทางสู่ 3Y CAGR <strong class="num">${fmtPct(sc.base.total_portfolio_3y_cagr_pct, true)}</strong></li>
            <li>เทียบดัชนี <strong>S&amp;P 500</strong>, ตรวจงบ/ROIC รายไตรมาสว่าไม่เข้าเงื่อนไข Thesis Breakers และเช็ก Max Drawdown</li>
          </ul>
          <div class="port-note-callout">
            <strong>รอบ 3 เดือน (${esc(m3Thai)}):</strong> ใช้ตรวจติดตามผลและคูเมืองธุรกิจเป็นหลัก <strong>ยังไม่ปรับพอร์ตใหญ่</strong> หากพื้นฐานไม่เปลี่ยน
          </div>
        </div>

        <div class="port-note-col port-note-col-3">
          <div class="port-note-col-head">
            <span class="port-note-num">3</span>
            <h4 class="port-note-col-title">กติกาปรับพอร์ตทุก 6 เดือน (Semi-Annual Rebalancing)</h4>
          </div>
          <ul class="port-note-list">
            <li>เมื่อครบ 6 เดือน (<strong>${esc(m6Thai)}</strong>) และ<strong>ทุกๆ 6 เดือนถัดไป</strong> ทำการ <strong>Rebalance พอร์ต</strong> ดึงน้ำหนักหุ้นและ T-Bill กลับสู่กรอบ ${pm.equity_weight_pct}/${pm.cash_tbill_reserve_pct}</li>
            <li>ทยอยขายทำกำไรตัวที่ราคาวิ่งเกิน Base Fair Value หรือพื้นฐาน/คูเมืองอ่อนลง</li>
            <li>สับเปลี่ยนหุ้นจาก <strong>Watchlist (${esc(watchStr)})</strong> ที่ย่อเข้า Buy Zone เข้ามาแทน</li>
          </ul>
        </div>
      </div>
    `;
  }

  function renderLtKpis() {
    const pm = S.ltData.recommended_portfolio.portfolio_weighted_metrics;
    const sc = pm.scenario_expected_returns;
    const kpis = [
      {
        label: 'ROIC vs Spot WACC (Non-Bank)',
        val: `${pm.weighted_roic_latest_non_bank_pct.toFixed(2)}% / ${pm.weighted_dataset_spot_wacc_non_bank_pct.toFixed(2)}%`,
        sub: `Economic Spread +${pm.weighted_roic_minus_spot_wacc_non_bank_pct.toFixed(2)}% · Discount Rate เฉลี่ย ${pm.weighted_valuation_discount_rate_pct.toFixed(2)}%`,
        tone: 'emerald',
        badge: 'สร้างมูลค่าทบต้น'
      },
      {
        label: 'Margin of Safety เฉลี่ยพอร์ต',
        val: fmtPct(pm.weighted_margin_of_safety_pct),
        sub: `Upside สู่ Base Fair Value ${fmtPct(pm.weighted_upside_to_base_fv_pct, true)} · Fwd P/E ${pm.weighted_forward_pe.toFixed(2)}x`,
        tone: 'blue',
        badge: 'ส่วนเผื่อความปลอดภัย'
      },
      {
        label: 'ปันผล & Total Shareholder Yield',
        val: `${pm.weighted_regular_div_yield_equity_pct.toFixed(2)}% / ${pm.weighted_total_shareholder_yield_equity_pct.toFixed(2)}%`,
        sub: `ปันผลรวม T-Bill ${pm.weighted_regular_div_yield_total_port_pct.toFixed(2)}% (ก่อนภาษี W-8BEN 15%) · รวมซื้อหุ้นคืน ~2.96%`,
        tone: 'emerald',
        badge: 'ปันผล + ซื้อหุ้นคืน'
      },
      {
        label: 'ROI ปี 2570 พอร์ตรวม (Base)',
        val: fmtPct(sc.base.total_portfolio_1y_fy2027e_roi_pct, true),
        sub: `Bull ${fmtPct(sc.bull.total_portfolio_1y_fy2027e_roi_pct, true)} · Bear ${fmtPct(sc.bear.total_portfolio_1y_fy2027e_roi_pct, true)}`,
        tone: 'blue',
        badge: 'กรอบ 1 ปี (FY27E)'
      },
      {
        label: '3Y CAGR พอร์ตรวม (FY27–29E)',
        val: fmtPct(sc.base.total_portfolio_3y_cagr_pct, true),
        sub: `Bull ${fmtPct(sc.bull.total_portfolio_3y_cagr_pct, true)} · Bear ${fmtPct(sc.bear.total_portfolio_3y_cagr_pct, true)}`,
        tone: 'emerald',
        badge: 'ทบต้น 3 ปี/ปี'
      },
      {
        label: '5Y CAGR พอร์ตรวม (FY27–31E)',
        val: fmtPct(sc.base.total_portfolio_5y_cagr_pct, true),
        sub: `Bull ${fmtPct(sc.bull.total_portfolio_5y_cagr_pct, true)} · Bear ${fmtPct(sc.bear.total_portfolio_5y_cagr_pct, true)} · Beta 5Y ${pm.weighted_beta_5y.toFixed(2)}`,
        tone: 'amber',
        badge: 'ทบต้น 5 ปี/ปี'
      }
    ];

    document.getElementById('ltKpiGrid').innerHTML = kpis.map((k) => `
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">${esc(k.label)}</span>
          <span class="kpi-chip chip-${k.tone}">${esc(k.badge)}</span>
        </div>
        <div class="kpi-value num tone-${k.tone}" style="font-size:1.45rem">${esc(k.val)}</div>
        <p class="kpi-sub">${esc(k.sub)}</p>
      </div>
    `).join('');
  }

  function renderLtCharts() {
    renderLtAllocChart();
    renderLtMosChart();
  }

  function renderLtAllocChart() {
    destroyCh('ltAlloc');
    const core = S.ltData.recommended_portfolio.core_holdings;
    const cash = S.ltData.recommended_portfolio.cash_tbill_reserve;
    const c = colors();

    const labels = [...core.map((h) => `${h.symbol} (${h.weight_pct}%)`), `เงินสด T-Bill (${cash.weight_pct}%)`];
    const data = [...core.map((h) => h.weight_pct), cash.weight_pct];
    const ctx = document.getElementById('ltAllocationChart').getContext('2d');

    S.charts.ltAlloc = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{ data, backgroundColor: LT_PALETTE.slice(0, data.length), borderColor: c.surface, borderWidth: 2 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '60%',
        plugins: {
          legend: { position: 'right', labels: { color: c.text, boxWidth: 12, font: { family: "'Noto Sans Thai', sans-serif", size: 12 } } },
          tooltip: {
            backgroundColor: c.tooltipBg,
            callbacks: {
              label: (item) => ` ${item.label}: ${fmtUsd(S.ltBudget * (Number(item.raw) / 100))}`
            }
          }
        }
      }
    });
  }

  function renderLtMosChart() {
    destroyCh('ltMos');
    const comps = S.ltData.companies;
    const c = colors();
    const ctx = document.getElementById('ltMosChart').getContext('2d');

    S.charts.ltMos = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: comps.map((x) => `${x.symbol}${x.portfolio_weight_pct > 0 ? '' : ' (W)'}`),
        datasets: [
          {
            label: 'Margin of Safety (%)',
            data: comps.map((x) => x.intrinsic_valuation.margin_of_safety_pct),
            backgroundColor: comps.map((x) => (x.intrinsic_valuation.margin_of_safety_pct >= 0 ? 'rgba(13, 148, 136, 0.85)' : 'rgba(225, 29, 72, 0.8)')),
            borderRadius: 5
          },
          {
            label: 'Upside สู่ Base Fair Value (%)',
            data: comps.map((x) => x.intrinsic_valuation.upside_to_base_fv_pct),
            backgroundColor: 'rgba(37, 99, 235, 0.78)',
            borderRadius: 5
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: c.text, font: { family: "'Noto Sans Thai', sans-serif", size: 11 } } },
          tooltip: {
            backgroundColor: c.tooltipBg,
            callbacks: {
              label: (item) => `${item.dataset.label}: ${fmtPct(item.raw, true)}`
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: c.text, font: { size: 11, weight: '700' } } },
          y: { grid: { color: c.grid }, ticks: { color: c.muted, callback: (v) => `${v}%` } }
        }
      }
    });
  }

  function renderLtStockSelector() {
    const wrap = document.getElementById('ltStockSelector');
    const core = S.ltData.companies.filter((x) => x.portfolio_weight_pct > 0);
    const watch = S.ltData.companies.filter((x) => !x.portfolio_weight_pct);

    wrap.innerHTML = `
      <div class="selector-group">
        <span class="selector-group-title">พอร์ตหลัก 6 บริษัท:</span>
        ${core.map((x) => `<button type="button" class="stock-pill pill-role-core ${S.ltSymbol === x.symbol ? 'active' : ''}" data-lt-sym="${x.symbol}">${x.symbol} (${x.portfolio_weight_pct}%)</button>`).join('')}
      </div>
      <div class="selector-group">
        <span class="selector-group-title">จับตา 4 บริษัท:</span>
        ${watch.map((x) => `<button type="button" class="stock-pill pill-role-watch ${S.ltSymbol === x.symbol ? 'active' : ''}" data-lt-sym="${x.symbol}">${x.symbol}</button>`).join('')}
      </div>
    `;

    wrap.querySelectorAll('[data-lt-sym]').forEach((btn) => {
      btn.addEventListener('click', () => {
        S.ltSymbol = btn.dataset.ltSym;
        renderLtStockSelector();
        renderLtExplorer();
      });
    });
  }

  function renderLtExplorer() {
    destroyCh('ltExplorer');
    const comp = S.ltData.companies.find((x) => x.symbol === S.ltSymbol) || S.ltData.companies[0];
    const series = sliceTf(comp.daily_close_6m, S.ltTf);
    const closes = series.map((p) => p.close);
    const chg = closes.length >= 2 ? ((closes[closes.length - 1] - closes[0]) / closes[0]) * 100 : 0;
    const iv = comp.intrinsic_valuation;
    const ti = comp.technical_indicators;
    const c = colors();

    document.getElementById('ltExplorerSummary').innerHTML = `
      <div class="exp-stat">
        <span class="exp-stat-label">${comp.symbol} · ${comp.portfolio_weight_pct > 0 ? `Core ${comp.portfolio_weight_pct}%` : 'Watchlist'}</span>
        <strong class="exp-stat-val num">${fmtPrice(comp.latest_price_usd)}</strong>
      </div>
      <div class="exp-stat">
        <span class="exp-stat-label">เปลี่ยนแปลง (${S.ltTf})</span>
        <strong class="exp-stat-val num ${chg >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(chg, true)}</strong>
      </div>
      <div class="exp-stat">
        <span class="exp-stat-label">Base Fair Value · MOS</span>
        <strong class="exp-stat-val num">${fmtPrice(iv.base_fair_value_usd)} · <span class="${iv.margin_of_safety_pct >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(iv.margin_of_safety_pct)}</span></strong>
      </div>
      <div class="exp-stat">
        <span class="exp-stat-label">โซนซื้อ (Buy Zone) · RSI(14)</span>
        <strong class="exp-stat-val num">${fmtPrice(iv.buy_zone_usd[0])}–${fmtPrice(iv.buy_zone_usd[1])} · RSI ${ti.rsi14.toFixed(1)}</strong>
      </div>
      <div class="exp-stat-action">
        <button type="button" class="btn-outline-sm" id="ltExpDrawerBtn">เปิด Detail Drawer ↗</button>
      </div>
    `;
    document.getElementById('ltExpDrawerBtn')?.addEventListener('click', () => openLtDrawer(comp.symbol));

    const ctx = document.getElementById('ltExplorerChart').getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 340);
    grad.addColorStop(0, 'rgba(13, 148, 136, 0.22)');
    grad.addColorStop(1, 'rgba(13, 148, 136, 0.01)');

    const datasets = [{
      label: `ราคาปิด ${comp.symbol} ($ USD)`,
      data: closes,
      borderColor: '#0d9488',
      backgroundColor: grad,
      borderWidth: 2.5,
      fill: true,
      tension: 0.18,
      pointRadius: 0,
      pointHoverRadius: 5
    }];

    const legendChips = [];
    const addLine = (label, value, color, dash = [6, 4]) => {
      if (value == null || Number.isNaN(Number(value))) return;
      datasets.push({
        label: `${label} (${fmtPrice(value)})`,
        data: series.map(() => Number(value)),
        borderColor: color,
        borderWidth: 1.5,
        borderDash: dash,
        fill: false,
        pointRadius: 0
      });
      legendChips.push(`<span class="ref-chip" style="border-color:${color};color:${color}">${esc(label)}: ${fmtPrice(value)}</span>`);
    };

    if (S.ltShowVal) {
      addLine('Base Fair Value', iv.base_fair_value_usd, '#059669');
      addLine('Buy Zone บน', iv.buy_zone_usd[1], '#2563eb');
      addLine('Buy Zone ล่าง', iv.buy_zone_usd[0], '#d97706', [3, 3]);
    }
    if (S.ltShowEma) {
      addLine('EMA20', ti.ema20, '#06b6d4', [2, 2]);
      addLine('EMA50', ti.ema50, '#f97316', [4, 3]);
      addLine('EMA200', ti.ema200, '#64748b', [6, 4]);
    }
    document.getElementById('ltRefLegend').innerHTML = legendChips.join('');

    S.charts.ltExplorer = new Chart(ctx, {
      type: 'line',
      data: { labels: series.map((p) => fmtShortDate(p.date)), datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: c.tooltipBg,
            callbacks: {
              title: (items) => fmtThaiDate(series[items[0].dataIndex]?.date),
              label: (item) => `${item.dataset.label}: ${fmtPrice(item.raw)}`
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: c.muted, maxTicksLimit: 9 } },
          y: { grid: { color: c.grid }, ticks: { color: c.muted, callback: (v) => `$${Number(v).toFixed(0)}` } }
        }
      }
    });
  }

  function renderLtMiniCharts() {
    destroyMap('ltMinis');
    const core = S.ltData.companies.filter((x) => x.portfolio_weight_pct > 0);
    const grid = document.getElementById('ltMiniChartsGrid');

    grid.innerHTML = core.map((x) => {
      const sl = x.daily_close_6m || [];
      const ret = sl.length >= 2 ? ((sl[sl.length - 1].close - sl[0].close) / sl[0].close) * 100 : 0;
      const iv = x.intrinsic_valuation;
      return `
        <article class="mini-chart-card" data-lt-mini="${x.symbol}" tabindex="0" role="button">
          <div class="mini-card-top">
            <div><strong class="mini-sym">${x.symbol}</strong> <span class="mini-weight num">${x.portfolio_weight_pct}%</span></div>
            <div class="mini-price-col">
              <strong class="num">${fmtPrice(x.latest_price_usd)}</strong>
              <span class="num ${ret >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(ret, true)}</span>
            </div>
          </div>
          <div class="mini-canvas-wrap"><canvas id="ltMini_${x.symbol}"></canvas></div>
          <div class="mini-card-foot num">
            <span>BZ ${fmtPrice(iv.buy_zone_usd[0])}–${fmtPrice(iv.buy_zone_usd[1])}</span>
            <span class="text-emerald">FV ${fmtPrice(iv.base_fair_value_usd)}</span>
          </div>
        </article>
      `;
    }).join('');

    core.forEach((x, idx) => {
      const canvas = document.getElementById(`ltMini_${x.symbol}`);
      if (!canvas) return;
      const sl = x.daily_close_6m || [];
      S.charts.ltMinis[x.symbol] = new Chart(canvas.getContext('2d'), {
        type: 'line',
        data: {
          labels: sl.map((p) => p.date),
          datasets: [
            { data: sl.map((p) => p.close), borderColor: LT_PALETTE[idx], borderWidth: 2, tension: 0.2, pointRadius: 0 },
            { data: sl.map(() => x.intrinsic_valuation.buy_zone_usd[1]), borderColor: '#2563eb', borderWidth: 1, borderDash: [4, 3], pointRadius: 0 },
            { data: sl.map(() => x.intrinsic_valuation.buy_zone_usd[0]), borderColor: '#d97706', borderWidth: 1, borderDash: [3, 3], pointRadius: 0 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          plugins: { legend: { display: false }, tooltip: { enabled: false } },
          scales: { x: { display: false }, y: { display: false } }
        }
      });
    });

    grid.querySelectorAll('[data-lt-mini]').forEach((card) => {
      card.addEventListener('click', () => {
        S.ltSymbol = card.dataset.ltMini;
        renderLtStockSelector();
        renderLtExplorer();
        document.getElementById('ltPriceExplorerCard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  function renderLtCoreAndWatchlistCards() {
    const core = S.ltData.companies.filter((x) => x.portfolio_weight_pct > 0);
    const watch = S.ltData.companies.filter((x) => !x.portfolio_weight_pct);

    const buildCard = (x, isCore) => {
      const iv = x.intrinsic_valuation;
      const mg = x.moat_and_governance;
      const wr = x.wacc_roic;
      const fin = isLtFinancial(x);
      const allocUsd = S.ltBudget * ((x.portfolio_weight_pct || 0) / 100);
      const scBase = x.financial_projections_3_scenarios.base;
      const spreadVal = fin ? wr.roe_ttm_minus_ke_pct : wr.roic_minus_wacc_blume_pct;

      return `
        <article class="stock-card">
          <div class="stock-card-head">
            <div>
              <div class="sym-head">
                <strong class="sym-code">${x.symbol}</strong>
                ${isCore ? `<span class="pill-weight num">${x.portfolio_weight_pct}% · ${fmtUsd(allocUsd)}</span>` : '<span class="role-chip role-watchlist">Watchlist</span>'}
                ${moatBadge(mg.moat_rating)}
                ${fin ? '<span class="bank-badge">Bank Model</span>' : ''}
              </div>
              <div class="sym-name">${esc(x.name_th)} · ${esc(x.sector_th)}</div>
            </div>
            <div class="text-right">
              <strong class="num price-lg">${fmtPrice(x.latest_price_usd)}</strong>
              <div class="sub-num num">Base FV ${fmtPrice(iv.base_fair_value_usd)}</div>
            </div>
          </div>

          <div class="stock-card-metrics">
            <div><span>MOS</span><strong class="num ${iv.margin_of_safety_pct >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(iv.margin_of_safety_pct)}</strong></div>
            <div><span>${fin ? 'ROE−Ke' : 'ROIC−WACC'}</span><strong class="num text-emerald">${fmtPct(spreadVal, true)}</strong></div>
            <div><span>ROI ปี 2570</span><strong class="num text-blue">${fmtPct(scBase.fy2027e_spotlight.expected_roi_1y_incl_div_pct, true)}</strong></div>
            <div><span>3Y CAGR</span><strong class="num text-emerald">${fmtPct(scBase.horizon_3y_fy2029e.expected_roi_3y_cagr_pct, true)}</strong></div>
          </div>

          <div class="card-levels-strip num">
            <span>Buy Zone: <strong>${fmtPrice(iv.buy_zone_usd[0])}–${fmtPrice(iv.buy_zone_usd[1])}</strong></span>
            <span>ปันผล: <strong class="text-emerald">${fmtPct(x.valuation.dividend.dividend_yield_pct)}</strong></span>
          </div>

          <p class="card-rationale">${esc(isCore ? (x.portfolio_role || iv.action_status_now) : (x.watchlist_reason || iv.action_status_now))}</p>

          <button type="button" class="btn-card-action" data-lt-drawer="${x.symbol}">ดูคูเมืองธุรกิจ DCF &amp; แผนรายปี ↗</button>
        </article>
      `;
    };

    document.getElementById('ltCoreCardsGrid').innerHTML = core.map((x) => buildCard(x, true)).join('');
    document.getElementById('ltWatchlistGrid').innerHTML = watch.map((x) => buildCard(x, false)).join('');
    document.querySelectorAll('#lt-moat [data-lt-drawer]').forEach((btn) => {
      btn.addEventListener('click', () => openLtDrawer(btn.dataset.ltDrawer));
    });
  }

  function renderLtIndicatorsTable() {
    const head = document.getElementById('ltIndicatorsHead');
    const body = document.getElementById('ltIndicatorsBody');
    const comps = S.ltData.companies;

    if (S.ltTab === 'moat_val') {
      head.innerHTML = `
        <tr>
          <th>บริษัท / สัดส่วน</th>
          <th>Moat</th>
          <th class="num-col">ราคาล่าสุด</th>
          <th class="num-col">Base FV</th>
          <th class="num-col">MOS (%)</th>
          <th class="num-col">Buy Zone</th>
          <th class="num-col">WACC / Ke</th>
          <th class="num-col">ROIC / ROE</th>
          <th class="num-col">Spread</th>
          <th class="num-col">3Y CAGR (Base)</th>
        </tr>
      `;
      body.innerHTML = comps.map((x) => {
        const fin = isLtFinancial(x);
        const iv = x.intrinsic_valuation;
        const wr = x.wacc_roic;
        const spread = fin ? wr.roe_ttm_minus_ke_pct : wr.roic_minus_wacc_blume_pct;
        return `
          <tr class="clickable-row" data-lt-drawer="${x.symbol}">
            <td>
              <div class="sym-head">
                <strong class="sym-code">${x.symbol}</strong>
                <span class="role-chip ${x.portfolio_weight_pct > 0 ? 'role-core' : 'role-watchlist'}">${x.portfolio_weight_pct > 0 ? `Core ${x.portfolio_weight_pct}%` : 'Watchlist'}</span>
                ${fin ? '<span class="bank-badge">Bank Model</span>' : ''}
              </div>
              <div class="sym-name">${esc(x.name_th)}</div>
            </td>
            <td>${moatBadge(x.moat_and_governance.moat_rating)}<div class="sub-num num">${x.moat_and_governance.moat_score_10.toFixed(1)}/10</div></td>
            <td class="num-col num"><strong>${fmtPrice(x.latest_price_usd)}</strong></td>
            <td class="num-col num">${fmtPrice(iv.base_fair_value_usd)}</td>
            <td class="num-col num ${iv.margin_of_safety_pct >= 0 ? 'text-emerald' : 'text-rose'}"><strong>${fmtPct(iv.margin_of_safety_pct)}</strong></td>
            <td class="num-col num">${fmtPrice(iv.buy_zone_usd[0])}–${fmtPrice(iv.buy_zone_usd[1])}</td>
            <td class="num-col num">${fin ? `Ke ${fmtPct(wr.cost_of_equity_blume_pct)}` : `WACC ${fmtPct(wr.wacc_blume_adjusted_pct)}`}</td>
            <td class="num-col num">${fin ? `ROE ${fmtPct(wr.roe_ttm_pct)}` : `ROIC ${fmtPct(wr.roic_latest_fy_pct)}`}</td>
            <td class="num-col num text-emerald"><strong>${fmtPct(spread, true)}</strong></td>
            <td class="num-col num text-emerald"><strong>${fmtPct(x.financial_projections_3_scenarios.base.horizon_3y_fy2029e.expected_roi_3y_cagr_pct, true)}</strong></td>
          </tr>
        `;
      }).join('');
    } else if (S.ltTab === 'fundamental') {
      head.innerHTML = `
        <tr>
          <th>บริษัท</th>
          <th class="num-col">Fwd P/E</th>
          <th class="num-col">P/BV</th>
          <th class="num-col">ROE TTM</th>
          <th class="num-col">ROA TTM</th>
          <th class="num-col">GPM</th>
          <th class="num-col">OPM</th>
          <th class="num-col">NPM</th>
          <th class="num-col">D/E</th>
          <th class="num-col">FCF Yield</th>
          <th class="num-col">ปันผล</th>
        </tr>
      `;
      body.innerHTML = comps.map((x) => {
        const fin = isLtFinancial(x);
        const fs = x.fundamentals_summary;
        const na = (v, fn) => (v == null ? (fin ? '<span class="text-muted">N/A (Bank)</span>' : '—') : fn(v));
        return `
          <tr class="clickable-row" data-lt-drawer="${x.symbol}">
            <td>
              <div class="sym-head"><strong class="sym-code">${x.symbol}</strong>${fin ? '<span class="bank-badge">Bank Model</span>' : ''}</div>
              <div class="sym-name">${esc(x.name_th)}</div>
            </td>
            <td class="num-col num">${fmtRatio(x.valuation.forward_pe)}</td>
            <td class="num-col num">${fmtRatio(x.valuation.pbv)}</td>
            <td class="num-col num">${fmtPct(fs.roe_ttm_pct)}</td>
            <td class="num-col num">${fmtPct(fs.roa_ttm_pct)}</td>
            <td class="num-col num">${na(fs.gpm_latest_fy_pct, (v) => fmtPct(v))}</td>
            <td class="num-col num">${fmtPct(fs.operating_margin_latest_fy_pct)}</td>
            <td class="num-col num">${fmtPct(fs.npm_latest_fy_pct)}</td>
            <td class="num-col num">${na(fs.de_ratio_latest_fy, (v) => fmtRatio(v))}</td>
            <td class="num-col num">${na(fs.fcf_yield_ttm_pct, (v) => fmtPct(v))}</td>
            <td class="num-col num text-emerald">${fmtPct(x.valuation.dividend.dividend_yield_pct)}</td>
          </tr>
        `;
      }).join('');
    } else {
      head.innerHTML = `
        <tr>
          <th>บริษัท</th>
          <th class="num-col">ราคาปิด</th>
          <th class="num-col">EMA 20 / 50 / 200</th>
          <th class="num-col">RSI(14)</th>
          <th class="num-col">MACD / Signal</th>
          <th class="num-col">Bollinger Lower–Upper</th>
          <th class="num-col">ATR(14)</th>
          <th class="num-col">ความผันผวน 6M</th>
          <th class="num-col">Max DD 6M</th>
        </tr>
      `;
      body.innerHTML = comps.map((x) => {
        const ti = x.technical_indicators;
        const m = ti.macd_12_26_9 || {};
        const bb = ti.bollinger_bands_20_2sd || {};
        return `
          <tr class="clickable-row" data-lt-drawer="${x.symbol}">
            <td><strong class="sym-code">${x.symbol}</strong><div class="sym-name">${esc(x.name_th)}</div></td>
            <td class="num-col num"><strong>${fmtPrice(x.latest_price_usd)}</strong></td>
            <td class="num-col num">${fmtPrice(ti.ema20)} / ${fmtPrice(ti.ema50)} / ${fmtPrice(ti.ema200)}</td>
            <td class="num-col num">${ti.rsi14.toFixed(1)}</td>
            <td class="num-col num">${fmtNum(m.macd, 2)} / ${fmtNum(m.signal, 2)}</td>
            <td class="num-col num">${fmtPrice(bb.lower_2sd)} – ${fmtPrice(bb.upper_2sd)}</td>
            <td class="num-col num">${fmtPrice(ti.atr14_usd)} (${fmtPct(ti.atr14_pct_of_price)})</td>
            <td class="num-col num">${fmtPct(ti.volatility_6m_annualized_pct)}</td>
            <td class="num-col num text-rose">${fmtPct(ti.max_drawdown_6m_pct)}</td>
          </tr>
        `;
      }).join('');
    }

    body.querySelectorAll('[data-lt-drawer]').forEach((tr) => {
      tr.addEventListener('click', () => openLtDrawer(tr.dataset.ltDrawer));
    });
  }

  function renderLtProjectionChart() {
    destroyCh('ltProj');
    const comps = S.ltData.companies;
    const c = colors();
    const is3y = S.ltProjMetric === '3y';
    const getVal = (x, k) => is3y
      ? x.financial_projections_3_scenarios[k].horizon_3y_fy2029e.expected_roi_3y_cagr_pct
      : x.financial_projections_3_scenarios[k].fy2027e_spotlight.expected_roi_1y_incl_div_pct;

    const ctx = document.getElementById('ltProjectionChart').getContext('2d');
    S.charts.ltProj = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: comps.map((x) => `${x.symbol}${x.portfolio_weight_pct > 0 ? '' : ' (W)'}`),
        datasets: [
          { label: 'ดี (Bull)', data: comps.map((x) => getVal(x, 'bull')), backgroundColor: 'rgba(5, 150, 105, 0.86)', borderRadius: 5 },
          { label: 'ปานกลาง (Base)', data: comps.map((x) => getVal(x, 'base')), backgroundColor: 'rgba(37, 99, 235, 0.86)', borderRadius: 5 },
          { label: 'แย่ (Bear)', data: comps.map((x) => getVal(x, 'bear')), backgroundColor: 'rgba(225, 29, 72, 0.82)', borderRadius: 5 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: c.text, font: { family: "'Noto Sans Thai', sans-serif", size: 12 } } },
          tooltip: {
            backgroundColor: c.tooltipBg,
            callbacks: {
              label: (item) => `${item.dataset.label}: ${fmtPct(item.raw, true)}${is3y ? '/ปี' : ''}`
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: c.text, font: { weight: '700' } } },
          y: { grid: { color: c.grid }, ticks: { color: c.muted, callback: (v) => `${v}%` } }
        }
      }
    });
  }

  function renderLtProjStockPills() {
    const wrap = document.getElementById('ltProjStockPills');
    let html = `<button type="button" class="stock-pill ${S.ltProjStock === 'ALL' ? 'active' : ''}" data-lt-psym="ALL">แสดงครบทั้ง 10 บริษัท</button>`;
    S.ltData.companies.forEach((x) => {
      html += `<button type="button" class="stock-pill ${x.portfolio_weight_pct > 0 ? 'pill-role-core' : 'pill-role-watch'} ${S.ltProjStock === x.symbol ? 'active' : ''}" data-lt-psym="${x.symbol}">${x.symbol}</button>`;
    });
    wrap.innerHTML = html;
    wrap.querySelectorAll('[data-lt-psym]').forEach((btn) => {
      btn.addEventListener('click', () => {
        S.ltProjStock = btn.dataset.ltPsym;
        renderLtProjStockPills();
        renderLtProjectionCards();
      });
    });
  }

  function renderLtProjectionCards() {
    const stack = document.getElementById('ltProjectionCards');
    const list = S.ltData.companies.filter((x) => S.ltProjStock === 'ALL' || x.symbol === S.ltProjStock);

    stack.innerHTML = list.map((x) => {
      const p3 = x.financial_projections_3_scenarios;
      let tableHtml = '';

      if (S.ltProjSc === 'all') {
        tableHtml = `
          <table class="proj-table">
            <thead>
              <tr>
                <th>สถานการณ์</th>
                <th>รายได้ FY27E</th>
                <th>กำไร FY27E</th>
                <th>EPS FY27E</th>
                <th>DPS FY27E</th>
                <th>FV ปี 2570</th>
                <th>ROI 1Y (2570)</th>
                <th>FV ปี 2572</th>
                <th>3Y CAGR</th>
                <th>5Y CAGR</th>
              </tr>
            </thead>
            <tbody>
              ${['bull', 'base', 'bear'].map((k) => {
                const sc = p3[k];
                const y1 = sc.fy2027e_spotlight;
                const y3 = sc.horizon_3y_fy2029e;
                const y5 = sc.horizon_5y_fy2031e;
                return `
                  <tr class="proj-row-${k}">
                    <td><strong>${esc(sc.scenario_th)}</strong></td>
                    <td class="num">${fmtBnUsd(y1.revenue_usd_bn)}</td>
                    <td class="num">${fmtBnUsd(y1.net_income_usd_bn)}</td>
                    <td class="num">${fmtPrice(y1.eps_usd)}</td>
                    <td class="num">${fmtPrice(y1.dps_usd)}</td>
                    <td class="num"><strong>${fmtPrice(y1.fair_value_usd)}</strong></td>
                    <td class="num ${y1.expected_roi_1y_incl_div_pct >= 0 ? 'text-emerald' : 'text-rose'}"><strong>${fmtPct(y1.expected_roi_1y_incl_div_pct, true)}</strong></td>
                    <td class="num">${fmtPrice(y3.fair_value_fy29e_usd)}</td>
                    <td class="num ${y3.expected_roi_3y_cagr_pct >= 0 ? 'text-emerald' : 'text-rose'}"><strong>${fmtPct(y3.expected_roi_3y_cagr_pct, true)}</strong></td>
                    <td class="num ${y5.expected_roi_5y_cagr_pct >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(y5.expected_roi_5y_cagr_pct, true)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        `;
      } else {
        const sc = p3[S.ltProjSc];
        tableHtml = `
          <table class="proj-table">
            <thead>
              <tr>
                <th>ปีงบประมาณ</th>
                <th>รายได้ ($B)</th>
                <th>เติบโต YoY</th>
                <th>กำไรสุทธิ ($B)</th>
                <th>EPS ($)</th>
                <th>ปันผล/หุ้น ($)</th>
                <th>BVPS ($)</th>
                <th>NPM (%)</th>
                <th>ROE (%)</th>
              </tr>
            </thead>
            <tbody>
              ${(sc.yearly_projections_fy27_fy30 || []).map((yr) => `
                <tr class="proj-row-${S.ltProjSc}">
                  <td><strong>FY${yr.fiscal_year}E (พ.ศ. ${yr.thai_year})</strong></td>
                  <td class="num">${fmtBnUsd(yr.revenue_usd_bn)}</td>
                  <td class="num ${yr.revenue_growth_pct >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(yr.revenue_growth_pct, true)}</td>
                  <td class="num">${fmtBnUsd(yr.net_income_usd_bn)}</td>
                  <td class="num"><strong>${fmtPrice(yr.eps_usd)}</strong></td>
                  <td class="num">${fmtPrice(yr.dps_usd)}</td>
                  <td class="num">${fmtPrice(yr.bvps_usd)}</td>
                  <td class="num">${fmtPct(yr.npm_pct)}</td>
                  <td class="num">${fmtPct(yr.roe_pct)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      }

      const driverKeys = S.ltProjSc === 'all' ? ['bull', 'base', 'bear'] : [S.ltProjSc];
      const drivers = driverKeys.map((k) => `
        <div class="driver-card driver-card-${k}">
          <div class="driver-card-title">${esc(p3[k].scenario_th)}</div>
          <p class="driver-line">${esc(p3[k].key_assumptions.driver_summary_th)}</p>
        </div>
      `).join('');

      return `
        <article class="proj-stock-card">
          <div class="proj-stock-head">
            <div>
              <div class="sym-head">
                <strong class="sym-code">${x.symbol}</strong>
                ${moatBadge(x.moat_and_governance.moat_rating)}
                ${isLtFinancial(x) ? '<span class="bank-badge">Bank Model</span>' : ''}
              </div>
              <div class="sym-name">${esc(x.name_th)} · ราคาล่าสุด <span class="num">${fmtPrice(x.latest_price_usd)}</span> · Base FV <span class="num">${fmtPrice(x.intrinsic_valuation.base_fair_value_usd)}</span></div>
            </div>
            <button type="button" class="btn-outline-sm" data-lt-drawer="${x.symbol}">เปิด Detail Drawer ↗</button>
          </div>
          <div class="table-wrap">${tableHtml}</div>
          <div class="proj-drivers-grid ${driverKeys.length === 1 ? 'single-col' : ''}">${drivers}</div>
        </article>
      `;
    }).join('');

    stack.querySelectorAll('[data-lt-drawer]').forEach((btn) => {
      btn.addEventListener('click', () => openLtDrawer(btn.dataset.ltDrawer));
    });
  }

  function openLtDrawer(symbol) {
    const x = S.ltData.companies.find((c) => c.symbol === symbol);
    if (!x || !U()) return;
    const fin = isLtFinancial(x);
    const iv = x.intrinsic_valuation;
    const mg = x.moat_and_governance;
    const wr = x.wacc_roic;
    const p3 = x.financial_projections_3_scenarios;

    const bodyHtml = `
      <div class="drawer-section">
        <h3>กราฟราคา 6 เดือน &amp; โซนซื้อ (Buy Zone)</h3>
        <div class="chart-box chart-box-sm"><canvas id="customDrawerChart"></canvas></div>
      </div>
      <div class="drawer-section">
        <h3>มูลค่าแท้จริง &amp; ต้นทุนทุน (${fin ? 'Bank Model: ROE − Ke' : 'DCF + Historical Band'})</h3>
        <div class="drawer-kv-grid num">
          <div><span>วิธีประเมิน</span><strong>${esc(iv.valuation_method)}</strong></div>
          <div><span>Base Fair Value</span><strong class="text-emerald">${fmtPrice(iv.base_fair_value_usd)}</strong></div>
          <div><span>Margin of Safety</span><strong class="${iv.margin_of_safety_pct >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(iv.margin_of_safety_pct)}</strong></div>
          <div><span>Buy Zone</span><strong class="text-blue">${fmtPrice(iv.buy_zone_usd[0])} – ${fmtPrice(iv.buy_zone_usd[1])}</strong></div>
          <div><span>${fin ? 'Ke (Blume)' : 'Spot WACC (Blume)'}</span><strong>${fin ? fmtPct(wr.cost_of_equity_blume_pct) : fmtPct(wr.wacc_blume_adjusted_pct)}</strong></div>
          <div><span>${fin ? 'ROE TTM' : 'ROIC ล่าสุด'}</span><strong>${fin ? fmtPct(wr.roe_ttm_pct) : fmtPct(wr.roic_latest_fy_pct)}</strong></div>
        </div>
        <p class="drawer-note">${esc(wr.notes)}</p>
      </div>
      <div class="drawer-section">
        <h3>คูเมืองธุรกิจ (Economic Moat) &amp; ธรรมาภิบาล (${esc(mg.governance_rating)})</h3>
        <p class="drawer-note"><strong>แนวโน้ม 3–5 ปี:</strong> ${esc(mg.moat_trend_3_5y)}</p>
        <ul class="drawer-list">${(mg.moat_sources || []).map((m) => `<li>${esc(m)}</li>`).join('')}</ul>
        <p class="drawer-note"><strong>ความทนทาน ROIC:</strong> ${esc(mg.roic_durability_assessment)}</p>
        <p class="drawer-note"><strong>จัดสรรเงินทุน:</strong> ${esc(mg.capital_allocation_and_governance)}</p>
      </div>
      <div class="drawer-section">
        <h3>ประมาณการ 3 สถานการณ์ (ปี 2570 และ 3Y CAGR)</h3>
        <div class="table-wrap">
          <table class="drawer-proj-table">
            <thead><tr><th>สถานการณ์</th><th>EPS 2570</th><th>FV 2570</th><th>ROI 1Y</th><th>FV 2572</th><th>3Y CAGR</th></tr></thead>
            <tbody>
              ${['bull', 'base', 'bear'].map((k) => {
                const sc = p3[k];
                return `
                  <tr>
                    <td><strong>${k === 'bull' ? 'ดี (Bull)' : k === 'base' ? 'กลาง (Base)' : 'แย่ (Bear)'}</strong></td>
                    <td class="num">${fmtPrice(sc.fy2027e_spotlight.eps_usd)}</td>
                    <td class="num">${fmtPrice(sc.fy2027e_spotlight.fair_value_usd)}</td>
                    <td class="num ${sc.fy2027e_spotlight.expected_roi_1y_incl_div_pct >= 0 ? 'text-emerald' : 'text-rose'}"><strong>${fmtPct(sc.fy2027e_spotlight.expected_roi_1y_incl_div_pct, true)}</strong></td>
                    <td class="num">${fmtPrice(sc.horizon_3y_fy2029e.fair_value_fy29e_usd)}</td>
                    <td class="num ${sc.horizon_3y_fy2029e.expected_roi_3y_cagr_pct >= 0 ? 'text-emerald' : 'text-rose'}"><strong>${fmtPct(sc.horizon_3y_fy2029e.expected_roi_3y_cagr_pct, true)}</strong></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
      <div class="drawer-section">
        <h3>เงื่อนไขยกเลิกสมมติฐานการลงทุน (Thesis Breakers)</h3>
        <ul class="drawer-list">${(iv.thesis_breakers || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      </div>
    `;

    U().openCustomDrawer({
      badgesHtml: `
        <span class="role-chip ${x.portfolio_weight_pct > 0 ? 'role-core' : 'role-watchlist'}">${x.portfolio_weight_pct > 0 ? `ระยะยาว Core ${x.portfolio_weight_pct}%` : 'ระยะยาว Watchlist'}</span>
        ${moatBadge(mg.moat_rating)}
        ${fin ? '<span class="bank-badge">Bank Model</span>' : ''}
      `,
      title: `${x.symbol} — ${x.name_th}`,
      subtitle: `${x.name} · ${x.sector_th} · ราคาล่าสุด ${fmtPrice(x.latest_price_usd)}`,
      bodyHtml
    });

    destroyCh('customDrawer');
    const canvas = document.getElementById('customDrawerChart');
    if (canvas) {
      const c = colors();
      const sl = x.daily_close_6m || [];
      S.charts.customDrawer = new Chart(canvas.getContext('2d'), {
        type: 'line',
        data: {
          labels: sl.map((p) => fmtShortDate(p.date)),
          datasets: [
            { label: `ราคาปิด ${x.symbol}`, data: sl.map((p) => p.close), borderColor: '#0d9488', borderWidth: 2, tension: 0.18, pointRadius: 0 },
            { label: 'Base FV', data: sl.map(() => iv.base_fair_value_usd), borderColor: '#059669', borderWidth: 1.4, borderDash: [5, 4], pointRadius: 0 },
            { label: 'Buy Zone บน', data: sl.map(() => iv.buy_zone_usd[1]), borderColor: '#2563eb', borderWidth: 1.3, borderDash: [4, 3], pointRadius: 0 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { labels: { color: c.text, boxWidth: 10, font: { size: 10 } } } },
          scales: {
            x: { grid: { display: false }, ticks: { color: c.muted, maxTicksLimit: 6, font: { size: 10 } } },
            y: { grid: { color: c.grid }, ticks: { color: c.muted, callback: (v) => `$${Number(v).toFixed(0)}`, font: { size: 10 } } }
          }
        }
      });
    }
  }

  // ==========================================================================
  // STRATEGY 3: US HIDDEN GEMS & VALUE TRAP FORENSIC AUDIT
  // ==========================================================================
  async function ensureHiddenGemsLoaded() {
    if (S.hgData) {
      renderHgCharts();
      renderHgExplorer();
      renderHgMiniCharts();
      renderHgProjectionChart();
      return;
    }
    try {
      const res = await fetch('./data/us_hidden_gems_plan.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      S.hgData = await res.json();
      renderHgAll();
    } catch (err) {
      const box = document.getElementById('loadError');
      if (box) {
        box.classList.remove('hidden');
        box.textContent = `ไม่สามารถโหลดข้อมูลหุ้นนอกสายตาได้ (./data/us_hidden_gems_plan.json): ${err.message}`;
      }
      console.error('Failed to load us_hidden_gems_plan.json:', err);
    }
  }

  function renderHgAll() {
    const d = S.hgData;
    const pr = d.portfolio_recommendation;
    const liq = pr.liquidity_capacity_analysis_usd;
    const mc = d.market_context;

    document.getElementById('hgDateBadge').textContent = `ข้อมูล ณ ${fmtThaiDate(d.metadata.data_as_of_date)}`;
    document.getElementById('hgLiquidityBanner').innerHTML = `
      <div><strong>🛡️ เพดานสภาพคล่องพอร์ต (Liquidity Capacity):</strong> รองรับขนาดพอร์ตได้สูงสุด <strong>~${fmtMUsd(liq.max_clean_portfolio_size_5d_usd_m, 1)} USD</strong> ใน 5 วันทำการ (หรือ <strong>~${fmtMUsd(liq.max_clean_portfolio_size_10d_usd_m, 1)} USD</strong> ใน 10 วันทำการ) · จุดคอขวดอยู่ที่ <strong>${esc(liq.binding_bottleneck_stock)}</strong></div>
      <div>${esc(liq.recommended_investor_size_note)} · Russell 2000: ${fmtNum(mc.russell2000_close, 2)} · VIX: ${mc.vix_close.toFixed(2)}</div>
    `;

    renderHgBudgetViews();
    renderHgPortfolioNote();
    renderHgKpis();
    renderHgCharts();
    document.getElementById('hgForensicList').innerHTML = (d.executive_summary.key_forensic_findings || [])
      .map((f) => `<li>${esc(f)}</li>`).join('');

    renderHgStockSelector();
    renderHgExplorer();
    renderHgMiniCharts();
    renderHgAuditSection();
    renderHgProjStockPills();
    renderHgProjectionChart();
    renderHgProjectionCards();

    document.getElementById('hgLimitationsList').innerHTML = (d.data_limitations || [])
      .map((l) => `<li>${esc(l)}</li>`).join('');
    document.getElementById('hgSourcesList').innerHTML = (d.sources || [])
      .map((src) => `<li><a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">${esc(src.name)} ↗</a></li>`).join('');
  }

  function renderHgBudgetViews() {
    if (!S.hgData) return;
    const pr = S.hgData.portfolio_recommendation;
    const cap5dUsd = pr.liquidity_capacity_analysis_usd.max_clean_portfolio_size_5d_usd_m * 1e6;
    const usagePct = (S.hgBudget / cap5dUsd) * 100;
    const r1 = pr.portfolio_expected_roi_fy2027e_1y;
    const divUsd = S.hgBudget * (pr.weighted_fy2027e_div_yield_base_pct / 100);

    document.getElementById('hgCalcSummary').innerHTML = `
      <div class="calc-stat">
        <span class="calc-stat-label">สัดส่วนเทียบเพดาน 5 วัน (${fmtMUsd(pr.liquidity_capacity_analysis_usd.max_clean_portfolio_size_5d_usd_m, 1)})</span>
        <strong class="calc-stat-val num ${usagePct > 80 ? 'text-rose' : 'text-emerald'}">${usagePct.toFixed(2)}% (สบายมาก)</strong>
      </div>
      <div class="calc-stat">
        <span class="calc-stat-label">มูลค่า Base ปี 2570 (${fmtPct(r1.base_pct, true)})</span>
        <strong class="calc-stat-val num text-blue">${fmtUsd(S.hgBudget * (1 + r1.base_pct / 100))}</strong>
      </div>
      <div class="calc-stat">
        <span class="calc-stat-label">มูลค่า Bull ปี 2570 (${fmtPct(r1.bull_pct, true)})</span>
        <strong class="calc-stat-val num text-emerald">${fmtUsd(S.hgBudget * (1 + r1.bull_pct / 100))}</strong>
      </div>
      <div class="calc-stat">
        <span class="calc-stat-label">ปันผลปกติปี 2570 (${pr.weighted_fy2027e_div_yield_base_pct.toFixed(2)}%)</span>
        <strong class="calc-stat-val num">${fmtUsd(divUsd)}</strong>
      </div>
    `;

    renderHgAuditSection();
    if (S.charts.hgAlloc) renderHgAllocChart();
  }

  function renderHgPortfolioNote() {
    const el = document.getElementById('hgPortfolioNote');
    if (!el || !S.hgData) return;
    const d = S.hgData;
    const asOf = d.metadata?.data_as_of_date || '2026-12-17';
    const pr = d.portfolio_recommendation;
    const liq = pr.liquidity_capacity_analysis_usd;
    const r1 = pr.portfolio_expected_roi_fy2027e_1y;
    const r2 = pr.portfolio_expected_roi_fy2028e_2y_cumulative;
    const allocStr = (pr.allocations || []).map((a) => `${a.symbol} ${a.weight_pct}%`).join(', ');
    const watchStr = (pr.watchlist_symbols || []).join(', ');
    const startThai = fmtThaiDate(asOf);
    const m3Thai = addMonthsThai(asOf, 3);
    const m6Thai = addMonthsThai(asOf, 6);

    el.innerHTML = `
      <div class="port-note-head">
        <div class="port-note-title-wrap">
          <span class="port-note-kicker">Recommended Portfolio Note · หุ้นนอกสายตาสหรัฐฯ (US Hidden Gems)</span>
          <h3 class="port-note-title">📌 หมายเหตุพอร์ตแนะนำ (US Hidden Gems นอก S&amp;P 100) &amp; รอบทบทวน 3 / 6 เดือน</h3>
        </div>
        <div class="port-note-milestones num">
          <span class="milestone-pill">เริ่มแผน: ${esc(startThai)}</span>
          <span class="milestone-pill milestone-pill-3m">เช็กผล 3 เดือน: ${esc(m3Thai)}</span>
          <span class="milestone-pill milestone-pill-6m">Rebalance 6 เดือน: ${esc(m6Thai)}</span>
        </div>
      </div>
      <div class="port-note-grid">
        <div class="port-note-col port-note-col-1">
          <div class="port-note-col-head">
            <span class="port-note-num">1</span>
            <h4 class="port-note-col-title">แนวทางจัดพอร์ตแนะนำ (Why &amp; How)</h4>
          </div>
          <p class="port-note-body">
            คัด <strong>6 หุ้นนอก S&amp;P 100 ผ่านการตรวจกับดัก 6 ด้าน</strong> (${esc(allocStr)} = 100% ของส่วนย่อย Hidden Gems) โดยแนะนำจัดสรรเป็น<strong>ส่วนเสริม 10%–20% ของพอร์ตรวม</strong> โดยถึง <strong>${pr.net_cash_portfolio_weight_pct.toFixed(0)}%</strong> เป็นบริษัทฐานะเงินสดสุทธิ (Net Cash) ลดความเสี่ยงดอกเบี้ย Fed สูง
          </p>
          <p class="port-note-body">
            จำกัดน้ำหนักรายตัวไม่เกิน ${pr.max_single_stock_weight_pct}% สภาพคล่องพอร์ตรองรับได้สูงถึง <strong>~${fmtMUsd(liq.max_clean_portfolio_size_5d_usd_m, 1)}</strong> ใน 5 วันทำการ (คอขวดที่ ${esc(liq.binding_bottleneck_stock)}) และคัดออกหุ้นกับดักมูลค่า (INMD, UFPI)
          </p>
        </div>

        <div class="port-note-col port-note-col-2">
          <div class="port-note-col-head">
            <span class="port-note-num">2</span>
            <h4 class="port-note-col-title">เช็กพอยต์ครบ 3 เดือน &amp; 6 เดือน (Return vs Plan)</h4>
          </div>
          <ul class="port-note-list">
            <li>ตรวจ <strong>Total Return จริง ($ USD)</strong> เทียบแผน FY2027E Base <strong class="num">${fmtPct(r1.base_pct, true)}</strong> (Bull <span class="num">${fmtPct(r1.bull_pct, true)}</span> / Bear <span class="num">${fmtPct(r1.bear_pct, true)}</span>) และเป้าหมายสะสม 2 ปี <strong class="num">${fmtPct(r2.base_pct, true)}</strong></li>
            <li>เทียบดัชนี <strong>S&amp;P 500 / Russell 2000</strong>, ตรวจงบ/กระแสเงินสด CFO, Red Flags รายตัว และ Max Drawdown</li>
          </ul>
          <div class="port-note-callout">
            <strong>รอบ 3 เดือน (${esc(m3Thai)}):</strong> ใช้ตรวจติดตามผลและคุณภาพงบเป็นหลัก <strong>ยังไม่ปรับพอร์ตใหญ่</strong> หากพื้นฐานไม่เปลี่ยนและไม่พบสัญญาณกับดักหรือหลุดจุดตัดความเสี่ยง
          </div>
        </div>

        <div class="port-note-col port-note-col-3">
          <div class="port-note-col-head">
            <span class="port-note-num">3</span>
            <h4 class="port-note-col-title">กติกาปรับพอร์ตทุก 6 เดือน (Semi-Annual Rebalancing)</h4>
          </div>
          <ul class="port-note-list">
            <li>เมื่อครบ 6 เดือน (<strong>${esc(m6Thai)}</strong>) และ<strong>ทุกๆ 6 เดือนถัดไป</strong> ทำการ <strong>Rebalance พอร์ต</strong> ดึงน้ำหนักรายตัวไม่ให้เกินเพดาน ${pr.max_single_stock_weight_pct}% และคุมสัดส่วนเงินสดตามแผน</li>
            <li>ขายทำกำไรตัวที่ Re-rate เกินมูลค่าเหมาะสมหรือพื้นฐาน/กระแสเงินสดเปลี่ยนไป</li>
            <li>พิจารณาสับเปลี่ยนหุ้นจาก <strong>Watchlist (${esc(watchStr)})</strong> เข้ามาแทนตัวที่ถูกลดน้ำหนักหรือถูกตัดออก</li>
          </ul>
        </div>
      </div>
    `;
  }

  function renderHgKpis() {
    const es = S.hgData.executive_summary;
    const pr = S.hgData.portfolio_recommendation;
    const r1 = pr.portfolio_expected_roi_fy2027e_1y;
    const r2 = pr.portfolio_expected_roi_fy2028e_2y_cumulative;
    const liq = pr.liquidity_capacity_analysis_usd;

    const kpis = [
      {
        label: 'ผลตรวจคัดกรอง 10 บริษัท',
        val: `${es.pass_count} ผ่าน · ${es.watchlist_count} จับตา · ${es.reject_count} คัดออก`,
        sub: `คัดออกกับดักมูลค่า: ${es.rejected_value_traps.join(', ')} · จับตา: ${es.watchlist.join(', ')}`,
        tone: 'blue',
        badge: 'ตรวจงบ 6 ด้าน'
      },
      {
        label: 'ROI ปี 2570 (1Y Base / Bull)',
        val: `${fmtPct(r1.base_pct, true)} / ${fmtPct(r1.bull_pct, true)}`,
        sub: `กรณีแย่ (Bear): ${fmtPct(r1.bear_pct, true)} · ปันผลเฉลี่ย ${pr.weighted_fy2027e_div_yield_base_pct.toFixed(2)}% (เน้นซื้อหุ้นคืน)`,
        tone: 'emerald',
        badge: 'กรอบ 1 ปี'
      },
      {
        label: 'ROI สะสม 2 ปีถึง 2571 (Base / Bull)',
        val: `${fmtPct(r2.base_pct, true)} / ${fmtPct(r2.bull_pct, true)}`,
        sub: `กรณีแย่ (Bear) 2 ปี: ${fmtPct(r2.bear_pct, true)}`,
        tone: 'emerald',
        badge: 'กรอบ 2 ปีสะสม'
      },
      {
        label: 'หุ้นสถานะเงินสดสุทธิ (Net Cash)',
        val: `${pr.net_cash_portfolio_weight_pct.toFixed(0)}% ของพอร์ต`,
        sub: 'งบดุลแข็งแกร่งมาก ทนทานดอกเบี้ย Fed 4.00%–4.25% และมีกำลังซื้อหุ้นคืนสูง',
        tone: 'blue',
        badge: 'งบดุลแกร่ง'
      },
      {
        label: 'เพดานสภาพคล่อง 5 วันทำการ',
        val: `~${fmtMUsd(liq.max_clean_portfolio_size_5d_usd_m, 1)}`,
        sub: `10 วันทำการรองรับ ~${fmtMUsd(liq.max_clean_portfolio_size_10d_usd_m, 1)} · คอขวดที่ ${liq.binding_bottleneck_stock}`,
        tone: 'amber',
        badge: 'สภาพคล่องสูง'
      },
      {
        label: 'สัดส่วนแนะนำในพอร์ตรวม',
        val: esc(pr.recommended_total_portfolio_sleeve_pct),
        sub: `จำกัดน้ำหนักรายตัวไม่เกิน ${pr.max_single_stock_weight_pct}% เพื่อคุมความผันผวนหุ้นขนาดกลาง–เล็ก`,
        tone: 'amber',
        badge: 'Satellite Sleeve'
      }
    ];

    document.getElementById('hgKpiGrid').innerHTML = kpis.map((k) => `
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">${esc(k.label)}</span>
          <span class="kpi-chip chip-${k.tone}">${esc(k.badge)}</span>
        </div>
        <div class="kpi-value num tone-${k.tone}" style="font-size:1.35rem">${esc(k.val)}</div>
        <p class="kpi-sub">${esc(k.sub)}</p>
      </div>
    `).join('');
  }

  function renderHgCharts() {
    renderHgAllocChart();
    renderHgAuditChart();
  }

  function renderHgAllocChart() {
    destroyCh('hgAlloc');
    const allocs = S.hgData.portfolio_recommendation.allocations;
    const c = colors();
    const ctx = document.getElementById('hgAllocationChart').getContext('2d');

    S.charts.hgAlloc = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: allocs.map((a) => `${a.symbol} (${a.weight_pct}%)`),
        datasets: [{ data: allocs.map((a) => a.weight_pct), backgroundColor: HG_PALETTE, borderColor: c.surface, borderWidth: 2 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '60%',
        plugins: {
          legend: { position: 'right', labels: { color: c.text, boxWidth: 12, font: { family: "'Noto Sans Thai', sans-serif", size: 12 } } },
          tooltip: {
            backgroundColor: c.tooltipBg,
            callbacks: {
              label: (item) => ` ${item.label}: ${fmtUsd(S.hgBudget * (Number(item.raw) / 100))}`
            }
          }
        }
      }
    });
  }

  function renderHgAuditChart() {
    destroyCh('hgAudit');
    const stocks = S.hgData.stocks;
    const c = colors();
    const ctx = document.getElementById('hgAuditChart').getContext('2d');

    S.charts.hgAudit = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: stocks.map((s) => `${s.symbol}${s.verdict === 'REJECT' ? ' ✗' : s.verdict === 'WATCHLIST' ? ' (W)' : ''}`),
        datasets: [
          {
            label: 'ROIC Operating (%)',
            data: stocks.map((s) => s.snapshot_metrics.roic_operating_pct),
            backgroundColor: stocks.map((s) => (s.verdict === 'REJECT' ? 'rgba(225, 29, 72, 0.72)' : 'rgba(13, 148, 136, 0.85)')),
            borderRadius: 5
          },
          {
            label: 'Blume WACC (%)',
            data: stocks.map((s) => s.snapshot_metrics.wacc_blume_pct),
            backgroundColor: 'rgba(100, 116, 139, 0.72)',
            borderRadius: 5
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: c.text, font: { family: "'Noto Sans Thai', sans-serif", size: 11 } } },
          tooltip: {
            backgroundColor: c.tooltipBg,
            callbacks: {
              afterLabel: (item) => `Audit Score: ${stocks[item.dataIndex].audit_score_10}/10 (${stocks[item.dataIndex].verdict})`
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: c.text, font: { size: 11, weight: '700' } } },
          y: { grid: { color: c.grid }, ticks: { color: c.muted, callback: (v) => `${v}%` } }
        }
      }
    });
  }

  function renderHgStockSelector() {
    const wrap = document.getElementById('hgStockSelector');
    const pass = S.hgData.stocks.filter((s) => s.verdict === 'PASS');
    const watch = S.hgData.stocks.filter((s) => s.verdict === 'WATCHLIST');
    const rej = S.hgData.stocks.filter((s) => s.verdict === 'REJECT');

    wrap.innerHTML = `
      <div class="selector-group">
        <span class="selector-group-title">ผ่านเกณฑ์ 6 ตัว:</span>
        ${pass.map((s) => `<button type="button" class="stock-pill pill-role-core ${S.hgSymbol === s.symbol ? 'active' : ''}" data-hg-sym="${s.symbol}">${s.symbol} (${s.recommended_weight_pct}%)</button>`).join('')}
      </div>
      <div class="selector-group">
        <span class="selector-group-title">จับตา:</span>
        ${watch.map((s) => `<button type="button" class="stock-pill pill-role-watch ${S.hgSymbol === s.symbol ? 'active' : ''}" data-hg-sym="${s.symbol}">${s.symbol}</button>`).join('')}
      </div>
      <div class="selector-group">
        <span class="selector-group-title">คัดออก (กับดัก):</span>
        ${rej.map((s) => `<button type="button" class="stock-pill pill-role-excl ${S.hgSymbol === s.symbol ? 'active' : ''}" data-hg-sym="${s.symbol}">${s.symbol} ✗</button>`).join('')}
      </div>
    `;

    wrap.querySelectorAll('[data-hg-sym]').forEach((btn) => {
      btn.addEventListener('click', () => {
        S.hgSymbol = btn.dataset.hgSym;
        renderHgStockSelector();
        renderHgExplorer();
      });
    });
  }

  function renderHgExplorer() {
    destroyCh('hgExplorer');
    const st = S.hgData.stocks.find((s) => s.symbol === S.hgSymbol) || S.hgData.stocks[0];
    const series = sliceTf(st.daily_close_6m, S.hgTf);
    const closes = series.map((p) => p.close);
    const chg = closes.length >= 2 ? ((closes[closes.length - 1] - closes[0]) / closes[0]) * 100 : 0;
    const baseFv = st.financial_projection?.scenarios?.base?.fy2027e_next_year?.fair_value_usd ?? null;
    const tech = st.technicals;
    const sm = st.snapshot_metrics;
    const c = colors();

    document.getElementById('hgExplorerSummary').innerHTML = `
      <div class="exp-stat">
        <span class="exp-stat-label">${st.symbol} · ${esc(st.verdict)} (${st.audit_score_10}/10)</span>
        <strong class="exp-stat-val num">${fmtPrice(st.latest_price)}</strong>
      </div>
      <div class="exp-stat">
        <span class="exp-stat-label">เปลี่ยนแปลง (${S.hgTf})</span>
        <strong class="exp-stat-val num ${chg >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(chg, true)}</strong>
      </div>
      <div class="exp-stat">
        <span class="exp-stat-label">สภาพคล่อง ADT 20D · นักวิเคราะห์</span>
        <strong class="exp-stat-val num">${fmtMUsd(sm.adt_20d_usd_m, 2)}/วัน · ${sm.analyst_count} ราย</strong>
      </div>
      <div class="exp-stat">
        <span class="exp-stat-label">Base FV ปี 2570 · RSI(14)</span>
        <strong class="exp-stat-val num">${baseFv ? fmtPrice(baseFv) : 'คัดออก (ไม่มี FV)'} · RSI ${tech.rsi14.toFixed(1)}</strong>
      </div>
      <div class="exp-stat-action">
        <button type="button" class="btn-outline-sm" id="hgExpDrawerBtn">เปิดผลตรวจ 6 ด้าน ↗</button>
      </div>
    `;
    document.getElementById('hgExpDrawerBtn')?.addEventListener('click', () => openHgDrawer(st.symbol));

    const ctx = document.getElementById('hgExplorerChart').getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 340);
    grad.addColorStop(0, 'rgba(79, 70, 229, 0.22)');
    grad.addColorStop(1, 'rgba(79, 70, 229, 0.01)');

    const datasets = [{
      label: `ราคาปิด ${st.symbol} ($ USD)`,
      data: closes,
      borderColor: st.verdict === 'REJECT' ? '#e11d48' : '#4f46e5',
      backgroundColor: grad,
      borderWidth: 2.5,
      fill: true,
      tension: 0.18,
      pointRadius: 0,
      pointHoverRadius: 5
    }];

    const legendChips = [];
    const addLine = (label, value, color, dash = [6, 4]) => {
      if (value == null || Number.isNaN(Number(value))) return;
      datasets.push({
        label: `${label} (${fmtPrice(value)})`,
        data: series.map(() => Number(value)),
        borderColor: color,
        borderWidth: 1.5,
        borderDash: dash,
        fill: false,
        pointRadius: 0
      });
      legendChips.push(`<span class="ref-chip" style="border-color:${color};color:${color}">${esc(label)}: ${fmtPrice(value)}</span>`);
    };

    if (S.hgShowFv && baseFv) addLine('Base FV 2570', baseFv, '#059669');
    if (S.hgShowEma && tech) {
      addLine('EMA20', tech.ema20, '#06b6d4', [2, 2]);
      addLine('EMA50', tech.ema50, '#f97316', [4, 3]);
      addLine('EMA200', tech.ema200, '#64748b', [6, 4]);
    }
    document.getElementById('hgRefLegend').innerHTML = legendChips.join('');

    S.charts.hgExplorer = new Chart(ctx, {
      type: 'line',
      data: { labels: series.map((p) => fmtShortDate(p.date)), datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: c.tooltipBg,
            callbacks: {
              title: (items) => fmtThaiDate(series[items[0].dataIndex]?.date),
              label: (item) => `${item.dataset.label}: ${fmtPrice(item.raw)}`
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: c.muted, maxTicksLimit: 9 } },
          y: { grid: { color: c.grid }, ticks: { color: c.muted, callback: (v) => `$${Number(v).toFixed(0)}` } }
        }
      }
    });
  }

  function renderHgMiniCharts() {
    destroyMap('hgMinis');
    const pass = S.hgData.stocks.filter((s) => s.verdict === 'PASS');
    const grid = document.getElementById('hgMiniChartsGrid');

    grid.innerHTML = pass.map((s) => {
      const sl = s.daily_close_6m || [];
      const ret = sl.length >= 2 ? ((sl[sl.length - 1].close - sl[0].close) / sl[0].close) * 100 : 0;
      const baseFv = s.financial_projection?.scenarios?.base?.fy2027e_next_year?.fair_value_usd;
      return `
        <article class="mini-chart-card" data-hg-mini="${s.symbol}" tabindex="0" role="button">
          <div class="mini-card-top">
            <div><strong class="mini-sym">${s.symbol}</strong> <span class="mini-weight num">${s.recommended_weight_pct}%</span></div>
            <div class="mini-price-col">
              <strong class="num">${fmtPrice(s.latest_price)}</strong>
              <span class="num ${ret >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(ret, true)}</span>
            </div>
          </div>
          <div class="mini-canvas-wrap"><canvas id="hgMini_${s.symbol}"></canvas></div>
          <div class="mini-card-foot num">
            <span>Audit ${s.audit_score_10}/10</span>
            <span class="text-emerald">FV27 ${fmtPrice(baseFv)}</span>
          </div>
        </article>
      `;
    }).join('');

    pass.forEach((s, idx) => {
      const canvas = document.getElementById(`hgMini_${s.symbol}`);
      if (!canvas) return;
      const sl = s.daily_close_6m || [];
      S.charts.hgMinis[s.symbol] = new Chart(canvas.getContext('2d'), {
        type: 'line',
        data: {
          labels: sl.map((p) => p.date),
          datasets: [{ data: sl.map((p) => p.close), borderColor: HG_PALETTE[idx], borderWidth: 2, tension: 0.2, pointRadius: 0 }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          plugins: { legend: { display: false }, tooltip: { enabled: false } },
          scales: { x: { display: false }, y: { display: false } }
        }
      });
    });

    grid.querySelectorAll('[data-hg-mini]').forEach((card) => {
      card.addEventListener('click', () => {
        S.hgSymbol = card.dataset.hgMini;
        renderHgStockSelector();
        renderHgExplorer();
        document.getElementById('hgPriceExplorerCard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  function renderHgAuditSection() {
    const pass = S.hgData.stocks.filter((s) => s.verdict === 'PASS');
    const watch = S.hgData.stocks.filter((s) => s.verdict === 'WATCHLIST');
    const rej = S.hgData.stocks.filter((s) => s.verdict === 'REJECT');

    // Red Alert Box for Rejected Value Traps (INMD & UFPI)
    document.getElementById('hgRejectAlertBox').innerHTML = `
      <div class="reject-alert-header">
        <h3 class="reject-alert-title">🚨 กล่องแจ้งเตือนคัดออก — หุ้นกับดักมูลค่า (Rejected Value Traps: ${rej.map((r) => r.symbol).join(' & ')})</h3>
        <span class="pillar-status pillar-fail">ห้ามเข้าลงทุน · ไม่จัดทำ Projection</span>
      </div>
      <div class="reject-cards-grid">
        ${rej.map((r) => `
          <div class="reject-card">
            <div class="compare-card-head">
              <div>
                <div class="sym-head">
                  <strong class="sym-code">${r.symbol}</strong>
                  <span class="pillar-status pillar-fail">REJECT · ${r.audit_score_10}/10</span>
                </div>
                <div class="sym-name">${esc(r.name_th)} · ${esc(r.sector_th)}</div>
              </div>
              <strong class="num price-lg">${fmtPrice(r.latest_price)}</strong>
            </div>
            <div class="compare-metrics num">
              <span>Fwd P/E <strong>${fmtRatio(r.snapshot_metrics.pe_forward)}</strong></span>
              <span>Total ROIC <strong>${fmtPct(r.snapshot_metrics.roic_total_capital_pct)}</strong></span>
              <span>WACC <strong>${fmtPct(r.snapshot_metrics.wacc_raw_pct)}</strong></span>
              <span>ADT 20D <strong>${fmtMUsd(r.snapshot_metrics.adt_20d_usd_m, 2)}</strong></span>
            </div>
            <ul class="drawer-list">${(r.key_red_flags || []).map((flag) => `<li>${esc(flag)}</li>`).join('')}</ul>
            <button type="button" class="btn-outline-sm" data-hg-drawer="${r.symbol}">ดูผลตรวจจับกับดัก 6 ด้านฉบับเต็ม ↗</button>
          </div>
        `).join('')}
      </div>
    `;

    const buildCard = (s) => {
      const sm = s.snapshot_metrics;
      const allocUsd = S.hgBudget * ((s.recommended_weight_pct || 0) / 100);
      const y1 = s.financial_projection?.scenarios?.base?.fy2027e_next_year;
      const y2 = s.financial_projection?.scenarios?.base?.fy2028e_year2;
      return `
        <article class="stock-card">
          <div class="stock-card-head">
            <div>
              <div class="sym-head">
                <strong class="sym-code">${s.symbol}</strong>
                ${s.recommended_weight_pct > 0 ? `<span class="pill-weight num">${s.recommended_weight_pct}% · ${fmtUsd(allocUsd)}</span>` : '<span class="role-chip role-watchlist">Watchlist</span>'}
                <span class="pillar-status ${s.verdict === 'PASS' ? 'pillar-pass' : 'pillar-watch'}">${s.audit_score_10}/10</span>
              </div>
              <div class="sym-name">${esc(s.name_th)} · ${esc(s.exchange)}</div>
            </div>
            <div class="text-right">
              <strong class="num price-lg">${fmtPrice(s.latest_price)}</strong>
              <div class="sub-num num">MCap ${fmtBnUsd(sm.market_cap_b_usd, 2)}</div>
            </div>
          </div>
          <div class="stock-card-metrics">
            <div><span>Fwd P/E</span><strong class="num">${fmtRatio(sm.pe_forward)}</strong></div>
            <div><span>ROIC Op</span><strong class="num text-emerald">${fmtPct(sm.roic_operating_pct)}</strong></div>
            <div><span>ROI 2570 Base</span><strong class="num text-blue">${y1 ? fmtPct(y1.expected_total_roi_1y_pct, true) : '—'}</strong></div>
            <div><span>ROI 2Y Base</span><strong class="num text-emerald">${y2 ? fmtPct(y2.expected_total_roi_2y_cum_pct, true) : '—'}</strong></div>
          </div>
          <div class="card-levels-strip num">
            <span>ADT 20D: <strong>${fmtMUsd(sm.adt_20d_usd_m, 1)}</strong></span>
            <span>Net Cash: <strong>${fmtPct(sm.net_cash_to_mcap_pct, true)}</strong></span>
            <span>นักวิเคราะห์: <strong>${sm.analyst_count} ราย</strong></span>
          </div>
          <p class="card-rationale">${esc(s.entry_strategy || s.hidden_gem_theme_th)}</p>
          <button type="button" class="btn-card-action" data-hg-drawer="${s.symbol}">ดูผลตรวจ 6 ด้าน &amp; กราฟ ↗</button>
        </article>
      `;
    };

    document.getElementById('hgPassedCardsGrid').innerHTML = pass.map(buildCard).join('');
    document.getElementById('hgWatchlistGrid').innerHTML = watch.map(buildCard).join('');

    renderHgIndicatorsTable();

    document.querySelectorAll('#hg-audit [data-hg-drawer]').forEach((btn) => {
      btn.addEventListener('click', () => openHgDrawer(btn.dataset.hgDrawer));
    });
  }

  function renderHgIndicatorsTable() {
    const head = document.getElementById('hgIndicatorsHead');
    const body = document.getElementById('hgIndicatorsBody');
    const stocks = S.hgData.stocks;

    if (S.hgTab === 'audit') {
      head.innerHTML = `
        <tr>
          <th>หุ้น / สถานะ</th>
          <th class="num-col">Audit (/10)</th>
          <th class="num-col">น้ำหนัก</th>
          <th class="num-col">ราคาปิด</th>
          <th class="num-col">ADT 20D ($M)</th>
          <th class="num-col">เพดาน 5 วัน</th>
          <th class="num-col">นักวิเคราะห์</th>
          <th class="num-col">ROIC Op</th>
          <th class="num-col">Blume WACC</th>
          <th class="num-col">Spread</th>
        </tr>
      `;
      body.innerHTML = stocks.map((s) => {
        const sm = s.snapshot_metrics;
        const spread = sm.roic_minus_wacc_raw_pct;
        return `
          <tr class="clickable-row" data-hg-drawer="${s.symbol}">
            <td>
              <div class="sym-head">
                <strong class="sym-code">${s.symbol}</strong>
                ${pillarBadge(s.verdict)}
              </div>
              <div class="sym-name">${esc(s.name_th)}</div>
            </td>
            <td class="num-col num"><strong>${s.audit_score_10}/10</strong></td>
            <td class="num-col num">${s.recommended_weight_pct > 0 ? `${s.recommended_weight_pct}%` : '—'}</td>
            <td class="num-col num"><strong>${fmtPrice(s.latest_price)}</strong></td>
            <td class="num-col num">${fmtMUsd(sm.adt_20d_usd_m, 2)}</td>
            <td class="num-col num">${fmtMUsd(sm.clean_5d_position_capacity_usd_m, 2)}</td>
            <td class="num-col num">${sm.analyst_count} ราย</td>
            <td class="num-col num">${fmtPct(sm.roic_operating_pct)}</td>
            <td class="num-col num">${fmtPct(sm.wacc_blume_pct)}</td>
            <td class="num-col num ${spread >= 0 ? 'text-emerald' : 'text-rose'}"><strong>${fmtPct(spread, true)}</strong></td>
          </tr>
        `;
      }).join('');
    } else if (S.hgTab === 'fundamental') {
      head.innerHTML = `
        <tr>
          <th>หุ้น</th>
          <th class="num-col">Fwd P/E</th>
          <th class="num-col">EV/EBITDA</th>
          <th class="num-col">FCF Yield</th>
          <th class="num-col">ROE</th>
          <th class="num-col">GPM</th>
          <th class="num-col">NPM</th>
          <th class="num-col">D/E</th>
          <th class="num-col">CFO / NI</th>
          <th class="num-col">Net Cash/MCap</th>
        </tr>
      `;
      body.innerHTML = stocks.map((s) => {
        const sm = s.snapshot_metrics;
        return `
          <tr class="clickable-row" data-hg-drawer="${s.symbol}">
            <td><div class="sym-head"><strong class="sym-code">${s.symbol}</strong>${pillarBadge(s.verdict)}</div><div class="sym-name">${esc(s.name_th)}</div></td>
            <td class="num-col num">${fmtRatio(sm.pe_forward)}</td>
            <td class="num-col num">${fmtRatio(sm.ev_to_ebitda)}</td>
            <td class="num-col num text-emerald">${fmtPct(sm.fcf_yield_pct)}</td>
            <td class="num-col num">${fmtPct(sm.roe_pct)}</td>
            <td class="num-col num">${fmtPct(sm.gpm_pct)}</td>
            <td class="num-col num">${fmtPct(sm.npm_pct)}</td>
            <td class="num-col num">${fmtRatio(sm.de_ratio)}</td>
            <td class="num-col num">${fmtRatio(sm.cfo_to_ni_ttm)}</td>
            <td class="num-col num ${sm.net_cash_to_mcap_pct >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(sm.net_cash_to_mcap_pct, true)}</td>
          </tr>
        `;
      }).join('');
    } else {
      head.innerHTML = `
        <tr>
          <th>หุ้น</th>
          <th class="num-col">ราคาปิด</th>
          <th class="num-col">EMA 20 / 50 / 200</th>
          <th class="num-col">RSI(14)</th>
          <th class="num-col">MACD / Signal</th>
          <th class="num-col">Bollinger Lower–Upper</th>
          <th class="num-col">ATR(14)</th>
          <th class="num-col">ความผันผวน 6M</th>
          <th class="num-col">Max DD 6M</th>
        </tr>
      `;
      body.innerHTML = stocks.map((s) => {
        const t = s.technicals;
        return `
          <tr class="clickable-row" data-hg-drawer="${s.symbol}">
            <td><div class="sym-head"><strong class="sym-code">${s.symbol}</strong>${pillarBadge(s.verdict)}</div></td>
            <td class="num-col num"><strong>${fmtPrice(s.latest_price)}</strong></td>
            <td class="num-col num">${fmtPrice(t.ema20)} / ${fmtPrice(t.ema50)} / ${fmtPrice(t.ema200)}</td>
            <td class="num-col num">${t.rsi14.toFixed(1)}</td>
            <td class="num-col num">${fmtNum(t.macd.macd_line, 2)} / ${fmtNum(t.macd.signal_line, 2)}</td>
            <td class="num-col num">${fmtPrice(t.bollinger_bands.lower)} – ${fmtPrice(t.bollinger_bands.upper)}</td>
            <td class="num-col num">${fmtPrice(t.atr14)} (${fmtPct(t.atr14_pct)})</td>
            <td class="num-col num">${fmtPct(t.risk_metrics.annualized_volatility_6m_pct)}</td>
            <td class="num-col num text-rose">${fmtPct(t.risk_metrics.max_drawdown_6m_pct)}</td>
          </tr>
        `;
      }).join('');
    }

    body.querySelectorAll('[data-hg-drawer]').forEach((tr) => {
      tr.addEventListener('click', () => openHgDrawer(tr.dataset.hgDrawer));
    });
  }

  function hgProjectedStocks() {
    return S.hgData.stocks.filter((s) => Boolean(s.financial_projection));
  }

  function renderHgProjectionChart() {
    destroyCh('hgProj');
    const list = hgProjectedStocks();
    const c = colors();
    const is2y = S.hgProjMetric === '2y';
    const getVal = (s, k) => is2y
      ? s.financial_projection.scenarios[k].fy2028e_year2.expected_total_roi_2y_cum_pct
      : s.financial_projection.scenarios[k].fy2027e_next_year.expected_total_roi_1y_pct;

    const ctx = document.getElementById('hgProjectionChart').getContext('2d');
    S.charts.hgProj = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: list.map((s) => `${s.symbol}${s.verdict === 'WATCHLIST' ? ' (W)' : ''}`),
        datasets: [
          { label: 'ดี (Bull)', data: list.map((s) => getVal(s, 'bull')), backgroundColor: 'rgba(5, 150, 105, 0.86)', borderRadius: 5 },
          { label: 'ปานกลาง (Base)', data: list.map((s) => getVal(s, 'base')), backgroundColor: 'rgba(37, 99, 235, 0.86)', borderRadius: 5 },
          { label: 'แย่ (Bear)', data: list.map((s) => getVal(s, 'bear')), backgroundColor: 'rgba(225, 29, 72, 0.82)', borderRadius: 5 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: c.text, font: { family: "'Noto Sans Thai', sans-serif", size: 12 } } },
          tooltip: {
            backgroundColor: c.tooltipBg,
            callbacks: { label: (item) => `${item.dataset.label}: ${fmtPct(item.raw, true)}` }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: c.text, font: { weight: '700' } } },
          y: { grid: { color: c.grid }, ticks: { color: c.muted, callback: (v) => `${v}%` } }
        }
      }
    });
  }

  function renderHgProjStockPills() {
    const wrap = document.getElementById('hgProjStockPills');
    const list = hgProjectedStocks();
    let html = `<button type="button" class="stock-pill ${S.hgProjStock === 'ALL' ? 'active' : ''}" data-hg-psym="ALL">แสดงครบทั้ง 8 หุ้น</button>`;
    list.forEach((s) => {
      html += `<button type="button" class="stock-pill ${s.verdict === 'PASS' ? 'pill-role-core' : 'pill-role-watch'} ${S.hgProjStock === s.symbol ? 'active' : ''}" data-hg-psym="${s.symbol}">${s.symbol}</button>`;
    });
    wrap.innerHTML = html;
    wrap.querySelectorAll('[data-hg-psym]').forEach((btn) => {
      btn.addEventListener('click', () => {
        S.hgProjStock = btn.dataset.hgPsym;
        renderHgProjStockPills();
        renderHgProjectionCards();
      });
    });
  }

  function renderHgProjectionCards() {
    const stack = document.getElementById('hgProjectionCards');
    const list = hgProjectedStocks().filter((s) => S.hgProjStock === 'ALL' || s.symbol === S.hgProjStock);
    const scKeys = S.hgProjSc === 'all' ? ['bull', 'base', 'bear'] : [S.hgProjSc];

    stack.innerHTML = list.map((s) => {
      const fp = s.financial_projection;
      const rows = scKeys.map((k) => {
        const sc = fp.scenarios[k];
        const y1 = sc.fy2027e_next_year;
        const y2 = sc.fy2028e_year2;
        return `
          <tr class="proj-row-${k}">
            <td><strong>${esc(sc.label_th)}</strong></td>
            <td class="num">${fmtMUsd(y1.revenue_usd_m, 0)}</td>
            <td class="num">${fmtMUsd(y1.net_income_usd_m, 1)}</td>
            <td class="num">${fmtPrice(y1.eps_usd)}</td>
            <td class="num">${fmtPrice(y1.dps_usd)}</td>
            <td class="num">${fmtRatio(y1.target_pe_x)}</td>
            <td class="num"><strong>${fmtPrice(y1.fair_value_usd)}</strong></td>
            <td class="num ${y1.expected_total_roi_1y_pct >= 0 ? 'text-emerald' : 'text-rose'}"><strong>${fmtPct(y1.expected_total_roi_1y_pct, true)}</strong></td>
            <td class="num">${fmtPrice(y2.fair_value_usd)}</td>
            <td class="num ${y2.expected_total_roi_2y_cum_pct >= 0 ? 'text-emerald' : 'text-rose'}"><strong>${fmtPct(y2.expected_total_roi_2y_cum_pct, true)}</strong></td>
          </tr>
        `;
      }).join('');

      const drivers = scKeys.map((k) => `
        <div class="driver-card driver-card-${k}">
          <div class="driver-card-title">${esc(fp.scenarios[k].label_th)}</div>
          <p class="driver-line">${esc(fp.scenarios[k].assumptions_th)}</p>
        </div>
      `).join('');

      return `
        <article class="proj-stock-card">
          <div class="proj-stock-head">
            <div>
              <div class="sym-head">
                <strong class="sym-code">${s.symbol}</strong>
                ${pillarBadge(s.verdict)}
                <span class="sub-num">Audit ${s.audit_score_10}/10</span>
              </div>
              <div class="sym-name">${esc(s.name_th)} · ราคาล่าสุด <span class="num">${fmtPrice(s.latest_price)}</span> · ${esc(fp.accounting_basis)}</div>
            </div>
            <button type="button" class="btn-outline-sm" data-hg-drawer="${s.symbol}">เปิดผลตรวจ 6 ด้าน ↗</button>
          </div>
          <div class="table-wrap">
            <table class="proj-table">
              <thead>
                <tr>
                  <th>สถานการณ์</th>
                  <th>รายได้ 2570</th>
                  <th>กำไรสุทธิ 2570</th>
                  <th>EPS 2570</th>
                  <th>DPS 2570</th>
                  <th>Target P/E</th>
                  <th>FV ปี 2570</th>
                  <th>ROI 1Y (2570)</th>
                  <th>FV ปี 2571</th>
                  <th>ROI สะสม 2Y</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
          <div class="proj-drivers-grid ${scKeys.length === 1 ? 'single-col' : ''}">${drivers}</div>
        </article>
      `;
    }).join('');

    stack.querySelectorAll('[data-hg-drawer]').forEach((btn) => {
      btn.addEventListener('click', () => openHgDrawer(btn.dataset.hgDrawer));
    });
  }

  function openHgDrawer(symbol) {
    const s = S.hgData.stocks.find((x) => x.symbol === symbol);
    if (!s || !U()) return;
    const sm = s.snapshot_metrics;
    const fp = s.financial_projection;

    const pillarsHtml = Object.entries(s.six_pillar_audit || {}).map(([k, v]) => `
      <div class="audit-pillar-card">
        <div class="audit-pillar-top">
          <strong>${esc(PILLAR_LABELS[k] || k)}</strong>
          ${pillarBadge(v.status)}
        </div>
        <p class="driver-line">${esc(v.summary)}</p>
      </div>
    `).join('');

    const projHtml = fp ? `
      <div class="drawer-section">
        <h3>ประมาณการปี 2570–2571 (3 สถานการณ์)</h3>
        <div class="table-wrap">
          <table class="drawer-proj-table">
            <thead><tr><th>สถานการณ์</th><th>EPS 2570</th><th>FV 2570</th><th>ROI 1Y</th><th>FV 2571</th><th>ROI 2Y สะสม</th></tr></thead>
            <tbody>
              ${['bull', 'base', 'bear'].map((k) => {
                const sc = fp.scenarios[k];
                return `
                  <tr>
                    <td><strong>${k === 'bull' ? 'ดี (Bull)' : k === 'base' ? 'กลาง (Base)' : 'แย่ (Bear)'}</strong></td>
                    <td class="num">${fmtPrice(sc.fy2027e_next_year.eps_usd)}</td>
                    <td class="num">${fmtPrice(sc.fy2027e_next_year.fair_value_usd)}</td>
                    <td class="num ${sc.fy2027e_next_year.expected_total_roi_1y_pct >= 0 ? 'text-emerald' : 'text-rose'}"><strong>${fmtPct(sc.fy2027e_next_year.expected_total_roi_1y_pct, true)}</strong></td>
                    <td class="num">${fmtPrice(sc.fy2028e_year2.fair_value_usd)}</td>
                    <td class="num ${sc.fy2028e_year2.expected_total_roi_2y_cum_pct >= 0 ? 'text-emerald' : 'text-rose'}"><strong>${fmtPct(sc.fy2028e_year2.expected_total_roi_2y_cum_pct, true)}</strong></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : `
      <div class="drawer-section">
        <h3>ประมาณการทางการเงิน</h3>
        <p class="drawer-note text-rose"><strong>ถูกคัดออก (REJECT — หุ้นกับดักมูลค่า):</strong> ไม่จัดทำ Financial Projection เพื่อป้องกันการชักนำลงทุนในหุ้นที่ตรวจพบสัญญาณเตือนเชิงโครงสร้าง</p>
      </div>
    `;

    const bodyHtml = `
      <div class="drawer-section">
        <h3>กราฟราคา 6 เดือน (126 วันทำการ)</h3>
        <div class="chart-box chart-box-sm"><canvas id="customDrawerChart"></canvas></div>
      </div>
      <div class="drawer-section">
        <h3>ตัวชี้วัดหลัก สภาพคล่อง และ WACC/ROIC</h3>
        <div class="drawer-kv-grid num">
          <div><span>Audit Score</span><strong>${s.audit_score_10} / 10 (${esc(s.verdict)})</strong></div>
          <div><span>Market Cap</span><strong>${fmtBnUsd(sm.market_cap_b_usd, 2)}</strong></div>
          <div><span>ADT 20 วัน</span><strong>${fmtMUsd(sm.adt_20d_usd_m, 2)}/วัน</strong></div>
          <div><span>ROIC Op / WACC</span><strong>${fmtPct(sm.roic_operating_pct)} / ${fmtPct(sm.wacc_blume_pct)}</strong></div>
          <div><span>FCF Yield / Net Cash</span><strong>${fmtPct(sm.fcf_yield_pct)} / ${fmtPct(sm.net_cash_to_mcap_pct, true)}</strong></div>
          <div><span>นักวิเคราะห์ / Consensus</span><strong>${sm.analyst_count} ราย · ${fmtPrice(sm.consensus_target_price_usd)}</strong></div>
        </div>
        ${s.entry_strategy ? `<p class="drawer-note"><strong>แผนเข้าลงทุน:</strong> ${esc(s.entry_strategy)}</p>` : ''}
      </div>
      ${(s.key_red_flags || []).length ? `<div class="drawer-section"><h3 class="text-rose">จุดเฝ้าระวัง / สัญญาณอันตราย (Red Flags)</h3><ul class="drawer-list">${s.key_red_flags.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}
      <div class="drawer-section">
        <h3>ผลตรวจสอบกับดักมูลค่าเชิงลึก 6 ด้าน (6-Pillar Forensic Audit)</h3>
        <div class="audit-pillars-grid">${pillarsHtml}</div>
      </div>
      ${projHtml}
    `;

    U().openCustomDrawer({
      badgesHtml: `${pillarBadge(s.verdict)} <span class="pill-weight num">Audit ${s.audit_score_10}/10</span>`,
      title: `${s.symbol} — ${s.name_th}`,
      subtitle: `${s.name_en} (${s.exchange}) · ${s.sector_th} · ราคาล่าสุด ${fmtPrice(s.latest_price)}`,
      bodyHtml
    });

    destroyCh('customDrawer');
    const canvas = document.getElementById('customDrawerChart');
    if (canvas) {
      const c = colors();
      const sl = s.daily_close_6m || [];
      const baseFv = fp?.scenarios?.base?.fy2027e_next_year?.fair_value_usd;
      const ds = [{
        label: `ราคาปิด ${s.symbol}`,
        data: sl.map((p) => p.close),
        borderColor: s.verdict === 'REJECT' ? '#e11d48' : '#4f46e5',
        borderWidth: 2,
        tension: 0.18,
        pointRadius: 0
      }];
      if (baseFv) {
        ds.push({ label: 'Base FV 2570', data: sl.map(() => baseFv), borderColor: '#059669', borderWidth: 1.4, borderDash: [5, 4], pointRadius: 0 });
      }
      S.charts.customDrawer = new Chart(canvas.getContext('2d'), {
        type: 'line',
        data: { labels: sl.map((p) => fmtShortDate(p.date)), datasets: ds },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { labels: { color: c.text, boxWidth: 10, font: { size: 10 } } } },
          scales: {
            x: { grid: { display: false }, ticks: { color: c.muted, maxTicksLimit: 6, font: { size: 10 } } },
            y: { grid: { color: c.grid }, ticks: { color: c.muted, callback: (v) => `$${Number(v).toFixed(0)}`, font: { size: 10 } } }
          }
        }
      });
    }
  }

  // ---------- Event Binding ----------
  function bindEvents() {
    // Strategy switcher tabs
    document.querySelectorAll('.strategy-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchStrategy(btn.dataset.strategy, true));
    });

    window.addEventListener('hashchange', () => {
      const st = parseStrategyFromHash();
      if (st && st !== S.activeStrategy) switchStrategy(st, false);
    });

    window.addEventListener('us-plan-drawer-closed', () => destroyCh('customDrawer'));
    window.addEventListener('us-plan-theme-change', () => {
      if (S.activeStrategy === 'long-term' && S.ltData) {
        renderLtCharts();
        renderLtExplorer();
        renderLtMiniCharts();
        renderLtProjectionChart();
      } else if (S.activeStrategy === 'hidden-gems' && S.hgData) {
        renderHgCharts();
        renderHgExplorer();
        renderHgMiniCharts();
        renderHgProjectionChart();
      }
    });

    // Long-Term controls
    const ltInput = document.getElementById('ltBudgetInput');
    ltInput?.addEventListener('input', () => {
      const v = Number(ltInput.value);
      if (!Number.isNaN(v) && v >= 1000) {
        S.ltBudget = v;
        document.querySelectorAll('[data-lt-budget]').forEach((b) => b.classList.toggle('active', Number(b.dataset.ltBudget) === v));
        renderLtBudgetViews();
      }
    });
    document.querySelectorAll('[data-lt-budget]').forEach((btn) => {
      btn.addEventListener('click', () => {
        S.ltBudget = Number(btn.dataset.ltBudget);
        if (ltInput) ltInput.value = String(S.ltBudget);
        document.querySelectorAll('[data-lt-budget]').forEach((b) => b.classList.toggle('active', b === btn));
        renderLtBudgetViews();
      });
    });

    document.querySelectorAll('.lt-tf-control .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.lt-tf-control .seg-btn').forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        S.ltTf = btn.dataset.ltTf;
        if (S.ltData) renderLtExplorer();
      });
    });
    document.getElementById('ltToggleValLines')?.addEventListener('change', (e) => { S.ltShowVal = e.target.checked; if (S.ltData) renderLtExplorer(); });
    document.getElementById('ltToggleEmaLines')?.addEventListener('change', (e) => { S.ltShowEma = e.target.checked; if (S.ltData) renderLtExplorer(); });

    document.querySelectorAll('.lt-ind-tabs .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.lt-ind-tabs .seg-btn').forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        S.ltTab = btn.dataset.ltTab;
        if (S.ltData) renderLtIndicatorsTable();
      });
    });

    document.querySelectorAll('.lt-proj-metric .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.lt-proj-metric .seg-btn').forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        S.ltProjMetric = btn.dataset.ltMetric;
        if (S.ltData) renderLtProjectionChart();
      });
    });

    document.querySelectorAll('.lt-proj-sc .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.lt-proj-sc .seg-btn').forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        S.ltProjSc = btn.dataset.ltSc;
        if (S.ltData) renderLtProjectionCards();
      });
    });

    // Hidden Gems controls
    const hgInput = document.getElementById('hgBudgetInput');
    hgInput?.addEventListener('input', () => {
      const v = Number(hgInput.value);
      if (!Number.isNaN(v) && v >= 1000) {
        S.hgBudget = v;
        document.querySelectorAll('[data-hg-budget]').forEach((b) => b.classList.toggle('active', Number(b.dataset.hgBudget) === v));
        renderHgBudgetViews();
      }
    });
    document.querySelectorAll('[data-hg-budget]').forEach((btn) => {
      btn.addEventListener('click', () => {
        S.hgBudget = Number(btn.dataset.hgBudget);
        if (hgInput) hgInput.value = String(S.hgBudget);
        document.querySelectorAll('[data-hg-budget]').forEach((b) => b.classList.toggle('active', b === btn));
        renderHgBudgetViews();
      });
    });

    document.querySelectorAll('.hg-tf-control .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.hg-tf-control .seg-btn').forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        S.hgTf = btn.dataset.hgTf;
        if (S.hgData) renderHgExplorer();
      });
    });
    document.getElementById('hgToggleFvLine')?.addEventListener('change', (e) => { S.hgShowFv = e.target.checked; if (S.hgData) renderHgExplorer(); });
    document.getElementById('hgToggleEmaLines')?.addEventListener('change', (e) => { S.hgShowEma = e.target.checked; if (S.hgData) renderHgExplorer(); });

    document.querySelectorAll('.hg-ind-tabs .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.hg-ind-tabs .seg-btn').forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        S.hgTab = btn.dataset.hgTab;
        if (S.hgData) renderHgIndicatorsTable();
      });
    });

    document.querySelectorAll('.hg-proj-metric .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.hg-proj-metric .seg-btn').forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        S.hgProjMetric = btn.dataset.hgMetric;
        if (S.hgData) renderHgProjectionChart();
      });
    });

    document.querySelectorAll('.hg-proj-sc .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.hg-proj-sc .seg-btn').forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        S.hgProjSc = btn.dataset.hgSc;
        if (S.hgData) renderHgProjectionCards();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    const initSt = parseStrategyFromHash();
    if (initSt && initSt !== 'medium') {
      switchStrategy(initSt, false);
    }
  });
})();
