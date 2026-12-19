/* ==========================================================================
   US Equity Medium-Term Investment Plan Dashboard — Main Application
   Loads ./data/us_pm_final_plan.json (Single Source of Truth)
   ========================================================================== */

(() => {
  'use strict';

  const STATE = {
    data: null,
    budget: 100000,
    sortBy: 'weight_pct',
    priceChartMode: 'pct',
    explorerSymbol: 'MSFT',
    explorerTimeframe: '6M',
    showPlanLines: true,
    showConsensusLine: true,
    showEmaLines: false,
    waccChartScope: 'core6',
    indicatorTab: 'wacc_roi',
    projBasis: 'spot',
    projScenario: 'all',
    projStockFilter: 'ALL',
    activeDrawerSymbol: null,
    charts: {
      equity: null,
      allocation: null,
      sector: null,
      priceLevels: null,
      explorer: null,
      miniCharts: {},
      waccSpread: null,
      roiPlan: null,
      projRoi: null,
      drawerStock: null
    }
  };

  const PALETTE = [
    '#0f4c81', // MSFT
    '#0d9488', // V
    '#2563eb', // JPM
    '#6366f1', // UNH
    '#d97706', // XOM
    '#0284c7', // META
    '#64748b'  // CASH T-Bill
  ];

  // ---------- Formatters & Helpers ($ USD + Thai Labels) ----------
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtUsd(val, decimals = 0) {
    if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
    const num = Number(val);
    const sign = num < 0 ? '-' : '';
    const abs = Math.abs(num);
    return `${sign}$${abs.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    })}`;
  }

  function fmtPrice(val) {
    if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
    return `$${Number(val).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }

  function fmtNum(val, decimals = 2) {
    if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
    return Number(val).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function fmtPct(val, showPlus = false, decimals = 2) {
    if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
    const num = Number(val);
    const prefix = showPlus && num > 0 ? '+' : '';
    return `${prefix}${num.toFixed(decimals)}%`;
  }

  function fmtRatio(val, suffix = 'x') {
    if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
    return `${Number(val).toFixed(2)}${suffix}`;
  }

  function fmtBnUsd(val, decimals = 2) {
    if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
    return `$${Number(val).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    })}B`;
  }

  function fmtMUsd(val, decimals = 1) {
    if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
    return `$${Number(val).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    })}M`;
  }

  function fmtThaiDate(isoStr) {
    if (!isoStr) return '—';
    const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    const parts = String(isoStr).split('-');
    if (parts.length !== 3) return isoStr;
    const y = Number(parts[0]) + 543;
    const m = months[Number(parts[1]) - 1] || parts[1];
    const d = Number(parts[2]);
    return `${d} ${m} ${y}`;
  }

  function fmtShortDate(isoStr) {
    if (!isoStr) return '';
    const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    const parts = String(isoStr).split('-');
    if (parts.length !== 3) return isoStr;
    return `${Number(parts[2])} ${months[Number(parts[1]) - 1]}`;
  }

  function addMonthsThai(isoStr, addMonths) {
    if (!isoStr) return '—';
    const parts = String(isoStr).split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return isoStr;
    const d = new Date(Date.UTC(parts[0], parts[1] - 1 + addMonths, parts[2]));
    const iso = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    return fmtThaiDate(iso);
  }

  function renderMediumPortfolioNote() {
    const el = document.getElementById('medPortfolioNote');
    if (!el || !STATE.data) return;
    const d = STATE.data;
    const asOf = d.metadata?.as_of_date || '2026-12-17';
    const ps = d.portfolio_summary || {};
    const mb = d.macro_backdrop || {};
    const fy = ps.fy2027e_scenario_roi_pct || {};
    const tot = fy.total_portfolio_with_tbill || {};
    const eq = fy.equity_sleeve || {};
    const coreStr = (d.core_portfolio || []).map((s) => `${s.symbol} ${s.weight_pct}%`).join(', ');
    const watchStr = (d.watchlist || []).map((s) => s.symbol).join(', ');
    const startThai = fmtThaiDate(asOf);
    const m3Thai = addMonthsThai(asOf, 3);
    const m6Thai = addMonthsThai(asOf, 6);

    el.innerHTML = `
      <div class="port-note-head">
        <div class="port-note-title-wrap">
          <span class="port-note-kicker">Recommended Portfolio Note · วินัยการลงทุนและรอบทบทวน</span>
          <h3 class="port-note-title">📌 หมายเหตุพอร์ตแนะนำ (หุ้นสหรัฐฯ ระยะกลาง 6 เดือน) &amp; รอบทบทวน 3 / 6 เดือน</h3>
        </div>
        <div class="port-note-milestones num">
          <span class="milestone-pill">เริ่มแผน: ${escapeHtml(startThai)}</span>
          <span class="milestone-pill milestone-pill-3m">เช็กผล 3 เดือน: ${escapeHtml(m3Thai)}</span>
          <span class="milestone-pill milestone-pill-6m">Rebalance 6 เดือน: ${escapeHtml(m6Thai)}</span>
        </div>
      </div>
      <div class="port-note-grid">
        <div class="port-note-col port-note-col-1">
          <div class="port-note-col-head">
            <span class="port-note-num">1</span>
            <h4 class="port-note-col-title">แนวทางจัดพอร์ตแนะนำ (Why &amp; How)</h4>
          </div>
          <p class="port-note-body">
            จัดสรร<strong>หุ้นหลักสหรัฐฯ 6 ตัว ${ps.equity_weight_pct}%</strong> (${escapeHtml(coreStr)}) คู่กับ<strong>เงินสด/USD T-Bill ${ps.cash_weight_pct}% (~${ps.cash_tbill_yield_pct.toFixed(1)}%/ปี)</strong> เพื่อรับมือภาวะดอกเบี้ย Fed สูง (${escapeHtml(mb.fed_policy?.current_target_range_pct || '4.00%–4.25%')}) ผสานผู้นำ AI คุณภาพ การเงินที่ได้ประโยชน์จากดอกเบี้ยสูง สุขภาพ และพลังงานกันชนพอร์ต
          </p>
          <p class="port-note-body">
            ทยอยเข้าซื้อ <strong>3 ไม้ตามโซนแนวรับ</strong> พร้อม Stop Loss ชัดเจนคุมเพดาน Max Drawdown พอร์ตไม่เกิน <strong>${fmtPct(ps.max_drawdown_ceiling_pct)}</strong> (หมายเหตุ: ปันผลสหรัฐฯ หักภาษี 15% เมื่อยื่น W-8BEN และคำนวณในสกุล $ USD)
          </p>
        </div>

        <div class="port-note-col port-note-col-2">
          <div class="port-note-col-head">
            <span class="port-note-num">2</span>
            <h4 class="port-note-col-title">เช็กพอยต์ครบ 3 เดือน &amp; 6 เดือน (Return vs Plan)</h4>
          </div>
          <ul class="port-note-list">
            <li>ตรวจ <strong>Total Return จริง ($ USD ราคา + ปันผล + T-Bill)</strong> เทียบแผน FY2027E Base <strong class="num">${fmtPct(tot.base, true)}</strong> (เฉพาะหุ้น ${fmtPct(eq.base, true)} · กรอบพอร์ตรวม Bull <span class="num">${fmtPct(tot.bull, true)}</span> / Bear <span class="num">${fmtPct(tot.bear, true)}</span>)</li>
            <li>เทียบดัชนี <strong>S&amp;P 500</strong>, ตรวจงบ/กำไรรายไตรมาส, ดอกเบี้ย Fed/US 10Y และเช็ก <strong>Max Drawdown</strong></li>
          </ul>
          <div class="port-note-callout">
            <strong>รอบ 3 เดือน (${escapeHtml(m3Thai)}):</strong> ใช้ตรวจติดตามผลเทียบแผนเป็นหลัก <strong>ยังไม่ปรับพอร์ตใหญ่</strong> หากพื้นฐานไม่เปลี่ยนและราคาไม่หลุด Stop Loss
          </div>
        </div>

        <div class="port-note-col port-note-col-3">
          <div class="port-note-col-head">
            <span class="port-note-num">3</span>
            <h4 class="port-note-col-title">กติกาปรับพอร์ตทุก 6 เดือน (Semi-Annual Rebalancing)</h4>
          </div>
          <ul class="port-note-list">
            <li>เมื่อครบ 6 เดือน (<strong>${escapeHtml(m6Thai)}</strong>) และ<strong>ทุกๆ 6 เดือนถัดไป</strong> จึงทำการ <strong>Rebalance พอร์ต</strong> ดึงน้ำหนักหุ้นและ T-Bill กลับสู่เป้าหมาย ${ps.equity_weight_pct}/${ps.cash_weight_pct}</li>
            <li>ขายทำกำไรหุ้นที่ราคาเกินมูลค่าเหมาะสม (TP2 / Consensus) หรือพื้นฐาน/มาร์จิ้นเปลี่ยนไป</li>
            <li>สับเปลี่ยนหุ้นจาก <strong>Watchlist (${escapeHtml(watchStr)})</strong> เข้ามาแทนตัวที่ถูกลดน้ำหนักหรือถูกตัดออก</li>
          </ul>
        </div>
      </div>
    `;
  }

  function getTrendClass(status) {
    const s = (status || '').toLowerCase();
    if (s.includes('up')) return 'trend-uptrend';
    if (s.includes('side') || s.includes('base') || s.includes('consolidat')) return 'trend-sideways';
    if (s.includes('pull') || s.includes('dip') || s.includes('oversold')) return 'trend-pullback';
    return 'trend-downtrend';
  }

  function getRoleLabel(role) {
    if (role === 'core') return 'พอร์ตหลัก';
    if (role === 'watchlist') return 'จับตา';
    if (role === 'excluded') return 'คัดออก';
    return role || '—';
  }

  function getChartColors() {
    const style = getComputedStyle(document.documentElement);
    return {
      text: style.getPropertyValue('--text-secondary').trim() || '#334155',
      muted: style.getPropertyValue('--text-muted').trim() || '#64748b',
      grid: style.getPropertyValue('--chart-grid').trim() || 'rgba(15, 23, 42, 0.08)',
      tooltipBg: style.getPropertyValue('--tooltip-bg').trim() || '#0f172a',
      tooltipBorder: style.getPropertyValue('--tooltip-border').trim() || '#1e293b',
      surface: style.getPropertyValue('--surface').trim() || '#ffffff'
    };
  }

  function allStocks() {
    if (!STATE.data) return [];
    return [
      ...(STATE.data.core_portfolio || []),
      ...(STATE.data.watchlist || []),
      ...(STATE.data.excluded || [])
    ];
  }

  function findStock(symbol) {
    return allStocks().find((s) => s.symbol === symbol) || null;
  }

  function calcPlanRoiPct(stock, targetUsd, includeDivFraction = 0.5) {
    const tp = stock?.trade_plan;
    const avg = tp?.planned_avg_entry_usd || stock?.latest_price;
    if (!avg || targetUsd == null) return null;
    const divPct = Number(stock?.valuation?.regular_dividend_yield_pct || 0);
    const priceGain = ((targetUsd - avg) / avg) * 100;
    return priceGain + divPct * includeDivFraction;
  }

  function calcProjRoi(stock, scKey, basis = 'spot') {
    const sc = stock?.financial_projection?.scenarios?.[scKey];
    if (!sc) return null;
    if (basis === 'cost' && stock?.trade_plan?.planned_avg_entry_usd) {
      const avg = Number(stock.trade_plan.planned_avg_entry_usd);
      const fv = Number(sc.valuation_and_roi?.target_fair_value_usd);
      const dps = Number(sc.financials?.regular_dps_usd || 0);
      if (avg > 0 && !Number.isNaN(fv)) {
        return ((fv - avg + dps) / avg) * 100;
      }
    }
    return sc.valuation_and_roi?.expected_roi_from_close_pct ?? null;
  }

  function destroyChart(key) {
    if (STATE.charts[key]) {
      STATE.charts[key].destroy();
      STATE.charts[key] = null;
    }
  }

  function destroyMiniCharts() {
    Object.values(STATE.charts.miniCharts).forEach((ch) => {
      if (ch && typeof ch.destroy === 'function') ch.destroy();
    });
    STATE.charts.miniCharts = {};
  }

  function getTimeframeSlice(series, tf) {
    if (!Array.isArray(series) || series.length === 0) return [];
    const n = tf === '1M' ? 21 : tf === '3M' ? 63 : 126;
    return series.length > n ? series.slice(series.length - n) : series.slice();
  }

  // ---------- Theme Toggle ----------
  function initTheme() {
    const saved = localStorage.getItem('us_plan_theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initial = saved || (prefersDark ? 'dark' : 'light');
    applyTheme(initial, false);

    const btn = document.getElementById('themeToggle');
    if (btn) {
      btn.addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        applyTheme(cur === 'dark' ? 'light' : 'dark', true);
      });
    }
  }

  function applyTheme(theme, rerenderCharts = true) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('us_plan_theme', theme);
    const label = document.querySelector('#themeToggle .theme-label');
    if (label) label.textContent = theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด';

    if (rerenderCharts && STATE.data) {
      renderCharts();
      renderStockPriceExplorer();
      renderCoreMiniCharts();
      renderWaccAndRoiCharts();
      renderProjectionChart();
      if (STATE.activeDrawerSymbol) {
        const st = findStock(STATE.activeDrawerSymbol);
        if (st) renderDrawerChart(st);
      }
    }
    if (rerenderCharts) {
      window.dispatchEvent(new CustomEvent('us-plan-theme-change', { detail: { theme } }));
    }
  }

  // ---------- Mobile Nav ----------
  function initMobileNav() {
    const btn = document.getElementById('mobileMenuBtn');
    const nav = document.getElementById('navLinks');
    if (!btn || !nav) return;

    btn.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });

    nav.addEventListener('click', (e) => {
      if (e.target.closest('a')) {
        nav.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // ---------- 1. Hero & Budget Calculator ----------
  function renderHero() {
    const d = STATE.data;
    const m = d.metadata;
    const sp = d.sp500_index;
    const ps = d.portfolio_summary;
    const mb = d.macro_backdrop;

    document.getElementById('heroDateBadge').textContent = `ข้อมูล ณ ${fmtThaiDate(m.as_of_date)}`;
    document.getElementById('heroHorizonBadge').textContent = `กรอบลงทุน ${m.horizon_months} เดือน (${m.horizon_window_th})`;
    document.getElementById('heroStrategyBadge').textContent = `หุ้นหลัก ${ps.equity_weight_pct}% + เงินสด T-Bill ${ps.cash_weight_pct}%`;
    document.getElementById('planTitle').textContent = m.plan_title;
    document.getElementById('planSubtitle').textContent = m.subtitle;

    document.getElementById('spClose').textContent = fmtNum(sp.latest_close, 2);
    const spRet = sp.returns_pct['6m'];
    const spRetEl = document.getElementById('sp6mRet');
    spRetEl.textContent = `6M: ${fmtPct(spRet, true)} · 1Y: ${fmtPct(sp.returns_pct['1y'], true)}`;
    spRetEl.style.color = spRet >= 0 ? '#6ee7b7' : '#fda4af';

    const ndx = mb.market_benchmarks.nasdaq100;
    const tnx = mb.market_benchmarks.us_10y_treasury;
    document.getElementById('usBenchYield').textContent = `US 10Y ${tnx.latest_yield_pct.toFixed(2)}%`;
    document.getElementById('usFedRange').textContent = `NDX ${fmtNum(ndx.latest_close, 0)} · Fed ${mb.fed_policy.current_target_range_pct}`;

    document.getElementById('spRsi').textContent = `RSI ${sp.indicators.rsi14.toFixed(1)}`;
    const fmtZone = (z) => Array.isArray(z) ? `${fmtNum(z[0], 0)}–${fmtNum(z[1], 0)}` : (z || '—');
    const sup = fmtZone(sp.supports?.[0]?.zone);
    const res = fmtZone(sp.resistances?.[0]?.zone);
    document.getElementById('spLevels').textContent = `รับ ${sup} · ต้าน ${res}`;

    document.getElementById('disclaimerText').textContent = m.disclaimer_th;
    const repoLink = document.getElementById('repoFooterLink');
    if (repoLink && m.repository_url) repoLink.href = m.repository_url;
  }

  function updateBudgetViews() {
    const budget = STATE.budget;
    const ps = STATE.data.portfolio_summary;

    const eqUsd = budget * (ps.equity_weight_pct / 100);
    const cashUsd = budget * (ps.cash_weight_pct / 100);
    const incomeUsd = budget * (ps.expected_regular_div_yield_total_with_tbill_pct / 100);
    const riskUsd = budget * (ps.worst_case_simultaneous_sl_pct / 100);

    document.getElementById('calcEquityUsd').textContent = fmtUsd(eqUsd);
    document.getElementById('calcCashUsd').textContent = fmtUsd(cashUsd);
    document.getElementById('calcIncomeUsd').textContent = fmtUsd(incomeUsd);
    document.getElementById('calcRiskUsd').textContent = fmtUsd(riskUsd);

    const echo = document.getElementById('trancheBudgetEcho');
    if (echo) echo.textContent = fmtUsd(budget);

    renderCoreTable();
    renderCoreCards();
    renderCashPolicy();
    if (STATE.charts.allocation) renderAllocationChart();
  }

  function initCalculator() {
    const input = document.getElementById('budgetInput');
    const presets = document.querySelectorAll('.preset-btn[data-budget]');

    function syncPresets(val) {
      presets.forEach((btn) => {
        btn.classList.toggle('active', Number(btn.dataset.budget) === val);
      });
    }

    input.addEventListener('input', () => {
      const val = Number(input.value);
      if (!Number.isNaN(val) && val >= 1000) {
        STATE.budget = val;
        syncPresets(val);
        updateBudgetViews();
      }
    });

    presets.forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.budget);
        STATE.budget = val;
        input.value = String(val);
        syncPresets(val);
        updateBudgetViews();
      });
    });
  }

  // ---------- 2. KPI Summary Cards ----------
  function renderKpis() {
    const ps = STATE.data.portfolio_summary;
    const sp = STATE.data.sp500_index;
    const grid = document.getElementById('kpiGrid');
    document.getElementById('weightedScoreNote').textContent =
      `คะแนนพื้นฐานถ่วงน้ำหนักพอร์ต: ${ps.weighted_fundamental_score_100.toFixed(2)} / 100`;

    const kpis = [
      {
        label: 'ผลตอบแทนย้อนหลัง 6 เดือน',
        value: fmtPct(ps.backtest_6m_return_pct, true),
        tone: ps.backtest_6m_return_pct >= 0 ? 'emerald' : 'rose',
        sub: `ชนะ S&P 500 (${fmtPct(ps.sp500_6m_return_pct, true)}) สูงถึง ${fmtPct(ps.backtest_6m_alpha_pct, true)} Alpha`,
        badge: 'ทดสอบย้อนหลัง 126 วัน'
      },
      {
        label: 'ความผันผวน & Beta 6 เดือน',
        value: `β ${ps.portfolio_beta_6m.toFixed(2)}`,
        tone: 'blue',
        sub: `ความผันผวน ${ps.backtest_6m_volatility_ann_pct.toFixed(2)}%/ปี (S&P 500: ${sp.risk_6m.annualized_volatility_6m_pct.toFixed(2)}%)`,
        badge: 'คุมความเสี่ยงต่ำกว่าตลาด'
      },
      {
        label: 'Max Drawdown ย้อนหลัง 6M',
        value: fmtPct(ps.backtest_6m_max_drawdown_pct, false),
        tone: 'amber',
        sub: `อยู่ในเพดานควบคุมพอร์ต (${fmtPct(ps.max_drawdown_ceiling_pct, false)}) · กรณีโดน SL พร้อมกัน ${fmtPct(ps.worst_case_simultaneous_sl_pct, false)}`,
        badge: 'ควบคุมขาลงเข้มงวด'
      },
      {
        label: 'กระแสเงินสดคาดการณ์ (ต่อปี)',
        value: fmtPct(ps.expected_regular_div_yield_total_with_tbill_pct, false),
        tone: 'emerald',
        sub: `ส่วนหุ้น ${fmtPct(ps.expected_regular_div_yield_equity_pct)} (ก่อนหักภาษี W-8BEN 15%) + T-Bill ${ps.cash_tbill_yield_pct.toFixed(1)}%`,
        badge: 'ปันผล + T-Bill 20%'
      },
      {
        label: 'ผลตอบแทนคาดหวัง 12 เดือน',
        value: fmtPct(ps.expected_1y_total_return_total_with_tbill_pct, true),
        tone: 'blue',
        sub: `ส่วนหุ้น ${fmtPct(ps.expected_1y_total_return_equity_pct, true)} (Upside ${fmtPct(ps.expected_price_upside_equity_pct, true)} + ปันผล)`,
        badge: 'อิงเป้านักวิเคราะห์รวม T-Bill'
      },
      {
        label: 'คาดการณ์ ROI ปี 2570 (ถ่วงน้ำหนัก)',
        value: fmtPct(ps.fy2027e_scenario_roi_pct.total_portfolio_with_tbill.prob_weighted, true),
        tone: 'emerald',
        sub: `Base ${fmtPct(ps.fy2027e_scenario_roi_pct.total_portfolio_with_tbill.base, true)} · Bull ${fmtPct(ps.fy2027e_scenario_roi_pct.total_portfolio_with_tbill.bull, true)} · Bear ${fmtPct(ps.fy2027e_scenario_roi_pct.total_portfolio_with_tbill.bear, true)}`,
        badge: 'กรอบ 25/50/25 (พอร์ตรวม)'
      }
    ];

    grid.innerHTML = kpis.map((k) => `
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">${escapeHtml(k.label)}</span>
          <span class="kpi-chip chip-${k.tone}">${escapeHtml(k.badge)}</span>
        </div>
        <div class="kpi-value num tone-${k.tone}">${escapeHtml(k.value)}</div>
        <p class="kpi-sub">${escapeHtml(k.sub)}</p>
      </div>
    `).join('');
  }

  // ---------- 3. Portfolio Charts ----------
  function renderCharts() {
    renderEquityCurveChart();
    renderAllocationChart();
    renderSectorChart();
    renderPriceLevelsChart();
  }

  function renderEquityCurveChart() {
    destroyChart('equity');
    const ec = STATE.data.equity_curve_6m;
    const ps = STATE.data.portfolio_summary;
    const c = getChartColors();

    const badges = document.getElementById('equityLegendBadges');
    if (badges) {
      badges.innerHTML = `
        <span class="legend-pill legend-primary">พอร์ตหลัก 80/20: ${fmtPct(ps.backtest_6m_return_pct, true)}</span>
        <span class="legend-pill legend-muted">S&amp;P 500: ${fmtPct(ps.sp500_6m_return_pct, true)}</span>
        <span class="legend-pill legend-emerald">Alpha: ${fmtPct(ps.backtest_6m_alpha_pct, true)}</span>
      `;
    }

    const ctx = document.getElementById('equityCurveChart').getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 320);
    grad.addColorStop(0, 'rgba(13, 148, 136, 0.24)');
    grad.addColorStop(1, 'rgba(13, 148, 136, 0.01)');

    STATE.charts.equity = new Chart(ctx, {
      type: 'line',
      data: {
        labels: ec.dates.map(fmtShortDate),
        datasets: [
          {
            label: 'พอร์ตหลัก 6 หุ้นสหรัฐฯ (80%) + T-Bill (20%)',
            data: ec.portfolio_base100,
            borderColor: '#0d9488',
            backgroundColor: grad,
            borderWidth: 2.5,
            fill: true,
            tension: 0.22,
            pointRadius: 0,
            pointHoverRadius: 5
          },
          {
            label: 'ดัชนี S&P 500 (Base = 100)',
            data: ec.sp500_base100,
            borderColor: '#64748b',
            borderWidth: 2,
            borderDash: [5, 5],
            fill: false,
            tension: 0.22,
            pointRadius: 0,
            pointHoverRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { labels: { color: c.text, font: { family: "'Noto Sans Thai', sans-serif", size: 12 } } },
          tooltip: {
            backgroundColor: c.tooltipBg,
            borderColor: c.tooltipBorder,
            borderWidth: 1,
            callbacks: {
              title: (items) => fmtThaiDate(ec.dates[items[0].dataIndex]),
              label: (item) => {
                const v = Number(item.raw);
                const diff = v - 100;
                return `${item.dataset.label}: ${v.toFixed(2)} (${diff >= 0 ? '+' : ''}${diff.toFixed(2)}%)`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: c.muted, maxTicksLimit: 8, font: { size: 11 } }
          },
          y: {
            grid: { color: c.grid },
            ticks: { color: c.muted, font: { family: "'JetBrains Mono', monospace", size: 11 } }
          }
        }
      }
    });
  }

  function renderAllocationChart() {
    destroyChart('allocation');
    const core = STATE.data.core_portfolio;
    const cashPct = STATE.data.portfolio_summary.cash_weight_pct;
    const c = getChartColors();

    const labels = [...core.map((s) => `${s.symbol} (${s.weight_pct}%)`), `เงินสด T-Bill (${cashPct}%)`];
    const weights = [...core.map((s) => s.weight_pct), cashPct];
    const amounts = weights.map((w) => STATE.budget * (w / 100));

    const ctx = document.getElementById('allocationChart').getContext('2d');
    STATE.charts.allocation = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data: weights,
          backgroundColor: PALETTE.slice(0, weights.length),
          borderColor: c.surface,
          borderWidth: 2,
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '60%',
        plugins: {
          legend: {
            position: 'right',
            labels: { color: c.text, boxWidth: 12, padding: 12, font: { family: "'Noto Sans Thai', sans-serif", size: 12 } }
          },
          tooltip: {
            backgroundColor: c.tooltipBg,
            borderColor: c.tooltipBorder,
            borderWidth: 1,
            callbacks: {
              label: (item) => ` ${item.label}: ${fmtUsd(amounts[item.dataIndex])}`
            }
          }
        }
      }
    });
  }

  function renderSectorChart() {
    destroyChart('sector');
    const secMap = STATE.data.portfolio_summary.sector_allocation_pct || {};
    const entries = Object.entries(secMap);
    const c = getChartColors();

    const ctx = document.getElementById('sectorChart').getContext('2d');
    STATE.charts.sector = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: entries.map(([k]) => k),
        datasets: [{
          label: 'สัดส่วน (%)',
          data: entries.map(([, v]) => v),
          backgroundColor: ['#0f4c81', '#0d9488', '#6366f1', '#d97706', '#64748b'],
          borderRadius: 6,
          barThickness: 26
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: c.tooltipBg,
            callbacks: {
              label: (item) => ` ${item.raw}% (${fmtUsd(STATE.budget * (Number(item.raw) / 100))})`
            }
          }
        },
        scales: {
          x: {
            max: 40,
            grid: { color: c.grid },
            ticks: { color: c.muted, callback: (v) => `${v}%` }
          },
          y: {
            grid: { display: false },
            ticks: { color: c.text, font: { family: "'Noto Sans Thai', sans-serif", size: 11 } }
          }
        }
      }
    });
  }

  function renderPriceLevelsChart() {
    destroyChart('priceLevels');
    const core = STATE.data.core_portfolio;
    const c = getChartColors();
    const ctx = document.getElementById('priceLevelsChart').getContext('2d');
    const sub = document.getElementById('priceChartSubtitle');

    if (STATE.priceChartMode === 'rr') {
      sub.textContent = 'เปรียบเทียบอัตราส่วนผลตอบแทนต่อความเสี่ยง (Risk:Reward Ratio) ที่เป้าหมาย TP1 และ TP2 คำนวณจากต้นทุนเฉลี่ย 3 ไม้ถึงจุด Stop Loss';
      STATE.charts.priceLevels = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: core.map((s) => s.symbol),
          datasets: [
            {
              label: 'R:R ที่เป้า TP1 (เท่า)',
              data: core.map((s) => s.trade_plan.rr_tp1),
              backgroundColor: 'rgba(37, 99, 235, 0.85)',
              borderRadius: 6
            },
            {
              label: 'R:R ที่เป้า TP2 (เท่า)',
              data: core.map((s) => s.trade_plan.rr_tp2),
              backgroundColor: 'rgba(5, 150, 105, 0.88)',
              borderRadius: 6
            }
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
                label: (item) => `${item.dataset.label}: ${Number(item.raw).toFixed(2)}x`
              }
            }
          },
          scales: {
            x: { grid: { display: false }, ticks: { color: c.text, font: { weight: '700' } } },
            y: {
              beginAtZero: true,
              grid: { color: c.grid },
              ticks: { color: c.muted, callback: (v) => `${v}x` }
            }
          }
        }
      });
      return;
    }

    sub.textContent = 'แสดงระยะห่าง % จากราคาล่าสุด (0%) ของจุดตัดขาดทุน SL, ทุนเฉลี่ย 3 ไม้, เป้า TP1, เป้า TP2 และเป้านักวิเคราะห์ (ชี้ที่แท่งเพื่อดูราคาดอลลาร์จริง)';
    const pctFromLast = (target, last) => ((target - last) / last) * 100;

    STATE.charts.priceLevels = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: core.map((s) => s.symbol),
        datasets: [
          {
            label: 'จุดตัดขาดทุน (SL)',
            data: core.map((s) => pctFromLast(s.trade_plan.stop_loss_usd, s.latest_price)),
            backgroundColor: 'rgba(225, 29, 72, 0.82)',
            borderRadius: 4
          },
          {
            label: 'ทุนเฉลี่ยแผน 3 ไม้',
            data: core.map((s) => pctFromLast(s.trade_plan.planned_avg_entry_usd, s.latest_price)),
            backgroundColor: 'rgba(217, 119, 6, 0.82)',
            borderRadius: 4
          },
          {
            label: 'เป้าทำกำไร TP1',
            data: core.map((s) => pctFromLast(s.trade_plan.take_profit_1_usd, s.latest_price)),
            backgroundColor: 'rgba(37, 99, 235, 0.85)',
            borderRadius: 4
          },
          {
            label: 'เป้าทำกำไร TP2',
            data: core.map((s) => pctFromLast(s.trade_plan.take_profit_2_usd, s.latest_price)),
            backgroundColor: 'rgba(5, 150, 105, 0.88)',
            borderRadius: 4
          },
          {
            label: 'เป้านักวิเคราะห์ (Consensus)',
            data: core.map((s) => pctFromLast(s.valuation.consensus_target_mean_usd, s.latest_price)),
            backgroundColor: 'rgba(124, 58, 237, 0.78)',
            borderRadius: 4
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
              label: (item) => {
                const s = core[item.dataIndex];
                const prices = [
                  s.trade_plan.stop_loss_usd,
                  s.trade_plan.planned_avg_entry_usd,
                  s.trade_plan.take_profit_1_usd,
                  s.trade_plan.take_profit_2_usd,
                  s.valuation.consensus_target_mean_usd
                ];
                return `${item.dataset.label}: ${fmtPct(item.raw, true)} (${fmtPrice(prices[item.datasetIndex])})`;
              }
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: c.text, font: { weight: '700' } } },
          y: {
            grid: { color: c.grid },
            ticks: { color: c.muted, callback: (v) => `${v > 0 ? '+' : ''}${v}%` }
          }
        }
      }
    });
  }

  function initPriceChartToggle() {
    document.querySelectorAll('#charts .segmented-control .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#charts .segmented-control .seg-btn').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        STATE.priceChartMode = btn.dataset.mode;
        renderPriceLevelsChart();
      });
    });
  }

  // ---------- 3.5 Interactive Stock Price Explorer & Mini Charts ----------
  function renderExplorerSelector() {
    const wrap = document.getElementById('explorerStockSelector');
    if (!wrap) return;
    const d = STATE.data;

    const groups = [
      { title: 'พอร์ตหลัก 6 ตัว:', items: d.core_portfolio, cls: 'pill-role-core' },
      { title: 'จับตา:', items: d.watchlist, cls: 'pill-role-watch' },
      { title: 'คัดออก:', items: d.excluded, cls: 'pill-role-excl' }
    ];

    let html = `
      <div class="selector-group">
        <button type="button" class="stock-pill stock-pill-compare ${STATE.explorerSymbol === 'COMPARE' ? 'active' : ''}" data-exp-symbol="COMPARE">
          📊 เปรียบเทียบพอร์ตหลัก 6 ตัว vs S&amp;P 500 (Base=100)
        </button>
      </div>
    `;

    groups.forEach((g) => {
      html += `<div class="selector-group"><span class="selector-group-title">${g.title}</span>`;
      g.items.forEach((s) => {
        const active = STATE.explorerSymbol === s.symbol ? 'active' : '';
        html += `<button type="button" class="stock-pill ${g.cls} ${active}" data-exp-symbol="${s.symbol}">${s.symbol}</button>`;
      });
      html += `</div>`;
    });

    wrap.innerHTML = html;
    wrap.querySelectorAll('[data-exp-symbol]').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.explorerSymbol = btn.dataset.expSymbol;
        renderExplorerSelector();
        renderStockPriceExplorer();
      });
    });
  }

  function renderStockPriceExplorer() {
    destroyChart('explorer');
    const c = getChartColors();
    const toggleRow = document.getElementById('explorerToggleRow');
    const summaryBar = document.getElementById('explorerSummaryBar');
    const refLegend = document.getElementById('explorerRefLegend');
    const ctx = document.getElementById('stockExplorerChart').getContext('2d');

    if (STATE.explorerSymbol === 'COMPARE') {
      toggleRow.classList.add('hidden');
      const core = STATE.data.core_portfolio;
      const ec = STATE.data.equity_curve_6m;
      const n = STATE.explorerTimeframe === '1M' ? 21 : STATE.explorerTimeframe === '3M' ? 63 : 126;
      const dates = ec.dates.slice(-n);
      const spSlice = ec.sp500_base100.slice(-n);
      const spBase = spSlice[0] || 100;
      const spNorm = spSlice.map((v) => (v / spBase) * 100);
      const spChg = spNorm[spNorm.length - 1] - 100;

      const datasets = core.map((s, idx) => {
        const sliced = getTimeframeSlice(s.daily_close_6m, STATE.explorerTimeframe);
        const base = sliced[0]?.close || 1;
        return {
          label: s.symbol,
          data: sliced.map((p) => (p.close / base) * 100),
          borderColor: PALETTE[idx],
          borderWidth: 2,
          tension: 0.2,
          pointRadius: 0,
          pointHoverRadius: 4
        };
      });

      datasets.push({
        label: 'S&P 500',
        data: spNorm,
        borderColor: '#64748b',
        borderWidth: 2.2,
        borderDash: [5, 5],
        tension: 0.2,
        pointRadius: 0,
        pointHoverRadius: 4
      });

      const perfSummary = core.map((s) => {
        const sl = getTimeframeSlice(s.daily_close_6m, STATE.explorerTimeframe);
        const chg = sl.length >= 2 ? ((sl[sl.length - 1].close - sl[0].close) / sl[0].close) * 100 : 0;
        return { symbol: s.symbol, chg };
      }).sort((a, b) => b.chg - a.chg);

      summaryBar.innerHTML = `
        <div class="exp-stat">
          <span class="exp-stat-label">โหมดเปรียบเทียบ (${STATE.explorerTimeframe})</span>
          <strong class="exp-stat-val">พอร์ตหลัก 6 ตัว vs S&amp;P 500</strong>
        </div>
        <div class="exp-stat">
          <span class="exp-stat-label">ผู้นำในช่วง ${STATE.explorerTimeframe}</span>
          <strong class="exp-stat-val num text-emerald">${perfSummary[0].symbol} (${fmtPct(perfSummary[0].chg, true)})</strong>
        </div>
        <div class="exp-stat">
          <span class="exp-stat-label">อ่อนตัวสุดใน ${STATE.explorerTimeframe}</span>
          <strong class="exp-stat-val num ${perfSummary[perfSummary.length - 1].chg >= 0 ? 'text-emerald' : 'text-rose'}">${perfSummary[perfSummary.length - 1].symbol} (${fmtPct(perfSummary[perfSummary.length - 1].chg, true)})</strong>
        </div>
        <div class="exp-stat">
          <span class="exp-stat-label">ดัชนี S&amp;P 500 (${STATE.explorerTimeframe})</span>
          <strong class="exp-stat-val num ${spChg >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(spChg, true)}</strong>
        </div>
      `;

      STATE.charts.explorer = new Chart(ctx, {
        type: 'line',
        data: { labels: dates.map(fmtShortDate), datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { labels: { color: c.text, font: { family: "'Noto Sans Thai', sans-serif", size: 12 } } },
            tooltip: {
              backgroundColor: c.tooltipBg,
              callbacks: {
                title: (items) => fmtThaiDate(dates[items[0].dataIndex]),
                label: (item) => `${item.dataset.label}: ${Number(item.raw).toFixed(2)} (${(Number(item.raw) - 100) >= 0 ? '+' : ''}${(Number(item.raw) - 100).toFixed(2)}%)`
              }
            }
          },
          scales: {
            x: { grid: { display: false }, ticks: { color: c.muted, maxTicksLimit: 8 } },
            y: { grid: { color: c.grid }, ticks: { color: c.muted } }
          }
        }
      });
      return;
    }

    // Single-Stock Mode
    toggleRow.classList.remove('hidden');
    const stock = findStock(STATE.explorerSymbol) || STATE.data.core_portfolio[0];
    const series = getTimeframeSlice(stock.daily_close_6m, STATE.explorerTimeframe);
    const closes = series.map((p) => p.close);
    const first = closes[0] || stock.latest_price;
    const last = closes[closes.length - 1] || stock.latest_price;
    const chgPct = ((last - first) / first) * 100;
    const hi = Math.max(...closes);
    const lo = Math.min(...closes);

    summaryBar.innerHTML = `
      <div class="exp-stat">
        <span class="exp-stat-label">${escapeHtml(stock.symbol)} · ${escapeHtml(getRoleLabel(stock.role))}</span>
        <strong class="exp-stat-val num">${fmtPrice(stock.latest_price)}</strong>
      </div>
      <div class="exp-stat">
        <span class="exp-stat-label">เปลี่ยนแปลง (${STATE.explorerTimeframe})</span>
        <strong class="exp-stat-val num ${chgPct >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(chgPct, true)}</strong>
      </div>
      <div class="exp-stat">
        <span class="exp-stat-label">กรอบสูงสุด–ต่ำสุด (${STATE.explorerTimeframe})</span>
        <strong class="exp-stat-val num">${fmtPrice(lo)} – ${fmtPrice(hi)}</strong>
      </div>
      <div class="exp-stat">
        <span class="exp-stat-label">RSI(14) · แนวโน้ม</span>
        <strong class="exp-stat-val"><span class="num">${stock.indicators.rsi14.toFixed(1)}</span> · <span class="trend-pill ${getTrendClass(stock.trend_status)}">${escapeHtml(stock.trend_label_th)}</span></strong>
      </div>
      <div class="exp-stat-action">
        <button type="button" class="btn-outline-sm" id="expOpenDrawerBtn">เปิด Detail Drawer ↗</button>
      </div>
    `;

    const drawerBtn = document.getElementById('expOpenDrawerBtn');
    if (drawerBtn) drawerBtn.addEventListener('click', () => openDrawer(stock.symbol));

    const grad = ctx.createLinearGradient(0, 0, 0, 340);
    grad.addColorStop(0, 'rgba(15, 76, 129, 0.22)');
    grad.addColorStop(1, 'rgba(15, 76, 129, 0.01)');

    const datasets = [{
      label: `ราคาปิด ${stock.symbol} ($ USD)`,
      data: closes,
      borderColor: '#0f4c81',
      backgroundColor: grad,
      borderWidth: 2.5,
      fill: true,
      tension: 0.18,
      pointRadius: 0,
      pointHoverRadius: 5
    }];

    const legendChips = [];
    const addHLine = (label, value, color, dash = [6, 4]) => {
      if (value === null || value === undefined || Number.isNaN(Number(value))) return;
      datasets.push({
        label: `${label} (${fmtPrice(value)})`,
        data: series.map(() => Number(value)),
        borderColor: color,
        borderWidth: 1.5,
        borderDash: dash,
        fill: false,
        pointRadius: 0,
        pointHoverRadius: 0
      });
      legendChips.push(`<span class="ref-chip" style="border-color:${color};color:${color}">${escapeHtml(label)}: ${fmtPrice(value)}</span>`);
    };

    const tp = stock.trade_plan;
    if (STATE.showPlanLines && tp) {
      addHLine('TP2', tp.take_profit_2_usd, '#059669');
      addHLine('TP1', tp.take_profit_1_usd, '#2563eb');
      addHLine('ทุนเฉลี่ย 3 ไม้', tp.planned_avg_entry_usd, '#d97706');
      addHLine('Stop Loss', tp.stop_loss_usd, '#e11d48', [3, 3]);
    }
    if (STATE.showConsensusLine && stock.valuation?.consensus_target_mean_usd) {
      addHLine('Consensus', stock.valuation.consensus_target_mean_usd, '#7c3aed', [8, 4]);
    }
    if (STATE.showEmaLines && stock.indicators) {
      addHLine('EMA20', stock.indicators.ema20, '#06b6d4', [2, 2]);
      addHLine('EMA50', stock.indicators.ema50, '#f97316', [4, 3]);
      addHLine('EMA200', stock.indicators.ema200, '#64748b', [6, 4]);
    }

    refLegend.innerHTML = legendChips.join('');

    STATE.charts.explorer = new Chart(ctx, {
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
          y: {
            grid: { color: c.grid },
            ticks: { color: c.muted, callback: (v) => `$${Number(v).toFixed(0)}` }
          }
        }
      }
    });
  }

  function renderCoreMiniCharts() {
    destroyMiniCharts();
    const grid = document.getElementById('coreMiniChartsGrid');
    const core = STATE.data.core_portfolio;
    const c = getChartColors();

    grid.innerHTML = core.map((s) => {
      const sl = s.daily_close_6m || [];
      const ret6m = sl.length >= 2 ? ((sl[sl.length - 1].close - sl[0].close) / sl[0].close) * 100 : (s.returns_pct?.['6m'] ?? 0);
      return `
        <article class="mini-chart-card" data-mini-symbol="${s.symbol}" tabindex="0" role="button" aria-label="เปิดกราฟราคา ${s.symbol}">
          <div class="mini-card-top">
            <div>
              <strong class="mini-sym">${s.symbol}</strong>
              <span class="mini-weight num">${s.weight_pct}%</span>
            </div>
            <div class="mini-price-col">
              <strong class="num">${fmtPrice(s.latest_price)}</strong>
              <span class="num ${ret6m >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(ret6m, true)}</span>
            </div>
          </div>
          <div class="mini-canvas-wrap">
            <canvas id="miniChart_${s.symbol}"></canvas>
          </div>
          <div class="mini-card-foot num">
            <span>SL ${fmtPrice(s.trade_plan.stop_loss_usd)}</span>
            <span>Avg ${fmtPrice(s.trade_plan.planned_avg_entry_usd)}</span>
            <span>TP2 ${fmtPrice(s.trade_plan.take_profit_2_usd)}</span>
          </div>
        </article>
      `;
    }).join('');

    core.forEach((s, idx) => {
      const canvas = document.getElementById(`miniChart_${s.symbol}`);
      if (!canvas) return;
      const series = s.daily_close_6m || [];
      const closes = series.map((p) => p.close);
      const color = PALETTE[idx];

      STATE.charts.miniCharts[s.symbol] = new Chart(canvas.getContext('2d'), {
        type: 'line',
        data: {
          labels: series.map((p) => p.date),
          datasets: [
            {
              data: closes,
              borderColor: color,
              borderWidth: 2,
              tension: 0.2,
              pointRadius: 0
            },
            {
              data: series.map(() => s.trade_plan.planned_avg_entry_usd),
              borderColor: '#d97706',
              borderWidth: 1,
              borderDash: [4, 3],
              pointRadius: 0
            },
            {
              data: series.map(() => s.trade_plan.stop_loss_usd),
              borderColor: '#e11d48',
              borderWidth: 1,
              borderDash: [3, 3],
              pointRadius: 0
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          plugins: { legend: { display: false }, tooltip: { enabled: false } },
          scales: {
            x: { display: false },
            y: { display: false, grid: { color: c.grid } }
          }
        }
      });
    });

    grid.querySelectorAll('.mini-chart-card').forEach((card) => {
      const pick = () => {
        STATE.explorerSymbol = card.dataset.miniSymbol;
        renderExplorerSelector();
        renderStockPriceExplorer();
        document.getElementById('priceExplorerCard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      card.addEventListener('click', pick);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          pick();
        }
      });
    });
  }

  function initExplorerControls() {
    document.querySelectorAll('.timeframe-control .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.timeframe-control .seg-btn').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        STATE.explorerTimeframe = btn.dataset.timeframe;
        renderStockPriceExplorer();
      });
    });

    const bindCheck = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => {
        STATE[key] = el.checked;
        renderStockPriceExplorer();
      });
    };
    bindCheck('togglePlanLines', 'showPlanLines');
    bindCheck('toggleConsensusLine', 'showConsensusLine');
    bindCheck('toggleEmaLines', 'showEmaLines');
  }

  // ---------- 4. Core Portfolio Table & Tranche Cards ----------
  function getSortedCore() {
    const core = [...STATE.data.core_portfolio];
    const key = STATE.sortBy;
    return core.sort((a, b) => {
      const getVal = (s) => {
        if (key === 'weight_pct') return s.weight_pct;
        if (key === 'fundamental_score_100') return s.fundamental_score_100;
        if (key === 'regular_dividend_yield_pct') return s.valuation.regular_dividend_yield_pct || 0;
        if (key === 'expected_1y_total_return_pct') return s.valuation.expected_1y_total_return_pct || 0;
        if (key === 'rr_tp2') return s.trade_plan.rr_tp2 || 0;
        return 0;
      };
      return getVal(b) - getVal(a);
    });
  }

  function renderCoreTable() {
    const tbody = document.getElementById('coreTableBody');
    const rows = getSortedCore();

    tbody.innerHTML = rows.map((s) => {
      const allocUsd = STATE.budget * (s.weight_pct / 100);
      const tp = s.trade_plan;
      const val = s.valuation;
      const tranchesHtml = (tp.entry_tranches || []).map((t) => {
        const tUsd = allocUsd * (t.allocation_pct / 100);
        return `
          <div class="tranche-mini">
            <span class="tranche-tag">ไม้ ${t.tranche} (${t.allocation_pct}%)</span>
            <span class="num">${fmtPrice(t.price_zone[0])}–${fmtPrice(t.price_zone[1])}</span>
            <span class="num text-muted">(${fmtUsd(tUsd)})</span>
          </div>
        `;
      }).join('');

      const bankTag = s.is_bank ? `<span class="bank-badge">Bank Model</span>` : '';

      return `
        <tr>
          <td>
            <div class="sym-cell">
              <div class="sym-head">
                <strong class="sym-code">${escapeHtml(s.symbol)}</strong>
                ${bankTag}
              </div>
              <div class="sym-name">${escapeHtml(s.name_th)}</div>
              <div class="sym-sector">${escapeHtml(s.pillar || s.sector_th)}</div>
            </div>
          </td>
          <td class="num-col">
            <strong class="num">${s.weight_pct}%</strong>
            <div class="sub-num num">${fmtUsd(allocUsd)}</div>
          </td>
          <td class="num-col">
            <strong class="num">${s.fundamental_score_100.toFixed(1)}</strong>
            <div class="sub-num">อันดับ #${s.fundamental_rank}</div>
          </td>
          <td class="num-col">
            <strong class="num">${fmtPrice(s.latest_price)}</strong>
            <div><span class="trend-pill ${getTrendClass(s.trend_status)}">${escapeHtml(s.trend_label_th)}</span></div>
          </td>
          <td class="num-col">
            <div class="num">${fmtRatio(val.pe_trailing)} · <strong>${fmtRatio(val.pe_forward)}</strong></div>
            <div class="sub-num num">P/BV ${fmtRatio(val.pbv)} · MCap ${fmtBnUsd(val.market_cap_billion_usd, 0)}</div>
          </td>
          <td class="num-col">
            <strong class="num text-emerald">${fmtPct(val.regular_dividend_yield_pct)}</strong>
            <div class="sub-num">${escapeHtml((val.next_ex_dividend_6m || '—').split('(')[0].trim())}</div>
          </td>
          <td><div class="tranche-stack">${tranchesHtml}</div></td>
          <td class="num-col">
            <div class="num text-rose">SL ${fmtPrice(tp.stop_loss_usd)}</div>
            <div class="num text-blue">TP1 ${fmtPrice(tp.take_profit_1_usd)}</div>
            <div class="num text-emerald">TP2 ${fmtPrice(tp.take_profit_2_usd)}</div>
          </td>
          <td class="num-col">
            <strong class="num text-emerald">${tp.rr_tp2.toFixed(2)}x</strong>
            <div class="sub-num num">TP1 ${tp.rr_tp1.toFixed(2)}x</div>
          </td>
          <td class="action-col">
            <button type="button" class="btn-detail" data-drawer-symbol="${s.symbol}">ดูแผนละเอียด</button>
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('[data-drawer-symbol]').forEach((btn) => {
      btn.addEventListener('click', () => openDrawer(btn.dataset.drawerSymbol));
    });
  }

  function renderCoreCards() {
    const grid = document.getElementById('coreCardsGrid');
    const rows = getSortedCore();

    grid.innerHTML = rows.map((s) => {
      const allocUsd = STATE.budget * (s.weight_pct / 100);
      const tp = s.trade_plan;
      const val = s.valuation;
      const tranches = (tp.entry_tranches || []).map((t) => `
        <div class="card-tranche-row">
          <span>ไม้ ${t.tranche} (${t.allocation_pct}%)</span>
          <strong class="num">${fmtPrice(t.price_zone[0])}–${fmtPrice(t.price_zone[1])}</strong>
          <span class="num text-muted">${fmtUsd(allocUsd * (t.allocation_pct / 100))}</span>
        </div>
      `).join('');

      return `
        <article class="stock-card">
          <div class="stock-card-head">
            <div>
              <div class="sym-head">
                <strong class="sym-code">${escapeHtml(s.symbol)}</strong>
                <span class="pill-weight num">${s.weight_pct}% · ${fmtUsd(allocUsd)}</span>
                ${s.is_bank ? '<span class="bank-badge">Bank Model</span>' : ''}
              </div>
              <div class="sym-name">${escapeHtml(s.name_th)}</div>
            </div>
            <div class="text-right">
              <strong class="num price-lg">${fmtPrice(s.latest_price)}</strong>
              <div><span class="trend-pill ${getTrendClass(s.trend_status)}">${escapeHtml(s.trend_label_th)}</span></div>
            </div>
          </div>

          <div class="stock-card-metrics">
            <div><span>คะแนน</span><strong class="num">${s.fundamental_score_100.toFixed(1)}</strong></div>
            <div><span>Fwd P/E</span><strong class="num">${fmtRatio(val.pe_forward)}</strong></div>
            <div><span>ปันผลปกติ</span><strong class="num text-emerald">${fmtPct(val.regular_dividend_yield_pct)}</strong></div>
            <div><span>R:R TP2</span><strong class="num text-emerald">${tp.rr_tp2.toFixed(2)}x</strong></div>
          </div>

          <div class="card-tranche-box">
            <div class="card-tranche-title">แผนทยอยเข้าซื้อ 3 ไม้ (ทุนเฉลี่ย ${fmtPrice(tp.planned_avg_entry_usd)})</div>
            ${tranches}
          </div>

          <div class="card-levels-strip num">
            <span class="text-rose">SL ${fmtPrice(tp.stop_loss_usd)} (${fmtPct(tp.risk_from_avg_entry_pct)})</span>
            <span class="text-blue">TP1 ${fmtPrice(tp.take_profit_1_usd)}</span>
            <span class="text-emerald">TP2 ${fmtPrice(tp.take_profit_2_usd)}</span>
          </div>

          <p class="card-rationale">${escapeHtml(s.entry_timing_th)}</p>

          <button type="button" class="btn-card-action" data-drawer-symbol="${s.symbol}">
            ดูแผนละเอียด &amp; กราฟ 6 เดือน ↗
          </button>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-drawer-symbol]').forEach((btn) => {
      btn.addEventListener('click', () => openDrawer(btn.dataset.drawerSymbol));
    });
  }

  function initSortControl() {
    const sel = document.getElementById('sortSelect');
    if (!sel) return;
    sel.addEventListener('change', () => {
      STATE.sortBy = sel.value;
      renderCoreTable();
      renderCoreCards();
    });
  }

  // ---------- 4.5 WACC, ROI & Key Indicators ----------
  function renderWaccSection() {
    const ps = STATE.data.portfolio_summary;
    const w = ps.wacc_roic_summary;
    const vp = STATE.data.macro_backdrop.valuation_parameters;

    document.getElementById('waccAssumptionsStrip').innerHTML = `
      <div class="assumption-item">
        <span>Risk-Free Rate (US 10Y ^TNX)</span>
        <strong class="num">${vp.risk_free_rate_pct.toFixed(2)}%</strong>
      </div>
      <div class="assumption-item">
        <span>US Equity Risk Premium (Damodaran)</span>
        <strong class="num">${vp.damodaran_us_implied_erp_pct.toFixed(2)}%</strong>
      </div>
      <div class="assumption-item">
        <span>ต้นทุนส่วนทุนเฉลี่ยพอร์ต (Ke)</span>
        <strong class="num">${w.weighted_ke_equity_pct.toFixed(2)}%</strong>
      </div>
      <div class="assumption-item">
        <span>มาตรฐานธนาคาร (JPM)</span>
        <strong>ใช้โมเดล Bank (ROE − Ke)</strong>
      </div>
    `;

    const kpis = [
      {
        label: 'Non-Bank ROIC vs WACC (5 หุ้น)',
        value: `${w.non_bank_roic_pct.toFixed(2)}% vs ${w.non_bank_wacc_pct.toFixed(2)}%`,
        sub: `Economic Spread เฉลี่ย +${w.non_bank_spread_pct.toFixed(2)}% (สร้างมูลค่าเพิ่มสูงมาก)`,
        tone: 'emerald'
      },
      {
        label: 'Bank Model: JPM ROE vs Ke',
        value: `${w.bank_jpm_roe_pct.toFixed(2)}% vs ${w.bank_jpm_ke_pct.toFixed(2)}%`,
        sub: `ส่วนต่าง ROE − Ke = +${w.bank_jpm_spread_pct.toFixed(2)}% (ไม่ใช้ WACC/ROIC ตามหลักบัญชีธนาคาร)`,
        tone: 'blue'
      },
      {
        label: 'Expected 1Y Total Return (ส่วนหุ้น)',
        value: fmtPct(ps.expected_1y_total_return_equity_pct, true),
        sub: `Upside เฉลี่ย ${fmtPct(ps.expected_price_upside_equity_pct, true)} + ปันผล ${fmtPct(ps.expected_regular_div_yield_equity_pct)}`,
        tone: 'emerald'
      },
      {
        label: 'Expected 1Y Return (พอร์ตรวม 100%)',
        value: fmtPct(ps.expected_1y_total_return_total_with_tbill_pct, true),
        sub: `รวมดอกเบี้ยเงินสดสำรอง US T-Bill 20% ที่ ~${ps.cash_tbill_yield_pct.toFixed(1)}%/ปี`,
        tone: 'blue'
      }
    ];

    document.getElementById('waccKpiGrid').innerHTML = kpis.map((k) => `
      <div class="kpi-card">
        <span class="kpi-label">${escapeHtml(k.label)}</span>
        <div class="kpi-value num tone-${k.tone}" style="font-size:1.35rem">${escapeHtml(k.value)}</div>
        <p class="kpi-sub">${escapeHtml(k.sub)}</p>
      </div>
    `).join('');

    renderWaccAndRoiCharts();
    renderIndicatorsTable();
  }

  function renderWaccAndRoiCharts() {
    destroyChart('waccSpread');
    destroyChart('roiPlan');
    const c = getChartColors();
    const list = STATE.waccChartScope === 'all10' ? allStocks() : STATE.data.core_portfolio;

    // Chart 1: ROIC vs WACC (or Bank ROE vs Ke) + Economic Spread
    const ctx1 = document.getElementById('waccSpreadChart').getContext('2d');
    STATE.charts.waccSpread = new Chart(ctx1, {
      type: 'bar',
      data: {
        labels: list.map((s) => (s.is_bank ? `${s.symbol} (Bank)` : s.symbol)),
        datasets: [
          {
            label: 'ผลตอบแทนทุน (ROIC หรือ Bank ROE %)',
            data: list.map((s) => (s.is_bank ? s.cost_of_capital.roe_pct : s.cost_of_capital.roic_pct)),
            backgroundColor: 'rgba(13, 148, 136, 0.85)',
            borderRadius: 5
          },
          {
            label: 'ต้นทุนทุน (WACC หรือ Bank Ke %)',
            data: list.map((s) => (s.is_bank ? s.cost_of_capital.cost_of_equity_ke_pct : s.cost_of_capital.wacc_pct)),
            backgroundColor: 'rgba(100, 116, 139, 0.72)',
            borderRadius: 5
          },
          {
            label: 'Economic Spread (%)',
            data: list.map((s) => s.cost_of_capital.economic_spread_pct),
            backgroundColor: list.map((s) => (s.cost_of_capital.economic_spread_pct >= 0 ? 'rgba(37, 99, 235, 0.85)' : 'rgba(225, 29, 72, 0.82)')),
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
              label: (item) => `${item.dataset.label}: ${fmtPct(item.raw, item.datasetIndex === 2)}`
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: c.text, font: { size: 11, weight: '700' } } },
          y: { grid: { color: c.grid }, ticks: { color: c.muted, callback: (v) => `${v}%` } }
        }
      }
    });

    // Chart 2: Expected ROI @ TP1, TP2, Consensus 1Y
    const ctx2 = document.getElementById('roiPlanChart').getContext('2d');
    STATE.charts.roiPlan = new Chart(ctx2, {
      type: 'bar',
      data: {
        labels: list.map((s) => s.symbol),
        datasets: [
          {
            label: 'ROI @ TP1 (+ปันผล 6M)',
            data: list.map((s) => calcPlanRoiPct(s, s.trade_plan?.take_profit_1_usd, 0.5)),
            backgroundColor: 'rgba(37, 99, 235, 0.85)',
            borderRadius: 5
          },
          {
            label: 'ROI @ TP2 (+ปันผล 6M)',
            data: list.map((s) => calcPlanRoiPct(s, s.trade_plan?.take_profit_2_usd, 0.5)),
            backgroundColor: 'rgba(5, 150, 105, 0.88)',
            borderRadius: 5
          },
          {
            label: 'Expected 1Y Total Return (Consensus)',
            data: list.map((s) => s.valuation?.expected_1y_total_return_pct ?? null),
            backgroundColor: 'rgba(124, 58, 237, 0.78)',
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
              label: (item) => (item.raw === null ? `${item.dataset.label}: ไม่มีแผนเทรด` : `${item.dataset.label}: ${fmtPct(item.raw, true)}`)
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

  function renderIndicatorsTable() {
    const head = document.getElementById('indicatorsTableHead');
    const body = document.getElementById('indicatorsTableBody');
    const foot = document.getElementById('indicatorsFootnote');
    const stocks = allStocks();
    const tab = STATE.indicatorTab;

    if (tab === 'wacc_roi') {
      head.innerHTML = `
        <tr>
          <th>หุ้น / สถานะ</th>
          <th class="num-col">Beta</th>
          <th class="num-col">Ke (%)</th>
          <th class="num-col">WACC (%)</th>
          <th class="num-col">ROIC / ROE</th>
          <th class="num-col">Economic Spread</th>
          <th class="num-col">ROI @ TP1</th>
          <th class="num-col">ROI @ TP2</th>
          <th class="num-col">Consensus 1Y</th>
        </tr>
      `;
      body.innerHTML = stocks.map((s) => {
        const cc = s.cost_of_capital || {};
        const spread = cc.economic_spread_pct;
        const tp1Roi = calcPlanRoiPct(s, s.trade_plan?.take_profit_1_usd, 0.5);
        const tp2Roi = calcPlanRoiPct(s, s.trade_plan?.take_profit_2_usd, 0.5);
        return `
          <tr class="clickable-row" data-drawer-symbol="${s.symbol}">
            <td>
              <div class="sym-head">
                <strong class="sym-code">${s.symbol}</strong>
                <span class="role-chip role-${s.role}">${getRoleLabel(s.role)}</span>
                ${s.is_bank ? '<span class="bank-badge">Bank Model</span>' : ''}
              </div>
              <div class="sym-name">${escapeHtml(s.name_th)}</div>
            </td>
            <td class="num-col num">${cc.beta != null ? cc.beta.toFixed(2) : '—'}</td>
            <td class="num-col num">${fmtPct(cc.cost_of_equity_ke_pct)}</td>
            <td class="num-col num">${s.is_bank ? '<span class="text-muted">N/A (Bank)</span>' : fmtPct(cc.wacc_pct)}</td>
            <td class="num-col num">${s.is_bank ? `ROE ${fmtPct(cc.roe_pct)}` : `ROIC ${fmtPct(cc.roic_pct)}`}</td>
            <td class="num-col num ${spread >= 0 ? 'text-emerald' : 'text-rose'}"><strong>${fmtPct(spread, true)}</strong><div class="sub-num">${escapeHtml(cc.economic_spread_basis || '')}</div></td>
            <td class="num-col num">${tp1Roi != null ? fmtPct(tp1Roi, true) : '—'}</td>
            <td class="num-col num">${tp2Roi != null ? fmtPct(tp2Roi, true) : '—'}</td>
            <td class="num-col num ${(s.valuation?.expected_1y_total_return_pct ?? 0) >= 0 ? 'text-emerald' : 'text-rose'}"><strong>${fmtPct(s.valuation?.expected_1y_total_return_pct, true)}</strong></td>
          </tr>
        `;
      }).join('');
      foot.innerHTML = `<strong>หมายเหตุ:</strong> สำหรับ <strong>JPM</strong> ซึ่งเป็นสถาบันการเงิน ใช้โมเดล <strong>Bank Model (ROE − Ke)</strong> แทน WACC/ROIC เนื่องจากเงินฝากและหนี้สินเป็นวัตถุดิบดำเนินงาน · ROI @ TP1 และ TP2 คำนวณจากทุนเฉลี่ย 3 ไม้รวมปันผลครึ่งปี`;
    } else if (tab === 'fundamental') {
      head.innerHTML = `
        <tr>
          <th>หุ้น / สถานะ</th>
          <th class="num-col">ROE</th>
          <th class="num-col">ROA</th>
          <th class="num-col">GPM</th>
          <th class="num-col">OPM</th>
          <th class="num-col">NPM</th>
          <th class="num-col">D/E</th>
          <th class="num-col">Net Debt/EBITDA</th>
          <th class="num-col">EV/EBITDA</th>
          <th class="num-col">FCF Yield</th>
          <th class="num-col">Payout</th>
        </tr>
      `;
      body.innerHTML = stocks.map((s) => {
        const ki = s.key_indicators || {};
        const naBank = (v, fn) => (v === null || v === undefined ? (s.is_bank ? '<span class="text-muted">N/A (Bank)</span>' : '—') : fn(v));
        return `
          <tr class="clickable-row" data-drawer-symbol="${s.symbol}">
            <td>
              <div class="sym-head">
                <strong class="sym-code">${s.symbol}</strong>
                <span class="role-chip role-${s.role}">${getRoleLabel(s.role)}</span>
                ${s.is_bank ? '<span class="bank-badge">Bank Model</span>' : ''}
              </div>
              <div class="sym-name">${escapeHtml(s.name_th)}</div>
            </td>
            <td class="num-col num">${fmtPct(ki.roe_pct)}</td>
            <td class="num-col num">${fmtPct(ki.roa_pct)}</td>
            <td class="num-col num">${naBank(ki.gross_margin_pct, (v) => fmtPct(v))}</td>
            <td class="num-col num">${fmtPct(ki.operating_margin_pct)}</td>
            <td class="num-col num">${fmtPct(ki.net_profit_margin_pct)}</td>
            <td class="num-col num">${naBank(ki.debt_to_equity, (v) => fmtRatio(v))}</td>
            <td class="num-col num">${naBank(ki.net_debt_to_ebitda, (v) => fmtRatio(v))}</td>
            <td class="num-col num">${naBank(ki.ev_ebitda, (v) => fmtRatio(v))}</td>
            <td class="num-col num">${naBank(ki.fcf_yield_pct, (v) => fmtPct(v))}</td>
            <td class="num-col num">${fmtPct(ki.payout_ratio_pct)}</td>
          </tr>
        `;
      }).join('');
      foot.innerHTML = `<strong>หมายเหตุ:</strong> ข้อมูลพื้นฐานอ้างอิงงบ TTM และงบดุลไตรมาสล่าสุดจาก SEC/Yahoo Finance · ค่า <code>N/A (Bank)</code> สำหรับ JPM หมายถึงตัวชี้วัดที่ไม่ใช้กับงบธนาคารพาณิชย์`;
    } else {
      head.innerHTML = `
        <tr>
          <th>หุ้น / สถานะ</th>
          <th class="num-col">ราคาปิด</th>
          <th class="num-col">EMA 20 / 50 / 200</th>
          <th class="num-col">RSI(14)</th>
          <th class="num-col">MACD / Signal / Hist</th>
          <th class="num-col">Bollinger Lower–Upper</th>
          <th class="num-col">ATR(14)</th>
          <th class="num-col">Beta 6M</th>
          <th class="num-col">ความผันผวน 6M</th>
          <th class="num-col">Max DD 6M</th>
        </tr>
      `;
      body.innerHTML = stocks.map((s) => {
        const ind = s.indicators || {};
        const macd = ind.macd || {};
        const bb = ind.bollinger_bands || {};
        const rp = s.risk_profile || {};
        return `
          <tr class="clickable-row" data-drawer-symbol="${s.symbol}">
            <td>
              <div class="sym-head">
                <strong class="sym-code">${s.symbol}</strong>
                <span class="role-chip role-${s.role}">${getRoleLabel(s.role)}</span>
              </div>
              <div class="sym-name"><span class="trend-pill ${getTrendClass(s.trend_status)}">${escapeHtml(s.trend_label_th)}</span></div>
            </td>
            <td class="num-col num"><strong>${fmtPrice(s.latest_price)}</strong></td>
            <td class="num-col num">${fmtPrice(ind.ema20)} / ${fmtPrice(ind.ema50)} / ${fmtPrice(ind.ema200)}</td>
            <td class="num-col num"><strong>${ind.rsi14 != null ? ind.rsi14.toFixed(1) : '—'}</strong></td>
            <td class="num-col num">${fmtNum(macd.macd_line, 2)} / ${fmtNum(macd.signal_line, 2)} <span class="${(macd.histogram ?? 0) >= 0 ? 'text-emerald' : 'text-rose'}">(${fmtNum(macd.histogram, 2)})</span></td>
            <td class="num-col num">${fmtPrice(bb.lower)} – ${fmtPrice(bb.upper)}</td>
            <td class="num-col num">${fmtPrice(ind.atr14)} <span class="sub-num">(${fmtPct(ind.atr14_pct)})</span></td>
            <td class="num-col num">${rp.beta_6m_realized_vs_sp500 != null ? rp.beta_6m_realized_vs_sp500.toFixed(2) : '—'}</td>
            <td class="num-col num">${fmtPct(rp.volatility_6m_ann_pct)}</td>
            <td class="num-col num text-rose">${fmtPct(rp.max_drawdown_6m_pct)}</td>
          </tr>
        `;
      }).join('');
      foot.innerHTML = `<strong>หมายเหตุ:</strong> ตัวชี้วัดเทคนิคคำนวณจากราคาปิดจริง 126–252 วันทำการถึงวันที่ ${fmtThaiDate(STATE.data.metadata.as_of_date)} · คลิกแถวใดก็ได้เพื่อเปิดดูแผนเข้าซื้อ 3 ไม้และกราฟเชิงลึก`;
    }

    body.querySelectorAll('.clickable-row').forEach((tr) => {
      tr.addEventListener('click', () => openDrawer(tr.dataset.drawerSymbol));
    });
  }

  function initWaccControls() {
    document.querySelectorAll('.wacc-scope-control .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const scope = btn.dataset.waccScope;
        STATE.waccChartScope = scope;
        document.querySelectorAll('.wacc-scope-control .seg-btn').forEach((b) => {
          const active = b.dataset.waccScope === scope;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        renderWaccAndRoiCharts();
      });
    });

    document.querySelectorAll('.ind-tabs-control .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.ind-tabs-control .seg-btn').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        STATE.indicatorTab = btn.dataset.indTab;
        renderIndicatorsTable();
      });
    });
  }

  // ---------- 4.8 FY2027E Financial Projections ----------
  function getProjectedStocks() {
    return allStocks().filter((s) => Boolean(s.financial_projection));
  }

  function renderProjectionsSection() {
    const ps = STATE.data.portfolio_summary;
    const eq = ps.fy2027e_scenario_roi_pct.equity_sleeve;
    const tot = ps.fy2027e_scenario_roi_pct.total_portfolio_with_tbill;

    // 3-Scenario Framework Cards
    document.getElementById('scenarioFrameworkGrid').innerHTML = `
      <div class="scenario-fw-card driver-card-bull">
        <div class="scenario-fw-head">
          <span class="scenario-fw-title text-emerald">🟢 สถานการณ์ดี (Bull Case)</span>
          <span class="kpi-chip chip-emerald">น้ำหนักโอกาส 25%</span>
        </div>
        <p class="scenario-fw-body">เงินเฟ้อสหรัฐฯ ชะลอลงเร็วกว่าคาด Fed ลดแรงกดดันดอกเบี้ย US 10Y ถอยต่ำกว่า 4.5% กำไรกลุ่มเทค AI/คลาวด์และการเงินเติบโตเหนือคาด พร้อมขยาย Multiple</p>
      </div>
      <div class="scenario-fw-card driver-card-base">
        <div class="scenario-fw-head">
          <span class="scenario-fw-title text-blue">🔵 สถานการณ์ปานกลาง (Base Case)</span>
          <span class="kpi-chip chip-blue">น้ำหนักโอกาส 50%</span>
        </div>
        <p class="scenario-fw-body">เศรษฐกิจสหรัฐฯ เติบโตชะลอสู่ระดับสมดุล ~2.5% (ตาม FOMC SEP) ดอกเบี้ยทรงตัวสูงชั่วคราว (Higher-for-Longer) กำไรบริษัทหลักเติบโตตาม Consensus และจ่ายปันผลสม่ำเสมอ</p>
      </div>
      <div class="scenario-fw-card driver-card-bear">
        <div class="scenario-fw-head">
          <span class="scenario-fw-title text-rose">🔴 สถานการณ์แย่ (Bear Case)</span>
          <span class="kpi-chip chip-rose">น้ำหนักโอกาส 25%</span>
        </div>
        <p class="scenario-fw-body">เงินเฟ้อหนืดต่อเนื่อง Fed จำเป็นต้องขึ้นดอกเบี้ยเพิ่ม US 10Y ทะลุ 5.25–5.50% กดดัน Valuation Multiple และต้นทุนการเงิน รวมถึงชะลอการบริโภคและการลงทุนภาคเอกชน</p>
      </div>
    `;

    // Portfolio FY2027E ROI KPIs
    const kpis = [
      { label: 'Bull Case ปี 2570 (25%)', val: fmtPct(tot.bull, true), sub: `เฉพาะส่วนหุ้น 80%: ${fmtPct(eq.bull, true)} (รวมปันผลปกติ)`, tone: 'emerald' },
      { label: 'Base Case ปี 2570 (50%)', val: fmtPct(tot.base, true), sub: `เฉพาะส่วนหุ้น 80%: ${fmtPct(eq.base, true)} (รวมปันผลปกติ)`, tone: 'blue' },
      { label: 'Bear Case ปี 2570 (25%)', val: fmtPct(tot.bear, true), sub: `เฉพาะส่วนหุ้น 80%: ${fmtPct(eq.bear, true)} (มี T-Bill 20% ช่วยพยุง)`, tone: 'rose' },
      { label: 'ถ่วงน้ำหนัก 25/50/25 (พอร์ตรวม)', val: fmtPct(tot.prob_weighted, true), sub: `เฉพาะส่วนหุ้น 80%: ${fmtPct(eq.prob_weighted, true)} · รวม T-Bill ~4.1%`, tone: 'emerald' }
    ];

    document.getElementById('projectionKpiGrid').innerHTML = kpis.map((k) => `
      <div class="kpi-card">
        <span class="kpi-label">${escapeHtml(k.label)}</span>
        <div class="kpi-value num tone-${k.tone}">${escapeHtml(k.val)}</div>
        <p class="kpi-sub">${escapeHtml(k.sub)}</p>
      </div>
    `).join('');

    renderProjectionChart();
    renderProjStockPills();
    renderProjectionCards();

    document.getElementById('projConventionsCard').innerHTML = `
      <h3 class="card-title">หมายเหตุมาตรฐานประมาณการปี 2570 (Accounting &amp; Tax Notes)</h3>
      <ul class="proj-conventions-list">
        <li>ประมาณการอ้างอิงงบ TTM และ Consensus ล่าสุด ณ ${fmtThaiDate(STATE.data.metadata.as_of_date)} โดยหุ้นที่ปิดปีงบกลางปี (เช่น MSFT ปิด มิ.ย., NVDA ปิด ม.ค., V ปิด ก.ย.) แสดงหมายเหตุรอบปีบัญชีชัดเจนในการ์ดแต่ละบริษัท</li>
        <li>Expected ROI รวมปันผลปกติ (ก่อนหักภาษี ณ ที่จ่าย 15% กรณียื่น W-8BEN) และแสดงในสกุลเงินดอลลาร์สหรัฐ ($ USD)</li>
        <li>COST และ AMZN ถูกคัดออกจากพอร์ตหลัก (Excluded) จึงไม่ได้จัดทำตารางประมาณการ 3 สถานการณ์ในส่วนนี้</li>
      </ul>
    `;
  }

  function renderProjectionChart() {
    destroyChart('projRoi');
    const stocks = getProjectedStocks();
    const c = getChartColors();
    const basis = STATE.projBasis;

    const sub = document.getElementById('projectionChartSub');
    if (sub) {
      sub.textContent = basis === 'cost'
        ? 'แสดงผลตอบแทนคาดหวังรวมปันผลปกติปี 2570 เทียบกับต้นทุนเฉลี่ยแผนซื้อ 3 ไม้ (กรณี Watchlist ใช้ราคาปิดล่าสุด)'
        : 'แสดงผลตอบแทนคาดหวังรวมปันผลปกติปี 2570 เทียบกับราคาปิด 17 ธ.ค. 2569 (ชี้ที่แท่งเพื่อดูราคาเป้าหมายและปันผล)';
    }

    const ctx = document.getElementById('projectionRoiChart').getContext('2d');
    STATE.charts.projRoi = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: stocks.map((s) => `${s.symbol}${s.role === 'watchlist' ? ' (W)' : ''}`),
        datasets: [
          {
            label: 'ดี (Bull Case)',
            data: stocks.map((s) => calcProjRoi(s, 'bull', basis)),
            backgroundColor: 'rgba(5, 150, 105, 0.86)',
            borderRadius: 5
          },
          {
            label: 'ปานกลาง (Base Case)',
            data: stocks.map((s) => calcProjRoi(s, 'base', basis)),
            backgroundColor: 'rgba(37, 99, 235, 0.86)',
            borderRadius: 5
          },
          {
            label: 'แย่ (Bear Case)',
            data: stocks.map((s) => calcProjRoi(s, 'bear', basis)),
            backgroundColor: 'rgba(225, 29, 72, 0.82)',
            borderRadius: 5
          }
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
              label: (item) => {
                const s = stocks[item.dataIndex];
                const scKey = ['bull', 'base', 'bear'][item.datasetIndex];
                const sc = s.financial_projection.scenarios[scKey];
                return `${item.dataset.label}: ${fmtPct(item.raw, true)} (FV ${fmtPrice(sc.valuation_and_roi.target_fair_value_usd)}, DPS ${fmtPrice(sc.financials.regular_dps_usd)})`;
              }
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: c.text, font: { weight: '700' } } },
          y: { grid: { color: c.grid }, ticks: { color: c.muted, callback: (v) => `${v > 0 ? '+' : ''}${v}%` } }
        }
      }
    });
  }

  function renderProjStockPills() {
    const wrap = document.getElementById('projStockPills');
    const stocks = getProjectedStocks();
    let html = `<button type="button" class="stock-pill ${STATE.projStockFilter === 'ALL' ? 'active' : ''}" data-proj-sym="ALL">แสดงครบทั้ง 8 หุ้น</button>`;
    stocks.forEach((s) => {
      html += `<button type="button" class="stock-pill ${s.role === 'core' ? 'pill-role-core' : 'pill-role-watch'} ${STATE.projStockFilter === s.symbol ? 'active' : ''}" data-proj-sym="${s.symbol}">${s.symbol}</button>`;
    });
    wrap.innerHTML = html;
    wrap.querySelectorAll('[data-proj-sym]').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.projStockFilter = btn.dataset.projSym;
        renderProjStockPills();
        renderProjectionCards();
      });
    });
  }

  function renderProjectionCards() {
    const stack = document.getElementById('projectionCardsStack');
    const stocks = getProjectedStocks().filter((s) => STATE.projStockFilter === 'ALL' || s.symbol === STATE.projStockFilter);
    const scKeys = STATE.projScenario === 'all' ? ['bull', 'base', 'bear'] : [STATE.projScenario];

    stack.innerHTML = stocks.map((s) => {
      const fp = s.financial_projection;
      const ttm = fp.baseline_ttm_actual || {};
      const cur = fp.baseline_current_fy_consensus || {};
      const pw = fp.probability_weighted_25_50_25 || {};

      const rowsHtml = scKeys.map((k) => {
        const sc = fp.scenarios[k];
        const f = sc.financials || {};
        const v = sc.valuation_and_roi || {};
        const roiCost = calcProjRoi(s, k, 'cost');
        const multLabel = s.is_bank
          ? `P/E ${fmtRatio(v.target_pe_x)} · P/BV ${fmtRatio(v.target_pbv_x)}`
          : `P/E ${fmtRatio(v.target_pe_x)}`;
        return `
          <tr class="proj-row-${k}">
            <td><strong>${escapeHtml(sc.label_th)}</strong></td>
            <td class="num">${fmtPct(f.revenue_growth_yoy_vs_base_fy_pct, true)}</td>
            <td class="num">${fmtBnUsd(f.revenue_or_operating_income_billion_usd)}</td>
            <td class="num">${fmtBnUsd(f.net_income_billion_usd)}</td>
            <td class="num">${fmtPrice(f.eps_usd)}</td>
            <td class="num">${s.is_bank ? `ROE ${fmtPct(f.roe_pct)}` : `NPM ${fmtPct(f.net_margin_pct)}`}</td>
            <td class="num">${fmtPrice(f.regular_dps_usd)}</td>
            <td class="num">${multLabel}</td>
            <td class="num"><strong>${fmtPrice(v.target_fair_value_usd)}</strong></td>
            <td class="num ${(v.expected_roi_from_close_pct ?? 0) >= 0 ? 'text-emerald' : 'text-rose'}"><strong>${fmtPct(v.expected_roi_from_close_pct, true)}</strong></td>
            <td class="num ${(roiCost ?? 0) >= 0 ? 'text-emerald' : 'text-rose'}">${s.trade_plan ? fmtPct(roiCost, true) : '—'}</td>
          </tr>
        `;
      }).join('');

      const driversHtml = scKeys.map((k) => {
        const sc = fp.scenarios[k];
        const kd = sc.key_drivers_th || {};
        return `
          <div class="driver-card driver-card-${k}">
            <div class="driver-card-title">${escapeHtml(sc.label_th)}</div>
            <p class="driver-line"><strong>การเติบโต:</strong> ${escapeHtml(kd.growth_driver)}</p>
            <p class="driver-line"><strong>อัตรากำไร:</strong> ${escapeHtml(kd.margin_driver)}</p>
            <p class="driver-line"><strong>การประเมินมูลค่า:</strong> ${escapeHtml(kd.multiple_driver)}</p>
          </div>
        `;
      }).join('');

      return `
        <article class="proj-stock-card">
          <div class="proj-stock-head">
            <div>
              <div class="sym-head">
                <strong class="sym-code">${s.symbol}</strong>
                <span class="role-chip role-${s.role}">${getRoleLabel(s.role)}</span>
                ${s.is_bank ? '<span class="bank-badge">Bank Model</span>' : ''}
                <span class="sub-num">${escapeHtml(fp.projection_fy_label)}</span>
              </div>
              <div class="sym-name">${escapeHtml(s.name_th)} · ราคาล่าสุด <span class="num">${fmtPrice(s.latest_price)}</span></div>
            </div>
            <div class="proj-head-right">
              <div class="sub-num">ถ่วงน้ำหนัก 25/50/25: <strong class="num text-emerald">${fmtPrice(pw.expected_fair_value_usd)} (${fmtPct(pw.expected_roi_from_close_pct, true)})</strong></div>
              <button type="button" class="btn-outline-sm" data-drawer-symbol="${s.symbol}">เปิด Detail Drawer ↗</button>
            </div>
          </div>

          <div class="proj-baseline-strip">
            <div class="baseline-box">
              <span class="baseline-box-title">ฐานงบจริง TTM ล่าสุด</span>
              <div class="baseline-metrics num">
                <span>${escapeHtml(fp.revenue_label_th)}: <strong>${fmtBnUsd(ttm.revenue_billion_usd)}</strong></span>
                <span>กำไรสุทธิ: <strong>${fmtBnUsd(ttm.net_income_billion_usd)}</strong></span>
                <span>EPS: <strong>${fmtPrice(ttm.eps_usd)}</strong></span>
                <span>${s.is_bank ? `ROE ${fmtPct(ttm.roe_pct)}` : `NPM ${fmtPct(ttm.net_margin_pct)}`}</span>
              </div>
            </div>
            <div class="baseline-box">
              <span class="baseline-box-title">ฐานปีปัจจุบัน (${escapeHtml(cur.period_label || fp.base_fy_label)})</span>
              <div class="baseline-metrics num">
                <span>รายได้: <strong>${fmtBnUsd(cur.revenue_billion_usd)}</strong></span>
                <span>กำไรสุทธิ: <strong>${fmtBnUsd(cur.net_income_billion_usd)}</strong></span>
                <span>EPS: <strong>${fmtPrice(cur.eps_usd)}</strong></span>
                <span>DPS: <strong>${fmtPrice(cur.regular_dps_usd)}</strong></span>
              </div>
            </div>
          </div>

          <div class="table-wrap">
            <table class="proj-table">
              <thead>
                <tr>
                  <th>สถานการณ์ (${escapeHtml(fp.projection_fy_label)})</th>
                  <th>รายได้ YoY</th>
                  <th>รายได้รวม</th>
                  <th>กำไรสุทธิ</th>
                  <th>EPS</th>
                  <th>${s.is_bank ? 'ROE' : 'NPM'}</th>
                  <th>ปันผล/หุ้น</th>
                  <th>Target Multiple</th>
                  <th>ราคาเป้าหมาย</th>
                  <th>ROI เทียบราคาปิด</th>
                  <th>ROI เทียบทุน 3 ไม้</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>

          <div class="proj-drivers-grid ${scKeys.length === 1 ? 'single-col' : ''}">
            ${driversHtml}
          </div>

          ${fp.fiscal_year_note_th ? `<div class="proj-note-strip"><strong>หมายเหตุรอบปีบัญชี:</strong> ${escapeHtml(fp.fiscal_year_note_th)}</div>` : ''}
        </article>
      `;
    }).join('');

    stack.querySelectorAll('[data-drawer-symbol]').forEach((btn) => {
      btn.addEventListener('click', () => openDrawer(btn.dataset.drawerSymbol));
    });
  }

  function initProjectionControls() {
    document.querySelectorAll('.proj-basis-control .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.proj-basis-control .seg-btn').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        STATE.projBasis = btn.dataset.projBasis;
        renderProjectionChart();
      });
    });

    document.querySelectorAll('.proj-scenario-filter .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.proj-scenario-filter .seg-btn').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        STATE.projScenario = btn.dataset.projScenario;
        renderProjectionCards();
      });
    });
  }

  // ---------- 5. Watchlist & Excluded ----------
  function renderWatchlistAndExcluded() {
    const buildCard = (s, type) => `
      <article class="compare-card compare-card-${type}">
        <div class="compare-card-head">
          <div>
            <div class="sym-head">
              <strong class="sym-code">${s.symbol}</strong>
              <span class="role-chip role-${s.role}">${getRoleLabel(s.role)}</span>
            </div>
            <div class="sym-name">${escapeHtml(s.name_th)} · ${escapeHtml(s.sector_th)}</div>
          </div>
          <div class="text-right">
            <strong class="num price-lg">${fmtPrice(s.latest_price)}</strong>
            <div><span class="trend-pill ${getTrendClass(s.trend_status)}">${escapeHtml(s.trend_label_th)}</span></div>
          </div>
        </div>
        <div class="compare-metrics num">
          <span>คะแนน <strong>${s.fundamental_score_100.toFixed(1)}</strong></span>
          <span>Fwd P/E <strong>${fmtRatio(s.valuation.pe_forward)}</strong></span>
          <span>ปันผล <strong>${fmtPct(s.valuation.regular_dividend_yield_pct)}</strong></span>
          <span>1Y Return <strong>${fmtPct(s.valuation.expected_1y_total_return_pct, true)}</strong></span>
        </div>
        <p class="compare-body"><strong>เหตุผล PM:</strong> ${escapeHtml(s.pm_rationale_th)}</p>
        <p class="compare-body"><strong>เงื่อนไข/จังหวะ:</strong> ${escapeHtml(s.entry_timing_th)}</p>
        <button type="button" class="btn-outline-sm" data-drawer-symbol="${s.symbol}">ดูข้อมูลเชิงลึก &amp; กราฟ 6 เดือน ↗</button>
      </article>
    `;

    const wGrid = document.getElementById('watchlistGrid');
    const eGrid = document.getElementById('excludedGrid');
    wGrid.innerHTML = STATE.data.watchlist.map((s) => buildCard(s, 'watch')).join('');
    eGrid.innerHTML = STATE.data.excluded.map((s) => buildCard(s, 'excl')).join('');

    document.querySelectorAll('#watchlist [data-drawer-symbol]').forEach((btn) => {
      btn.addEventListener('click', () => openDrawer(btn.dataset.drawerSymbol));
    });
  }

  // ---------- 6. Dynamic Cash Policy, Risk Rules, PM Warnings, Roadmap & XD Calendar ----------
  function renderCashPolicy() {
    const list = document.getElementById('cashPolicyList');
    const policies = STATE.data.dynamic_cash_policy || [];
    list.innerHTML = policies.map((p) => {
      const cashUsd = STATE.budget * (p.target_cash_pct / 100);
      const isCurrent = p.level === 2;
      return `
        <div class="cash-policy-item ${isCurrent ? 'policy-active' : ''}">
          <div class="policy-top">
            <strong>${escapeHtml(p.regime_name)} ${isCurrent ? '<span class="kpi-chip chip-blue">สถานะปัจจุบัน</span>' : ''}</strong>
            <span class="policy-split num">หุ้น ${p.target_equity_pct}% / T-Bill ${p.target_cash_pct}% (${fmtUsd(cashUsd)})</span>
          </div>
          <div class="policy-cond"><strong>เงื่อนไข:</strong> ${escapeHtml(p.trigger_condition)}</div>
          <div class="policy-action">${escapeHtml(p.action_th)}</div>
        </div>
      `;
    }).join('');
  }

  function renderRiskAndRoadmap() {
    renderCashPolicy();

    document.getElementById('riskRulesList').innerHTML = (STATE.data.risk_management_rules || [])
      .map((r) => `<li>${escapeHtml(r)}</li>`).join('');

    document.getElementById('pmWarningsList').innerHTML = (STATE.data.pm_critical_warnings_th || [])
      .map((w) => `<li>${escapeHtml(w)}</li>`).join('');

    document.getElementById('roadmapGrid').innerHTML = (STATE.data.execution_roadmap_6m || [])
      .map((item, idx) => `
        <div class="timeline-card">
          <div class="timeline-step">ระยะที่ ${idx + 1}</div>
          <strong class="timeline-period">${escapeHtml(item.period)}</strong>
          <p class="timeline-desc">${escapeHtml(item.focus)}</p>
        </div>
      `).join('');

    document.getElementById('xdCalendarGrid').innerHTML = STATE.data.core_portfolio.map((s) => `
      <div class="xd-card">
        <div class="xd-top">
          <strong class="sym-code">${s.symbol}</strong>
          <span class="num text-emerald"><strong>${fmtPct(s.valuation.regular_dividend_yield_pct)}</strong></span>
        </div>
        <p class="xd-desc">${escapeHtml(s.valuation.next_ex_dividend_6m || 'จ่ายปันผลรายไตรมาส')}</p>
      </div>
    `).join('');
  }

  // ---------- 7. Macro Backdrop, Glossary & Sources ----------
  function renderMacroAndSources() {
    const mb = STATE.data.macro_backdrop;
    const fp = mb.fed_policy;
    const gdp = mb.gdp;
    const inf = mb.inflation;
    const vp = mb.valuation_parameters;
    const tnx = mb.market_benchmarks.us_10y_treasury;

    const cards = [
      {
        title: 'อัตราดอกเบี้ยนโยบาย Fed',
        val: fp.current_target_range_pct,
        sub: `Dot Plot ปลายปี 2570: ${fp.dot_plot_sep_dec2026.median_rate_2027_pct}% · ประชุมถัดไป ${fp.next_fomc_meeting}`,
        detail: fp.last_decision_summary_th
      },
      {
        title: 'GDP สหรัฐฯ จริง (Q3/2569)',
        val: `+${gdp.q3_2026_real_gdp_annualized_pct.toFixed(1)}%`,
        sub: `คาดการณ์ FOMC ปี 2570: ${gdp.fomc_2027_median_gdp_pct.toFixed(1)}%`,
        detail: gdp.summary_th
      },
      {
        title: 'เงินเฟ้อสหรัฐฯ (Core PCE / CPI)',
        val: `${inf.oct_2026_core_pce_yoy_pct.toFixed(1)}% / ${inf.nov_2026_headline_cpi_yoy_pct.toFixed(1)}%`,
        sub: `Core CPI พ.ย.: ${inf.nov_2026_core_cpi_yoy_pct.toFixed(1)}% YoY · เป้า Fed 2.0%`,
        detail: inf.summary_th
      },
      {
        title: 'พันธบัตรสหรัฐฯ 10 ปี & ERP',
        val: `Rf ${tnx.latest_yield_pct.toFixed(2)}% · ERP ${vp.damodaran_us_implied_erp_pct.toFixed(2)}%`,
        sub: `กรอบ 52W US 10Y: ${tnx.week52_low_pct.toFixed(2)}%–${tnx.week52_high_pct.toFixed(2)}%`,
        detail: 'ใช้เป็นพารามิเตอร์มาตรฐาน CAPM/WACC จาก Yahoo Finance (^TNX) และ Prof. Damodaran (NYU Stern)'
      }
    ];

    document.getElementById('macroGrid').innerHTML = cards.map((k) => `
      <div class="macro-card">
        <span class="macro-label">${escapeHtml(k.title)}</span>
        <strong class="macro-val num">${escapeHtml(k.val)}</strong>
        <div class="macro-sub">${escapeHtml(k.sub)}</div>
        <p class="macro-detail">${escapeHtml(k.detail)}</p>
      </div>
    `).join('');

    document.getElementById('macroRisksList').innerHTML = (mb.key_risks_th || [])
      .map((r) => `<li>${escapeHtml(r)}</li>`).join('');

    document.getElementById('glossaryGrid').innerHTML = (STATE.data.glossary_th || [])
      .map((g) => `
        <div class="glossary-item">
          <strong class="glossary-term">${escapeHtml(g.term)}</strong>
          <p class="glossary-def">${escapeHtml(g.meaning)}</p>
        </div>
      `).join('');

    document.getElementById('sourcesList').innerHTML = (STATE.data.sources || [])
      .map((src) => `
        <li>
          <a href="${escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(src.name)} ↗</a>
          <div class="sub-num">${escapeHtml(src.scope)}</div>
        </li>
      `).join('');

    document.getElementById('teamList').innerHTML = (STATE.data.metadata.team || [])
      .map((t) => `
        <li>
          <strong>${escapeHtml(t.role)}</strong>
          <div class="sub-num">${escapeHtml(t.responsibility)}</div>
        </li>
      `).join('');
  }

  // ---------- Slide-Over Detail Drawer ----------
  function openDrawer(symbol) {
    const s = findStock(symbol);
    if (!s) return;
    STATE.activeDrawerSymbol = symbol;

    const drawer = document.getElementById('stockDrawer');
    const backdrop = document.getElementById('drawerBackdrop');
    const badges = document.getElementById('drawerBadges');
    const title = document.getElementById('drawerTitle');
    const sub = document.getElementById('drawerSubtitle');
    const body = document.getElementById('drawerBody');

    badges.innerHTML = `
      <span class="role-chip role-${s.role}">${getRoleLabel(s.role)}</span>
      <span class="trend-pill ${getTrendClass(s.trend_status)}">${escapeHtml(s.trend_label_th)}</span>
      ${s.is_bank ? '<span class="bank-badge">Bank Model</span>' : ''}
      ${s.weight_pct > 0 ? `<span class="pill-weight num">น้ำหนัก ${s.weight_pct}% (${fmtUsd(STATE.budget * (s.weight_pct / 100))})</span>` : ''}
    `;
    title.textContent = `${s.symbol} — ${s.name_th}`;
    sub.textContent = `${s.name_en} · ${s.sector_th} · ราคาล่าสุด ${fmtPrice(s.latest_price)} (${fmtThaiDate(s.price_date)})`;

    const tp = s.trade_plan;
    const val = s.valuation || {};
    const cc = s.cost_of_capital || {};
    const ki = s.key_indicators || {};
    const ind = s.indicators || {};
    const macd = ind.macd || {};
    const bb = ind.bollinger_bands || {};
    const fp = s.financial_projection;

    const allocUsd = STATE.budget * ((s.weight_pct || 0) / 100);
    const tradePlanHtml = tp ? `
      <div class="drawer-section">
        <h3>แผนเข้าซื้อ 3 ไม้ &amp; เป้าหมายราคา</h3>
        <div class="drawer-kv-grid num">
          <div><span>ทุนเฉลี่ยแผน</span><strong>${fmtPrice(tp.planned_avg_entry_usd)}</strong></div>
          <div><span>Stop Loss</span><strong class="text-rose">${fmtPrice(tp.stop_loss_usd)} (${fmtPct(tp.risk_from_avg_entry_pct)})</strong></div>
          <div><span>TP1 (R:R ${tp.rr_tp1.toFixed(2)}x)</span><strong class="text-blue">${fmtPrice(tp.take_profit_1_usd)}</strong></div>
          <div><span>TP2 (R:R ${tp.rr_tp2.toFixed(2)}x)</span><strong class="text-emerald">${fmtPrice(tp.take_profit_2_usd)}</strong></div>
        </div>
        <div class="drawer-tranches">
          ${(tp.entry_tranches || []).map((t) => `
            <div class="drawer-tranche-item">
              <strong>ไม้ ${t.tranche} (${t.allocation_pct}%${allocUsd > 0 ? ` · ${fmtUsd(allocUsd * (t.allocation_pct / 100))}` : ''}):</strong>
              <span class="num">${fmtPrice(t.price_zone[0])} – ${fmtPrice(t.price_zone[1])}</span>
              <div class="sub-num">${escapeHtml(t.note)}</div>
            </div>
          `).join('')}
        </div>
        <p class="drawer-note"><strong>เหตุผล Stop Loss:</strong> ${escapeHtml(tp.stop_loss_basis_th)}</p>
        <p class="drawer-note"><strong>เหตุผล TP1 / TP2:</strong> ${escapeHtml(tp.take_profit_1_basis_th)} · ${escapeHtml(tp.take_profit_2_basis_th)}</p>
      </div>
    ` : '';

    const projHtml = fp ? `
      <div class="drawer-section">
        <h3>ประมาณการปี 2570 (${escapeHtml(fp.projection_fy_label)}) — 3 สถานการณ์</h3>
        <div class="table-wrap">
          <table class="drawer-proj-table">
            <thead>
              <tr><th>สถานการณ์</th><th>รายได้</th><th>กำไรสุทธิ</th><th>EPS</th><th>DPS</th><th>เป้าหมาย</th><th>ROI ปิด</th></tr>
            </thead>
            <tbody>
              ${['bull', 'base', 'bear'].map((k) => {
                const sc = fp.scenarios[k];
                return `
                  <tr>
                    <td><strong>${k === 'bull' ? 'ดี (Bull)' : k === 'base' ? 'กลาง (Base)' : 'แย่ (Bear)'}</strong></td>
                    <td class="num">${fmtBnUsd(sc.financials.revenue_or_operating_income_billion_usd)}</td>
                    <td class="num">${fmtBnUsd(sc.financials.net_income_billion_usd)}</td>
                    <td class="num">${fmtPrice(sc.financials.eps_usd)}</td>
                    <td class="num">${fmtPrice(sc.financials.regular_dps_usd)}</td>
                    <td class="num"><strong>${fmtPrice(sc.valuation_and_roi.target_fair_value_usd)}</strong></td>
                    <td class="num ${sc.valuation_and_roi.expected_roi_from_close_pct >= 0 ? 'text-emerald' : 'text-rose'}"><strong>${fmtPct(sc.valuation_and_roi.expected_roi_from_close_pct, true)}</strong></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
        <p class="drawer-note"><strong>Base Drivers:</strong> ${escapeHtml(fp.scenarios.base.key_drivers_th.growth_driver)}</p>
      </div>
    ` : `
      <div class="drawer-section">
        <h3>ประมาณการปี 2570</h3>
        <p class="drawer-note">หุ้นนี้อยู่ในกลุ่มคัดออก (Excluded) จึงไม่จัดทำตาราง Financial Projection 3 สถานการณ์</p>
      </div>
    `;

    body.innerHTML = `
      <div class="drawer-section">
        <h3>กราฟราคาย้อนหลัง 6 เดือน (126 วันทำการ)</h3>
        <div class="chart-box chart-box-sm"><canvas id="drawerStockChart"></canvas></div>
      </div>

      ${tradePlanHtml}

      <div class="drawer-section">
        <h3>ต้นทุนทุน (${s.is_bank ? 'Bank Model: ROE − Ke' : 'WACC / ROIC'}) &amp; ตัวชี้วัดสำคัญ</h3>
        <div class="drawer-kv-grid num">
          <div><span>Ke (CAPM)</span><strong>${fmtPct(cc.cost_of_equity_ke_pct)}</strong></div>
          <div><span>WACC</span><strong>${s.is_bank ? 'N/A (Bank)' : fmtPct(cc.wacc_pct)}</strong></div>
          <div><span>${s.is_bank ? 'ROE' : 'ROIC'}</span><strong>${s.is_bank ? fmtPct(cc.roe_pct) : fmtPct(cc.roic_pct)}</strong></div>
          <div><span>Spread (${escapeHtml(cc.economic_spread_basis)})</span><strong class="${(cc.economic_spread_pct ?? 0) >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(cc.economic_spread_pct, true)}</strong></div>
          <div><span>P/E · Fwd P/E</span><strong>${fmtRatio(val.pe_trailing)} · ${fmtRatio(val.pe_forward)}</strong></div>
          <div><span>Consensus Mean</span><strong>${fmtPrice(val.consensus_target_mean_usd)} (${fmtPct(val.consensus_upside_pct, true)})</strong></div>
          <div><span>ปันผลปกติ (ก่อนภาษี)</span><strong class="text-emerald">${fmtPct(val.regular_dividend_yield_pct)}</strong></div>
          <div><span>FCF Yield / OPM</span><strong>${s.is_bank ? 'N/A' : fmtPct(ki.fcf_yield_pct)} / ${fmtPct(ki.operating_margin_pct)}</strong></div>
          <div><span>EMA 20/50/200</span><strong>${fmtPrice(ind.ema20)} / ${fmtPrice(ind.ema50)} / ${fmtPrice(ind.ema200)}</strong></div>
          <div><span>RSI(14) · ATR</span><strong>${ind.rsi14 != null ? ind.rsi14.toFixed(1) : '—'} · ${fmtPrice(ind.atr14)}</strong></div>
          <div><span>MACD / Signal</span><strong>${fmtNum(macd.macd_line, 2)} / ${fmtNum(macd.signal_line, 2)}</strong></div>
          <div><span>Bollinger Band</span><strong>${fmtPrice(bb.lower)} – ${fmtPrice(bb.upper)}</strong></div>
        </div>
        <p class="drawer-note">${escapeHtml(cc.notes)}</p>
      </div>

      ${projHtml}

      <div class="drawer-section">
        <h3>เหตุผล PM, ปัจจัยหนุน และความเสี่ยงหลัก</h3>
        <p class="drawer-note"><strong>มุมมอง PM:</strong> ${escapeHtml(s.pm_rationale_th)}</p>
        <p class="drawer-note"><strong>จังหวะเข้าลงทุน:</strong> ${escapeHtml(s.entry_timing_th)}</p>
        ${(s.catalysts_6m || []).length ? `<div class="drawer-list-title text-emerald">ปัจจัยหนุน 6 เดือน:</div><ul class="drawer-list">${s.catalysts_6m.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>` : ''}
        ${(s.key_risks || []).length ? `<div class="drawer-list-title text-rose">ความเสี่ยงที่ต้องเฝ้าระวัง:</div><ul class="drawer-list">${s.key_risks.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>` : ''}
      </div>
    `;

    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    backdrop.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    renderDrawerChart(s);
  }

  function renderDrawerChart(stock) {
    destroyChart('drawerStock');
    const canvas = document.getElementById('drawerStockChart');
    if (!canvas) return;
    const c = getChartColors();
    const series = stock.daily_close_6m || [];
    const datasets = [{
      label: `ราคาปิด ${stock.symbol}`,
      data: series.map((p) => p.close),
      borderColor: '#0f4c81',
      borderWidth: 2.2,
      tension: 0.18,
      pointRadius: 0
    }];
    if (stock.trade_plan) {
      datasets.push({
        label: 'ทุนเฉลี่ย 3 ไม้',
        data: series.map(() => stock.trade_plan.planned_avg_entry_usd),
        borderColor: '#d97706',
        borderWidth: 1.4,
        borderDash: [5, 4],
        pointRadius: 0
      });
      datasets.push({
        label: 'Stop Loss',
        data: series.map(() => stock.trade_plan.stop_loss_usd),
        borderColor: '#e11d48',
        borderWidth: 1.4,
        borderDash: [3, 3],
        pointRadius: 0
      });
      datasets.push({
        label: 'TP1',
        data: series.map(() => stock.trade_plan.take_profit_1_usd),
        borderColor: '#2563eb',
        borderWidth: 1.4,
        borderDash: [5, 4],
        pointRadius: 0
      });
    }

    STATE.charts.drawerStock = new Chart(canvas.getContext('2d'), {
      type: 'line',
      data: { labels: series.map((p) => fmtShortDate(p.date)), datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: c.text, boxWidth: 10, font: { size: 10 } } },
          tooltip: {
            backgroundColor: c.tooltipBg,
            callbacks: {
              title: (items) => fmtThaiDate(series[items[0].dataIndex]?.date),
              label: (item) => `${item.dataset.label}: ${fmtPrice(item.raw)}`
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: c.muted, maxTicksLimit: 6, font: { size: 10 } } },
          y: { grid: { color: c.grid }, ticks: { color: c.muted, callback: (v) => `$${Number(v).toFixed(0)}`, font: { size: 10 } } }
        }
      }
    });
  }

  function closeDrawer() {
    const drawer = document.getElementById('stockDrawer');
    const backdrop = document.getElementById('drawerBackdrop');
    STATE.activeDrawerSymbol = null;
    destroyChart('drawerStock');
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    backdrop.classList.add('hidden');
    document.body.style.overflow = '';
    window.dispatchEvent(new CustomEvent('us-plan-drawer-closed'));
  }

  function initDrawer() {
    document.getElementById('drawerCloseBtn')?.addEventListener('click', closeDrawer);
    document.getElementById('drawerBackdrop')?.addEventListener('click', closeDrawer);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.getElementById('stockDrawer')?.classList.contains('open')) {
        closeDrawer();
      }
    });
  }

  // Expose shared utilities for strategies.js
  window.US_PLAN_SHARED = {
    escapeHtml,
    fmtUsd,
    fmtPrice,
    fmtNum,
    fmtPct,
    fmtRatio,
    fmtBnUsd,
    fmtMUsd,
    fmtThaiDate,
    fmtShortDate,
    getChartColors,
    closeDrawer,
    openCustomDrawer({ badgesHtml, title, subtitle, bodyHtml }) {
      STATE.activeDrawerSymbol = null;
      destroyChart('drawerStock');
      const drawer = document.getElementById('stockDrawer');
      const backdrop = document.getElementById('drawerBackdrop');
      document.getElementById('drawerBadges').innerHTML = badgesHtml || '';
      document.getElementById('drawerTitle').textContent = title || '—';
      document.getElementById('drawerSubtitle').textContent = subtitle || '';
      document.getElementById('drawerBody').innerHTML = bodyHtml || '';
      drawer.classList.add('open');
      drawer.setAttribute('aria-hidden', 'false');
      backdrop.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    }
  };

  // ---------- Bootstrap ----------
  async function boot() {
    initTheme();
    initMobileNav();
    initCalculator();
    initPriceChartToggle();
    initExplorerControls();
    initSortControl();
    initWaccControls();
    initProjectionControls();
    initDrawer();

    try {
      const res = await fetch('./data/us_pm_final_plan.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      STATE.data = await res.json();

      renderHero();
      renderMediumPortfolioNote();
      renderKpis();
      renderCharts();
      renderExplorerSelector();
      renderStockPriceExplorer();
      renderCoreMiniCharts();
      updateBudgetViews();
      renderWaccSection();
      renderProjectionsSection();
      renderWatchlistAndExcluded();
      renderRiskAndRoadmap();
      renderMacroAndSources();
    } catch (err) {
      const box = document.getElementById('loadError');
      if (box) {
        box.classList.remove('hidden');
        box.textContent = `ไม่สามารถโหลดข้อมูลแผนลงทุนระยะกลางได้ (./data/us_pm_final_plan.json): ${err.message}`;
      }
      console.error('Failed to load us_pm_final_plan.json:', err);
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
