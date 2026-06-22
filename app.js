(() => {
  'use strict';

  const STORAGE_KEY = 'emailer-builder-studio-v5';
  const API_BASE = '/api';
  const MAX_HISTORY = 80;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const uid = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const esc = (v = '') => String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
  const clone = obj => JSON.parse(JSON.stringify(obj));
  const clamp = (n, min, max) => Math.min(max, Math.max(min, Number(n) || 0));

  const ELEMENTS = [
    ['heading', 'T', 'Heading'], ['text', '¶', 'Rich text'], ['image', '▧', 'Image'], ['button', '▣', 'Button'],
    ['social', '◎', 'Icon / Item group'], ['media', '◫', 'Icon + text'], ['repeater', '▦', 'Repeater cards'], ['table', '▤', 'Data table'],
    ['divider', '―', 'Divider'], ['spacer', '↕', 'Spacer'], ['html', '</>', 'HTML block']
  ];

  const LAYOUTS = [
    { id: 'one', label: '1 column', widths: [100], note: 'Full-width content' },
    { id: 'two', label: '2 columns', widths: [50, 50], note: 'Equal columns' },
    { id: 'two3070', label: '2 columns · 30/70', widths: [30, 70], note: 'Sidebar and content' },
    { id: 'two7030', label: '2 columns · 70/30', widths: [70, 30], note: 'Content and sidebar' },
    { id: 'three', label: '3 columns', widths: [33.34, 33.33, 33.33], note: 'Cards, services or products' },
    { id: 'threeWide', label: '3 columns · 25/50/25', widths: [25, 50, 25], note: 'Wide centre column' },
    { id: 'four', label: '4 columns', widths: [25, 25, 25, 25], note: 'Compact features or links' }
  ];

  const defaults = {
    version: 5,
    projectName: 'Untitled email',
    subject: 'Your email subject',
    preheader: 'A useful preview of your email.',
    width: 600,
    pageBackground: '#eef1f5',
    contentBackground: '#ffffff',
    fontFamily: 'Arial, Helvetica, sans-serif',
    textColor: '#273244',
    linkColor: '#5b54f7',
    language: 'en',
    direction: 'ltr',
    companyName: 'Your Company',
    companyAddress: 'Company address',
    unsubscribeUrl: '{{unsubscribe_url}}',
    viewOnlineUrl: '{{view_online_url}}',
    utmSource: '',
    utmMedium: 'email',
    utmCampaign: '',
    sections: []
  };

  function makeItem(type, overrides = {}) {
    const common = { id: uid('item'), type, label: '', hideMobile: false, hideDesktop: false };
    const map = {
      heading: { text: 'Your heading', level: 'h2', fontSize: 28, mobileFontSize: 24, lineHeight: 1.25, fontWeight: 700, color: '#1d2738', align: 'left', mobileAlign: 'same', background: 'transparent', paddingTop: 10, paddingRight: 0, paddingBottom: 10, paddingLeft: 0 },
      text: { html: 'Write your email content here. You can include <a href="https://example.com">links</a>, <strong>bold text</strong> and lists.', fontSize: 15, mobileFontSize: 15, lineHeight: 1.6, color: '#526071', linkColor: '#5b54f7', align: 'left', mobileAlign: 'same', background: 'transparent', paddingTop: 6, paddingRight: 0, paddingBottom: 12, paddingLeft: 0 },
      image: { src: 'https://placehold.co/1200x650/png?text=Your+Image', mobileSrc: '', alt: 'Descriptive image text', link: '', width: 600, mobileWidth: 100, align: 'center', background: 'transparent', borderRadius: 0, paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0 },
      button: { text: 'View details', url: 'https://example.com', align: 'left', buttonColor: '#5b54f7', textColor: '#ffffff', fontSize: 15, fontWeight: 700, borderRadius: 6, buttonPaddingY: 13, buttonPaddingX: 24, fullMobile: false, background: 'transparent', paddingTop: 8, paddingRight: 0, paddingBottom: 12, paddingLeft: 0 },
      social: { direction: 'horizontal', mobileDirection: 'same', desktopColumns: 5, mobileColumns: 3, align: 'left', iconSize: 28, gap: 10, itemPadding: 0, itemBackground: 'transparent', itemBorderColor: 'transparent', itemBorderWidth: 0, itemRadius: 0, showText: false, background: 'transparent', paddingTop: 6, paddingRight: 0, paddingBottom: 10, paddingLeft: 0, links: [{ image: '', url: '', alt: 'Icon link', title: '', text: '' }] },
      media: { image: '', alt: 'Contact icon', title: 'Contact title', text: 'Add supporting text or a link.', url: '', imagePosition: 'left', imageWidth: 42, gap: 10, fontSize: 13, titleSize: 14, color: '#273244', titleColor: '#1d2738', align: 'left', background: 'transparent', itemBackground: 'transparent', borderColor: 'transparent', borderWidth: 0, borderRadius: 0, paddingTop: 8, paddingRight: 8, paddingBottom: 8, paddingLeft: 8 },
      repeater: { desktopColumns: 3, mobileColumns: 1, imagePosition: 'top', gap: 12, itemPadding: 12, imageWidth: 72, titleSize: 15, fontSize: 12, titleColor: '#1d2738', color: '#526071', itemBackground: '#ffffff', borderColor: '#dfe4ea', borderWidth: 1, borderRadius: 8, align: 'center', background: 'transparent', paddingTop: 8, paddingRight: 0, paddingBottom: 12, paddingLeft: 0, items: [{ image: 'https://placehold.co/160x120/png?text=Item', alt: 'Item image', title: 'Feature one', text: 'Describe this feature.', url: '' }, { image: 'https://placehold.co/160x120/png?text=Item', alt: 'Item image', title: 'Feature two', text: 'Describe this feature.', url: '' }, { image: 'https://placehold.co/160x120/png?text=Item', alt: 'Item image', title: 'Feature three', text: 'Describe this feature.', url: '' }] },
      table: { headers: ['Item', 'Description', 'Amount'], rows: [['Product', 'Example details', '₹1,499'], ['Support', '12 months', 'Included']], headerBackground: '#173f5f', headerColor: '#ffffff', cellBackground: '#ffffff', altRowBackground: '#f5f7fa', cellColor: '#273244', borderColor: '#dfe4ea', fontSize: 13, cellPadding: 11, align: 'left', mobileMode: 'stack', background: 'transparent', paddingTop: 8, paddingRight: 0, paddingBottom: 12, paddingLeft: 0 },
      divider: { color: '#d7dde6', thickness: 1, width: 100, background: 'transparent', paddingTop: 10, paddingRight: 0, paddingBottom: 10, paddingLeft: 0 },
      spacer: { height: 24, background: 'transparent' },
      html: { html: '<p style="margin:0;">Add advanced email-safe HTML here.</p>', background: 'transparent', paddingTop: 8, paddingRight: 0, paddingBottom: 8, paddingLeft: 0 }
    };
    return { ...common, ...(map[type] || map.text), ...overrides, id: overrides.id || common.id, type };
  }

  function makeColumn(width = 100, items = [], overrides = {}) {
    return {
      id: uid('col'), width, background: 'transparent', align: 'left', valign: 'top',
      paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0,
      items, ...overrides
    };
  }

  function makeRow(widths = [100], itemGroups = [], overrides = {}) {
    return {
      id: uid('row'), gap: 0, stackMobile: true, reverseMobile: false, mobileColumns: 1, hideMobile: false, hideDesktop: false,
      columns: widths.map((w, i) => makeColumn(w, itemGroups[i] || [])), ...overrides
    };
  }

  function makeSection(rows = [makeRow([100])], overrides = {}) {
    return {
      id: uid('section'), type: 'section', name: 'Section', background: '#ffffff', borderColor: '#ffffff', borderWidth: 0,
      paddingTop: 18, paddingRight: 24, paddingBottom: 18, paddingLeft: 24,
      hideMobile: false, hideDesktop: false, rows, ...overrides
    };
  }

  const socialSamples = () => makeItem('social', {
    links: [
      { image: 'https://img.icons8.com/ios-glyphs/60/344054/facebook-new.png', url: 'https://facebook.com', alt: 'Facebook' },
      { image: 'https://img.icons8.com/ios-glyphs/60/344054/instagram-new.png', url: 'https://instagram.com', alt: 'Instagram' },
      { image: 'https://img.icons8.com/ios-glyphs/60/344054/youtube-play.png', url: 'https://youtube.com', alt: 'YouTube' }
    ]
  });

  const templates = {
    blank() {
      return { ...clone(defaults), projectName: 'Blank email', sections: [makeSection([makeRow([100])], { name: 'Main section' })] };
    },
    service() {
      const banner = makeSection([makeRow([100], [[
        makeItem('image', { src: 'https://placehold.co/1200x600/f6e8aa/163a5f?text=Service+Initiative+Banner', alt: 'Service initiative banner', width: 600 })
      ]])], { name: 'Banner', paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0 });
      const content = makeSection([makeRow([100], [[
        makeItem('text', { html: '<p>Dear Investor,</p><p>Greetings from Your Company!</p><p>We value your trust and remain committed to providing a secure and seamless experience.</p>', color: '#111111', fontSize: 16 }),
        makeItem('heading', { text: 'Here are some of our latest service enhancements:', fontSize: 24, mobileFontSize: 20, align: 'center', color: '#003254' }),
        makeItem('text', { html: '<h3 style="font-size:18px;margin:0 0 8px;">Secure authentication for service requests</h3><ul style="margin:0;padding-left:20px;"><li style="padding-bottom:10px;">Introduce secure verification for eligible customer requests.</li><li style="padding-bottom:10px;">Send confirmation through registered contact details.</li></ul><h3 style="font-size:18px;margin:16px 0 8px;">Account protection features</h3><ul style="margin:0;padding-left:20px;"><li style="padding-bottom:6px;">Easy activation and secure verification.</li><li style="padding-bottom:6px;">Flexible controls for account activity.</li></ul>', color: '#111111', fontSize: 16 })
      ]])], { name: 'Main content', paddingTop: 24, paddingRight: 30, paddingBottom: 12, paddingLeft: 30 });
      const features = makeSection([makeRow([100], [[
        makeItem('repeater', { desktopColumns: 3, mobileColumns: 1, borderWidth: 0, itemPadding: 8, imageWidth: 58, items: [
          { image: 'https://placehold.co/120x120/eef2f6/164b72?text=Help', alt: 'Support', title: 'Assist with service queries', text: '', url: '' },
          { image: 'https://placehold.co/120x120/eef2f6/164b72?text=Safe', alt: 'Secure', title: 'Support transactions securely', text: '', url: '' },
          { image: 'https://placehold.co/120x120/eef2f6/164b72?text=Info', alt: 'Information', title: 'Help safeguard customers', text: '', url: '' }
        ] })
      ]])], { name: 'Feature icons', paddingTop: 0, paddingRight: 28, paddingBottom: 18, paddingLeft: 28 });
      const signoff = makeSection([makeRow([100], [[
        makeItem('text', { html: '<p>Thank you for your continued trust in Your Company.</p><p>Warm regards,<br><strong>Your Company</strong></p>', color: '#111111', fontSize: 16 })
      ]])], { name: 'Sign off', paddingTop: 0, paddingRight: 30, paddingBottom: 12, paddingLeft: 30 });
      const promotion = makeSection([makeRow([100], [[
        makeItem('image', { src: 'https://placehold.co/1200x220/cdb6dc/12375c?text=Download+our+mobile+app', alt: 'Download our mobile app', link: 'https://example.com/app', width: 600 })
      ]])], { name: 'App promotion', paddingTop: 0, paddingRight: 0, paddingBottom: 18, paddingLeft: 0 });
      const appBadges = makeSection([makeRow([50, 50], [
        [makeItem('image', { src: 'https://placehold.co/250x80/111111/ffffff?text=Google+Play', alt: 'Get it on Google Play', link: 'https://example.com/android', width: 125, align: 'right' })],
        [makeItem('image', { src: 'https://placehold.co/250x80/111111/ffffff?text=App+Store', alt: 'Download on the App Store', link: 'https://example.com/ios', width: 125, align: 'left' })]
      ], { gap: 12, stackMobile: false })], { name: 'App badges', paddingTop: 0, paddingBottom: 18 });
      const social = makeSection([makeRow([100], [[
        makeItem('social', { align: 'center', iconSize: 28, direction: 'horizontal', mobileDirection: 'horizontal', links: [
          { image: 'https://img.icons8.com/color/96/facebook-new.png', url: 'https://facebook.com', alt: 'Facebook', title: '', text: '' },
          { image: 'https://img.icons8.com/color/96/instagram-new.png', url: 'https://instagram.com', alt: 'Instagram', title: '', text: '' },
          { image: 'https://img.icons8.com/color/96/linkedin.png', url: 'https://linkedin.com', alt: 'LinkedIn', title: '', text: '' },
          { image: 'https://img.icons8.com/color/96/youtube-play.png', url: 'https://youtube.com', alt: 'YouTube', title: '', text: '' },
          { image: 'https://img.icons8.com/ios-filled/96/twitterx--v1.png', url: 'https://x.com', alt: 'X', title: '', text: '' }
        ] })
      ]])], { name: 'Social links', background: '#f2f2f2', paddingTop: 8, paddingBottom: 8 });
      const contact1 = makeRow([50, 50], [
        [makeItem('media', { image: 'https://placehold.co/84x84/eef2f6/164b72?text=A', alt: 'Advisor', title: '', text: 'Speak to an advisor', url: 'https://example.com/advisor' })],
        [makeItem('media', { image: 'https://placehold.co/84x84/eef2f6/164b72?text=P', alt: 'Phone', title: '', text: '1800 000 000', url: 'tel:1800000000' })]
      ], { gap: 14 });
      const contact2 = makeRow([50, 50], [
        [makeItem('media', { image: 'https://placehold.co/84x84/eef2f6/164b72?text=E', alt: 'Email', title: '', text: 'investor@example.com', url: 'mailto:investor@example.com' })],
        [makeItem('media', { image: 'https://placehold.co/84x84/eef2f6/164b72?text=W', alt: 'Website', title: '', text: 'https://example.com', url: 'https://example.com' })]
      ], { gap: 14 });
      const contacts = makeSection([contact1, contact2], { name: 'Contact grid', paddingTop: 14, paddingRight: 28, paddingBottom: 18, paddingLeft: 28 });
      const legal = makeSection([makeRow([100], [[
        makeItem('divider', { color: '#003254', thickness: 3, paddingBottom: 16 }),
        makeItem('text', { html: '<strong>Important information:</strong> Please read all relevant documents carefully.<br><br>Registered Name: Your Company | Registration No.: 0000', fontSize: 11, color: '#111111' }),
        makeItem('text', { html: '<a href="{{unsubscribe_url}}">Unsubscribe</a> · <a href="{{view_online_url}}">View in browser</a>', fontSize: 10, align: 'center', color: '#6d7788' })
      ]])], { name: 'Legal footer', paddingTop: 0, paddingRight: 28, paddingBottom: 24, paddingLeft: 28 });
      return { ...clone(defaults), projectName: 'Service initiative', subject: 'Important service enhancements', preheader: 'New service and security improvements.', sections: [banner, content, features, signoff, promotion, appBadges, social, contacts, legal] };
    },
    newsletter() {
      const hero = makeSection([makeRow([100], [[
        makeItem('image', { src: 'https://placehold.co/1200x620/png?text=Newsletter+Hero', alt: 'Newsletter hero image', paddingBottom: 18 }),
        makeItem('heading', { text: 'Latest updates from our team', align: 'center' }),
        makeItem('text', { html: 'A flexible email template created from reusable rows, columns and elements.', align: 'center' }),
        makeItem('button', { text: 'Read the latest', align: 'center' })
      ]])], { paddingTop: 0, paddingRight: 0, paddingBottom: 22, paddingLeft: 0 });

      const stories = makeSection([makeRow([50, 50], [
        [makeItem('image', { src: 'https://placehold.co/560x360/png?text=Story+One', width: 280, alt: 'Story one' }), makeItem('heading', { text: 'First story', fontSize: 20 }), makeItem('text', { html: 'Add your first story or featured content here.' })],
        [makeItem('image', { src: 'https://placehold.co/560x360/png?text=Story+Two', width: 280, alt: 'Story two' }), makeItem('heading', { text: 'Second story', fontSize: 20 }), makeItem('text', { html: 'Add another story in this flexible second column.' })]
      ], { gap: 18 })]);

      const footer = makeSection([makeRow([55, 45], [
        [makeItem('heading', { text: 'Follow us', level: 'h3', fontSize: 13, paddingBottom: 6 }), socialSamples(), makeItem('text', { html: '<a href="https://example.com/policy">Policy</a> · <a href="https://example.com/terms">Terms</a> · <a href="{{unsubscribe_url}}">Unsubscribe</a>', fontSize: 11, color: '#9b7e73', linkColor: '#9b7e73' })],
        [makeItem('heading', { text: 'Online services', level: 'h3', fontSize: 13, align: 'right', paddingBottom: 6 }), makeItem('social', { align: 'right', links: [{ image: 'https://img.icons8.com/ios-glyphs/60/344054/phone.png', url: 'tel:+910000000000', alt: 'Call' }, { image: 'https://img.icons8.com/ios-glyphs/60/344054/new-post.png', url: 'mailto:hello@example.com', alt: 'Email' }] }), makeItem('text', { html: '© 2026 Your Company', fontSize: 11, color: '#9b7e73', align: 'right' })]
      ], { gap: 24 })], { borderColor: '#344054', borderWidth: 1, paddingTop: 30, paddingBottom: 22 });

      return { ...clone(defaults), projectName: 'Flexible newsletter', subject: 'Latest updates from our team', preheader: 'Stories, ideas and useful updates.', sections: [hero, stories, footer] };
    },
    promotion() {
      const top = makeSection([makeRow([100], [[
        makeItem('heading', { text: 'Save 30% this week', fontSize: 34, align: 'center' }),
        makeItem('text', { html: 'Choose the plan that works best for you.', align: 'center' })
      ]])], { background: '#f1f0ff' });
      const cards = makeSection([makeRow([33.34, 33.33, 33.33], [
        [makeItem('heading', { text: 'Starter', fontSize: 19, align: 'center' }), makeItem('text', { html: '<strong>₹2,099</strong><br>Perfect for individuals.', align: 'center' }), makeItem('button', { text: 'Choose Starter', align: 'center' })],
        [makeItem('heading', { text: 'Business', fontSize: 19, align: 'center' }), makeItem('text', { html: '<strong>₹4,199</strong><br>For growing teams.', align: 'center' }), makeItem('button', { text: 'Choose Business', align: 'center' })],
        [makeItem('heading', { text: 'Enterprise', fontSize: 19, align: 'center' }), makeItem('text', { html: '<strong>Custom</strong><br>Advanced requirements.', align: 'center' }), makeItem('button', { text: 'Contact sales', align: 'center' })]
      ], { gap: 12 })]);
      const footer = makeSection([makeRow([100], [[makeItem('text', { html: 'You received this promotional email from Your Company. <a href="{{unsubscribe_url}}">Unsubscribe</a>.', fontSize: 11, color: '#7d8796', align: 'center' })]])], { background: '#f7f8fb' });
      return { ...clone(defaults), projectName: 'Promotion', subject: 'Save 30% this week', preheader: 'A limited-time offer created for you.', sections: [top, cards, footer] };
    },
    transactional() {
      const main = makeSection([makeRow([100], [[
        makeItem('heading', { text: 'Order confirmed' }),
        makeItem('text', { html: 'Hello {{first_name}}, thank you for your order. Your order summary is below.' }),
        makeItem('table'),
        makeItem('button', { text: 'Track your order' })
      ]])]);
      const support = makeSection([makeRow([50, 50], [
        [makeItem('heading', { text: 'Need help?', fontSize: 15 }), makeItem('text', { html: '<a href="mailto:support@example.com">Email support</a>', fontSize: 12 })],
        [makeItem('heading', { text: 'Your Company', fontSize: 15, align: 'right' }), makeItem('text', { html: '123 Business Street<br>Your City', fontSize: 12, align: 'right' })]
      ], { gap: 20 })], { background: '#f7f8fb' });
      return { ...clone(defaults), projectName: 'Transactional email', subject: 'Your order is confirmed', preheader: 'Order details and tracking information.', sections: [main, support] };
    }
  };

  let authUser = null;
  let currentProjectId = localStorage.getItem('emailer-current-project-id') || '';
  let serverProjects = [];
  let assetLibrary = [];
  let savedBlocks = [];
  let runtimeConfig = null;
  let serverSaveTimer = null;
  let state = loadState();
  let selection = firstSelection();
  let history = [];
  let future = [];
  let viewport = 'desktop';
  let zoom = 1;
  let drag = null;

  const canvas = $('#emailCanvas');
  const toast = $('#toast');

  function normalizeState(project) {
    const next = { ...clone(defaults), ...project };
    next.sections = Array.isArray(next.sections) ? next.sections : [];
    next.sections.forEach(section => {
      section.id ||= uid('section');
      section.type = 'section';
      section.name ||= 'Section';
      section.rows = Array.isArray(section.rows) ? section.rows : [];
      section.rows.forEach(row => {
        row.id ||= uid('row');
        row.columns = Array.isArray(row.columns) && row.columns.length ? row.columns : [makeColumn(100)];
        normalizeWidths(row);
        row.columns.forEach(col => {
          col.id ||= uid('col');
          col.items = Array.isArray(col.items) ? col.items : [];
          col.items.forEach(item => {
            item.id ||= uid('item');
            if (item.type === 'social') item.links = Array.isArray(item.links) ? item.links.map(link => ({ image: '', url: '', alt: '', title: '', text: '', ...link })) : [];
            if (item.type === 'repeater') item.items = Array.isArray(item.items) ? item.items.map(entry => ({ image: '', url: '', alt: '', title: '', text: '', ...entry })) : [];
            if (item.type === 'table') {
              item.headers = Array.isArray(item.headers) ? item.headers : [];
              item.rows = Array.isArray(item.rows) ? item.rows : [];
            }
          });
        });
      });
    });
    return next;
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && Array.isArray(saved.sections)) return normalizeState(saved);
    } catch (_) {}
    return normalizeState(templates.newsletter());
  }

  async function api(path, options = {}) {
    const response = await fetch(`${API_BASE}${path}`, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
      body: options.body && typeof options.body !== 'string' ? JSON.stringify(options.body) : options.body
    });
    let payload = {};
    try { payload = await response.json(); } catch (_) {}
    if (!response.ok) throw new Error(payload.error || `Request failed (${response.status})`);
    return payload;
  }

  function showAuthError(message) {
    const box = $('#authError');
    if (!box) return;
    box.textContent = message;
    box.hidden = !message;
  }

  async function getRuntimeConfig() {
    if (!runtimeConfig) runtimeConfig = await api('/config');
    return runtimeConfig;
  }

  function applyRuntimeConfig(config) {
    const domainLabel = $('#allowedDomainLabel');
    if (domainLabel) domainLabel.textContent = `@${config.allowedDomain}`;

    const uploadInput = $('#assetUploadInput');
    const uploadButton = uploadInput?.closest('label');
    const uploadHelp = $('#assetUploadHelp');
    if (uploadButton && !config.assetUploadEnabled) uploadButton.classList.add('asset-upload-disabled');
    if (uploadInput) uploadInput.disabled = !config.assetUploadEnabled;
    if (uploadHelp && !config.assetUploadEnabled) {
      uploadHelp.textContent = 'Cloud image storage is not configured. You can still use public HTTPS image URLs in image settings.';
    }
  }

  function waitForGoogleLibrary(timeoutMs = 10000) {
    return new Promise((resolve, reject) => {
      const started = Date.now();
      const timer = setInterval(() => {
        if (window.google?.accounts?.id) {
          clearInterval(timer);
          resolve(window.google);
        } else if (Date.now() - started > timeoutMs) {
          clearInterval(timer);
          reject(new Error('Google Sign-In could not load. Check your internet connection or browser privacy settings.'));
        }
      }, 100);
    });
  }

  async function initialiseGoogleSignIn() {
    const config = await getRuntimeConfig();
    if (!config.googleClientId) throw new Error('Google Sign-In is not configured on the server.');
    await waitForGoogleLibrary();

    google.accounts.id.initialize({
      client_id: config.googleClientId,
      hd: config.allowedDomain,
      auto_select: false,
      cancel_on_tap_outside: true,
      callback: async response => {
        showAuthError('');
        try {
          if (!response?.credential) throw new Error('Google did not return a sign-in credential.');
          await api('/auth/google', { method: 'POST', body: { credential: response.credential } });
          location.reload();
        } catch (error) {
          showAuthError(error.message);
        }
      }
    });

    const target = $('#googleSignInButton');
    target.innerHTML = '';
    google.accounts.id.renderButton(target, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'signin_with',
      shape: 'rectangular',
      logo_alignment: 'left',
      width: Math.min(390, Math.max(280, target.clientWidth || 390))
    });
  }

  async function refreshAccountData() {
    const [projectsData, assetsData, blocksData] = await Promise.all([
      api('/projects'), api('/assets'), api('/blocks')
    ]);
    serverProjects = projectsData.projects || [];
    assetLibrary = assetsData.assets || [];
    savedBlocks = blocksData.blocks || [];
    renderProjectsList(); renderAssets(); renderBlocks(); renderLayers();
  }

  async function boot() {
    try {
      const config = await getRuntimeConfig();
      applyRuntimeConfig(config);
      const status = await api('/auth/status');
      if (!status.authenticated) {
        $('#authScreen').hidden = false;
        $('#appShell').hidden = true;
        await initialiseGoogleSignIn();
        return;
      }
      authUser = status.user;
      $('#authScreen').hidden = true;
      $('#appShell').hidden = false;
      $('#userName').textContent = authUser.name;
      $('#userInitial').textContent = (authUser.name || authUser.email || 'U').charAt(0).toUpperCase();
      renderLibraries();
      initEvents();
      await refreshAccountData();
      if (currentProjectId) {
        try {
          const result = await api(`/projects/${encodeURIComponent(currentProjectId)}`);
          state = normalizeState(result.project.data);
          selection = firstSelection();
        } catch (_) { currentProjectId = ''; localStorage.removeItem('emailer-current-project-id'); }
      }
      renderAll();
    } catch (error) {
      $('#authScreen').hidden = false;
      $('#appShell').hidden = true;
      showAuthError(error.message);
    }
  }

  function firstSelection() {
    const section = state.sections[0];
    const row = section?.rows[0];
    const col = row?.columns[0];
    const item = col?.items[0];
    if (item) return { kind: 'item', sectionId: section.id, rowId: row.id, columnId: col.id, itemId: item.id };
    if (col) return { kind: 'column', sectionId: section.id, rowId: row.id, columnId: col.id };
    if (row) return { kind: 'row', sectionId: section.id, rowId: row.id };
    if (section) return { kind: 'section', sectionId: section.id };
    return null;
  }

  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function scheduleServerSave() {
    if (!currentProjectId || !authUser) return;
    clearTimeout(serverSaveTimer);
    $('#saveState').textContent = 'Unsaved changes';
    serverSaveTimer = setTimeout(() => saveProjectToServer(true), 1800);
  }

  async function saveProjectToServer(silent = false) {
    if (!authUser) return;
    try {
      $('#saveState').textContent = 'Saving…';
      let result;
      if (currentProjectId) result = await api(`/projects/${encodeURIComponent(currentProjectId)}`, { method: 'PUT', body: { name: state.projectName, data: state } });
      else result = await api('/projects', { method: 'POST', body: { name: state.projectName, data: state } });
      currentProjectId = result.project.id;
      localStorage.setItem('emailer-current-project-id', currentProjectId);
      $('#saveState').textContent = 'Saved';
      await refreshAccountData();
      if (!silent) showToast('Project saved to your account');
    } catch (error) {
      $('#saveState').textContent = 'Save failed';
      if (!silent) showToast(error.message);
    }
  }

  function commit(mutator, options = {}) {
    history.push(JSON.stringify(state));
    if (history.length > MAX_HISTORY) history.shift();
    future = [];
    mutator();
    state = normalizeState(state);
    persist();
    scheduleServerSave();
    renderAll();
    if (options.tab) switchRightTab(options.tab);
  }

  function undo() {
    if (!history.length) return;
    future.push(JSON.stringify(state));
    state = normalizeState(JSON.parse(history.pop()));
    selection = validSelection(selection) ? selection : firstSelection();
    persist(); scheduleServerSave(); renderAll();
  }

  function redo() {
    if (!future.length) return;
    history.push(JSON.stringify(state));
    state = normalizeState(JSON.parse(future.pop()));
    selection = validSelection(selection) ? selection : firstSelection();
    persist(); scheduleServerSave(); renderAll();
  }

  function validSelection(sel) { return Boolean(sel && getSelected(sel)); }

  function getSection(sectionId) { return state.sections.find(s => s.id === sectionId); }
  function getRow(sectionId, rowId) { return getSection(sectionId)?.rows.find(r => r.id === rowId); }
  function getColumn(sectionId, rowId, columnId) { return getRow(sectionId, rowId)?.columns.find(c => c.id === columnId); }
  function getItem(sectionId, rowId, columnId, itemId) { return getColumn(sectionId, rowId, columnId)?.items.find(i => i.id === itemId); }

  function getSelected(sel = selection) {
    if (!sel) return null;
    if (sel.kind === 'section') return getSection(sel.sectionId);
    if (sel.kind === 'row') return getRow(sel.sectionId, sel.rowId);
    if (sel.kind === 'column') return getColumn(sel.sectionId, sel.rowId, sel.columnId);
    if (sel.kind === 'item') return getItem(sel.sectionId, sel.rowId, sel.columnId, sel.itemId);
    return null;
  }

  function normalizeWidths(row) {
    if (!row.columns?.length) return;
    const values = row.columns.map(c => Math.max(5, Number(c.width) || 0));
    const total = values.reduce((a, b) => a + b, 0) || row.columns.length;
    row.columns.forEach((c, i) => { c.width = Number(((values[i] / total) * 100).toFixed(2)); });
  }

  function applyPreset(row, widths) {
    const old = row.columns || [];
    const next = widths.map((w, i) => old[i] ? { ...old[i], width: w } : makeColumn(w));
    if (old.length > widths.length) {
      const target = next[next.length - 1];
      old.slice(widths.length).forEach(col => target.items.push(...(col.items || [])));
    }
    row.columns = next;
    normalizeWidths(row);
  }

  function setColumnWidth(row, columnId, requested) {
    const col = row.columns.find(c => c.id === columnId);
    if (!col || row.columns.length === 1) { if (col) col.width = 100; return; }
    const target = clamp(requested, 10, 90);
    const others = row.columns.filter(c => c.id !== columnId);
    const currentOtherTotal = others.reduce((sum, c) => sum + Number(c.width || 0), 0) || others.length;
    col.width = target;
    others.forEach(c => { c.width = ((Number(c.width || 0) / currentOtherTotal) * (100 - target)); });
    normalizeWidths(row);
  }

  function renderLibraries() {
    $('#elementLibrary').innerHTML = ELEMENTS.map(([type, icon, label]) => `<button class="library-item" draggable="true" data-element="${type}"><span class="library-icon">${icon}</span><strong>${label}</strong></button>`).join('');
    $('#layoutLibrary').innerHTML = LAYOUTS.map(layout => {
      const diagram = layout.widths.map(w => `<i style="width:${w}%"></i>`).join('');
      return `<button class="layout-card" data-layout="${layout.id}"><strong>${layout.label}</strong><span class="layout-diagram">${diagram}</span><small>${layout.note}</small></button>`;
    }).join('');
  }

  function renderAssets() {
    const root = $('#assetLibrary'); if (!root) return;
    if (!assetLibrary.length) { root.innerHTML = '<div class="notice">No uploaded assets yet.</div>'; return; }
    root.innerHTML = assetLibrary.map(asset => `<article class="asset-card" data-asset-id="${asset.id}"><img src="${esc(asset.url)}" alt="${esc(asset.alt || asset.name)}"><div><strong>${esc(asset.name)}</strong><small>${(asset.size / 1024).toFixed(1)} KB</small></div><div class="asset-actions"><button data-asset-action="use">Use</button><button data-asset-action="copy">Copy URL</button><button data-asset-action="delete">×</button></div></article>`).join('');
  }

  function renderBlocks() {
    const root = $('#blockLibrary'); if (!root) return;
    if (!savedBlocks.length) { root.innerHTML = '<div class="notice">Select a section and save it as a reusable block.</div>'; return; }
    root.innerHTML = savedBlocks.map(block => `<article class="saved-block" data-block-id="${block.id}"><div><strong>${esc(block.name)}</strong><small>${esc(block.category || 'Custom')}</small></div><div class="asset-actions"><button data-block-action="insert">Insert</button><button data-block-action="delete">×</button></div></article>`).join('');
  }

  function layerItemLabel(item) {
    return item.label || ELEMENTS.find(entry => entry[0] === item.type)?.[2] || item.type;
  }

  function renderLayers() {
    const root = $('#layersTree'); if (!root) return;
    if (!state.sections.length) { root.innerHTML = '<div class="notice">The canvas is empty.</div>'; return; }
    root.innerHTML = state.sections.map((section, si) => `<div class="layer-section ${selection?.sectionId === section.id ? 'active' : ''}" data-layer-section="${section.id}"><div class="layer-row-main"><button data-layer-select="section">▾ ${esc(section.name || `Section ${si + 1}`)}</button><span>${section.rows.length} row${section.rows.length === 1 ? '' : 's'}</span></div>${section.rows.map((row, ri) => `<div class="layer-row ${selection?.rowId === row.id ? 'active' : ''}" data-layer-row="${row.id}"><button data-layer-select="row">Row ${ri + 1} · ${row.columns.length} col</button>${row.columns.map((col, ci) => `<div class="layer-column ${selection?.columnId === col.id ? 'active' : ''}" data-layer-column="${col.id}"><button data-layer-select="column">Column ${ci + 1}</button>${col.items.map(item => `<button class="layer-item ${selection?.itemId === item.id ? 'active' : ''}" data-layer-item="${item.id}">${esc(layerItemLabel(item))}</button>`).join('')}</div>`).join('')}</div>`).join('')}</div>`).join('');
  }

  function renderProjectsList() {
    const root = $('#projectsList'); if (!root) return;
    if (!serverProjects.length) { root.innerHTML = '<div class="notice">No saved projects yet. Create a new project or save the current canvas.</div>'; return; }
    root.innerHTML = serverProjects.map(project => `<article class="project-row ${project.id === currentProjectId ? 'current' : ''}" data-project-id="${project.id}"><div><strong>${esc(project.name)}</strong><small>Updated ${new Date(project.updatedAt).toLocaleString()}</small></div><div class="project-actions"><button class="btn compact" data-project-action="open">Open</button><button class="btn compact" data-project-action="duplicate">Duplicate</button><button class="btn compact danger" data-project-action="delete">Delete</button></div></article>`).join('');
  }

  async function saveSelectedSectionAsBlock() {
    const section = selection?.sectionId ? getSection(selection.sectionId) : null;
    if (!section) return showToast('Select a section first');
    const name = prompt('Reusable block name', section.name || 'Reusable section');
    if (!name) return;
    try {
      await api('/blocks', { method: 'POST', body: { name, category: 'Custom', data: clone(section) } });
      await refreshAccountData(); showToast('Reusable block saved');
    } catch (error) { showToast(error.message); }
  }

  function insertSavedBlock(block) {
    commit(() => {
      const section = cloneWithIds(block.data);
      section.name = block.name;
      state.sections.push(section);
      selection = { kind: 'section', sectionId: section.id };
    }, { tab: 'style' });
  }

  function useAsset(asset) {
    const selected = getSelected();
    if (selection?.kind === 'item' && selected?.type === 'image') commit(() => { selected.src = asset.url; if (!selected.alt) selected.alt = asset.alt || asset.name; });
    else if (selection?.kind === 'item' && selected?.type === 'media') commit(() => { selected.image = asset.url; if (!selected.alt) selected.alt = asset.alt || asset.name; });
    else if (selection?.kind === 'item' && selected?.type === 'social') commit(() => { selected.links.push({ image: asset.url, url: '', alt: asset.alt || asset.name, title: '', text: '' }); });
    else {
      const target = selectedTargetColumn();
      if (!target) return showToast('Select a column first');
      commit(() => { const col = getColumn(target.sectionId, target.rowId, target.columnId); const item = makeItem('image', { src: asset.url, alt: asset.alt || asset.name }); col.items.push(item); selection = { kind: 'item', ...target, itemId: item.id }; });
    }
    showToast('Asset added to the design');
  }

  function collectLinks() {
    const links = [];
    const add = (url, label, location) => { if (String(url || '').trim()) links.push({ url: String(url), label, location }); };
    state.sections.forEach(section => section.rows.forEach(row => row.columns.forEach(col => col.items.forEach(item => {
      const location = section.name || 'Section';
      if (item.type === 'image') add(item.link, item.alt || 'Linked image', location);
      if (item.type === 'button') add(item.url, item.text || 'Button', location);
      if (item.type === 'social') item.links.forEach(link => add(link.url, link.title || link.alt || 'Icon', location));
      if (item.type === 'media') add(item.url, item.title || item.text || 'Media item', location);
      if (item.type === 'repeater') item.items.forEach(entry => add(entry.url, entry.title || 'Card', location));
      if (['text','html'].includes(item.type)) {
        const doc = new DOMParser().parseFromString(item.html || '', 'text/html');
        doc.querySelectorAll('a[href]').forEach(a => add(a.getAttribute('href'), a.textContent.trim() || 'Text link', location));
      }
    }))));
    return links;
  }

  function renderLinkManager() {
    const links = collectLinks();
    $('#linksList').innerHTML = links.length ? links.map((link, index) => `<article class="link-row"><div><strong>${esc(link.label)}</strong><small>${esc(link.location)}</small></div><code>${esc(link.url)}</code><span class="link-status ${/^(https?:|mailto:|tel:|sms:|\{\{)/i.test(link.url) ? 'ok' : 'warn'}">${/^(https?:|mailto:|tel:|sms:|\{\{)/i.test(link.url) ? 'Valid format' : 'Check URL'}</span></article>`).join('') : '<div class="notice">No links found in this email.</div>';
  }

  function emailPlainText() {
    const parts = [state.subject, state.preheader];
    flattenItems().forEach(item => {
      if (item.type === 'heading') parts.push(item.text);
      if (['text','html'].includes(item.type)) parts.push(new DOMParser().parseFromString(item.html || '', 'text/html').body.textContent || '');
      if (item.type === 'button') parts.push(`${item.text}: ${item.url}`);
      if (item.type === 'media') parts.push(`${item.title || ''} ${item.text || ''} ${item.url || ''}`);
      if (item.type === 'repeater') item.items.forEach(entry => parts.push(`${entry.title || ''} ${entry.text || ''} ${entry.url || ''}`));
    });
    return parts.map(v => String(v || '').trim()).filter(Boolean).join('\n\n');
  }

  function renderAll() {
    renderCanvas();
    renderInspectors();
    renderEmailInspector();
    renderLayers();
    renderAssets();
    renderBlocks();
    updateMeta();
    if ($('#quickProjectName')) $('#quickProjectName').value = state.projectName;
    $('#undoBtn').disabled = !history.length;
    $('#redoBtn').disabled = !future.length;
  }

  function renderCanvas() {
    canvas.className = `email-canvas ${viewport}`;
    canvas.style.width = viewport === 'desktop' ? `${state.width}px` : '360px';
    canvas.style.background = state.contentBackground;
    canvas.style.transform = `scale(${zoom})`;

    if (!state.sections.length) {
      canvas.innerHTML = `<div class="canvas-empty"><strong>Your email is empty</strong>Add a flexible layout from the left panel.</div>`;
      return;
    }

    canvas.innerHTML = state.sections.map((section, sectionIndex) => renderSectionEditor(section, sectionIndex)).join('');
    bindCanvasEvents();
  }

  function renderSectionEditor(section, sectionIndex) {
    const selected = selection?.sectionId === section.id && selection.kind === 'section';
    const hidden = (viewport === 'mobile' && section.hideMobile) || (viewport === 'desktop' && section.hideDesktop);
    const style = `background:${section.background};border:${section.borderWidth}px solid ${section.borderColor};padding:${section.paddingTop}px ${section.paddingRight}px ${section.paddingBottom}px ${section.paddingLeft}px;`;
    return `<section class="section-editor ${selected ? 'selected' : ''}" data-section-id="${section.id}" draggable="true">
      <div class="section-toolbar">
        <button data-section-action="select">${esc(section.name || `Section ${sectionIndex + 1}`)}</button><button data-section-action="up" title="Move up">↑</button><button data-section-action="down" title="Move down">↓</button><button data-section-action="duplicate" title="Duplicate">⧉</button><button data-section-action="delete" title="Delete">×</button>
      </div>
      <div class="section-inner" style="${style}">
        ${hidden ? `<div style="padding:18px;text-align:center;background:#fff4d8;color:#755d1d;font-size:11px;">Section hidden on ${viewport}</div>` : section.rows.map((row, rowIndex) => renderRowEditor(section, row, rowIndex)).join('')}
        <div class="add-row-zone" data-add-row="${section.id}">＋ Add another row to this section</div>
      </div>
    </section>`;
  }

  function renderRowEditor(section, row, rowIndex) {
    const selected = selection?.kind === 'row' && selection.rowId === row.id;
    const hidden = (viewport === 'mobile' && row.hideMobile) || (viewport === 'desktop' && row.hideDesktop);
    if (hidden) return `<div class="row-editor ${selected ? 'selected' : ''}" data-section-id="${section.id}" data-row-id="${row.id}"><div style="padding:14px;background:#fff4d8;color:#755d1d;text-align:center;font-size:10px;">Row hidden on ${viewport}</div></div>`;
    const sourceColumns = viewport === 'mobile' && row.reverseMobile ? [...row.columns].reverse() : row.columns;
    const mobileCount = clamp(row.mobileColumns || 1, 1, Math.min(4, row.columns.length));
    const columns = sourceColumns.map((col, visualIndex) => {
      const originalIndex = row.columns.findIndex(c => c.id === col.id);
      const width = viewport === 'mobile' && row.stackMobile ? 100 / mobileCount : col.width;
      const gap = visualIndex < sourceColumns.length - 1 ? `<div class="gap-editor" style="width:${viewport === 'mobile' && row.stackMobile ? 0 : row.gap}px"></div>` : '';
      return `${renderColumnEditor(section, row, col, width, originalIndex)}${gap}`;
    }).join('');
    const mobileStyle = viewport === 'mobile' && row.stackMobile ? `display:flex;flex-wrap:wrap;` : '';
    return `<div class="row-editor ${selected ? 'selected' : ''}" data-section-id="${section.id}" data-row-id="${row.id}">
      <div class="row-toolbar"><button data-row-action="select">Row</button><button data-row-action="up">↑</button><button data-row-action="down">↓</button><button data-row-action="duplicate">⧉</button><button data-row-action="delete">×</button></div>
      <div class="row-grid" style="${mobileStyle}">${columns}</div>
    </div>`;
  }

  function renderColumnEditor(section, row, col, width, colIndex) {
    const selected = selection?.kind === 'column' && selection.columnId === col.id;
    const style = `width:${width}%;background:${col.background};padding:${col.paddingTop}px ${col.paddingRight}px ${col.paddingBottom}px ${col.paddingLeft}px;text-align:${col.align};vertical-align:${col.valign};`;
    return `<div class="column-editor ${selected ? 'selected' : ''}" style="${style}" data-section-id="${section.id}" data-row-id="${row.id}" data-column-id="${col.id}">
      ${col.items.length ? col.items.map(item => renderItemEditor(section, row, col, item)).join('') : `<div class="column-placeholder">Drop content here<br>or click an element</div>`}
      <span class="column-label">Column ${colIndex + 1} · ${Math.round(col.width)}%</span>
    </div>`;
  }

  function renderItemEditor(section, row, col, item) {
    const selected = selection?.kind === 'item' && selection.itemId === item.id;
    const hidden = (viewport === 'mobile' && item.hideMobile) || (viewport === 'desktop' && item.hideDesktop);
    const content = hidden ? `<div style="padding:10px;background:#fff4d8;color:#755d1d;text-align:center;font-size:10px;">Hidden on ${viewport}</div>` : renderItemPreview(item);
    return `<div class="item-editor ${selected ? 'selected' : ''}" draggable="true" data-section-id="${section.id}" data-row-id="${row.id}" data-column-id="${col.id}" data-item-id="${item.id}">
      <div class="item-toolbar"><button data-item-action="up">↑</button><button data-item-action="down">↓</button><button data-item-action="duplicate">⧉</button><button data-item-action="delete">×</button></div>${content}
    </div>`;
  }

  function safeRichHtml(html = '') {
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
    doc.querySelectorAll('script,style,iframe,object,embed,form,input,textarea,button,video,audio').forEach(el => el.remove());
    doc.querySelectorAll('*').forEach(el => {
      [...el.attributes].forEach(attr => {
        const name = attr.name.toLowerCase();
        const value = attr.value.trim().toLowerCase();
        if (name.startsWith('on') || ['srcdoc','formaction'].includes(name) || (['href', 'src', 'xlink:href'].includes(name) && /^(javascript:|data:text\/html)/i.test(value)) || (name === 'style' && /(expression\s*\(|javascript:|url\s*\(\s*data:text\/html)/i.test(value))) el.removeAttribute(attr.name);
      });
    });
    return doc.body.firstElementChild?.innerHTML || '';
  }

  function pad(item) { return `${item.paddingTop || 0}px ${item.paddingRight || 0}px ${item.paddingBottom || 0}px ${item.paddingLeft || 0}px`; }

  function renderItemPreview(item) {
    const bg = item.background || 'transparent';
    const mobile = viewport === 'mobile';
    if (item.type === 'heading') {
      const align = mobile && item.mobileAlign && item.mobileAlign !== 'same' ? item.mobileAlign : item.align;
      const size = mobile ? (item.mobileFontSize || item.fontSize) : item.fontSize;
      return `<div style="background:${bg};padding:${pad(item)};font-family:${state.fontFamily};font-size:${size}px;line-height:${item.lineHeight};font-weight:${item.fontWeight};color:${item.color};text-align:${align};">${esc(item.text)}</div>`;
    }
    if (item.type === 'text') {
      const align = mobile && item.mobileAlign && item.mobileAlign !== 'same' ? item.mobileAlign : item.align;
      const size = mobile ? (item.mobileFontSize || item.fontSize) : item.fontSize;
      return `<div style="background:${bg};padding:${pad(item)};font-family:${state.fontFamily};font-size:${size}px;line-height:${item.lineHeight};color:${item.color};text-align:${align};">${safeRichHtml(item.html)}</div>`;
    }
    if (item.type === 'image') {
      const src = mobile && item.mobileSrc ? item.mobileSrc : item.src;
      const width = mobile ? `${clamp(item.mobileWidth || 100, 10, 100)}%` : `${item.width}px`;
      const image = src ? `<img src="${esc(src)}" alt="${esc(item.alt)}" style="display:block;max-width:100%;width:${width};height:auto;border:0;border-radius:${item.borderRadius}px;">` : `<div style="border:1px dashed #b8c0cc;padding:24px;text-align:center;color:#7c8798;font-size:11px;">Add an image URL</div>`;
      return `<div style="background:${bg};padding:${pad(item)};text-align:${item.align};"><span style="display:inline-block;max-width:100%;">${image}</span></div>`;
    }
    if (item.type === 'button') return `<div style="background:${bg};padding:${pad(item)};text-align:${item.align};"><span style="display:${mobile && item.fullMobile ? 'block' : 'inline-block'};background:${item.buttonColor};color:${item.textColor};padding:${item.buttonPaddingY}px ${item.buttonPaddingX}px;border-radius:${item.borderRadius}px;font-family:${state.fontFamily};font-size:${item.fontSize}px;font-weight:${item.fontWeight};text-align:center;">${esc(item.text)}</span></div>`;
    if (item.type === 'social') return renderSocialPreview(item);
    if (item.type === 'media') return renderMediaPreview(item);
    if (item.type === 'repeater') return renderRepeaterPreview(item);
    if (item.type === 'table') return renderTablePreview(item);
    if (item.type === 'divider') return `<div style="background:${bg};padding:${pad(item)};"><div style="height:${item.thickness}px;background:${item.color};width:${item.width}%;margin:0 auto;"></div></div>`;
    if (item.type === 'spacer') return `<div style="height:${item.height}px;background:${bg};font-size:1px;line-height:1px;">&nbsp;</div>`;
    if (item.type === 'html') return `<div style="background:${bg};padding:${pad(item)};">${safeRichHtml(item.html)}</div>`;
    return '';
  }

  function renderSocialPreview(item) {
    const direction = viewport === 'mobile' && item.mobileDirection !== 'same' ? item.mobileDirection : item.direction;
    const columns = viewport === 'mobile' ? clamp(item.mobileColumns || 1, 1, 6) : clamp(item.desktopColumns || 1, 1, 8);
    const entries = (item.links || []).map(link => {
      const icon = link.image ? `<img src="${esc(link.image)}" alt="${esc(link.alt)}" width="${item.iconSize}" height="${item.iconSize}" style="display:block;width:${item.iconSize}px;height:${item.iconSize}px;border:0;">` : `<span style="display:grid;place-items:center;width:${item.iconSize}px;height:${item.iconSize}px;border:1px dashed #9ca6b5;font-size:8px;color:#7b8595;">icon</span>`;
      const copy = item.showText ? `<span style="font-size:10px;line-height:1.3;color:${state.textColor};">${esc(link.title || link.alt || '')}${link.text ? `<small style="display:block;color:#7b8595;">${esc(link.text)}</small>` : ''}</span>` : '';
      return `<span style="display:flex;${direction === 'vertical' ? 'flex-direction:row;' : 'flex-direction:column;'}align-items:center;justify-content:center;gap:5px;padding:${item.itemPadding || 0}px;background:${item.itemBackground};border:${item.itemBorderWidth || 0}px solid ${item.itemBorderColor};border-radius:${item.itemRadius || 0}px;">${icon}${copy}</span>`;
    });
    const layout = direction === 'vertical'
      ? `display:flex;flex-direction:column;gap:${item.gap}px;align-items:${item.align === 'right' ? 'flex-end' : item.align === 'center' ? 'center' : 'flex-start'};`
      : `display:grid;grid-template-columns:repeat(${columns},max-content);gap:${item.gap}px;justify-content:${item.align};align-items:start;`;
    return `<div style="background:${item.background};padding:${pad(item)};text-align:${item.align};"><span style="${layout}">${entries.join('') || '<small style="color:#8892a1;">Add icon links</small>'}</span></div>`;
  }

  function renderMediaPreview(item) {
    const image = item.image ? `<img src="${esc(item.image)}" alt="${esc(item.alt)}" width="${item.imageWidth}" style="display:block;width:${item.imageWidth}px;height:auto;border:0;">` : `<span style="display:grid;place-items:center;width:${item.imageWidth}px;height:${item.imageWidth}px;border:1px dashed #9ca6b5;font-size:8px;color:#7b8595;">icon</span>`;
    const copy = `<div style="min-width:0;text-align:${item.align};"><strong style="display:${item.title ? 'block' : 'none'};font-size:${item.titleSize}px;color:${item.titleColor};line-height:1.3;">${esc(item.title)}</strong><span style="font-size:${item.fontSize}px;color:${item.color};line-height:1.45;word-break:break-word;">${esc(item.text)}</span></div>`;
    const vertical = ['top','bottom'].includes(item.imagePosition);
    const reverse = ['right','bottom'].includes(item.imagePosition);
    return `<div style="background:${item.background};padding:${pad(item)};"><div style="display:flex;flex-direction:${vertical ? 'column' : 'row'};${reverse ? 'flex-direction:' + (vertical ? 'column-reverse' : 'row-reverse') + ';' : ''}gap:${item.gap}px;align-items:${vertical ? (item.align === 'center' ? 'center' : item.align === 'right' ? 'flex-end' : 'flex-start') : 'center'};background:${item.itemBackground};border:${item.borderWidth}px solid ${item.borderColor};border-radius:${item.borderRadius}px;">${image}${copy}</div></div>`;
  }

  function renderRepeaterPreview(item) {
    const cols = viewport === 'mobile' ? clamp(item.mobileColumns || 1, 1, 4) : clamp(item.desktopColumns || 1, 1, 6);
    const entries = (item.items || []).map(entry => {
      const image = entry.image ? `<img src="${esc(entry.image)}" alt="${esc(entry.alt)}" style="display:block;width:${item.imageWidth}px;max-width:100%;height:auto;border:0;">` : '';
      const copy = `<div><strong style="display:block;font-size:${item.titleSize}px;line-height:1.3;color:${item.titleColor};margin-bottom:${entry.text ? 4 : 0}px;">${esc(entry.title)}</strong>${entry.text ? `<span style="display:block;font-size:${item.fontSize}px;line-height:1.45;color:${item.color};">${esc(entry.text)}</span>` : ''}</div>`;
      const vertical = ['top','bottom'].includes(item.imagePosition);
      const reverse = ['right','bottom'].includes(item.imagePosition);
      return `<div style="padding:${item.itemPadding}px;background:${item.itemBackground};border:${item.borderWidth}px solid ${item.borderColor};border-radius:${item.borderRadius}px;text-align:${item.align};display:flex;flex-direction:${vertical ? (reverse ? 'column-reverse' : 'column') : (reverse ? 'row-reverse' : 'row')};gap:8px;align-items:${vertical ? (item.align === 'center' ? 'center' : item.align === 'right' ? 'flex-end' : 'flex-start') : 'center'};">${image}${copy}</div>`;
    }).join('');
    return `<div style="background:${item.background};padding:${pad(item)};"><div style="display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:${item.gap}px;">${entries}</div></div>`;
  }

  function renderTablePreview(item) {
    const headers = item.headers || [];
    const rows = item.rows || [];
    return `<div style="background:${item.background};padding:${pad(item)};overflow:hidden;"><table style="width:100%;border-collapse:collapse;font-family:${state.fontFamily};font-size:${item.fontSize}px;"><thead><tr>${headers.map(h => `<th style="padding:${item.cellPadding}px;border:1px solid ${item.borderColor};background:${item.headerBackground};color:${item.headerColor};text-align:${item.align};">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((row, ri) => `<tr>${headers.map((_, ci) => `<td style="padding:${item.cellPadding}px;border:1px solid ${item.borderColor};background:${ri % 2 ? item.altRowBackground : item.cellBackground};color:${item.cellColor};text-align:${item.align};">${esc(row[ci] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function bindCanvasEvents() {
    $$('.section-editor', canvas).forEach(sectionEl => {
      sectionEl.addEventListener('click', e => {
        const action = e.target.closest('[data-section-action]')?.dataset.sectionAction;
        if (!action || e.target.closest('.row-editor')) return;
        e.stopPropagation(); handleSectionAction(sectionEl.dataset.sectionId, action);
      });
      sectionEl.addEventListener('dragstart', e => {
        if (e.target.closest('.item-editor')) return;
        drag = { kind: 'section', sectionId: sectionEl.dataset.sectionId };
        sectionEl.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', `section:${sectionEl.dataset.sectionId}`);
      });
      sectionEl.addEventListener('dragend', () => { drag = null; clearDropState(); sectionEl.classList.remove('dragging'); });
      sectionEl.addEventListener('dragover', e => {
        if (drag?.kind !== 'section' || drag.sectionId === sectionEl.dataset.sectionId) return;
        e.preventDefault(); clearDropState();
        const rect = sectionEl.getBoundingClientRect();
        sectionEl.classList.add(e.clientY < rect.top + rect.height / 2 ? 'drop-before' : 'drop-after');
      });
      sectionEl.addEventListener('drop', e => {
        if (drag?.kind !== 'section' || drag.sectionId === sectionEl.dataset.sectionId) return;
        e.preventDefault();
        const rect = sectionEl.getBoundingClientRect();
        reorderSection(drag.sectionId, sectionEl.dataset.sectionId, e.clientY < rect.top + rect.height / 2);
      });
    });

    $$('.row-editor', canvas).forEach(rowEl => {
      rowEl.addEventListener('click', e => {
        const action = e.target.closest('[data-row-action]')?.dataset.rowAction;
        if (!action || e.target.closest('.column-editor')) return;
        e.stopPropagation(); handleRowAction(rowEl.dataset.sectionId, rowEl.dataset.rowId, action);
      });
    });

    $$('.column-editor', canvas).forEach(colEl => {
      colEl.addEventListener('click', e => {
        if (e.target.closest('.item-editor')) return;
        e.stopPropagation();
        selection = { kind: 'column', sectionId: colEl.dataset.sectionId, rowId: colEl.dataset.rowId, columnId: colEl.dataset.columnId };
        renderAll(); switchRightTab('layout');
      });
      colEl.addEventListener('dragover', e => {
        if (!['library', 'item'].includes(drag?.kind)) return;
        e.preventDefault(); e.stopPropagation(); colEl.classList.add('drop-active');
      });
      colEl.addEventListener('dragleave', e => { if (!colEl.contains(e.relatedTarget)) colEl.classList.remove('drop-active'); });
      colEl.addEventListener('drop', e => {
        if (!['library', 'item'].includes(drag?.kind) || e.target.closest('.item-editor')) return;
        e.preventDefault(); e.stopPropagation();
        const target = { sectionId: colEl.dataset.sectionId, rowId: colEl.dataset.rowId, columnId: colEl.dataset.columnId };
        if (drag.kind === 'library') addItemToColumn(target, drag.type);
        else moveItem(drag, target, null);
      });
    });

    $$('.item-editor', canvas).forEach(itemEl => {
      itemEl.addEventListener('click', e => {
        e.stopPropagation();
        const ref = itemRef(itemEl);
        const action = e.target.closest('[data-item-action]')?.dataset.itemAction;
        if (action) handleItemAction(ref, action);
        else { selection = { kind: 'item', ...ref }; renderAll(); switchRightTab('content'); }
      });
      itemEl.addEventListener('dragstart', e => {
        e.stopPropagation(); drag = { kind: 'item', ...itemRef(itemEl) };
        itemEl.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', `item:${drag.itemId}`);
      });
      itemEl.addEventListener('dragend', e => { e.stopPropagation(); drag = null; clearDropState(); itemEl.classList.remove('dragging'); });
      itemEl.addEventListener('dragover', e => {
        if (!['library', 'item'].includes(drag?.kind)) return;
        e.preventDefault(); e.stopPropagation(); clearItemDropState();
        const rect = itemEl.getBoundingClientRect(); itemEl.classList.add(e.clientY < rect.top + rect.height / 2 ? 'drop-before' : 'drop-after');
      });
      itemEl.addEventListener('drop', e => {
        if (!['library', 'item'].includes(drag?.kind)) return;
        e.preventDefault(); e.stopPropagation();
        const targetRef = itemRef(itemEl);
        const targetCol = getColumn(targetRef.sectionId, targetRef.rowId, targetRef.columnId);
        const idx = targetCol.items.findIndex(i => i.id === targetRef.itemId);
        const rect = itemEl.getBoundingClientRect();
        const insertAt = idx + (e.clientY < rect.top + rect.height / 2 ? 0 : 1);
        const target = { sectionId: targetRef.sectionId, rowId: targetRef.rowId, columnId: targetRef.columnId };
        if (drag.kind === 'library') addItemToColumn(target, drag.type, insertAt);
        else moveItem(drag, target, insertAt);
      });
    });

    $$('[data-add-row]', canvas).forEach(btn => btn.addEventListener('click', e => {
      e.stopPropagation();
      const sectionId = btn.dataset.addRow;
      commit(() => {
        const section = getSection(sectionId); const row = makeRow([100]); section.rows.push(row);
        selection = { kind: 'column', sectionId, rowId: row.id, columnId: row.columns[0].id };
      }, { tab: 'layout' });
    }));
  }

  function itemRef(el) { return { sectionId: el.dataset.sectionId, rowId: el.dataset.rowId, columnId: el.dataset.columnId, itemId: el.dataset.itemId }; }
  function clearItemDropState() { $$('.item-editor', canvas).forEach(el => el.classList.remove('drop-before', 'drop-after')); }
  function clearDropState() { $$('.section-editor', canvas).forEach(el => el.classList.remove('drop-before', 'drop-after')); $$('.column-editor', canvas).forEach(el => el.classList.remove('drop-active')); clearItemDropState(); }

  function handleSectionAction(sectionId, action) {
    if (action === 'select') { selection = { kind: 'section', sectionId }; renderAll(); switchRightTab('style'); return; }
    commit(() => {
      const idx = state.sections.findIndex(s => s.id === sectionId);
      if (idx < 0) return;
      if (action === 'up' && idx > 0) [state.sections[idx - 1], state.sections[idx]] = [state.sections[idx], state.sections[idx - 1]];
      if (action === 'down' && idx < state.sections.length - 1) [state.sections[idx + 1], state.sections[idx]] = [state.sections[idx], state.sections[idx + 1]];
      if (action === 'duplicate') { const copy = cloneWithIds(state.sections[idx]); state.sections.splice(idx + 1, 0, copy); selection = { kind: 'section', sectionId: copy.id }; }
      if (action === 'delete') { state.sections.splice(idx, 1); selection = firstSelection(); }
    });
  }

  function handleRowAction(sectionId, rowId, action) {
    if (action === 'select') { selection = { kind: 'row', sectionId, rowId }; renderAll(); switchRightTab('layout'); return; }
    commit(() => {
      const section = getSection(sectionId); const idx = section.rows.findIndex(r => r.id === rowId); if (idx < 0) return;
      if (action === 'up' && idx > 0) [section.rows[idx - 1], section.rows[idx]] = [section.rows[idx], section.rows[idx - 1]];
      if (action === 'down' && idx < section.rows.length - 1) [section.rows[idx + 1], section.rows[idx]] = [section.rows[idx], section.rows[idx + 1]];
      if (action === 'duplicate') { const copy = cloneWithIds(section.rows[idx]); section.rows.splice(idx + 1, 0, copy); selection = { kind: 'row', sectionId, rowId: copy.id }; }
      if (action === 'delete') { section.rows.splice(idx, 1); selection = { kind: 'section', sectionId }; }
    });
  }

  function handleItemAction(ref, action) {
    commit(() => {
      const col = getColumn(ref.sectionId, ref.rowId, ref.columnId); const idx = col.items.findIndex(i => i.id === ref.itemId); if (idx < 0) return;
      if (action === 'up' && idx > 0) [col.items[idx - 1], col.items[idx]] = [col.items[idx], col.items[idx - 1]];
      if (action === 'down' && idx < col.items.length - 1) [col.items[idx + 1], col.items[idx]] = [col.items[idx], col.items[idx + 1]];
      if (action === 'duplicate') { const copy = cloneWithIds(col.items[idx]); col.items.splice(idx + 1, 0, copy); selection = { kind: 'item', sectionId: ref.sectionId, rowId: ref.rowId, columnId: ref.columnId, itemId: copy.id }; }
      if (action === 'delete') { col.items.splice(idx, 1); selection = { kind: 'column', sectionId: ref.sectionId, rowId: ref.rowId, columnId: ref.columnId }; }
    });
  }

  function cloneWithIds(value) {
    const copy = clone(value);
    const renew = obj => {
      if (!obj || typeof obj !== 'object') return;
      if (obj.id) obj.id = uid(obj.type || obj.columns ? 'node' : 'id');
      Object.values(obj).forEach(v => { if (Array.isArray(v)) v.forEach(renew); else if (v && typeof v === 'object') renew(v); });
    };
    renew(copy); return copy;
  }

  function reorderSection(sourceId, targetId, before) {
    commit(() => {
      const sourceIndex = state.sections.findIndex(s => s.id === sourceId); if (sourceIndex < 0) return;
      const [moved] = state.sections.splice(sourceIndex, 1);
      let targetIndex = state.sections.findIndex(s => s.id === targetId); if (!before) targetIndex++;
      state.sections.splice(targetIndex, 0, moved); selection = { kind: 'section', sectionId: moved.id };
    });
  }

  function addItemToColumn(target, type, index = null) {
    commit(() => {
      const col = getColumn(target.sectionId, target.rowId, target.columnId); if (!col) return;
      const item = makeItem(type);
      if (index === null || index < 0 || index > col.items.length) col.items.push(item); else col.items.splice(index, 0, item);
      selection = { kind: 'item', ...target, itemId: item.id };
    }, { tab: 'content' });
    drag = null;
  }

  function moveItem(source, target, index = null) {
    commit(() => {
      const sourceCol = getColumn(source.sectionId, source.rowId, source.columnId); const sourceIndex = sourceCol?.items.findIndex(i => i.id === source.itemId) ?? -1; if (sourceIndex < 0) return;
      const [item] = sourceCol.items.splice(sourceIndex, 1);
      const targetCol = getColumn(target.sectionId, target.rowId, target.columnId); if (!targetCol) return;
      let insertAt = index;
      if (sourceCol === targetCol && insertAt !== null && sourceIndex < insertAt) insertAt--;
      if (insertAt === null || insertAt < 0 || insertAt > targetCol.items.length) targetCol.items.push(item); else targetCol.items.splice(insertAt, 0, item);
      selection = { kind: 'item', ...target, itemId: item.id };
    });
    drag = null;
  }

  function addLayout(layoutId) {
    const layout = LAYOUTS.find(l => l.id === layoutId) || LAYOUTS[0];
    commit(() => {
      const section = makeSection([makeRow(layout.widths)]); state.sections.push(section);
      selection = { kind: 'column', sectionId: section.id, rowId: section.rows[0].id, columnId: section.rows[0].columns[0].id };
    }, { tab: 'layout' });
  }

  function selectedTargetColumn() {
    if (selection?.kind === 'column') return { sectionId: selection.sectionId, rowId: selection.rowId, columnId: selection.columnId };
    if (selection?.kind === 'item') return { sectionId: selection.sectionId, rowId: selection.rowId, columnId: selection.columnId };
    if (selection?.kind === 'row') {
      const row = getSelected(); const col = row?.columns[0]; if (col) return { sectionId: selection.sectionId, rowId: selection.rowId, columnId: col.id };
    }
    if (selection?.kind === 'section') {
      const section = getSelected(); const row = section?.rows.at(-1); const col = row?.columns[0]; if (col) return { sectionId: selection.sectionId, rowId: row.id, columnId: col.id };
    }
    const section = state.sections.at(-1); const row = section?.rows.at(-1); const col = row?.columns[0];
    if (col) return { sectionId: section.id, rowId: row.id, columnId: col.id };
    return null;
  }

  const field = (label, prop, value, type = 'text', attrs = '', help = '') => `<label class="field"><span>${label}</span><input type="${type}" data-prop="${prop}" value="${esc(value)}" ${attrs}>${help ? `<small class="field-help">${help}</small>` : ''}</label>`;
  const textarea = (label, prop, value, help = '') => `<label class="field"><span>${label}</span><textarea data-prop="${prop}" rows="4">${esc(value)}</textarea>${help ? `<small class="field-help">${help}</small>` : ''}</label>`;
  const richTextEditor = (label, value, help = '') => `<div class="field rich-field"><span>${label}</span><div class="rich-toolbar"><button type="button" data-rich-command="bold"><strong>B</strong></button><button type="button" data-rich-command="italic"><em>I</em></button><button type="button" data-rich-command="underline"><u>U</u></button><button type="button" data-rich-command="insertUnorderedList">• List</button><button type="button" data-rich-command="insertOrderedList">1. List</button><button type="button" data-rich-command="createLink">Link</button><button type="button" data-rich-command="removeFormat">Clear</button></div><div class="rich-editor" contenteditable="true" data-rich-prop="html">${safeRichHtml(value)}</div>${help ? `<small class="field-help">${help}</small>` : ''}</div>`;
  const selectField = (label, prop, value, options, help = '') => `<label class="field"><span>${label}</span><select data-prop="${prop}">${options.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>${help ? `<small class="field-help">${help}</small>` : ''}</label>`;
  const check = (label, prop, value) => `<label class="check-field"><input type="checkbox" data-prop="${prop}" ${value ? 'checked' : ''}><span>${label}</span></label>`;
  const color = (label, prop, value) => field(label, prop, value || '#ffffff', 'color');
  const paddingFields = obj => `<div class="field-label">Padding</div><div class="field-row four">${field('Top', 'paddingTop', obj.paddingTop || 0, 'number', 'min="0" max="100"')}${field('Right', 'paddingRight', obj.paddingRight || 0, 'number', 'min="0" max="100"')}${field('Bottom', 'paddingBottom', obj.paddingBottom || 0, 'number', 'min="0" max="100"')}${field('Left', 'paddingLeft', obj.paddingLeft || 0, 'number', 'min="0" max="100"')}</div>`;
  const inspectorTitle = (title, kind) => `<div class="inspector-title"><h3>${esc(title)}</h3><span>${esc(kind)}</span></div>`;
  const emptyInspector = () => `<div class="inspector-empty"><div class="empty-icon">✦</div><h3>Select something</h3><p>Select a section, row, column or element in the canvas.</p></div>`;

  function renderInspectors() {
    const obj = getSelected();
    if (!obj || !selection) {
      $('#contentInspector').innerHTML = emptyInspector(); $('#styleInspector').innerHTML = emptyInspector(); $('#layoutInspector').innerHTML = emptyInspector(); return;
    }
    $('#contentInspector').innerHTML = renderContentInspector(obj);
    $('#styleInspector').innerHTML = renderStyleInspector(obj);
    $('#layoutInspector').innerHTML = renderLayoutInspector(obj);
    bindInspectorEvents();
  }

  function renderContentInspector(obj) {
    if (selection.kind === 'section') return inspectorTitle('Section', 'container') + field('Section name', 'name', obj.name || 'Section') + `<p class="notice">A section can contain multiple rows. Every row may use a different column layout.</p><button class="btn wide" data-command="add-row">＋ Add row</button>`;
    if (selection.kind === 'row') return inspectorTitle('Row', 'layout') + `<p class="notice">Drag any element into any column. Use Responsive to control stacking and mobile order.</p>`;
    if (selection.kind === 'column') return inspectorTitle('Column', 'drop zone') + `<p class="notice">This column accepts all content types, including reusable item groups and repeaters.</p><button class="btn wide" data-command="add-text">＋ Add rich text</button>`;
    let html = inspectorTitle(ELEMENTS.find(x => x[0] === obj.type)?.[2] || obj.type, 'element') + field('Layer label', 'label', obj.label || '');
    if (obj.type === 'heading') html += field('Heading text', 'text', obj.text) + selectField('HTML level', 'level', obj.level, [['h1','H1'],['h2','H2'],['h3','H3'],['h4','H4']]);
    if (obj.type === 'text') html += richTextEditor('Rich text', obj.html, 'Supports paragraphs, links, lists and basic inline formatting.');
    if (obj.type === 'image') html += field('Desktop image URL', 'src', obj.src, 'url', '', 'Use an uploaded asset or public HTTPS URL.') + field('Optional mobile image URL', 'mobileSrc', obj.mobileSrc || '', 'url') + field('Alt text', 'alt', obj.alt) + field('Link URL', 'link', obj.link, 'text');
    if (obj.type === 'button') html += field('Button text', 'text', obj.text) + field('Destination URL', 'url', obj.url, 'text');
    if (obj.type === 'social') html += renderSocialEditor(obj);
    if (obj.type === 'media') html += field('Icon / image URL', 'image', obj.image, 'url') + field('Alt text', 'alt', obj.alt) + field('Title', 'title', obj.title) + textarea('Text', 'text', obj.text) + field('Link', 'url', obj.url, 'text', '', 'Supports https:, mailto: and tel:.');
    if (obj.type === 'repeater') html += renderRepeaterEditor(obj);
    if (obj.type === 'table') html += textarea('Table headings', 'headersText', obj.headers.join(' | '), 'Separate columns using |') + textarea('Table rows', 'rowsText', obj.rows.map(r => r.join(' | ')).join('\n'), 'One row per line. Separate cells using |');
    if (obj.type === 'html') html += `<div class="notice">Scripts, forms, iframes and embedded media are removed during export.</div>` + textarea('Custom email-safe HTML', 'html', obj.html);
    if (['divider','spacer'].includes(obj.type)) html += `<p class="notice">This element has no text content. Use Style for visual controls.</p>`;
    return html;
  }

  function renderSocialEditor(obj) {
    const entries = (obj.links || []).map((link, i) => `<div class="social-entry" data-social-entry="${i}"><div class="social-entry-head"><strong>Item ${i + 1}</strong><button class="remove-mini" data-remove-social="${i}">Remove</button></div>${field('Icon image URL', `social.${i}.image`, link.image, 'url')}${field('Destination link', `social.${i}.url`, link.url, 'text')}${field('Alt text', `social.${i}.alt`, link.alt)}${field('Optional title', `social.${i}.title`, link.title || '')}${field('Optional supporting text', `social.${i}.text`, link.text || '')}</div>`).join('');
    return `<div class="social-list">${entries || '<div class="notice">No items added yet.</div>'}</div><button class="btn wide" data-command="add-social">＋ Add item</button>`;
  }

  function renderRepeaterEditor(obj) {
    const entries = (obj.items || []).map((entry, i) => `<div class="social-entry"><div class="social-entry-head"><strong>Card ${i + 1}</strong><button class="remove-mini" data-remove-repeater="${i}">Remove</button></div>${field('Image URL', `repeater.${i}.image`, entry.image, 'url')}${field('Alt text', `repeater.${i}.alt`, entry.alt)}${field('Title', `repeater.${i}.title`, entry.title)}${textarea('Description', `repeater.${i}.text`, entry.text)}${field('Link', `repeater.${i}.url`, entry.url, 'text')}</div>`).join('');
    return `<div class="social-list">${entries || '<div class="notice">No cards added yet.</div>'}</div><button class="btn wide" data-command="add-repeater">＋ Add card</button>`;
  }

  function renderStyleInspector(obj) {
    if (selection.kind === 'section') return inspectorTitle('Section style', 'container') + color('Background', 'background', obj.background) + `<div class="field-row">${color('Border colour', 'borderColor', obj.borderColor)}${field('Border width', 'borderWidth', obj.borderWidth, 'number', 'min="0" max="10"')}</div>` + paddingFields(obj);
    if (selection.kind === 'row') return inspectorTitle('Row style', 'layout') + `<p class="notice">Use column backgrounds, padding and row gap to create cards, gutters and footer grids.</p>`;
    if (selection.kind === 'column') return inspectorTitle('Column style', 'drop zone') + color('Background', 'background', obj.background === 'transparent' ? '#ffffff' : obj.background) + selectField('Text alignment', 'align', obj.align, [['left','Left'],['center','Centre'],['right','Right']]) + paddingFields(obj);
    let html = inspectorTitle('Element style', obj.type);
    if (['heading','text'].includes(obj.type)) html += `<div class="field-row">${field('Desktop font', 'fontSize', obj.fontSize, 'number', 'min="8" max="72"')}${field('Mobile font', 'mobileFontSize', obj.mobileFontSize || obj.fontSize, 'number', 'min="8" max="72"')}</div>` + field('Line height', 'lineHeight', obj.lineHeight, 'number', 'min="1" max="3" step="0.05"') + color('Text colour', 'color', obj.color) + selectField('Desktop alignment', 'align', obj.align, [['left','Left'],['center','Centre'],['right','Right'],['justify','Justify']]) + selectField('Mobile alignment', 'mobileAlign', obj.mobileAlign || 'same', [['same','Same as desktop'],['left','Left'],['center','Centre'],['right','Right']]) + color('Background', 'backgroundColor', obj.background === 'transparent' ? '#ffffff' : obj.background) + paddingFields(obj);
    if (obj.type === 'heading') html += field('Font weight', 'fontWeight', obj.fontWeight, 'number', 'min="400" max="900" step="100"');
    if (obj.type === 'text') html += color('Link colour', 'linkColor', obj.linkColor);
    if (obj.type === 'image') html += `<div class="field-row">${field('Desktop width px', 'width', obj.width, 'number', 'min="20" max="1200"')}${field('Mobile width %', 'mobileWidth', obj.mobileWidth || 100, 'number', 'min="10" max="100"')}</div>` + selectField('Alignment', 'align', obj.align, [['left','Left'],['center','Centre'],['right','Right']]) + field('Corner radius', 'borderRadius', obj.borderRadius, 'number', 'min="0" max="60"') + color('Background', 'backgroundColor', obj.background === 'transparent' ? '#ffffff' : obj.background) + paddingFields(obj);
    if (obj.type === 'button') html += `<div class="field-row">${color('Button colour', 'buttonColor', obj.buttonColor)}${color('Text colour', 'textColor', obj.textColor)}</div>` + selectField('Alignment', 'align', obj.align, [['left','Left'],['center','Centre'],['right','Right']]) + `<div class="field-row">${field('Font size', 'fontSize', obj.fontSize, 'number', 'min="10" max="30"')}${field('Corner radius', 'borderRadius', obj.borderRadius, 'number', 'min="0" max="50"')}</div>` + `<div class="field-row">${field('Vertical padding', 'buttonPaddingY', obj.buttonPaddingY, 'number', 'min="4" max="30"')}${field('Horizontal padding', 'buttonPaddingX', obj.buttonPaddingX, 'number', 'min="8" max="60"')}</div>` + check('Full-width button on mobile', 'fullMobile', obj.fullMobile) + paddingFields(obj);
    if (obj.type === 'social') html += selectField('Desktop arrangement', 'direction', obj.direction, [['horizontal','Inline / grid'],['vertical','Stack vertically']]) + selectField('Mobile arrangement', 'mobileDirection', obj.mobileDirection, [['same','Same as desktop'],['horizontal','Inline / grid'],['vertical','Stack vertically']]) + `<div class="field-row">${field('Desktop columns', 'desktopColumns', obj.desktopColumns || 5, 'number', 'min="1" max="8"')}${field('Mobile columns', 'mobileColumns', obj.mobileColumns || 3, 'number', 'min="1" max="6"')}</div>` + selectField('Alignment', 'align', obj.align, [['left','Left'],['center','Centre'],['right','Right']]) + `<div class="field-row">${field('Icon size', 'iconSize', obj.iconSize, 'number', 'min="12" max="100"')}${field('Gap', 'gap', obj.gap, 'number', 'min="0" max="40"')}</div>` + check('Show title/text', 'showText', obj.showText) + `<div class="field-row">${field('Item padding', 'itemPadding', obj.itemPadding || 0, 'number', 'min="0" max="30"')}${field('Item radius', 'itemRadius', obj.itemRadius || 0, 'number', 'min="0" max="50"')}</div><div class="field-row">${color('Item background', 'itemBackground', obj.itemBackground === 'transparent' ? '#ffffff' : obj.itemBackground)}${color('Item border', 'itemBorderColor', obj.itemBorderColor === 'transparent' ? '#ffffff' : obj.itemBorderColor)}</div>` + field('Border width', 'itemBorderWidth', obj.itemBorderWidth || 0, 'number', 'min="0" max="5"') + paddingFields(obj);
    if (obj.type === 'media') html += selectField('Image position', 'imagePosition', obj.imagePosition, [['left','Left'],['right','Right'],['top','Above'],['bottom','Below']]) + `<div class="field-row">${field('Image width', 'imageWidth', obj.imageWidth, 'number', 'min="12" max="200"')}${field('Gap', 'gap', obj.gap, 'number', 'min="0" max="40"')}</div><div class="field-row">${field('Title size', 'titleSize', obj.titleSize, 'number', 'min="8" max="40"')}${field('Text size', 'fontSize', obj.fontSize, 'number', 'min="8" max="30"')}</div><div class="field-row">${color('Title colour', 'titleColor', obj.titleColor)}${color('Text colour', 'color', obj.color)}</div>` + selectField('Alignment', 'align', obj.align, [['left','Left'],['center','Centre'],['right','Right']]) + `<div class="field-row">${color('Card background', 'itemBackground', obj.itemBackground === 'transparent' ? '#ffffff' : obj.itemBackground)}${color('Border colour', 'borderColor', obj.borderColor === 'transparent' ? '#ffffff' : obj.borderColor)}</div><div class="field-row">${field('Border width', 'borderWidth', obj.borderWidth, 'number', 'min="0" max="5"')}${field('Radius', 'borderRadius', obj.borderRadius, 'number', 'min="0" max="40"')}</div>` + paddingFields(obj);
    if (obj.type === 'repeater') html += `<div class="field-row">${field('Desktop columns', 'desktopColumns', obj.desktopColumns, 'number', 'min="1" max="6"')}${field('Mobile columns', 'mobileColumns', obj.mobileColumns, 'number', 'min="1" max="4"')}</div>` + selectField('Image position', 'imagePosition', obj.imagePosition, [['top','Above'],['bottom','Below'],['left','Left'],['right','Right']]) + `<div class="field-row">${field('Grid gap', 'gap', obj.gap, 'number', 'min="0" max="40"')}${field('Card padding', 'itemPadding', obj.itemPadding, 'number', 'min="0" max="40"')}</div><div class="field-row">${field('Image width', 'imageWidth', obj.imageWidth, 'number', 'min="12" max="300"')}${field('Radius', 'borderRadius', obj.borderRadius, 'number', 'min="0" max="40"')}</div><div class="field-row">${field('Title size', 'titleSize', obj.titleSize, 'number', 'min="8" max="40"')}${field('Text size', 'fontSize', obj.fontSize, 'number', 'min="8" max="30"')}</div><div class="field-row">${color('Title colour', 'titleColor', obj.titleColor)}${color('Text colour', 'color', obj.color)}</div><div class="field-row">${color('Card background', 'itemBackground', obj.itemBackground)}${color('Border colour', 'borderColor', obj.borderColor)}</div>` + field('Border width', 'borderWidth', obj.borderWidth, 'number', 'min="0" max="5"') + selectField('Alignment', 'align', obj.align, [['left','Left'],['center','Centre'],['right','Right']]) + paddingFields(obj);
    if (obj.type === 'table') html += `<div class="field-row">${color('Header background', 'headerBackground', obj.headerBackground)}${color('Header text', 'headerColor', obj.headerColor)}</div><div class="field-row">${color('Row background', 'cellBackground', obj.cellBackground)}${color('Alternate row', 'altRowBackground', obj.altRowBackground)}</div><div class="field-row">${color('Cell text', 'cellColor', obj.cellColor)}${color('Border', 'borderColor', obj.borderColor)}</div><div class="field-row">${field('Font size', 'fontSize', obj.fontSize, 'number', 'min="9" max="24"')}${field('Cell padding', 'cellPadding', obj.cellPadding, 'number', 'min="3" max="30"')}</div>` + selectField('Alignment', 'align', obj.align, [['left','Left'],['center','Centre'],['right','Right']]) + selectField('Mobile behaviour', 'mobileMode', obj.mobileMode, [['stack','Stack each row as a card'],['keep','Keep the table']]) + paddingFields(obj);
    if (obj.type === 'divider') html += color('Line colour', 'color', obj.color) + `<div class="field-row">${field('Thickness', 'thickness', obj.thickness, 'number', 'min="1" max="10"')}${field('Width %', 'width', obj.width, 'number', 'min="10" max="100"')}</div>` + paddingFields(obj);
    if (obj.type === 'spacer') html += field('Spacer height', 'height', obj.height, 'number', 'min="1" max="200"') + color('Background', 'backgroundColor', obj.background === 'transparent' ? '#ffffff' : obj.background);
    if (obj.type === 'html') html += color('Background', 'backgroundColor', obj.background === 'transparent' ? '#ffffff' : obj.background) + paddingFields(obj);
    return html;
  }

  function renderLayoutInspector(obj) {
    if (selection.kind === 'section') return inspectorTitle('Section responsive', 'container') + check('Hide section on mobile', 'hideMobile', obj.hideMobile) + check('Hide section on desktop', 'hideDesktop', obj.hideDesktop) + `<div class="separator"></div><button class="btn wide" data-command="add-row">＋ Add row</button><button class="btn wide" data-command="save-block">Save as reusable block</button>`;
    if (selection.kind === 'row') {
      const preset = findPreset(obj.columns.map(c => c.width));
      return inspectorTitle('Row responsive', 'columns') + selectField('Desktop column structure', 'rowPreset', preset, LAYOUTS.map(l => [l.id, l.label])) + field('Gap between columns', 'gap', obj.gap, 'number', 'min="0" max="40"') + check('Enable mobile layout control', 'stackMobile', obj.stackMobile) + field('Columns per mobile row', 'mobileColumns', obj.mobileColumns || 1, 'number', 'min="1" max="4"', 'Choose 1 to stack, 2 for a two-column mobile grid.') + check('Reverse column order on mobile', 'reverseMobile', obj.reverseMobile) + check('Hide row on mobile', 'hideMobile', obj.hideMobile) + check('Hide row on desktop', 'hideDesktop', obj.hideDesktop) + `<div class="separator"></div><button class="btn wide" data-command="add-column">＋ Add column</button><button class="btn wide" data-command="add-row-after">＋ Add row below</button>`;
    }
    if (selection.kind === 'column') {
      const row = getRow(selection.sectionId, selection.rowId);
      return inspectorTitle('Column layout', 'drop zone') + field('Desktop width %', 'columnWidth', obj.width, 'number', `min="5" max="95" ${row.columns.length === 1 ? 'disabled' : ''}`, 'Other column widths are adjusted automatically.') + selectField('Vertical alignment', 'valign', obj.valign, [['top','Top'],['middle','Middle'],['bottom','Bottom']]) + `<div class="separator"></div><button class="btn wide" data-command="select-row">Edit complete row</button><button class="btn danger wide" data-command="delete-column">Delete this column</button>`;
    }
    return inspectorTitle('Element responsive', obj.type) + check('Hide element on mobile', 'hideMobile', obj.hideMobile) + check('Hide element on desktop', 'hideDesktop', obj.hideDesktop) + `<div class="separator"></div><div class="mini-actions"><button class="btn" data-command="duplicate-item">Duplicate</button><button class="btn danger" data-command="delete-item">Delete</button></div>`;
  }

  function findPreset(widths) {
    const rounded = widths.map(w => Math.round(w));
    const found = LAYOUTS.find(l => l.widths.length === rounded.length && l.widths.every((w, i) => Math.abs(w - rounded[i]) <= 2));
    return found?.id || LAYOUTS.find(l => l.widths.length === rounded.length)?.id || 'one';
  }

  function renderEmailInspector() {
    $('#emailInspector').innerHTML = inspectorTitle('Email and brand', 'global') +
      field('Project name', 'email.projectName', state.projectName) +
      field('Subject line', 'email.subject', state.subject) +
      textarea('Preheader', 'email.preheader', state.preheader) +
      `<div class="field-row">${field('Email width', 'email.width', state.width, 'number', 'min="480" max="760"')}${selectField('Direction', 'email.direction', state.direction || 'ltr', [['ltr','Left to right'],['rtl','Right to left']])}</div>` +
      `<div class="field-row">${color('Page background', 'email.pageBackground', state.pageBackground)}${color('Content background', 'email.contentBackground', state.contentBackground)}</div>` +
      field('Font stack', 'email.fontFamily', state.fontFamily) +
      `<div class="field-row">${color('Text colour', 'email.textColor', state.textColor)}${color('Link colour', 'email.linkColor', state.linkColor)}</div>` +
      `<div class="separator"></div><div class="field-label">Brand and compliance</div>` +
      field('Company name', 'email.companyName', state.companyName || '') +
      textarea('Company address', 'email.companyAddress', state.companyAddress || '') +
      field('Unsubscribe URL / merge tag', 'email.unsubscribeUrl', state.unsubscribeUrl || '') +
      field('View-online URL / merge tag', 'email.viewOnlineUrl', state.viewOnlineUrl || '') +
      `<div class="separator"></div><div class="field-label">Default UTM settings</div>` +
      field('UTM source', 'email.utmSource', state.utmSource || '') +
      field('UTM medium', 'email.utmMedium', state.utmMedium || 'email') +
      field('UTM campaign', 'email.utmCampaign', state.utmCampaign || '') +
      field('Language', 'email.language', state.language);
    bindEmailEvents();
  }

  function bindInspectorEvents() {
    $$('#contentInspector [data-prop], #styleInspector [data-prop], #layoutInspector [data-prop]').forEach(input => input.addEventListener('change', () => updateSelectedProperty(input)));
    $$('.rich-editor', $('#contentInspector')).forEach(editor => editor.addEventListener('blur', () => {
      const obj = getSelected(); if (!obj || obj.type !== 'text') return;
      const html = editor.innerHTML;
      if (html === obj.html) return;
      commit(() => { obj.html = safeRichHtml(html); });
    }));
    $$('[data-rich-command]', $('#contentInspector')).forEach(btn => btn.addEventListener('mousedown', event => {
      event.preventDefault();
      const editor = $('.rich-editor', $('#contentInspector')); if (!editor) return;
      editor.focus();
      const command = btn.dataset.richCommand;
      if (command === 'createLink') {
        const url = prompt('Enter link URL, mailto: or tel:');
        if (url) document.execCommand('createLink', false, url);
      } else document.execCommand(command, false, null);
    }));
    $$('[data-command]', $('.right-panel')).forEach(btn => btn.addEventListener('click', () => runCommand(btn.dataset.command)));
    $$('[data-remove-social]', $('#contentInspector')).forEach(btn => btn.addEventListener('click', () => {
      commit(() => { const item = getSelected(); item.links.splice(Number(btn.dataset.removeSocial), 1); });
    }));
    $$('[data-remove-repeater]', $('#contentInspector')).forEach(btn => btn.addEventListener('click', () => {
      commit(() => { const item = getSelected(); item.items.splice(Number(btn.dataset.removeRepeater), 1); });
    }));
  }

  function bindEmailEvents() {
    $$('#emailInspector [data-prop]').forEach(input => input.addEventListener('change', () => {
      const key = input.dataset.prop.replace('email.', '');
      let value = input.type === 'number' ? Number(input.value) : input.value;
      if (key === 'width') value = clamp(value, 480, 760);
      commit(() => { state[key] = value; });
    }));
  }

  function updateSelectedProperty(input) {
    const prop = input.dataset.prop;
    const obj = getSelected(); if (!obj) return;
    const value = input.type === 'checkbox' ? input.checked : input.type === 'number' ? Number(input.value) : input.value;
    commit(() => {
      if (prop === 'rowPreset') {
        const layout = LAYOUTS.find(l => l.id === value); applyPreset(obj, layout.widths); selection = { kind: 'row', sectionId: selection.sectionId, rowId: obj.id }; return;
      }
      if (prop === 'columnWidth') { const row = getRow(selection.sectionId, selection.rowId); setColumnWidth(row, obj.id, value); return; }
      if (prop === 'headersText') { obj.headers = String(value).split('|').map(v => v.trim()).filter(Boolean); return; }
      if (prop === 'rowsText') { obj.rows = String(value).split(/\n+/).map(line => line.split('|').map(v => v.trim())).filter(row => row.some(Boolean)); return; }
      if (prop.startsWith('social.')) {
        const [, index, key] = prop.split('.'); obj.links[Number(index)][key] = value; return;
      }
      if (prop.startsWith('repeater.')) {
        const [, index, key] = prop.split('.'); obj.items[Number(index)][key] = value; return;
      }
      if (prop === 'backgroundColor') { obj.background = value; return; }
      obj[prop] = value;
    });
  }

  function runCommand(command) {
    if (command === 'add-row' && selection?.sectionId) {
      commit(() => { const section = getSection(selection.sectionId); const row = makeRow([100]); section.rows.push(row); selection = { kind: 'column', sectionId: section.id, rowId: row.id, columnId: row.columns[0].id }; }, { tab: 'layout' });
    }
    if (command === 'add-row-after' && selection?.kind === 'row') {
      commit(() => { const section = getSection(selection.sectionId); const idx = section.rows.findIndex(r => r.id === selection.rowId); const row = makeRow([100]); section.rows.splice(idx + 1, 0, row); selection = { kind: 'column', sectionId: section.id, rowId: row.id, columnId: row.columns[0].id }; }, { tab: 'layout' });
    }
    if (command === 'add-text' && selection?.kind === 'column') addItemToColumn(selection, 'text');
    if (command === 'add-social' && selection?.kind === 'item') commit(() => { getSelected().links.push({ image: '', url: '', alt: `Item ${getSelected().links.length + 1}`, title: '', text: '' }); });
    if (command === 'add-repeater' && selection?.kind === 'item') commit(() => { getSelected().items.push({ image: '', url: '', alt: `Card ${getSelected().items.length + 1}`, title: `Card ${getSelected().items.length + 1}`, text: 'Describe this item.' }); });
    if (command === 'select-row' && selection?.rowId) { selection = { kind: 'row', sectionId: selection.sectionId, rowId: selection.rowId }; renderAll(); }
    if (command === 'add-column' && selection?.kind === 'row') commit(() => { const row = getSelected(); if (row.columns.length >= 6) return showToast('A row can contain up to 6 columns'); row.columns.push(makeColumn(100 / (row.columns.length + 1))); normalizeWidths(row); });
    if (command === 'delete-column' && selection?.kind === 'column') commit(() => { const row = getRow(selection.sectionId, selection.rowId); if (row.columns.length <= 1) return showToast('A row needs at least one column'); const index = row.columns.findIndex(c => c.id === selection.columnId); const [removed] = row.columns.splice(index, 1); if (removed.items.length) row.columns[Math.max(0, index - 1)].items.push(...removed.items); normalizeWidths(row); selection = { kind: 'row', sectionId: selection.sectionId, rowId: row.id }; });
    if (command === 'save-block') saveSelectedSectionAsBlock();
    if (command === 'duplicate-item' && selection?.kind === 'item') handleItemAction(selection, 'duplicate');
    if (command === 'delete-item' && selection?.kind === 'item') handleItemAction(selection, 'delete');
  }

  function updateMeta() {
    $('#canvasTitle').textContent = viewport === 'desktop' ? 'Desktop canvas' : 'Mobile canvas';
    $('#canvasMeta').textContent = viewport === 'desktop' ? `${state.width}px email width` : '360px mobile preview';
    $('#zoomLabel').textContent = `${Math.round(zoom * 100)}%`;
    $('#desktopBtn').classList.toggle('active', viewport === 'desktop');
    $('#mobileBtn').classList.toggle('active', viewport === 'mobile');
  }

  function setViewport(value) { viewport = value; renderCanvas(); updateMeta(); }
  function setZoom(value) { zoom = clamp(value, .55, 1.25); renderCanvas(); updateMeta(); }

  function switchLeftTab(name) { $$('[data-left-tab]').forEach(btn => btn.classList.toggle('active', btn.dataset.leftTab === name)); $$('.left-tab').forEach(tab => tab.classList.toggle('active', tab.id === `left-${name}`)); }
  function switchRightTab(name) { $$('[data-right-tab]').forEach(btn => btn.classList.toggle('active', btn.dataset.rightTab === name)); $$('.right-tab').forEach(tab => tab.classList.toggle('active', tab.id === `right-${name}`)); }

  function showToast(message) { toast.textContent = message; toast.classList.add('show'); clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove('show'), 2200); }
  function openModal(id) { $(`#${id}`).hidden = false; document.body.style.overflow = 'hidden'; }
  function closeModal(id) { $(`#${id}`).hidden = true; document.body.style.overflow = ''; }

  function displayClass(obj) { return `${obj.hideMobile ? ' hide-mobile' : ''}${obj.hideDesktop ? ' hide-desktop' : ''}`; }
  function emailPad(obj) { return `${obj.paddingTop || 0}px ${obj.paddingRight || 0}px ${obj.paddingBottom || 0}px ${obj.paddingLeft || 0}px`; }

  function withUtm(url) {
    const value = String(url || '');
    if (!/^https?:\/\//i.test(value) || (!state.utmSource && !state.utmCampaign)) return value;
    try { const parsed = new URL(value); if (state.utmSource) parsed.searchParams.set('utm_source', state.utmSource); if (state.utmMedium) parsed.searchParams.set('utm_medium', state.utmMedium); if (state.utmCampaign) parsed.searchParams.set('utm_campaign', state.utmCampaign); return parsed.toString(); } catch (_) { return value; }
  }

  function renderItemEmail(item) {
    const cls = `${displayClass(item).trim()} item-${item.id}`.trim();
    const classAttr = cls ? ` class="${cls}"` : '';
    if (item.type === 'heading') return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${classAttr} bgcolor="${item.background !== 'transparent' ? item.background : ''}" style="background-color:${item.background};"><tr><td style="padding:${emailPad(item)};font-family:${esc(state.fontFamily)};font-size:${item.fontSize}px;line-height:${item.lineHeight};font-weight:${item.fontWeight};color:${item.color};text-align:${item.align};">${esc(item.text)}</td></tr></table>`;
    if (item.type === 'text') {
      let rich = safeRichHtml(item.html).replace(/<a\s/gi, `<a style="color:${item.linkColor};text-decoration:underline;" `);
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${classAttr} style="background-color:${item.background};"><tr><td style="padding:${emailPad(item)};font-family:${esc(state.fontFamily)};font-size:${item.fontSize}px;line-height:${item.lineHeight};color:${item.color};text-align:${item.align};">${rich}</td></tr></table>`;
    }
    if (item.type === 'image') {
      const desktopImg = `<img src="${esc(item.src)}" width="${Math.round(item.width)}" alt="${esc(item.alt)}" border="0" class="responsive-image image-${item.id}${item.mobileSrc ? ' desktop-image-only' : ''}" style="display:block;width:100%;max-width:${Math.round(item.width)}px;height:auto;border:0;border-radius:${item.borderRadius}px;-ms-interpolation-mode:bicubic;">`;
      const mobileImg = item.mobileSrc ? `<img src="${esc(item.mobileSrc)}" width="${Math.round(item.width)}" alt="${esc(item.alt)}" border="0" class="mobile-image-only" style="display:none;width:${clamp(item.mobileWidth || 100,10,100)}%;max-width:100%;height:auto;border:0;border-radius:${item.borderRadius}px;">` : '';
      const desktopLinked = item.link ? `<a href="${esc(withUtm(item.link))}" target="_blank" style="text-decoration:none;">${desktopImg}</a>` : desktopImg;
      const mobileLinked = item.link ? `<a href="${esc(withUtm(item.link))}" target="_blank" style="text-decoration:none;">${mobileImg}</a>` : mobileImg;
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${classAttr} style="background-color:${item.background};"><tr><td align="${item.align}" style="padding:${emailPad(item)};">${desktopLinked}${mobileLinked}</td></tr></table>`;
    }
    if (item.type === 'button') return renderBulletproofButton(item, classAttr);
    if (item.type === 'social') return renderSocialEmail(item, classAttr);
    if (item.type === 'media') return renderMediaEmail(item, classAttr);
    if (item.type === 'repeater') return renderRepeaterEmail(item, classAttr);
    if (item.type === 'table') return renderTableEmail(item, classAttr);
    if (item.type === 'divider') return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${classAttr} style="background-color:${item.background};"><tr><td style="padding:${emailPad(item)};"><table role="presentation" width="${item.width}%" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td height="${item.thickness}" style="height:${item.thickness}px;background-color:${item.color};font-size:0;line-height:0;">&nbsp;</td></tr></table></td></tr></table>`;
    if (item.type === 'spacer') return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${classAttr} style="background-color:${item.background};"><tr><td height="${item.height}" style="height:${item.height}px;font-size:1px;line-height:1px;">&nbsp;</td></tr></table>`;
    if (item.type === 'html') return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${classAttr} style="background-color:${item.background};"><tr><td style="padding:${emailPad(item)};">${safeRichHtml(item.html)}</td></tr></table>`;
    return '';
  }

  function renderBulletproofButton(item, classAttr) {
    const fullClass = item.fullMobile ? ' mobile-full-button' : '';
    const radius = Math.max(0, Number(item.borderRadius) || 0);
    const vmlWidth = Math.max(120, Math.min(340, item.text.length * item.fontSize * .7 + item.buttonPaddingX * 2));
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${classAttr} style="background-color:${item.background};"><tr><td align="${item.align}" style="padding:${emailPad(item)};">
<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${esc(withUtm(item.url))}" style="height:${item.fontSize + item.buttonPaddingY * 2}px;v-text-anchor:middle;width:${Math.round(vmlWidth)}px;" arcsize="${Math.min(50, radius * 2)}%" stroke="f" fillcolor="${item.buttonColor}"><w:anchorlock/><center style="color:${item.textColor};font-family:Arial,sans-serif;font-size:${item.fontSize}px;font-weight:${item.fontWeight};">${esc(item.text)}</center></v:roundrect><![endif]-->
<!--[if !mso]><!--><a href="${esc(withUtm(item.url))}" target="_blank" class="${fullClass.trim()}" style="display:inline-block;background-color:${item.buttonColor};border-radius:${radius}px;color:${item.textColor};font-family:${esc(state.fontFamily)};font-size:${item.fontSize}px;font-weight:${item.fontWeight};line-height:1;text-align:center;text-decoration:none;padding:${item.buttonPaddingY}px ${item.buttonPaddingX}px;mso-hide:all;">${esc(item.text)}</a><!--<![endif]-->
</td></tr></table>`;
  }

  function renderSocialEmail(item, classAttr) {
    const links = (item.links || []).filter(link => link.image);
    const renderItem = link => {
      const icon = `<img src="${esc(link.image)}" width="${item.iconSize}" height="${item.iconSize}" alt="${esc(link.alt)}" border="0" style="display:block;width:${item.iconSize}px;height:${item.iconSize}px;border:0;margin:${item.align === 'center' ? '0 auto' : item.align === 'right' ? '0 0 0 auto' : '0'};">`;
      const copy = item.showText ? `<div style="font-family:${esc(state.fontFamily)};font-size:11px;line-height:1.35;color:${state.textColor};padding-top:5px;text-align:${item.align};"><strong>${esc(link.title || link.alt || '')}</strong>${link.text ? `<br><span style="font-size:10px;color:#6d7788;">${esc(link.text)}</span>` : ''}</div>` : '';
      const content = `${icon}${copy}`;
      return link.url ? `<a href="${esc(withUtm(link.url))}" target="_blank" style="display:block;text-decoration:none;color:${state.textColor};">${content}</a>` : content;
    };
    const renderGrid = (direction, columns, className) => {
      if (direction === 'vertical') return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="${item.align}" class="${className}">${links.map((link, index) => `<tr><td bgcolor="${item.itemBackground !== 'transparent' ? item.itemBackground : ''}" style="padding:${index ? item.gap : 0}px 0 0;background-color:${item.itemBackground};border:${item.itemBorderWidth}px solid ${item.itemBorderColor};border-radius:${item.itemRadius}px;">${renderItem(link)}</td></tr>`).join('')}</table>`;
      const chunks = [];
      for (let i = 0; i < links.length; i += columns) chunks.push(links.slice(i, i + columns));
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="${item.align}" class="${className}">${chunks.map((chunk, rowIndex) => `<tr>${chunk.map((link, index) => `<td valign="top" bgcolor="${item.itemBackground !== 'transparent' ? item.itemBackground : ''}" style="padding:${rowIndex ? item.gap : 0}px ${index ? 0 : 0}px 0 ${index ? item.gap : 0}px;background-color:${item.itemBackground};border:${item.itemBorderWidth}px solid ${item.itemBorderColor};border-radius:${item.itemRadius}px;">${renderItem(link)}</td>`).join('')}</tr>`).join('')}</table>`;
    };
    const desktop = renderGrid(item.direction, clamp(item.desktopColumns || 5, 1, 8), 'desktop-social-only');
    const mobileDirection = item.mobileDirection === 'same' ? item.direction : item.mobileDirection;
    const mobile = renderGrid(mobileDirection, clamp(item.mobileColumns || 3, 1, 6), 'mobile-social-wrap');
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${classAttr} style="background-color:${item.background};"><tr><td align="${item.align}" style="padding:${emailPad(item)};">${desktop}${mobile}</td></tr></table>`;
  }

  function renderMediaEmail(item, classAttr) {
    const image = item.image ? `<img src="${esc(item.image)}" width="${item.imageWidth}" alt="${esc(item.alt)}" border="0" style="display:block;width:${item.imageWidth}px;max-width:100%;height:auto;border:0;">` : '';
    const copy = `<div style="font-family:${esc(state.fontFamily)};text-align:${item.align};"><strong style="display:${item.title ? 'block' : 'none'};font-size:${item.titleSize}px;line-height:1.3;color:${item.titleColor};">${esc(item.title)}</strong><span style="font-size:${item.fontSize}px;line-height:1.45;color:${item.color};word-break:break-word;">${esc(item.text)}</span></div>`;
    const vertical = ['top','bottom'].includes(item.imagePosition);
    let inner;
    if (vertical) {
      const parts = item.imagePosition === 'bottom' ? [copy, image] : [image, copy];
      inner = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="${item.align}">${parts[0]}</td></tr><tr><td height="${item.gap}" style="height:${item.gap}px;font-size:0;line-height:0;">&nbsp;</td></tr><tr><td align="${item.align}">${parts[1]}</td></tr></table>`;
    } else {
      const imageTd = `<td width="${item.imageWidth}" valign="middle" style="width:${item.imageWidth}px;">${image}</td>`;
      const gap = `<td width="${item.gap}" style="width:${item.gap}px;font-size:0;line-height:0;">&nbsp;</td>`;
      const copyTd = `<td valign="middle">${copy}</td>`;
      inner = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${item.imagePosition === 'right' ? `${copyTd}${gap}${imageTd}` : `${imageTd}${gap}${copyTd}`}</tr></table>`;
    }
    const content = item.url ? `<a href="${esc(withUtm(item.url))}" target="_blank" style="display:block;text-decoration:none;color:${item.color};">${inner}</a>` : inner;
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${classAttr} style="background-color:${item.background};"><tr><td style="padding:${emailPad(item)};"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${item.itemBackground !== 'transparent' ? item.itemBackground : ''}" style="background-color:${item.itemBackground};border:${item.borderWidth}px solid ${item.borderColor};border-radius:${item.borderRadius}px;"><tr><td style="padding:0;">${content}</td></tr></table></td></tr></table>`;
  }

  function renderRepeaterEmail(item, classAttr) {
    const renderCard = entry => {
      const image = entry.image ? `<img src="${esc(entry.image)}" width="${item.imageWidth}" alt="${esc(entry.alt)}" border="0" style="display:block;width:${item.imageWidth}px;max-width:100%;height:auto;border:0;margin:${item.align === 'center' ? '0 auto' : item.align === 'right' ? '0 0 0 auto' : '0'};">` : '';
      const copy = `<div style="font-family:${esc(state.fontFamily)};text-align:${item.align};"><strong style="display:block;font-size:${item.titleSize}px;line-height:1.3;color:${item.titleColor};">${esc(entry.title)}</strong>${entry.text ? `<div style="padding-top:4px;font-size:${item.fontSize}px;line-height:1.45;color:${item.color};">${esc(entry.text)}</div>` : ''}</div>`;
      let inner;
      if (['left','right'].includes(item.imagePosition)) inner = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${item.imagePosition === 'right' ? `<td>${copy}</td><td width="8">&nbsp;</td><td width="${item.imageWidth}">${image}</td>` : `<td width="${item.imageWidth}">${image}</td><td width="8">&nbsp;</td><td>${copy}</td>`}</tr></table>`;
      else inner = item.imagePosition === 'bottom' ? `${copy}<div style="height:8px;line-height:8px;">&nbsp;</div>${image}` : `${image}<div style="height:8px;line-height:8px;">&nbsp;</div>${copy}`;
      return entry.url ? `<a href="${esc(withUtm(entry.url))}" target="_blank" style="display:block;text-decoration:none;color:${item.color};">${inner}</a>` : inner;
    };
    const renderGrid = (columns, className) => {
      const entries = item.items || []; const chunks = [];
      for (let i = 0; i < entries.length; i += columns) chunks.push(entries.slice(i, i + columns));
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="${className}" style="table-layout:fixed;">${chunks.map((chunk, ri) => `<tr>${chunk.map((entry, ci) => `<td width="${100 / columns}%" valign="top" style="width:${100 / columns}%;padding:${ri ? item.gap : 0}px ${ci ? 0 : 0}px 0 ${ci ? item.gap : 0}px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${item.itemBackground}" style="background-color:${item.itemBackground};border:${item.borderWidth}px solid ${item.borderColor};border-radius:${item.borderRadius}px;"><tr><td style="padding:${item.itemPadding}px;">${renderCard(entry)}</td></tr></table></td>`).join('')}${chunk.length < columns ? `<td colspan="${columns - chunk.length}">&nbsp;</td>` : ''}</tr>`).join('')}</table>`;
    };
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${classAttr} style="background-color:${item.background};"><tr><td style="padding:${emailPad(item)};">${renderGrid(clamp(item.desktopColumns || 3,1,6),'desktop-repeat-only')}${renderGrid(clamp(item.mobileColumns || 1,1,4),'mobile-repeat-wrap')}</td></tr></table>`;
  }

  function renderTableEmail(item, classAttr) {
    const headers = item.headers || []; const rows = item.rows || [];
    const desktop = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="${item.mobileMode === 'stack' ? 'desktop-table' : ''}" style="border-collapse:collapse;font-family:${esc(state.fontFamily)};font-size:${item.fontSize}px;"><tr>${headers.map(h => `<th bgcolor="${item.headerBackground}" style="background-color:${item.headerBackground};color:${item.headerColor};border:1px solid ${item.borderColor};padding:${item.cellPadding}px;text-align:${item.align};">${esc(h)}</th>`).join('')}</tr>${rows.map((row, ri) => `<tr>${headers.map((_, ci) => `<td bgcolor="${ri % 2 ? item.altRowBackground : item.cellBackground}" style="background-color:${ri % 2 ? item.altRowBackground : item.cellBackground};color:${item.cellColor};border:1px solid ${item.borderColor};padding:${item.cellPadding}px;text-align:${item.align};">${esc(row[ci] || '')}</td>`).join('')}</tr>`).join('')}</table>`;
    const cards = item.mobileMode === 'stack' ? `<div class="mobile-table-cards">${rows.map((row, ri) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:12px;border-collapse:collapse;font-family:${esc(state.fontFamily)};font-size:${item.fontSize}px;">${headers.map((h, ci) => `<tr><td width="42%" bgcolor="${item.headerBackground}" style="background-color:${item.headerBackground};color:${item.headerColor};border:1px solid ${item.borderColor};padding:${item.cellPadding}px;font-weight:bold;">${esc(h)}</td><td bgcolor="${ri % 2 ? item.altRowBackground : item.cellBackground}" style="background-color:${ri % 2 ? item.altRowBackground : item.cellBackground};color:${item.cellColor};border:1px solid ${item.borderColor};padding:${item.cellPadding}px;">${esc(row[ci] || '')}</td></tr>`).join('')}</table>`).join('')}</div>` : '';
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${classAttr} style="background-color:${item.background};"><tr><td style="padding:${emailPad(item)};">${desktop}${cards}</td></tr></table>`;
  }

  function renderRowEmail(row) {
    const rowClass = displayClass(row).trim();
    const renderDesktop = () => {
      const cols = row.columns.map((col, i) => {
        const items = col.items.map(renderItemEmail).join('');
        const td = `<td width="${Math.round(col.width)}%" valign="${col.valign}" bgcolor="${col.background !== 'transparent' ? col.background : ''}" class="email-column" style="width:${col.width}%;vertical-align:${col.valign};background-color:${col.background};padding:${col.paddingTop}px ${col.paddingRight}px ${col.paddingBottom}px ${col.paddingLeft}px;text-align:${col.align};">${items || '&nbsp;'}</td>`;
        const gap = i < row.columns.length - 1 && row.gap ? `<td width="${row.gap}" class="column-gap" style="width:${row.gap}px;font-size:0;line-height:0;">&nbsp;</td>` : '';
        return td + gap;
      }).join('');
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="${row.stackMobile ? 'desktop-row-only ' : ''}${rowClass}" style="width:100%;table-layout:fixed;"><tr>${cols}</tr></table>`;
    };
    if (!row.stackMobile) return renderDesktop();
    const ordered = row.reverseMobile ? [...row.columns].reverse() : row.columns;
    const mobileCount = clamp(row.mobileColumns || 1, 1, Math.min(4, ordered.length));
    const chunks = []; for (let i = 0; i < ordered.length; i += mobileCount) chunks.push(ordered.slice(i, i + mobileCount));
    const mobile = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="mobile-row-wrap ${rowClass}" style="display:none;width:100%;table-layout:fixed;">${chunks.map((chunk, ri) => `<tr>${chunk.map((col, ci) => `<td width="${100 / mobileCount}%" valign="${col.valign}" bgcolor="${col.background !== 'transparent' ? col.background : ''}" style="width:${100 / mobileCount}%;vertical-align:${col.valign};background-color:${col.background};padding:${col.paddingTop}px ${col.paddingRight}px ${col.paddingBottom}px ${col.paddingLeft}px;text-align:${col.align};">${col.items.map(renderItemEmail).join('') || '&nbsp;'}</td>${ci < chunk.length - 1 && row.gap ? `<td width="${row.gap}" style="width:${row.gap}px;font-size:0;line-height:0;">&nbsp;</td>` : ''}`).join('')}</tr>${ri < chunks.length - 1 && row.gap ? `<tr><td colspan="${mobileCount * 2 - 1}" height="${row.gap}" style="height:${row.gap}px;font-size:0;line-height:0;">&nbsp;</td></tr>` : ''}`).join('')}</table>`;
    return `${renderDesktop()}${mobile}`;
  }

  function renderSectionEmail(section) {
    const cls = displayClass(section).trim();
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="${cls}" bgcolor="${section.background}" style="width:100%;background-color:${section.background};border:${section.borderWidth}px solid ${section.borderColor};"><tr><td style="padding:${section.paddingTop}px ${section.paddingRight}px ${section.paddingBottom}px ${section.paddingLeft}px;">${section.rows.map(renderRowEmail).join('')}</td></tr></table>`;
  }

  function generateResponsiveCss() {
    return flattenItems().map(item => {
      const rules = [];
      if (['heading','text'].includes(item.type)) {
        rules.push(`.item-${item.id} td{font-size:${item.mobileFontSize || item.fontSize}px!important;${item.mobileAlign && item.mobileAlign !== 'same' ? `text-align:${item.mobileAlign}!important;` : ''}}`);
      }
      if (item.type === 'image' && !item.mobileSrc) rules.push(`.image-${item.id}{width:${clamp(item.mobileWidth || 100,10,100)}%!important;max-width:${clamp(item.mobileWidth || 100,10,100)}%!important;height:auto!important;}`);
      return rules.join('');
    }).join('');
  }

  function generateEmailHtml({ bodyOnly = false } = {}) {
    const sections = state.sections.map(renderSectionEmail).join('\n');
    const body = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${state.pageBackground}" style="width:100%;margin:0;padding:0;background-color:${state.pageBackground};"><tr><td align="center" style="padding:24px 10px;">
<!--[if mso]><table role="presentation" width="${state.width}" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${state.contentBackground}" style="width:100%;max-width:${state.width}px;background-color:${state.contentBackground};">${sections ? `<tr><td>${sections}</td></tr>` : ''}</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>`;
    if (bodyOnly) return body;
    return `<!doctype html>
<html lang="${esc(state.language || 'en')}" dir="${esc(state.direction || 'ltr')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta http-equiv="x-ua-compatible" content="ie=edge">
<title>${esc(state.subject)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings xmlns:o="urn:schemas-microsoft-com:office:office"><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>
html,body{margin:0!important;padding:0!important;width:100%!important;height:100%!important;background:${state.pageBackground};}
table,td{mso-table-lspace:0pt!important;mso-table-rspace:0pt!important;}table{border-spacing:0!important;border-collapse:collapse!important;}img{-ms-interpolation-mode:bicubic;}a{text-decoration:none;}
.mobile-table-cards,.mobile-social-wrap,.mobile-repeat-wrap,.mobile-row-wrap,.mobile-image-only{display:none!important;max-height:0!important;overflow:hidden!important;mso-hide:all!important;}
@media only screen and (max-width:620px){
  .column-gap{display:none!important;width:0!important;height:0!important;overflow:hidden!important;}
  .hide-mobile{display:none!important;max-height:0!important;overflow:hidden!important;mso-hide:all!important;}
  .mobile-full-button{display:block!important;width:100%!important;box-sizing:border-box!important;}
  .desktop-table{display:none!important;max-height:0!important;overflow:hidden!important;mso-hide:all!important;}
  .mobile-table-cards{display:block!important;max-height:none!important;overflow:visible!important;}
  .desktop-social-only,.desktop-repeat-only,.desktop-row-only,.desktop-image-only{display:none!important;max-height:0!important;overflow:hidden!important;mso-hide:all!important;}
  .mobile-social-wrap,.mobile-repeat-wrap,.mobile-row-wrap,.mobile-image-only{display:table!important;max-height:none!important;overflow:visible!important;}
  img.mobile-image-only{display:block!important;}
  ${generateResponsiveCss()}
}
@media only screen and (min-width:621px){.hide-desktop{display:none!important;max-height:0!important;overflow:hidden!important;mso-hide:all!important;}}
</style>
</head>
<body dir="${esc(state.direction || 'ltr')}" style="margin:0;padding:0;background-color:${state.pageBackground};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all;">${esc(state.preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
${body}
</body>
</html>`;
  }

  function flattenItems() {
    return state.sections.flatMap(section => section.rows.flatMap(row => row.columns.flatMap(col => col.items)));
  }

  function validateProject() {
    const results = [];
    state.subject.trim() ? results.push(['ok', 'Subject line is present.']) : results.push(['error', 'Subject line is empty.']);
    state.preheader.trim() ? results.push(['ok', 'Preheader is present.']) : results.push(['warn', 'Add a preheader for better inbox preview text.']);
    state.width <= 700 ? results.push(['ok', `Email width ${state.width}px is inbox-friendly.`]) : results.push(['warn', `${state.width}px is wider than the usual 600–700px range.`]);
    const items = flattenItems();
    const imageRecords = [];
    items.forEach(item => {
      if (item.type === 'image') imageRecords.push({ src: item.src, alt: item.alt, label: 'image' }, ...(item.mobileSrc ? [{ src: item.mobileSrc, alt: item.alt, label: 'mobile image' }] : []));
      if (item.type === 'social') item.links.forEach(link => link.image && imageRecords.push({ src: link.image, alt: link.alt, label: 'icon' }));
      if (item.type === 'media' && item.image) imageRecords.push({ src: item.image, alt: item.alt, label: 'media icon' });
      if (item.type === 'repeater') item.items.forEach(entry => entry.image && imageRecords.push({ src: entry.image, alt: entry.alt, label: 'repeater image' }));
    });
    const missingAlt = imageRecords.filter(record => !String(record.alt || '').trim()).length;
    missingAlt ? results.push(['error', `${missingAlt} image asset(s) are missing alt text.`]) : results.push(['ok', 'All configured images and icons have alt text.']);
    const relative = imageRecords.filter(record => record.src && !/^(https:\/\/|data:)/i.test(record.src)).length;
    relative ? results.push(['error', `${relative} image URL(s) are relative or non-public. Upload them to the asset library.`]) : results.push(['ok', 'Image sources use public or preview-safe URLs.']);
    const insecure = imageRecords.filter(record => /^http:\/\//i.test(record.src)).length;
    if (insecure) results.push(['warn', `${insecure} image URL(s) use HTTP instead of HTTPS.`]);
    const links = collectLinks();
    const invalidLinks = links.filter(link => !/^(https?:|mailto:|tel:|sms:|\{\{)/i.test(link.url)).length;
    invalidLinks ? results.push(['error', `${invalidLinks} link(s) have an unsupported or incomplete format.`]) : results.push(['ok', `${links.length} configured link(s) passed format validation.`]);
    const emptyButtons = items.filter(item => item.type === 'button' && !String(item.url || '').trim()).length;
    if (emptyButtons) results.push(['error', `${emptyButtons} button link(s) are empty.`]);
    const emptyColumns = state.sections.flatMap(section => section.rows.flatMap(row => row.columns)).filter(col => !col.items.length).length;
    if (emptyColumns) results.push(['warn', `${emptyColumns} column(s) are empty.`]);
    const source = JSON.stringify(state).toLowerCase();
    source.includes('unsubscribe') || state.unsubscribeUrl ? results.push(['ok', 'Unsubscribe configuration is present.']) : results.push(['warn', 'Marketing emails should contain an unsubscribe link.']);
    state.companyAddress?.trim() ? results.push(['ok', 'Company address is configured.']) : results.push(['warn', 'Add the sender company address for compliance.']);
    const mobileUnconfigured = state.sections.flatMap(section => section.rows).filter(row => row.columns.length > 1 && !row.stackMobile).length;
    if (mobileUnconfigured) results.push(['warn', `${mobileUnconfigured} multi-column row(s) keep desktop widths on mobile. Verify them in mobile preview.`]);
    const htmlSize = new Blob([generateEmailHtml()]).size;
    htmlSize < 102000 ? results.push(['ok', `HTML size is ${(htmlSize / 1024).toFixed(1)} KB.`]) : results.push(['warn', `HTML size is ${(htmlSize / 1024).toFixed(1)} KB and may be clipped by Gmail.`]);
    results.push(['ok', 'Layout exports as nested presentation tables rather than CSS Grid.']);
    results.push(['ok', 'Outlook VML fallback is included for buttons.']);
    results.push(['ok', 'Responsive alternatives are generated for rows, item groups, repeaters and tables.']);
    return results;
  }

  function openPreview() { $('#previewImagesOff').checked = false; $('#previewFrame').srcdoc = previewHtml(false); $('#previewWrap').className = 'preview-wrap desktop'; $$('[data-preview-size]').forEach(b => b.classList.toggle('active', b.dataset.previewSize === 'desktop')); openModal('previewModal'); }
  function openExport() { const html = generateEmailHtml(); $('#generatedHtml').value = html; $('#validationResults').innerHTML = validateProject().map(([type, message]) => `<div class="validation-item ${type}">${type === 'ok' ? '✓' : type === 'warn' ? '⚠' : '✕'} ${esc(message)}</div>`).join(''); openModal('exportModal'); }
  function safeFilename(name) { return (name || 'email').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'email'; }
  function download(filename, content, type = 'text/plain') { const blob = new Blob([content], { type }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 500); }
  async function copyText(text, message) { try { await navigator.clipboard.writeText(text); } catch (_) { const ta = $('#generatedHtml'); ta.value = text; ta.select(); document.execCommand('copy'); } showToast(message); }

  async function openServerProject(projectId) {
    try {
      const result = await api(`/projects/${encodeURIComponent(projectId)}`);
      state = normalizeState(result.project.data);
      currentProjectId = projectId;
      localStorage.setItem('emailer-current-project-id', projectId);
      selection = firstSelection(); history = []; future = [];
      persist(); renderAll(); closeModal('projectsModal'); showToast('Project opened');
    } catch (error) { showToast(error.message); }
  }

  async function duplicateServerProject(projectId) {
    try {
      const result = await api(`/projects/${encodeURIComponent(projectId)}`);
      const data = normalizeState(result.project.data);
      data.projectName = `${data.projectName || result.project.name} Copy`;
      const created = await api('/projects', { method: 'POST', body: { name: data.projectName, data } });
      await refreshAccountData(); await openServerProject(created.project.id);
    } catch (error) { showToast(error.message); }
  }

  async function deleteServerProject(projectId) {
    if (!confirm('Delete this saved project?')) return;
    try {
      await api(`/projects/${encodeURIComponent(projectId)}`, { method: 'DELETE' });
      if (currentProjectId === projectId) { currentProjectId = ''; localStorage.removeItem('emailer-current-project-id'); $('#saveState').textContent = 'Local draft'; }
      await refreshAccountData(); showToast('Project deleted');
    } catch (error) { showToast(error.message); }
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
  }

  function previewHtml(imagesOff = false) {
    let html = generateEmailHtml();
    if (imagesOff) html = html.replace(/<img\b[^>]*>/gi, '<span style="display:block;background:#e5e7eb;color:#667085;padding:16px;text-align:center;font-family:Arial;font-size:12px;">Image disabled</span>');
    return html;
  }

  function initEvents() {
    $$('[data-left-tab]').forEach(btn => btn.addEventListener('click', () => switchLeftTab(btn.dataset.leftTab)));
    $$('[data-right-tab]').forEach(btn => btn.addEventListener('click', () => switchRightTab(btn.dataset.rightTab)));

    $('#elementLibrary').addEventListener('click', event => {
      const type = event.target.closest('[data-element]')?.dataset.element; if (!type) return;
      const target = selectedTargetColumn();
      if (!target) {
        commit(() => { const section = makeSection([makeRow([100])], { name: 'New section' }); state.sections.push(section); const col = section.rows[0].columns[0]; const item = makeItem(type); col.items.push(item); selection = { kind: 'item', sectionId: section.id, rowId: section.rows[0].id, columnId: col.id, itemId: item.id }; }, { tab: 'content' });
      } else addItemToColumn(target, type);
    });
    $('#elementLibrary').addEventListener('dragstart', event => { const type = event.target.closest('[data-element]')?.dataset.element; if (!type) return; drag = { kind: 'library', type }; event.target.closest('[data-element]').classList.add('dragging'); event.dataTransfer.effectAllowed = 'copy'; event.dataTransfer.setData('text/plain', `library:${type}`); });
    $('#elementLibrary').addEventListener('dragend', event => { event.target.closest('[data-element]')?.classList.remove('dragging'); drag = null; clearDropState(); });

    $('#layoutLibrary').addEventListener('click', event => { const id = event.target.closest('[data-layout]')?.dataset.layout; if (id) addLayout(id); });
    $('#addCustomLayoutBtn').addEventListener('click', () => {
      const values = $('#customWidthsInput').value.split(',').map(v => Number(v.trim())).filter(v => Number.isFinite(v) && v > 0);
      if (!values.length || values.length > 6) return showToast('Enter between 1 and 6 valid column widths');
      const total = values.reduce((a,b) => a+b,0); const widths = values.map(v => v / total * 100);
      commit(() => { const section = makeSection([makeRow(widths)], { name: `${values.length}-column section` }); state.sections.push(section); selection = { kind: 'row', sectionId: section.id, rowId: section.rows[0].id }; }, { tab: 'layout' });
    });
    $$('.template-card').forEach(btn => btn.addEventListener('click', () => {
      if (!confirm('Replace the current design with this template?')) return;
      commit(() => { state = normalizeState(templates[btn.dataset.template]()); selection = firstSelection(); });
    }));

    $('#assetUploadInput').addEventListener('change', async event => {
      const file = event.target.files[0]; if (!file) return;
      try {
        if (file.size > 2 * 1024 * 1024) throw new Error('Image must be smaller than 2 MB.');
        showToast('Uploading image…');
        const dataUrl = await fileToDataUrl(file);
        const result = await api('/assets', { method: 'POST', body: { name: file.name, alt: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '), dataUrl } });
        assetLibrary.unshift(result.asset); renderAssets(); showToast('Image uploaded');
      } catch (error) { showToast(error.message); }
      event.target.value = '';
    });
    $('#assetLibrary').addEventListener('click', async event => {
      const card = event.target.closest('[data-asset-id]'); const action = event.target.closest('[data-asset-action]')?.dataset.assetAction; if (!card || !action) return;
      const asset = assetLibrary.find(item => item.id === card.dataset.assetId); if (!asset) return;
      if (action === 'use') useAsset(asset);
      if (action === 'copy') copyText(asset.url, 'Asset URL copied');
      if (action === 'delete' && confirm('Delete this asset? Existing exported emails may still reference its URL.')) {
        try { await api(`/assets/${encodeURIComponent(asset.id)}`, { method: 'DELETE' }); assetLibrary = assetLibrary.filter(item => item.id !== asset.id); renderAssets(); showToast('Asset deleted'); } catch (error) { showToast(error.message); }
      }
    });

    $('#saveSelectedBlockBtn').addEventListener('click', saveSelectedSectionAsBlock);
    $('#blockLibrary').addEventListener('click', async event => {
      const card = event.target.closest('[data-block-id]'); const action = event.target.closest('[data-block-action]')?.dataset.blockAction; if (!card || !action) return;
      const block = savedBlocks.find(item => item.id === card.dataset.blockId); if (!block) return;
      if (action === 'insert') insertSavedBlock(block);
      if (action === 'delete' && confirm('Delete this reusable block?')) {
        try { await api(`/blocks/${encodeURIComponent(block.id)}`, { method: 'DELETE' }); savedBlocks = savedBlocks.filter(item => item.id !== block.id); renderBlocks(); showToast('Block deleted'); } catch (error) { showToast(error.message); }
      }
    });

    $('#layersTree').addEventListener('click', event => {
      const sectionEl = event.target.closest('[data-layer-section]'); if (!sectionEl) return;
      const sectionId = sectionEl.dataset.layerSection;
      const rowEl = event.target.closest('[data-layer-row]'); const colEl = event.target.closest('[data-layer-column]'); const itemEl = event.target.closest('[data-layer-item]');
      if (itemEl) selection = { kind: 'item', sectionId, rowId: rowEl.dataset.layerRow, columnId: colEl.dataset.layerColumn, itemId: itemEl.dataset.layerItem };
      else if (event.target.closest('[data-layer-select="column"]')) selection = { kind: 'column', sectionId, rowId: rowEl.dataset.layerRow, columnId: colEl.dataset.layerColumn };
      else if (event.target.closest('[data-layer-select="row"]')) selection = { kind: 'row', sectionId, rowId: rowEl.dataset.layerRow };
      else selection = { kind: 'section', sectionId };
      renderAll(); switchRightTab(selection.kind === 'item' ? 'content' : selection.kind === 'section' ? 'style' : 'layout');
    });

    $('#addSectionBtn').addEventListener('click', () => addLayout('one'));
    $('#undoBtn').addEventListener('click', undo); $('#redoBtn').addEventListener('click', redo);
    $('#desktopBtn').addEventListener('click', () => setViewport('desktop')); $('#mobileBtn').addEventListener('click', () => setViewport('mobile'));
    $('#zoomOutBtn').addEventListener('click', () => setZoom(zoom - .1)); $('#zoomInBtn').addEventListener('click', () => setZoom(zoom + .1));
    $('#previewBtn').addEventListener('click', openPreview); $('#exportBtn').addEventListener('click', openExport);
    $('#quickProjectName').addEventListener('change', event => commit(() => { state.projectName = event.target.value.trim() || 'Untitled email'; }));
    $('#saveServerBtn').addEventListener('click', () => saveProjectToServer(false));
    $('#saveServerProjectBtn').addEventListener('click', () => saveProjectToServer(false));

    $('#projectsBtn').addEventListener('click', async () => { await refreshAccountData(); renderProjectsList(); openModal('projectsModal'); });
    $('#refreshProjectsBtn').addEventListener('click', refreshAccountData);
    $('#newProjectBtn').addEventListener('click', () => { currentProjectId = ''; localStorage.removeItem('emailer-current-project-id'); state = normalizeState(templates.blank()); state.projectName = 'Untitled email'; selection = firstSelection(); history = []; future = []; persist(); renderAll(); closeModal('projectsModal'); $('#saveState').textContent = 'Local draft'; });
    $('#projectsList').addEventListener('click', event => {
      const row = event.target.closest('[data-project-id]'); const action = event.target.closest('[data-project-action]')?.dataset.projectAction; if (!row || !action) return;
      if (action === 'open') openServerProject(row.dataset.projectId);
      if (action === 'duplicate') duplicateServerProject(row.dataset.projectId);
      if (action === 'delete') deleteServerProject(row.dataset.projectId);
    });
    $('#duplicateProjectBtn').addEventListener('click', async () => {
      if (currentProjectId) return duplicateServerProject(currentProjectId);
      const copy = normalizeState(clone(state)); copy.projectName = `${state.projectName} Copy`;
      try { const created = await api('/projects', { method: 'POST', body: { name: copy.projectName, data: copy } }); await refreshAccountData(); await openServerProject(created.project.id); } catch (error) { showToast(error.message); }
    });

    $('#userMenuBtn').addEventListener('click', event => { event.stopPropagation(); $('#userMenu').hidden = !$('#userMenu').hidden; });
    document.addEventListener('click', () => { if ($('#userMenu')) $('#userMenu').hidden = true; });
    $('#logoutBtn').addEventListener('click', async () => { try { if (window.google?.accounts?.id) google.accounts.id.disableAutoSelect(); await api('/auth/logout', { method: 'POST' }); location.reload(); } catch (error) { showToast(error.message); } });
    $('#linkManagerBtn').addEventListener('click', () => { renderLinkManager(); openModal('linksModal'); });

    $$('[data-close]').forEach(btn => btn.addEventListener('click', () => closeModal(btn.dataset.close)));
    $$('.modal-backdrop').forEach(backdrop => backdrop.addEventListener('click', event => { if (event.target === backdrop) closeModal(backdrop.id); }));
    $$('[data-preview-size]').forEach(btn => btn.addEventListener('click', () => { const mode = btn.dataset.previewSize; $('#previewWrap').className = `preview-wrap ${mode}`; $$('[data-preview-size]').forEach(item => item.classList.toggle('active', item === btn)); }));
    $('#previewImagesOff').addEventListener('change', event => { $('#previewFrame').srcdoc = previewHtml(event.target.checked); });

    $('#copyHtmlBtn').addEventListener('click', () => copyText(generateEmailHtml(), 'Complete HTML copied'));
    $('#copyBodyBtn').addEventListener('click', () => copyText(generateEmailHtml({ bodyOnly: true }), 'Email body copied'));
    $('#downloadHtmlBtn').addEventListener('click', () => download(`${safeFilename(state.projectName)}.html`, generateEmailHtml(), 'text/html'));
    $('#downloadPlainTextBtn').addEventListener('click', () => download(`${safeFilename(state.projectName)}.txt`, emailPlainText(), 'text/plain'));
    $('#downloadProjectBtn').addEventListener('click', () => download(`${safeFilename(state.projectName)}.json`, JSON.stringify(state, null, 2), 'application/json'));
    $('#importProjectInput').addEventListener('change', async event => {
      const file = event.target.files[0]; if (!file) return;
      try { const imported = JSON.parse(await file.text()); if (!Array.isArray(imported.sections)) throw new Error('Invalid project'); commit(() => { state = normalizeState(imported); selection = firstSelection(); }); showToast('Project imported'); }
      catch (error) { showToast(error.message || 'Could not import this project'); }
      event.target.value = '';
    });
    $('#resetBtn').addEventListener('click', () => { if (!confirm('Reset the entire canvas?')) return; commit(() => { state = normalizeState(templates.blank()); selection = firstSelection(); }); });

    document.addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); event.shiftKey ? redo() : undo(); }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') { event.preventDefault(); redo(); }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); saveProjectToServer(false); }
      if (event.key === 'Escape') $$('.modal-backdrop:not([hidden])').forEach(modal => closeModal(modal.id));
    });
  }

  boot();
})();
