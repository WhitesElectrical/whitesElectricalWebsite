(() => {
  'use strict';
  const id = 'G-LCF0MTVK7R';
  if (location.protocol !== 'https:' || !['whiteselectrical.co.uk','www.whiteselectrical.co.uk'].includes(location.hostname)) return;
  const key = 'whites-analytics-' + id;
  const panel = document.getElementById('analytics-choice');
  const settings = document.getElementById('analytics-settings');
  let active = false;
  let started = false;
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  function track() {
    if (active) window.dataLayer.push(arguments);
  }
  function start() {
    active = true;
    window['ga-disable-' + id] = false;
    if (started) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    track('js', new Date());
    track('config', id, {
      allow_google_signals: false, allow_ad_personalization_signals: false,
      page_location: location.origin + location.pathname
    });
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(tag);
  }
  function choose(allow) {
    const wasActive = active;
    active = allow;
    try { localStorage.setItem(key, allow ? 'yes' : 'no'); } catch {}
    panel.hidden = true;
    if (allow) start();
    else {
      window['ga-disable-' + id] = true;
      if (wasActive) {
        for (const name of ['_ga', '_ga_' + id.slice(2)]) {
          for (const domain of ['', '; Domain=whiteselectrical.co.uk', '; Domain=' + location.hostname]) {
            document.cookie = name + '=; Max-Age=0; Path=/' + domain;
          }
        }
      }
    }
    if (reopened) settings.focus();
  }
  let reopened = false;
  settings.hidden = false;
  settings.onclick = () => {
    reopened = true;
    panel.hidden = false;
    panel.querySelector('button').focus();
  };
  document.getElementById('analytics-yes').onclick = () => choose(true);
  document.getElementById('analytics-no').onclick = () => choose(false);
  if (choice === 'yes') start();
  else if (choice !== 'no') panel.hidden = false;
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href]');
    if (!active || !link) return;
    const method = link.protocol === 'tel:' ? 'phone' : link.protocol === 'mailto:' ? 'email' : link.hostname === 'wa.me' ? 'whatsapp' : '';
    if (method) track('event','contact_click',{method});
  });
  document.addEventListener('whites-quote-sent', e => {
    if (['commercial','cctv','electrical','network','maintenance','ev','other'].includes(e.detail)) {
      track('event','generate_lead',{service_type:e.detail});
    }
  });
})();
