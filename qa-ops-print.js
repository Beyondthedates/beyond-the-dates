// Classic script. Include qa-ops-qr.js first. Never send an order to a QR service.
(() => {
  'use strict';
  const setup = 'https://beyondthedates.life/qa-activate.html';
  const visitor = /^https:\/\/beyondthedates\.life\/qa-visit\.html\?device=[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
  const styles = document.createElement('style');
  styles.textContent = `
    .btp-preview{display:flex;flex-wrap:wrap;gap:16px;align-items:start;justify-content:center;width:100%}
    .btp-asset,.btp-asset *{box-sizing:border-box;line-height:1.25;letter-spacing:normal;text-transform:none}
    .btp-asset{width:3.75in;max-width:100%;min-height:3.45in;background:#fffaf0;color:#1f1b15;
      border:4px double #9c7535;display:flex;flex-direction:column;justify-content:space-between;
      padding:12px;gap:7px;font:normal 13px/1.25 Arial,sans-serif;text-align:center;
      overflow-wrap:anywhere;-webkit-text-size-adjust:100%;text-size-adjust:100%}
    .btp-asset .btp-title{font:normal 26px/1.1 Georgia,serif;color:#2a2115}
    .btp-asset .btp-kicker,.btp-asset .btp-private{font:bold 11px/1.25 Arial,sans-serif;
      letter-spacing:1.25px;color:#6c4b18;text-transform:uppercase}
    .btp-asset .btp-match{font-weight:bold;font-size:12px}
    .btp-asset .btp-row{display:flex;flex-wrap:wrap;gap:9px;align-items:center;justify-content:center;
      border-top:1px solid #ba9559;padding-top:7px}
    .btp-asset .btp-qr{display:block;flex:none;width:1.13in;height:1.13in;max-width:100%}
    .btp-asset .btp-steps{display:grid;gap:5px;text-align:left;flex:1 1 170px}
    .btp-asset .btp-fallback{font-size:12px}
    .btp-asset .btp-bottom{border-top:1px solid #ba9559;padding-top:8px}
    .btp-asset .btp-code{font:bold 19px/1.3 'Courier New',monospace;margin-top:3px;color:#17130f}
    .btp-asset.btp-visitor{width:1.95in;min-height:1.95in;gap:4px;padding:5px;align-items:center;background:#fff}
    .btp-asset.btp-visitor .btp-qr{width:1.41in;height:1.41in}
    #btd-print-sheet{display:none}
    @media print {
      @page{margin:.3in}
      html,body{display:block!important;width:auto!important;height:auto!important;min-height:0!important;
        padding:0!important;margin:0!important;background:white!important;color:black!important;overflow:visible!important}
      body::before,body::after,body>:not(#btd-print-sheet){display:none!important}
      #btd-print-sheet{display:block!important}
      #btd-print-sheet .btp-asset{break-inside:avoid;page-break-inside:avoid;
        -webkit-print-color-adjust:exact;print-color-adjust:exact}
    }
  `;
  document.head.append(styles);

  function block(name, text) {
    const node = document.createElement('div');
    node.className = 'btp-' + name;
    if (text != null) node.textContent = text;
    return node;
  }

  function symbol(url, label) {
    const qr = window.BTDQR(0, 'Q');
    qr.addData(url, 'Byte');
    qr.make();
    const n = qr.getModuleCount();
    const vector = tag => document.createElementNS('http://www.w3.org/2000/svg', tag);
    const svg = vector('svg'), white = vector('rect'), black = vector('path');
    svg.setAttribute('class', 'btp-qr');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
    svg.setAttribute('shape-rendering', 'crispEdges');
    // Retain a four-module white border on every side, including on a dark page.
    svg.setAttribute('viewBox', '0 0 ' + (n + 8) + ' ' + (n + 8));
    white.setAttribute('width', '100%');
    white.setAttribute('height', '100%');
    white.setAttribute('fill', '#fff');
    let path = '';
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (qr.isDark(y, x)) path += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z';
      }
    }
    black.setAttribute('d', path);
    black.setAttribute('fill', '#000');
    svg.append(white, black);
    return svg;
  }

  function activationCard(data, code) {
    const card = block('asset');
    card.classList.add('btp-card');
    const steps = block('steps');
    steps.append(
      block('step', '1. Scan this QR to get started.'),
      block('step', '2. Sign in or create an account and verify your email.'),
      block('step', '3. Choose whose story to tell, then enter the code below.')
    );
    const row = block('row');
    row.append(symbol(setup, 'Setup QR for TEST activation'), steps);
    const bottom = block('bottom');
    bottom.append(block('private', 'One-time code · Keep this card private'),
      block('code', code.match(/.{4}/g).join('-')));
    card.append(block('kicker', 'TEST · Setup card · ' + data.ref),
      block('title', 'Beyond the Dates'),
      block('match', data.product + ' · ' + data.piece),
      row, block('fallback', setup.slice(8)), bottom);
    return card;
  }

  function visitorLabel(data) {
    const label = block('asset');
    label.classList.add('btp-visitor');
    label.append(block('kicker', 'TEST · Visitor'),
      symbol(data.visitor_url, 'TEST visitor QR for the keepsake'),
      block('match', data.piece));
    return label;
  }

  let pending;
  function clear() {
    pending = null;
    document.getElementById('btd-print-sheet')?.remove();
  }

  function render(host, data) {
    clear();
    host.replaceChildren();
    const code = String(data.code || '').replace(/[- ]/g, '').toUpperCase();
    if ((code && (data.setup_url !== setup || !/^[A-Z0-9]{16}$/.test(code))) ||
        (data.visitor_qr && !visitor.test(data.visitor_url))) {
      throw Error('Check the TEST card and visitor destinations before printing.');
    }
    const preview = block('preview');
    if (code) preview.append(activationCard(data, code));
    if (data.visitor_qr) preview.append(visitorLabel(data));
    if (preview.childElementCount) host.append(preview);
  }

  function print(host, kind) {
    clear();
    const asset = ['card','visitor'].includes(kind) && host.querySelector('.btp-preview > .btp-' + kind);
    if (!asset || !asset.isConnected) throw Error('Open the TEST print preview first.');
    pending = asset;
    try { window.print(); } catch (e) { clear(); throw e; }
  }

  // Copy only the selected output into the print sheet. A normal browser Print
  // command cannot include staff notes, codes from another card or form values.
  window.addEventListener('beforeprint', () => {
    const asset = pending;
    clear();
    if (!asset?.isConnected) return;
    const sheet = document.createElement('div');
    sheet.id = 'btd-print-sheet';
    sheet.append(asset.cloneNode(true));
    document.body.append(sheet);
  });
  window.addEventListener('afterprint', clear);
  window.addEventListener('pagehide', clear);
  window.BTDPrint = Object.freeze({render, print});
})();
