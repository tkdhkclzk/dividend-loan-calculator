/* 배당 ETF · 대출이자 현금흐름 계산기 (KO / EN / JA)
 * 정적 웹 앱 — 모든 계산은 브라우저에서만 이루어지며 서버로 아무것도 전송하지 않습니다.
 * 언어는 <html lang="..."> 값으로 결정됩니다. (ko=기본, en, ja)
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------- constants
  var STORAGE_KEY = 'dividend-loan-calculator:v1';
  var THEME_KEY = 'dividend-loan-calculator:theme';
  var TAX_RATE = 0.154;
  var FIN_LIMIT = 20000000; // 금융소득종합과세 기준: 연 2,000만 원 (KRW 20,000,000)
  var FX_STRESS = 0.10; // 환율 +10% 스트레스
  var MAX_SLOTS = 5;
  var LOAN_SLIDER_MAX = 3000000;

  var LANG = (document.documentElement.lang || 'ko').toLowerCase().slice(0, 2);
  if (LANG !== 'en' && LANG !== 'ja') LANG = 'ko';

  // ---------------------------------------------------------------- i18n
  var DICT = {
    ko: {
      locale: 'ko-KR',
      status: { pos: '여유', neg: '부족', zero: '본전' },
      holding: function (n) { return '종목 ' + n; },
      slotCount: function (n, max) { return n + '/' + max + '개'; },
      addSlot: '+ 종목 추가',
      addSlotMax: '종목은 최대 5개까지 추가할 수 있어요',
      presetApplied: function (label) { return label + ' 프리셋을 적용했어요 (참고 수치)'; },
      exampleLoaded: '예시 데이터를 불러왔어요',
      resetDone: '초기화했어요',
      resetConfirm: '입력한 내용을 모두 지우고 처음 상태로 돌아갈까요?',
      copyOk: '요약 텍스트를 복사했어요',
      copyFail: '복사에 실패했어요. 화면의 값을 직접 선택해 복사해 주세요.',
      preTaxYield: function (pct) { return '세전 ' + pct + '% 기준'; },
      preTaxAmount: function (amt) { return '세전 ' + amt; },
      finNoIncome: function (limit) { return '기준까지 ' + limit + ' 여유'; },
      finWithin: function (remaining, pct) { return '기준까지 ' + remaining + ' 여유 (' + pct + '% 사용)'; },
      finOver: function (excess, pct) { return '기준을 ' + excess + ' 초과 — 금융소득종합과세 대상입니다 (' + pct + '%)'; },
      breakdown: function (portfolio, other) { return '포트폴리오 과세 대상 ' + portfolio + ' + 다른 금융소득 ' + other; },
      warnText: function (excess, limit) { return ' 연 ' + limit + ' 기준을 ' + excess + ' 초과했습니다. 초과분은 다른 소득과 합산되어 종합과세될 수 있고, 건강보험료에도 영향을 줄 수 있습니다.'; },
      legendMeta: function (monthly, contrib) { return '세후 월 ' + monthly + ' · 배당 기여 ' + contrib + '%'; },
      allocAria: function (parts) { return '포트폴리오 투자 비중: ' + parts.join(', '); },
      slotFootTitle: function (annual, grossMonthly) { return '세후 연 ' + annual + ' · 세전 월 ' + grossMonthly; },
      simNet: function (amount) { return '순현금 ' + amount; },
      stickySub: function (monthly) { return '세후 월 ' + monthly; },
      yieldText: function (v) { return '연 ' + v + '%'; },
      fxTag: '환율 영향',
      taxLine: function (mode, coveredPct) {
        if (mode === 'covered') return '국내 타겟커버드콜(과세 비중 ' + coveredPct + '%)';
        if (mode === 'exempt') return '비과세';
        return '해외/일반 배당 15.4%';
      },
      summaryHead: '[배당 ETF · 대출이자 현금흐름 요약]',
      summaryTotal: function (total, exact) { return '• 총 투자금: ' + total + ' (' + exact + ')'; },
      summaryYield: function (gross, net) { return '• 가중평균 연 분배율: 세전 ' + gross + '% / 세후 ' + net + '%'; },
      summaryMonthly: function (gross, net) { return '• 월 배당: 세전 ' + gross + ' / 세후 ' + net; },
      summaryAnnual: function (gross, net) { return '• 연 배당: 세전 ' + gross + ' / 세후 ' + net; },
      summaryLoan: function (loan) { return '• 월 대출이자: ' + loan; },
      summaryNetCash: function (m, y) { return '• 월 순현금흐름: ' + m + ' (연 ' + y + ')'; },
      summaryFin: function (income, limit, gapText) { return '• 금융소득종합과세 대상(연): ' + income + ' / 기준 ' + limit + ' → ' + gapText; },
      summaryGapOver: function (excess) { return '기준 초과 ' + excess; },
      summaryGapUnder: function (remaining) { return '여유 ' + remaining; },
      summaryStress: '※ 환율 +10% 스트레스 시나리오 반영',
      summaryReinvest: function (pct, amount, cash) { return '• 재투자: 세후 월 배당의 ' + pct + '% (' + amount + ') → 재투자 후 남는 현금 ' + cash; },
      summaryPortfolio: '포트폴리오:',
      summarySlot: function (name, principal, yieldTxt, taxTxt, fxTxt) { return '- ' + name + ': ' + principal + ' · ' + yieldTxt + ' · ' + taxTxt + fxTxt; },
      summarySlotLine2: function (monthly, annual) { return '  세후 월 ' + monthly + ' / 세후 연 ' + annual; },
      summaryNoSlots: '- (등록된 종목 없음)',
      summaryDisclaimer: '※ 참고용 시뮬레이션이며 실제 분배율·환율·세액은 변동될 수 있고, 투자 권유가 아닙니다.',
      presets: [
        {
          key: 'jepq', label: 'JEPQ', ref: '약 11%', name: 'JEPQ',
          yieldPct: 11.0, taxMode: 'foreign', coveredPct: 15, fxExposed: true,
          desc: '나스닥100에 투자하며 커버드콜로 옵션 프리미엄을 받는 미국 상장 ETF (참고 분배율 약 11%)'
        },
        {
          key: 'kodex200tw', label: 'KODEX 200타겟위클리', ref: '약 23%', name: 'KODEX 200타겟위클리커버드콜',
          yieldPct: 23.0, taxMode: 'covered', coveredPct: 15, fxExposed: false,
          desc: '코스피200을 기초로 매주 옵션을 굴리는 국내 타겟 커버드콜 ETF (참고 분배율 약 23%, 변동 큼)'
        },
        {
          key: 'jepi', label: 'JEPI', ref: '약 7.5%', name: 'JEPI',
          yieldPct: 7.5, taxMode: 'foreign', coveredPct: 15, fxExposed: true,
          desc: 'S&P500 저변동성 가치주 + 커버드콜, 미국 상장 ETF (참고 분배율 약 7.5%)'
        },
        {
          key: 'schd', label: 'SCHD', ref: '약 3.8%', name: 'SCHD',
          yieldPct: 3.8, taxMode: 'foreign', coveredPct: 15, fxExposed: true,
          desc: '미국 배당성장주 ETF (참고 분배율 약 3.8%)'
        },
        {
          key: 'tiger_us_dj', label: 'TIGER 미국배당다우존스', ref: '약 1.8%', name: 'TIGER 미국배당다우존스',
          yieldPct: 1.8, taxMode: 'foreign', coveredPct: 15, fxExposed: true,
          desc: 'SCHD와 같은 지수를 추종하는 국내 상장 ETF, 환율 영향 있음 (참고 분배율 약 1.8%)'
        },
        {
          key: 'qld', label: 'QLD', ref: '0% · 성장형', name: 'QLD (성장/무배당)',
          yieldPct: 0, taxMode: 'foreign', coveredPct: 15, fxExposed: false,
          desc: '나스닥100 2배 레버리지 성장형 ETF로 분배금이 거의 없음'
        }
      ]
    },

    en: {
      locale: 'en-US',
      status: { pos: 'Surplus', neg: 'Shortfall', zero: 'Break-even' },
      holding: function (n) { return 'Holding ' + n; },
      slotCount: function (n, max) { return n + '/' + max; },
      addSlot: '+ Add holding',
      addSlotMax: 'You can add up to 5 holdings',
      presetApplied: function (label) { return label + ' preset applied (approximate figures)'; },
      exampleLoaded: 'Example data loaded',
      resetDone: 'Reset done',
      resetConfirm: 'Clear all inputs and return to the starting state?',
      copyOk: 'Summary copied to clipboard',
      copyFail: 'Copy failed. Please select the text manually to copy.',
      preTaxYield: function (pct) { return 'pre-tax ' + pct + '%'; },
      preTaxAmount: function (amt) { return 'pre-tax ' + amt; },
      finNoIncome: function (limit) { return limit + ' of headroom to the limit'; },
      finWithin: function (remaining, pct) { return remaining + ' of headroom (' + pct + '% used)'; },
      finOver: function (excess, pct) { return 'Over the limit by ' + excess + ' — subject to comprehensive taxation (' + pct + '%)'; },
      breakdown: function (portfolio, other) { return 'Portfolio taxable ' + portfolio + ' + other financial income ' + other; },
      warnText: function (excess, limit) { return ' You are ' + excess + ' above the ' + limit + ' annual limit. The excess may be combined with other income for progressive taxation and can affect health insurance premiums.'; },
      legendMeta: function (monthly, contrib) { return 'After-tax ' + monthly + '/mo · ' + contrib + '% of dividends'; },
      allocAria: function (parts) { return 'Portfolio allocation by investment: ' + parts.join(', '); },
      slotFootTitle: function (annual, grossMonthly) { return 'After-tax ' + annual + '/yr · pre-tax ' + grossMonthly + '/mo'; },
      simNet: function (amount) { return 'Net ' + amount; },
      stickySub: function (monthly) { return 'After-tax ' + monthly + '/mo'; },
      yieldText: function (v) { return v + '% p.a.'; },
      fxTag: 'FX-exposed',
      taxLine: function (mode, coveredPct) {
        if (mode === 'covered') return 'Korean target covered call (taxable share ' + coveredPct + '%)';
        if (mode === 'exempt') return 'Tax-exempt';
        return 'Foreign / ordinary dividend 15.4%';
      },
      summaryHead: '[Dividend ETF · Loan Interest Cash Flow Summary]',
      summaryTotal: function (total, exact) { return '• Total invested: ' + total + ' (' + exact + ')'; },
      summaryYield: function (gross, net) { return '• Weighted avg. annual yield: pre-tax ' + gross + '% / after-tax ' + net + '%'; },
      summaryMonthly: function (gross, net) { return '• Monthly dividends: pre-tax ' + gross + ' / after-tax ' + net; },
      summaryAnnual: function (gross, net) { return '• Annual dividends: pre-tax ' + gross + ' / after-tax ' + net; },
      summaryLoan: function (loan) { return '• Monthly loan interest: ' + loan; },
      summaryNetCash: function (m, y) { return '• Monthly net cash flow: ' + m + ' (annual ' + y + ')'; },
      summaryFin: function (income, limit, gapText) { return '• Taxable financial income (annual): ' + income + ' / limit ' + limit + ' → ' + gapText; },
      summaryGapOver: function (excess) { return 'over the limit by ' + excess; },
      summaryGapUnder: function (remaining) { return remaining + ' of headroom'; },
      summaryStress: '※ +10% FX stress scenario applied',
      summaryReinvest: function (pct, amount, cash) { return '• Reinvestment: ' + pct + '% of after-tax monthly dividends (' + amount + ') → cash left after reinvesting ' + cash; },
      summaryPortfolio: 'Portfolio:',
      summarySlot: function (name, principal, yieldTxt, taxTxt, fxTxt) { return '- ' + name + ': ' + principal + ' · ' + yieldTxt + ' · ' + taxTxt + fxTxt; },
      summarySlotLine2: function (monthly, annual) { return '  after-tax ' + monthly + '/mo / ' + annual + '/yr'; },
      summaryNoSlots: '- (no holdings)',
      summaryDisclaimer: '※ Reference simulation only. Actual yields, exchange rates and taxes may change. Not investment advice.',
      presets: [
        {
          key: 'jepq', label: 'JEPQ', ref: '~11%', name: 'JEPQ',
          yieldPct: 11.0, taxMode: 'foreign', coveredPct: 15, fxExposed: true,
          desc: 'JPMorgan Nasdaq Equity Premium Income ETF (US-listed; approx. 11% distribution yield)'
        },
        {
          key: 'kodex200tw', label: 'KODEX 200 Target Weekly', ref: '~23%', name: 'KODEX 200 Target Weekly Covered Call',
          yieldPct: 23.0, taxMode: 'covered', coveredPct: 15, fxExposed: false,
          desc: 'Korean covered-call ETF on KOSPI 200 selling weekly options (approx. 23% yield, high variability)'
        },
        {
          key: 'jepi', label: 'JEPI', ref: '~7.5%', name: 'JEPI',
          yieldPct: 7.5, taxMode: 'foreign', coveredPct: 15, fxExposed: true,
          desc: 'JPMorgan S&P 500 low-volatility covered-call ETF (US-listed; approx. 7.5% yield)'
        },
        {
          key: 'schd', label: 'SCHD', ref: '~3.8%', name: 'SCHD',
          yieldPct: 3.8, taxMode: 'foreign', coveredPct: 15, fxExposed: true,
          desc: 'Schwab US Dividend Equity ETF (approx. 3.8% yield)'
        },
        {
          key: 'tiger_us_dj', label: 'TIGER US Dividend Dow Jones', ref: '~1.8%', name: 'TIGER US Dividend Dow Jones',
          yieldPct: 1.8, taxMode: 'foreign', coveredPct: 15, fxExposed: true,
          desc: 'Korean-listed ETF tracking the same index as SCHD; exposed to FX (approx. 1.8% yield)'
        },
        {
          key: 'qld', label: 'QLD', ref: '0% · growth', name: 'QLD (Growth / No Dividend)',
          yieldPct: 0, taxMode: 'foreign', coveredPct: 15, fxExposed: false,
          desc: '2x Nasdaq-100 leveraged growth ETF with almost no distributions'
        }
      ]
    },

    ja: {
      locale: 'ja-JP',
      status: { pos: '余剰', neg: '不足', zero: '収支トン' },
      holding: function (n) { return '銘柄 ' + n; },
      slotCount: function (n, max) { return n + '/' + max + '件'; },
      addSlot: '+ 銘柄を追加',
      addSlotMax: '銘柄は最大5件まで追加できます',
      presetApplied: function (label) { return label + ' プリセットを適用しました（参考値）'; },
      exampleLoaded: '例のデータを読み込みました',
      resetDone: 'リセットしました',
      resetConfirm: '入力内容をすべて消して最初の状態に戻りますか？',
      copyOk: '概要テキストをコピーしました',
      copyFail: 'コピーに失敗しました。画面の値を選択してコピーしてください。',
      preTaxYield: function (pct) { return '税引前 ' + pct + '% 基準'; },
      preTaxAmount: function (amt) { return '税引前 ' + amt; },
      finNoIncome: function (limit) { return '基準まで' + limit + 'の余裕'; },
      finWithin: function (remaining, pct) { return '基準まで' + remaining + 'の余裕（' + pct + '% 使用）'; },
      finOver: function (excess, pct) { return '基準を' + excess + '超過 — 金融所得総合課税の対象です（' + pct + '%）'; },
      breakdown: function (portfolio, other) { return 'ポートフォリオ課税対象 ' + portfolio + ' ＋ その他金融所得 ' + other; },
      warnText: function (excess, limit) { return ' 年間 ' + limit + 'の基準を' + excess + '超過しました。超過分は他の所得と合算して総合課税されることがあり、健康保険料にも影響する場合があります。'; },
      legendMeta: function (monthly, contrib) { return '税引後 月 ' + monthly + '・配当寄与 ' + contrib + '%'; },
      allocAria: function (parts) { return 'ポートフォリオの投資構成比: ' + parts.join('、'); },
      slotFootTitle: function (annual, grossMonthly) { return '税引後 年 ' + annual + '・税引前 月 ' + grossMonthly; },
      simNet: function (amount) { return '手残り ' + amount; },
      stickySub: function (monthly) { return '税引後 月 ' + monthly; },
      yieldText: function (v) { return '年 ' + v + '%'; },
      fxTag: '為替影響',
      taxLine: function (mode, coveredPct) {
        if (mode === 'covered') return '国内ターゲット・カバードコール（課税割合 ' + coveredPct + '%）';
        if (mode === 'exempt') return '非課税';
        return '海外・一般配当 15.4%';
      },
      summaryHead: '[配当ETF・ローン利息 キャッシュフロー概要]',
      summaryTotal: function (total, exact) { return '• 総投資額：' + total + '（' + exact + '）'; },
      summaryYield: function (gross, net) { return '• 加重平均 年間分配率：税引前 ' + gross + '% / 税引後 ' + net + '%'; },
      summaryMonthly: function (gross, net) { return '• 月間分配金：税引前 ' + gross + ' / 税引後 ' + net; },
      summaryAnnual: function (gross, net) { return '• 年間分配金：税引前 ' + gross + ' / 税引後 ' + net; },
      summaryLoan: function (loan) { return '• 毎月のローン利息：' + loan; },
      summaryNetCash: function (m, y) { return '• 毎月の純キャッシュフロー：' + m + '（年間 ' + y + '）'; },
      summaryFin: function (income, limit, gapText) { return '• 課税対象 年間金融所得：' + income + ' / 基準 ' + limit + ' → ' + gapText; },
      summaryGapOver: function (excess) { return '基準超過 ' + excess; },
      summaryGapUnder: function (remaining) { return '余裕 ' + remaining; },
      summaryStress: '※ 為替 +10% ストレステスト反映',
      summaryReinvest: function (pct, amount, cash) { return '• 再投資：税引後月間分配金の' + pct + '%（' + amount + '）→ 再投資後に残る現金 ' + cash; },
      summaryPortfolio: 'ポートフォリオ：',
      summarySlot: function (name, principal, yieldTxt, taxTxt, fxTxt) { return '- ' + name + '：' + principal + '・' + yieldTxt + '・' + taxTxt + fxTxt; },
      summarySlotLine2: function (monthly, annual) { return '  税引後 月 ' + monthly + ' / 税引後 年 ' + annual; },
      summaryNoSlots: '- （登録銘柄なし）',
      summaryDisclaimer: '※ 参考用のシミュレーションであり、実際の分配率・為替・税額は変動することがあります。投資助言ではありません。',
      presets: [
        {
          key: 'jepq', label: 'JEPQ', ref: '約11%', name: 'JEPQ',
          yieldPct: 11.0, taxMode: 'foreign', coveredPct: 15, fxExposed: true,
          desc: 'ナスダック100に投資しカバードコールでオプション料を受け取る米国上場ETF（参考分配率 約11%）'
        },
        {
          key: 'kodex200tw', label: 'KODEX 200ターゲットウィークリー', ref: '約23%', name: 'KODEX 200ターゲットウィークリー・カバードコール',
          yieldPct: 23.0, taxMode: 'covered', coveredPct: 15, fxExposed: false,
          desc: 'コスピ200を対象に毎週オプションを活用する韓国上場カバードコールETF（参考分配率 約23%、変動大）'
        },
        {
          key: 'jepi', label: 'JEPI', ref: '約7.5%', name: 'JEPI',
          yieldPct: 7.5, taxMode: 'foreign', coveredPct: 15, fxExposed: true,
          desc: 'S&P500の低ボラティリティ銘柄＋カバードコールの米国上場ETF（参考分配率 約7.5%）'
        },
        {
          key: 'schd', label: 'SCHD', ref: '約3.8%', name: 'SCHD',
          yieldPct: 3.8, taxMode: 'foreign', coveredPct: 15, fxExposed: true,
          desc: '米国配当成長株ETF（参考分配率 約3.8%）'
        },
        {
          key: 'tiger_us_dj', label: 'TIGER 米国配当ダウジョーンズ', ref: '約1.8%', name: 'TIGER 米国配当ダウジョーンズ',
          yieldPct: 1.8, taxMode: 'foreign', coveredPct: 15, fxExposed: true,
          desc: 'SCHDと同じ指数を追う韓国上場ETF、為替の影響あり（参考分配率 約1.8%）'
        },
        {
          key: 'qld', label: 'QLD', ref: '0%・成長型', name: 'QLD（成長・無配当）',
          yieldPct: 0, taxMode: 'foreign', coveredPct: 15, fxExposed: false,
          desc: 'ナスダック100の2倍レバレッジ成長型ETFで分配金はほぼなし'
        }
      ]
    }
  };

  var D = DICT[LANG];
  var LOCALE = D.locale;
  var PRESETS = D.presets;
  var PRESET_MAP = {};
  PRESETS.forEach(function (p) {
    PRESET_MAP[p.key] = p;
  });

  var COLORS = ['#059669', '#2563eb', '#d97706', '#7c3aed', '#db2777'];

  // 예시 데이터 — 개인 정보 없는 일반적인 예시입니다. (프리셋 키로 구성해 언어별로 이름이 바뀝니다)
  var EXAMPLE = {
    loanInterest: 1000000,
    otherFinancialIncomeWon: 0,
    reinvestPct: 0,
    stressFx: false,
    slots: [
      { preset: 'kodex200tw', principalMan: 5000 },
      { preset: 'jepq', principalMan: 5000 }
    ]
  };

  // ---------------------------------------------------------------- helpers
  function $(id) {
    return document.getElementById(id);
  }

  function num(v) {
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }

  function clamp(n, lo, hi) {
    return Math.min(hi, Math.max(lo, n));
  }

  function fmtInt(n) {
    return Math.round(n).toLocaleString(LOCALE);
  }

  function trimZero(str) {
    return str.indexOf('.') >= 0 ? str.replace(/0+$/, '').replace(/\.$/, '') : str;
  }

  /** 원 단위 금액을 언어에 맞는 짧은 표기로. ko: 1.32억 원 / 132.4만 원, en: ₩1.32M / ₩324K, ja: 1.32億ウォン / 132.4万ウォン */
  function wonShort(v) {
    var a = Math.abs(v);
    if (a < 0.5) {
      return LANG === 'en' ? '₩0' : LANG === 'ja' ? '0ウォン' : '0원';
    }
    var out;
    if (LANG === 'en') {
      if (a >= 1000000000) out = '₩' + trimZero((a / 1000000000).toFixed(2)) + 'B';
      else if (a >= 1000000) out = '₩' + trimZero((a / 1000000).toFixed(2)) + 'M';
      else if (a >= 1000) out = '₩' + trimZero((a / 1000).toFixed(1)) + 'K';
      else out = '₩' + fmtInt(a);
    } else if (LANG === 'ja') {
      if (a >= 100000000) out = trimZero((a / 100000000).toFixed(2)) + '億ウォン';
      else if (a >= 10000) out = Number((a / 10000).toFixed(1)).toLocaleString('ja-JP') + '万ウォン';
      else out = fmtInt(a) + 'ウォン';
    } else {
      if (a >= 100000000) out = trimZero((a / 100000000).toFixed(2)) + '억 원';
      else if (a >= 10000) out = Number((a / 10000).toFixed(1)).toLocaleString('ko-KR') + '만 원';
      else out = fmtInt(a) + '원';
    }
    return (v < 0 ? '−' : '') + out;
  }

  /** 부호 포함: +32.4만 원 / −12만 원 / 0원 (en: +₩324K) */
  function signedWonShort(v) {
    if (Math.abs(v) < 0.5) return wonShort(0);
    return (v > 0 ? '+' : '−') + wonShort(Math.abs(v));
  }

  /** 원 단위 정확한 금액: 1,000,000원 / ₩1,000,000 / 1,000,000ウォン */
  function exactWon(v) {
    var n = fmtInt(v);
    if (LANG === 'en') return '₩' + n;
    if (LANG === 'ja') return n + 'ウォン';
    return n + '원';
  }

  function fmtPctNum(v) {
    return String(Number(num(v).toFixed(2)));
  }

  function signClass(v, eps) {
    var e = eps === undefined ? 0.5 : eps;
    if (v > e) return 'is-pos';
    if (v < -e) return 'is-neg';
    return '';
  }

  // ---------------------------------------------------------------- state
  var state = null;
  var slotSeq = 0;
  var toastTimer = null;

  function sanitizeSlot(s) {
    var taxMode = s && (s.taxMode === 'covered' || s.taxMode === 'exempt' || s.taxMode === 'foreign') ? s.taxMode : 'foreign';
    return {
      uid: ++slotSeq,
      name: s && typeof s.name === 'string' ? s.name.slice(0, 40) : '',
      principalMan: Math.max(0, num(s && s.principalMan)),
      yieldPct: clamp(num(s && s.yieldPct), 0, 100),
      taxMode: taxMode,
      coveredPct: s && s.coveredPct !== undefined && s.coveredPct !== null ? clamp(num(s.coveredPct), 0, 100) : 15,
      fxExposed: !!(s && s.fxExposed)
    };
  }

  function exampleState() {
    return {
      loanInterest: EXAMPLE.loanInterest,
      otherFinancialIncomeWon: EXAMPLE.otherFinancialIncomeWon,
      reinvestPct: EXAMPLE.reinvestPct,
      stressFx: EXAMPLE.stressFx,
      slots: EXAMPLE.slots.map(function (ex) {
        var p = PRESET_MAP[ex.preset];
        return sanitizeSlot({
          name: p ? p.name : '',
          principalMan: ex.principalMan,
          yieldPct: p ? p.yieldPct : 0,
          taxMode: p ? p.taxMode : 'foreign',
          coveredPct: p ? p.coveredPct : 15,
          fxExposed: p ? p.fxExposed : false
        });
      })
    };
  }

  function emptyState() {
    return {
      loanInterest: 0,
      otherFinancialIncomeWon: 0,
      reinvestPct: 0,
      stressFx: false,
      slots: [sanitizeSlot({ name: '', principalMan: 0, yieldPct: 0, taxMode: 'foreign', coveredPct: 15, fxExposed: false })]
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Object.prototype.toString.call(parsed.slots) === '[object Array]') {
          return {
            loanInterest: Math.max(0, num(parsed.loanInterest)),
            otherFinancialIncomeWon: Math.max(0, num(parsed.otherFinancialIncomeWon)),
            reinvestPct: clamp(num(parsed.reinvestPct), 0, 100),
            stressFx: !!parsed.stressFx,
            slots: parsed.slots.slice(0, MAX_SLOTS).map(sanitizeSlot)
          };
        }
      }
    } catch (e) {
      /* 저장된 값이 없거나 읽을 수 없으면 예시로 시작 */
    }
    return exampleState();
  }

  function saveState() {
    try {
      var data = {
        loanInterest: state.loanInterest,
        otherFinancialIncomeWon: state.otherFinancialIncomeWon,
        reinvestPct: state.reinvestPct,
        stressFx: state.stressFx,
        slots: state.slots.map(function (s) {
          return {
            name: s.name,
            principalMan: s.principalMan,
            yieldPct: s.yieldPct,
            taxMode: s.taxMode,
            coveredPct: s.coveredPct,
            fxExposed: s.fxExposed
          };
        })
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      /* 저장 불가(시크릿 모드 등)여도 계산은 그대로 동작 */
    }
  }

  // ---------------------------------------------------------------- calculation
  function compute() {
    var fxMul = state.stressFx ? 1 + FX_STRESS : 1;

    var slots = state.slots.map(function (s) {
      var principal = Math.max(0, num(s.principalMan) * 10000);
      var yieldPct = clamp(num(s.yieldPct), 0, 100);
      var coveredPct = clamp(num(s.coveredPct), 0, 100);
      var fxFactor = s.fxExposed ? fxMul : 1;
      var grossAnnual = principal * (yieldPct / 100) * fxFactor;

      var taxableAnnual = 0;
      if (s.taxMode === 'foreign') taxableAnnual = grossAnnual;
      else if (s.taxMode === 'covered') taxableAnnual = grossAnnual * (coveredPct / 100);

      var taxAnnual = taxableAnnual * TAX_RATE;
      var netAnnual = grossAnnual - taxAnnual;

      return {
        name: s.name,
        taxMode: s.taxMode,
        coveredPct: coveredPct,
        yieldPct: yieldPct,
        fxExposed: !!s.fxExposed,
        principal: principal,
        grossAnnual: grossAnnual,
        taxableAnnual: taxableAnnual,
        taxAnnual: taxAnnual,
        netAnnual: netAnnual,
        grossMonthly: grossAnnual / 12,
        netMonthly: netAnnual / 12
      };
    });

    var totalPrincipal = 0;
    var totalGrossAnnual = 0;
    var totalNetAnnual = 0;
    var totalTaxableAnnual = 0;
    var totalTaxAnnual = 0;
    slots.forEach(function (s) {
      totalPrincipal += s.principal;
      totalGrossAnnual += s.grossAnnual;
      totalNetAnnual += s.netAnnual;
      totalTaxableAnnual += s.taxableAnnual;
      totalTaxAnnual += s.taxAnnual;
    });

    var totalGrossMonthly = totalGrossAnnual / 12;
    var totalNetMonthly = totalNetAnnual / 12;
    var weightedGrossYield = totalPrincipal > 0 ? (totalGrossAnnual / totalPrincipal) * 100 : 0;
    var weightedNetYield = totalPrincipal > 0 ? (totalNetAnnual / totalPrincipal) * 100 : 0;

    var loanMonthly = Math.max(0, num(state.loanInterest));
    var netCashMonthly = totalNetMonthly - loanMonthly;
    var netCashAnnual = totalNetAnnual - loanMonthly * 12;

    var otherFinancialIncome = Math.max(0, num(state.otherFinancialIncomeWon));
    var financialIncome = totalTaxableAnnual + otherFinancialIncome;
    var finExcess = Math.max(0, financialIncome - FIN_LIMIT);
    var finRemaining = Math.max(0, FIN_LIMIT - financialIncome);
    var finRatio = financialIncome / FIN_LIMIT;

    var reinvestPct = clamp(num(state.reinvestPct), 0, 100);
    var reinvestMonthly = totalNetMonthly * (reinvestPct / 100);
    var cashAfterReinvestMonthly = totalNetMonthly - reinvestMonthly - loanMonthly;

    // 재투자 복리 시뮬레이션: 매월 세후 배당 × 재투자 비율을 투자금에 더한다.
    var monthlyNetRate = totalPrincipal > 0 ? totalNetAnnual / totalPrincipal / 12 : 0;
    var pv = totalPrincipal;
    var projection = {};
    for (var m = 1; m <= 60; m++) {
      var dist = pv * monthlyNetRate;
      var reinv = dist * (reinvestPct / 100);
      pv += reinv;
      if (m === 12 || m === 36 || m === 60) {
        projection[m] = { dist: dist, netCash: dist - reinv - loanMonthly, value: pv };
      }
    }

    return {
      slots: slots,
      totalPrincipal: totalPrincipal,
      totalGrossAnnual: totalGrossAnnual,
      totalNetAnnual: totalNetAnnual,
      totalTaxableAnnual: totalTaxableAnnual,
      totalTaxAnnual: totalTaxAnnual,
      totalGrossMonthly: totalGrossMonthly,
      totalNetMonthly: totalNetMonthly,
      weightedGrossYield: weightedGrossYield,
      weightedNetYield: weightedNetYield,
      loanMonthly: loanMonthly,
      netCashMonthly: netCashMonthly,
      netCashAnnual: netCashAnnual,
      otherFinancialIncome: otherFinancialIncome,
      financialIncome: financialIncome,
      finExcess: finExcess,
      finRemaining: finRemaining,
      finRatio: finRatio,
      reinvestPct: reinvestPct,
      reinvestMonthly: reinvestMonthly,
      cashAfterReinvestMonthly: cashAfterReinvestMonthly,
      projection: projection
    };
  }

  // ---------------------------------------------------------------- rendering
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function buildSlotEl(slot, index) {
    var tpl = $('slot-template');
    var node = tpl.content.firstElementChild.cloneNode(true);
    node.dataset.uid = String(slot.uid);

    node.querySelector('.slot-index').textContent = D.holding(index + 1);

    // 종목명
    var nameInput = node.querySelector('.slot-name');
    nameInput.value = slot.name;
    nameInput.addEventListener('input', function () {
      slot.name = nameInput.value;
      updatePresetActive(node, slot);
      onStateChange();
    });

    // 투자금 (만 원 / ₩10K / 万ウォン 단위)
    var principalInput = node.querySelector('.slot-principal');
    var principalReadout = node.querySelector('.slot-principal-readout');
    principalInput.value = slot.principalMan > 0 ? String(slot.principalMan) : '';
    principalReadout.textContent = '= ' + exactWon(slot.principalMan * 10000);
    principalInput.addEventListener('input', function () {
      slot.principalMan = Math.max(0, num(principalInput.value));
      principalReadout.textContent = '= ' + exactWon(slot.principalMan * 10000);
      onStateChange();
    });
    principalInput.addEventListener('blur', function () {
      if (slot.principalMan > 0) principalInput.value = String(slot.principalMan);
    });

    // 연 분배율
    var yieldInput = node.querySelector('.slot-yield');
    yieldInput.value = String(slot.yieldPct);
    yieldInput.addEventListener('input', function () {
      slot.yieldPct = clamp(num(yieldInput.value), 0, 100);
      updatePresetActive(node, slot);
      onStateChange();
    });
    yieldInput.addEventListener('blur', function () {
      yieldInput.value = String(slot.yieldPct);
    });

    // 과세 방식
    var taxSelect = node.querySelector('.slot-tax');
    var coveredField = node.querySelector('.slot-covered-field');
    taxSelect.value = slot.taxMode;
    var syncTaxUI = function () {
      coveredField.style.display = slot.taxMode === 'covered' ? '' : 'none';
    };
    syncTaxUI();
    taxSelect.addEventListener('change', function () {
      slot.taxMode = taxSelect.value;
      syncTaxUI();
      updatePresetActive(node, slot);
      onStateChange();
    });

    // 과세 비중 (국내 타겟커버드콜)
    var coveredInput = node.querySelector('.slot-covered');
    coveredInput.value = String(slot.coveredPct);
    coveredInput.addEventListener('input', function () {
      slot.coveredPct = clamp(num(coveredInput.value), 0, 100);
      updatePresetActive(node, slot);
      onStateChange();
    });
    coveredInput.addEventListener('blur', function () {
      coveredInput.value = String(slot.coveredPct);
    });

    // 환율 영향
    var fxCheck = node.querySelector('.slot-fx');
    fxCheck.checked = !!slot.fxExposed;
    fxCheck.addEventListener('change', function () {
      slot.fxExposed = fxCheck.checked;
      updatePresetActive(node, slot);
      onStateChange();
    });

    // 프리셋 버튼
    var chipsWrap = node.querySelector('.preset-chips');
    PRESETS.forEach(function (p) {
      var btn = el('button', 'preset-chip');
      btn.type = 'button';
      btn.dataset.preset = p.key;
      btn.title = p.desc;
      btn.appendChild(el('span', 'preset-name', p.label));
      btn.appendChild(el('span', 'preset-ref', p.ref));
      btn.addEventListener('click', function () {
        applyPresetToSlot(node, slot, p);
        toast(D.presetApplied(p.label));
      });
      chipsWrap.appendChild(btn);
    });

    // 삭제
    node.querySelector('.slot-remove').addEventListener('click', function () {
      var idx = state.slots.indexOf(slot);
      if (idx >= 0) state.slots.splice(idx, 1);
      renderSlots();
      onStateChange();
    });

    updatePresetActive(node, slot);
    return node;
  }

  function applyPresetToSlot(node, slot, preset) {
    slot.name = preset.name;
    slot.yieldPct = preset.yieldPct;
    slot.taxMode = preset.taxMode;
    slot.coveredPct = preset.coveredPct;
    slot.fxExposed = preset.fxExposed;

    node.querySelector('.slot-name').value = slot.name;
    node.querySelector('.slot-yield').value = String(slot.yieldPct);
    node.querySelector('.slot-tax').value = slot.taxMode;
    node.querySelector('.slot-covered').value = String(slot.coveredPct);
    node.querySelector('.slot-fx').checked = slot.fxExposed;
    node.querySelector('.slot-covered-field').style.display = slot.taxMode === 'covered' ? '' : 'none';
    updatePresetActive(node, slot);
    onStateChange();
  }

  function updatePresetActive(node, slot) {
    var chips = node.querySelectorAll('.preset-chip');
    for (var i = 0; i < chips.length; i++) {
      var p = PRESET_MAP[chips[i].dataset.preset];
      var match = !!p &&
        slot.name === p.name &&
        Math.abs(slot.yieldPct - p.yieldPct) < 0.0001 &&
        slot.taxMode === p.taxMode &&
        slot.fxExposed === p.fxExposed &&
        (p.taxMode !== 'covered' || Math.abs(slot.coveredPct - p.coveredPct) < 0.0001);
      chips[i].classList.toggle('is-active', match);
    }
  }

  function renderSlots() {
    var list = $('slots');
    while (list.firstChild) list.removeChild(list.firstChild);
    state.slots.forEach(function (slot, i) {
      list.appendChild(buildSlotEl(slot, i));
    });
    updateSlotMeta();
  }

  function updateSlotMeta() {
    var nodes = $('slots').children;
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].querySelector('.slot-index').textContent = D.holding(i + 1);
    }
    $('slot-count').textContent = D.slotCount(state.slots.length, MAX_SLOTS);
    var addBtn = $('btn-add-slot');
    addBtn.disabled = state.slots.length >= MAX_SLOTS;
    addBtn.textContent = state.slots.length >= MAX_SLOTS ? D.addSlotMax : D.addSlot;
  }

  function addSlot() {
    if (state.slots.length >= MAX_SLOTS) return;
    state.slots.push(sanitizeSlot({ name: '', principalMan: 0, yieldPct: 0, taxMode: 'foreign', coveredPct: 15, fxExposed: false }));
    renderSlots();
    onStateChange();
    var last = $('slots').lastElementChild;
    if (last) {
      if (last.scrollIntoView) last.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var nameInput = last.querySelector('.slot-name');
      if (nameInput) nameInput.focus({ preventScroll: true });
    }
  }

  function setRangeFill(rangeEl) {
    var min = num(rangeEl.min);
    var max = num(rangeEl.max);
    var val = num(rangeEl.value);
    var pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    rangeEl.style.setProperty('--range-fill', clamp(pct, 0, 100) + '%');
  }

  function updateQuickButtons() {
    var btns = document.querySelectorAll('.chip-btn[data-loan]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('is-active', Number(btns[i].dataset.loan) === Math.round(state.loanInterest));
    }
  }

  /** 상단 입력 컨트롤의 표시값을 state에 맞춘다 (예시 불러오기·초기화·초기 로드 후). */
  function syncControls() {
    var loanInput = $('loan-interest');
    var loanSlider = $('loan-slider');
    loanInput.value = String(Math.round(state.loanInterest));
    loanSlider.value = String(clamp(state.loanInterest, 0, LOAN_SLIDER_MAX));
    setRangeFill(loanSlider);
    $('loan-readout').textContent = '= ' + exactWon(state.loanInterest);

    var otherInput = $('other-income');
    otherInput.value = String(state.otherFinancialIncomeWon / 10000);
    $('other-income-readout').textContent = '= ' + exactWon(state.otherFinancialIncomeWon);

    $('stress-toggle').checked = !!state.stressFx;

    var rs = $('reinvest-slider');
    rs.value = String(state.reinvestPct);
    setRangeFill(rs);

    updateQuickButtons();
  }

  function updateDashboard() {
    var c = compute();
    var limitShort = wonShort(FIN_LIMIT);

    // 스트레스 배너
    $('stress-banner').hidden = !state.stressFx;

    // ---- 히어로: 월 순현금흐름 ----
    var heroCard = $('hero-card');
    var heroCls = c.netCashMonthly > 0.5 ? 'is-pos' : c.netCashMonthly < -0.5 ? 'is-neg' : 'is-zero';
    heroCard.className = 'card hero ' + heroCls;
    $('hero-status').textContent = heroCls === 'is-pos' ? D.status.pos : heroCls === 'is-neg' ? D.status.neg : D.status.zero;
    var heroValue = $('hero-value');
    heroValue.textContent = signedWonShort(c.netCashMonthly);
    heroValue.title = exactWon(c.netCashMonthly);
    $('hero-dividend').textContent = wonShort(c.totalNetMonthly);
    $('hero-loan').textContent = wonShort(c.loanMonthly);
    var heroAnnual = $('hero-annual');
    heroAnnual.textContent = signedWonShort(c.netCashAnnual);
    heroAnnual.className = signClass(c.netCashAnnual);

    // ---- 핵심 지표 ----
    $('stat-principal').textContent = wonShort(c.totalPrincipal);
    $('stat-principal').title = exactWon(c.totalPrincipal);
    $('stat-principal-exact').textContent = exactWon(c.totalPrincipal);
    $('stat-yield-net').textContent = c.weightedNetYield.toFixed(1) + '%';
    $('stat-yield-gross').textContent = D.preTaxYield(c.weightedGrossYield.toFixed(1));
    $('stat-monthly-net').textContent = wonShort(c.totalNetMonthly);
    $('stat-monthly-gross').textContent = D.preTaxAmount(wonShort(c.totalGrossMonthly));
    $('stat-annual-net').textContent = wonShort(c.totalNetAnnual);
    $('stat-annual-gross').textContent = D.preTaxAmount(wonShort(c.totalGrossAnnual));

    // ---- 금융소득종합과세 게이지 ----
    $('fin-total').textContent = wonShort(c.financialIncome);
    $('fin-limit-value').textContent = limitShort;
    var ratioPct = clamp(c.finRatio * 100, 0, 100);
    var fill = $('gauge-fill');
    fill.style.width = (c.financialIncome > 0 ? Math.max(ratioPct, 1.5) : 0) + '%';
    fill.className = 'gauge-fill ' + (c.finRatio > 1 ? 'is-over' : c.finRatio >= 0.9 ? 'is-danger' : c.finRatio >= 0.6 ? 'is-warn' : 'is-ok');
    $('fin-gauge').setAttribute('aria-valuenow', String(Math.round(ratioPct)));

    var finStatus = $('fin-status');
    if (c.finExcess > 0) {
      finStatus.textContent = D.finOver(wonShort(c.finExcess), Math.round(c.finRatio * 100));
      finStatus.className = 'fin-status is-over';
    } else if (c.financialIncome > 0) {
      finStatus.textContent = D.finWithin(wonShort(c.finRemaining), Math.round(c.finRatio * 100));
      finStatus.className = 'fin-status' + (c.finRatio >= 0.9 ? ' is-danger' : '');
    } else {
      finStatus.textContent = D.finNoIncome(limitShort);
      finStatus.className = 'fin-status';
    }
    $('fin-breakdown').textContent = D.breakdown(wonShort(c.totalTaxableAnnual), wonShort(c.otherFinancialIncome));

    var warnBox = $('fin-warning');
    if (c.finExcess > 0) {
      warnBox.hidden = false;
      $('fin-warning-text').textContent = D.warnText(wonShort(c.finExcess), limitShort);
    } else {
      warnBox.hidden = true;
    }

    // ---- 포트폴리오 비중 막대 ----
    var bar = $('alloc-bar');
    var legend = $('alloc-legend');
    while (bar.firstChild) bar.removeChild(bar.firstChild);
    while (legend.firstChild) legend.removeChild(legend.firstChild);
    var hasPrincipal = c.totalPrincipal > 0;
    $('alloc-empty').hidden = hasPrincipal;
    bar.hidden = !hasPrincipal;

    if (hasPrincipal) {
      var ariaParts = [];
      c.slots.forEach(function (s, i) {
        if (s.principal <= 0) return;
        var share = (s.principal / c.totalPrincipal) * 100;
        var color = COLORS[i % COLORS.length];
        var displayName = s.name || D.holding(i + 1);
        ariaParts.push(displayName + ' ' + share.toFixed(1) + '%');

        var seg = el('div', 'alloc-seg', share >= 9 ? share.toFixed(0) + '%' : '');
        seg.style.width = share + '%';
        seg.style.background = color;
        seg.title = displayName + ' · ' + share.toFixed(1) + '%';
        bar.appendChild(seg);

        var li = document.createElement('li');
        var dot = el('span', 'legend-dot');
        dot.style.background = color;

        var body = el('span', 'legend-body');
        body.appendChild(el('span', 'legend-name', displayName));
        var contrib = c.totalNetMonthly > 0 ? (s.netMonthly / c.totalNetMonthly) * 100 : 0;
        body.appendChild(el('span', 'legend-meta', D.legendMeta(wonShort(s.netMonthly), contrib.toFixed(0))));

        li.appendChild(dot);
        li.appendChild(body);
        li.appendChild(el('span', 'legend-pct', share.toFixed(1) + '%'));
        legend.appendChild(li);
      });
      bar.setAttribute('aria-label', D.allocAria(ariaParts));
    }

    // ---- 각 종목 카드의 세후 월 배당 ----
    var slotNodes = $('slots').children;
    for (var i = 0; i < slotNodes.length && i < c.slots.length; i++) {
      var sf = c.slots[i];
      var foot = slotNodes[i].querySelector('.slot-net-value');
      foot.textContent = wonShort(sf.netMonthly);
      foot.title = D.slotFootTitle(wonShort(sf.netAnnual), wonShort(sf.grossMonthly));
    }

    // ---- 재투자 시뮬레이션 ----
    var rs = $('reinvest-slider');
    if (Math.round(num(rs.value)) !== Math.round(c.reinvestPct)) {
      rs.value = String(c.reinvestPct);
      setRangeFill(rs);
    }
    $('reinvest-badge').textContent = c.reinvestPct + '%';
    $('reinvest-amount').textContent = wonShort(c.reinvestMonthly);
    var reinvestCash = $('reinvest-cash');
    reinvestCash.textContent = signedWonShort(c.cashAfterReinvestMonthly);
    reinvestCash.className = signClass(c.cashAfterReinvestMonthly);

    [[12, '1y'], [36, '3y'], [60, '5y']].forEach(function (pair) {
      var p = c.projection[pair[0]];
      $('sim-' + pair[1]).textContent = wonShort(p.dist);
      var cashEl = $('sim-' + pair[1] + '-cash');
      cashEl.textContent = D.simNet(signedWonShort(p.netCash));
      cashEl.className = signClass(p.netCash);
    });

    // ---- 모바일 하단 요약 바 ----
    var stickyVal = $('sticky-value');
    stickyVal.textContent = signedWonShort(c.netCashMonthly);
    stickyVal.className = 'sticky-value ' + signClass(c.netCashMonthly);
    $('sticky-sub').textContent = D.stickySub(wonShort(c.totalNetMonthly));
    $('sticky-bar').classList.toggle('is-neg', c.netCashMonthly < -0.5);
  }

  // ---------------------------------------------------------------- summary text
  function buildSummary(c) {
    var limitShort = wonShort(FIN_LIMIT);
    var lines = [];
    lines.push(D.summaryHead);
    lines.push(D.summaryTotal(wonShort(c.totalPrincipal), exactWon(c.totalPrincipal)));
    lines.push(D.summaryYield(c.weightedGrossYield.toFixed(1), c.weightedNetYield.toFixed(1)));
    lines.push(D.summaryMonthly(wonShort(c.totalGrossMonthly), wonShort(c.totalNetMonthly)));
    lines.push(D.summaryAnnual(wonShort(c.totalGrossAnnual), wonShort(c.totalNetAnnual)));
    lines.push(D.summaryLoan(wonShort(c.loanMonthly)));
    lines.push(D.summaryNetCash(signedWonShort(c.netCashMonthly), signedWonShort(c.netCashAnnual)));
    lines.push(
      D.summaryFin(
        wonShort(c.financialIncome),
        limitShort,
        c.finExcess > 0 ? D.summaryGapOver(wonShort(c.finExcess)) : D.summaryGapUnder(wonShort(c.finRemaining))
      )
    );
    if (state.stressFx) lines.push(D.summaryStress);
    if (c.reinvestPct > 0) {
      lines.push(
        D.summaryReinvest(c.reinvestPct, wonShort(c.reinvestMonthly), signedWonShort(c.cashAfterReinvestMonthly))
      );
    }
    lines.push('');
    lines.push(D.summaryPortfolio);
    var printed = 0;
    c.slots.forEach(function (s, i) {
      if (!s.name && s.principal <= 0) return;
      printed++;
      lines.push(
        D.summarySlot(
          s.name || D.holding(i + 1),
          wonShort(s.principal),
          D.yieldText(fmtPctNum(s.yieldPct)),
          D.taxLine(s.taxMode, fmtPctNum(s.coveredPct)),
          s.fxExposed ? ' · ' + D.fxTag : ''
        )
      );
      lines.push(D.summarySlotLine2(wonShort(s.netMonthly), wonShort(s.netAnnual)));
    });
    if (!printed) lines.push(D.summaryNoSlots);
    lines.push('');
    lines.push(D.summaryDisclaimer);
    return lines.join('\n');
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '0';
        ta.style.left = '0';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) resolve();
        else reject(new Error('copy failed'));
      } catch (e) {
        reject(e);
      }
    });
  }

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.classList.remove('is-show');
    }, 2400);
  }

  // ---------------------------------------------------------------- state change pipeline
  function onStateChange() {
    saveState();
    updateDashboard();
  }

  // ---------------------------------------------------------------- init
  function initTheme() {
    $('btn-theme').addEventListener('click', function () {
      var cur = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
      var next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (e) {
        /* ignore */
      }
    });
  }

  function init() {
    state = loadState();
    initTheme();

    // 숫자 입력은 포커스 시 전체 선택(빠른 교체)
    document.addEventListener('focusin', function (e) {
      var t = e.target;
      if (t && t.matches && t.matches('input[type="number"]')) {
        try {
          t.select();
        } catch (err) {
          /* ignore */
        }
      }
    });

    // 월 대출이자
    var loanInput = $('loan-interest');
    var loanSlider = $('loan-slider');
    var loanReadout = $('loan-readout');
    loanInput.addEventListener('input', function () {
      state.loanInterest = Math.max(0, num(loanInput.value));
      loanSlider.value = String(clamp(state.loanInterest, 0, LOAN_SLIDER_MAX));
      setRangeFill(loanSlider);
      loanReadout.textContent = '= ' + exactWon(state.loanInterest);
      updateQuickButtons();
      onStateChange();
    });
    loanInput.addEventListener('blur', function () {
      loanInput.value = String(Math.round(state.loanInterest));
    });
    loanSlider.addEventListener('input', function () {
      state.loanInterest = num(loanSlider.value);
      loanInput.value = String(state.loanInterest);
      loanReadout.textContent = '= ' + exactWon(state.loanInterest);
      setRangeFill(loanSlider);
      updateQuickButtons();
      onStateChange();
    });

    var quickBtns = document.querySelectorAll('.chip-btn[data-loan]');
    for (var i = 0; i < quickBtns.length; i++) {
      quickBtns[i].addEventListener('click', function () {
        state.loanInterest = Number(this.dataset.loan);
        loanInput.value = String(state.loanInterest);
        loanReadout.textContent = '= ' + exactWon(state.loanInterest);
        loanSlider.value = String(clamp(state.loanInterest, 0, LOAN_SLIDER_MAX));
        setRangeFill(loanSlider);
        updateQuickButtons();
        onStateChange();
      });
    }

    // 다른 금융소득 (연, 만 원 단위)
    var otherInput = $('other-income');
    var otherReadout = $('other-income-readout');
    otherInput.addEventListener('input', function () {
      state.otherFinancialIncomeWon = Math.max(0, num(otherInput.value) * 10000);
      otherReadout.textContent = '= ' + exactWon(state.otherFinancialIncomeWon);
      onStateChange();
    });
    otherInput.addEventListener('blur', function () {
      otherInput.value = String(state.otherFinancialIncomeWon / 10000);
      otherReadout.textContent = '= ' + exactWon(state.otherFinancialIncomeWon);
    });

    // 환율 +10% 스트레스 토글
    var stressToggle = $('stress-toggle');
    stressToggle.addEventListener('change', function () {
      state.stressFx = stressToggle.checked;
      onStateChange();
    });

    // 재투자 슬라이더
    var reinvestSlider = $('reinvest-slider');
    reinvestSlider.addEventListener('input', function () {
      state.reinvestPct = clamp(num(reinvestSlider.value), 0, 100);
      setRangeFill(reinvestSlider);
      onStateChange();
    });

    // 종목 추가
    $('btn-add-slot').addEventListener('click', addSlot);

    // 예시 불러오기
    $('btn-example').addEventListener('click', function () {
      state = exampleState();
      renderSlots();
      syncControls();
      onStateChange();
      toast(D.exampleLoaded);
    });

    // 초기화
    $('btn-reset').addEventListener('click', function () {
      if (!window.confirm(D.resetConfirm)) return;
      state = emptyState();
      renderSlots();
      syncControls();
      onStateChange();
      toast(D.resetDone);
    });

    // 요약 텍스트 복사
    $('btn-copy').addEventListener('click', function () {
      copyText(buildSummary(compute()))
        .then(function () {
          toast(D.copyOk);
        })
        .catch(function () {
          toast(D.copyFail);
        });
    });

    // 모바일 하단 요약 바 → 결과로 이동
    $('sticky-bar').addEventListener('click', function () {
      var top = $('hero-card');
      if (top && top.scrollIntoView) top.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    renderSlots();
    syncControls();
    updateDashboard();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
