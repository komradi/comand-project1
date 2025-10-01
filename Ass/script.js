
(function () {
  'use strict';

  function isValidEmail(email) {
    if (!email) return false;
    var re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return re.test(email.trim());
  }

  var toast = document.getElementById('toast');
  var toastMessage = document.getElementById('toast-message');
  function showToast(message, type) {
    if (!toast) return;
    toastMessage.textContent = message;
    toast.classList.remove('success', 'error');
    if (type) toast.classList.add(type);
    toast.classList.add('show');
    setTimeout(function () { toast.classList.remove('show'); }, 4000);
  }

  function animateHero() {
    var main = document.querySelector('body.request-page .hero-section');
    if (!main) return;
    setTimeout(function () {
      main.classList.add('hero-animate');
    }, 120);
  }

  function sendEmail(payload) {
    if (window.emailjs && emailjs.send) {
      var serviceId = 'komradi';
      var templateId = 'template_4tqo7vg';
      var templateParams = {
        user_email: payload.email,
        from_email: payload.email,
        reply_to: payload.email,
        message: payload.message || 'Заявка залишена'
      };
      try {
        return emailjs.send(serviceId, templateId, templateParams).then(function (resp) {
          return { ok: true, resp: resp, via: 'emailjs' };
        }).catch(function (err) {
          console.warn('EmailJS send failed', err);
          return { ok: false, error: err, via: 'emailjs' };
        });
      } catch (e) {
        console.error('EmailJS send exception', e);
        return Promise.resolve({ ok: false, error: e, via: 'emailjs' });
      }
    }

    var to = 'auulina@gmail.com';
    var subject = encodeURIComponent('Нова заявка з сайту');
    var body = encodeURIComponent('Заявка залишена. Пошта: ' + (payload.email || ''));
    var mailto = 'mailto:' + to + '?subject=' + subject + '&body=' + body;
    window.location.href = mailto;
    return Promise.resolve({ ok: true, fallback: true, via: 'mailto' });
  }

  function initForm() {
    var form = document.getElementById('contactForm');
    if (!form) return;
    var emailInput = document.getElementById('email');
    var emailError = document.getElementById('email-error');
    var button = form.querySelector('.submit-button');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = emailInput.value || '';
      if (!isValidEmail(email)) {
        emailError.textContent = 'Введіть, будь ласка, дійсну електронну адресу.';
        emailInput.classList.add('invalid');
        showToast('Невірна електронна адреса', 'error');
        return;
      }
      emailError.textContent = '';
      emailInput.classList.remove('invalid');

      button.disabled = true;
      button.classList.add('btn-press', 'pulse');
      var origText = document.getElementById('button-text').textContent;
      document.getElementById('button-text').textContent = 'Відправляємо...';

      var payload = { email: email, message: 'Заявка залишена' };
      sendEmail(payload).then(function (result) {
        console.log('sendEmail result:', result);
        if (result && result.ok) {
          var via = result.via || 'unknown';
          showToast('Дякуємо! Заявка надіслана (' + via + ').', 'success');
          form.reset();
        } else {
          var errMsg = 'Не вдалося відправити заявку.';
          if (result && result.via === 'emailjs' && result.error) {
            try {
              var code = result.error.status || (result.error && result.error.status);
              var text = result.error.text || (result.error && result.error.text) || JSON.stringify(result.error);
              errMsg += ' (EmailJS: ' + (code || '') + ' ' + (text || '') + ')';
            } catch (e) { errMsg += ' (EmailJS error)'; }
          }
          showToast(errMsg, 'error');
          console.warn('Send failed:', result && result.error);
        }
      }).finally(function () {
        button.disabled = false;
        button.classList.remove('pulse');
        document.getElementById('button-text').textContent = origText;
      });
    });

    emailInput.addEventListener('input', function () {
      var ok = isValidEmail(emailInput.value);
      if (ok) {
        emailError.textContent = '';
        emailInput.classList.remove('invalid');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    animateHero();
    initForm();
    (function loadEmailJS() {
      if (window.emailjs) {
        try { emailjs.init('N-1-DhhaBKOo735RI'); console.log('EmailJS already available, initialized'); } catch (e) { console.warn('EmailJS init failed', e); }
        return;
      }

      var urls = [
        'https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js',
        'https://cdn.jsdelivr.net/npm/@emailjs/browser@3.3.0/dist/email.min.js'
      ];

      function tryLoad(index) {
        if (index >= urls.length) {
          console.warn('All EmailJS CDN attempts failed');
          return;
        }
        var url = urls[index];
        console.log('Loading EmailJS SDK from', url);
        var s = document.createElement('script');
        s.src = url;
        s.async = true;
        s.onload = function () {
          if (window.emailjs) {
            try { emailjs.init('N-1-DhhaBKOo735RI'); console.log('EmailJS initialized from', url); } catch (e) { console.warn('EmailJS init failed after load from', url, e); }
          } else {
            console.warn('EmailJS loaded but global `emailjs` not found from', url);
          }
        };
        s.onerror = function (e) {
          console.warn('Failed to load EmailJS SDK from', url, e);
          tryLoad(index + 1);
        };
        document.head.appendChild(s);
      }

      tryLoad(0);
    })();

    try {
      var dbgBtn = document.getElementById('debug-send');
      var dbgOut = document.getElementById('debug-output');
      if (dbgBtn && dbgOut) {
        dbgBtn.addEventListener('click', function () {
          dbgOut.textContent = 'Sending test via EmailJS...\n';
          var testParams = { user_email: 'tester@example.com', from_email: 'tester@example.com', reply_to: 'tester@example.com', message: 'Тестове повідомлення з сайту' };
          if (window.emailjs && emailjs.send) {
            emailjs.send('komradi', 'template_4tqo7vg', testParams).then(function (resp) {
              dbgOut.textContent += 'Success:\n' + JSON.stringify(resp, null, 2);
              console.log('EmailJS test success', resp);
              showToast('EmailJS test успішно відправлено (див. debug)', 'success');
            }, function (err) {
              dbgOut.textContent += 'Error:\n' + JSON.stringify(err, null, 2);
              console.error('EmailJS test error', err);
              showToast('EmailJS test помилка (див. debug)', 'error');
            });
          } else {
            dbgOut.textContent += 'EmailJS SDK not loaded.';
            showToast('EmailJS SDK не завантажений', 'error');
          }
        });
      }
    } catch (e) { console.warn('Debug wiring failed', e); }
  });

  function initAnimations() {
    var header = document.querySelector('.header');
    if (header) setTimeout(function () { header.classList.add('show'); }, 80);

    var intro = document.querySelector('.intro');
    if (intro) setTimeout(function () { document.body.classList.add('intro-loaded'); }, 220);

    var reveals = [].slice.call(document.querySelectorAll('.reveal'));
    var staggers = [].slice.call(document.querySelectorAll('.stagger'));
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
      reveals.concat(staggers).forEach(function (el) { io.observe(el); });
    } else {
      reveals.forEach(function (el) { el.classList.add('in-view'); });
      staggers.forEach(function (el) { el.classList.add('in-view'); });
    }
  }

  document.addEventListener('DOMContentLoaded', function () { initAnimations(); });

  document.addEventListener('click', function (e) {
    var anchor = e.target.closest ? e.target.closest('a') : null;
    if (!anchor) return;
    var href = anchor.getAttribute('href') || '';
    if (href.charAt(0) === '#' && href.length > 1) {
      var id = href.slice(1);
      var el = document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      var header = document.querySelector('.header');
      var headerHeight = header ? header.getBoundingClientRect().height : 0;
      var top = el.getBoundingClientRect().top + window.pageYOffset - headerHeight - 16;
      window.scrollTo({ top: top, behavior: 'smooth' });
    }
  }, false);

})();
