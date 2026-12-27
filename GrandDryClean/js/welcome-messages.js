(() => {
  'use strict';

  const messages = [
    'أهلاً بيك في جراند دراي كلين… راحتك تبدأ من هنا.',
    'نورتنا! سيب العناية بملابسك علينا.',
    'أناقتك تستاهل عناية مختلفة.',
    'شكرًا لاختيارك جراند دراي كلين.',
    'كل قطعة ليها حكاية… وإحنا نهتم بتفاصيلها.',
    'أهلاً بيك من جديد… جاهزين نخدمك.',
    'تفاصيل صغيرة تصنع فرق كبير… وإحنا نهتم بيها.',
    'ملابسك تستحق عناية تليق بيها.',
    'خطوة واحدة، وعنايتك تبدأ.',
    'من أول غسلة لآخر لمسة… الجودة تفرق.',
    'نورت جراند دراي كلين… اختار خدمتك براحتك.',
    'العناية الصح تبدأ باختيار المكان الصح.',
    'خليك مطمن… كل قطعة ليها اهتمامها.',
    'شكرًا لثقتك، وجودك يسعدنا.',
    'وقت الراحة جه… وسيب العناية بملابسك علينا.',
    'نحافظ على أناقتك، قطعة بعد قطعة.',
    'أهلاً بيك… نتمنى لك تجربة سهلة ومريحة.',
    'وجودك يسعدنا، ورضاك دايمًا يهمنا.',
    'اختار اللي يناسبك… وإحنا نهتم بالباقي.',
    'في جراند دراي كلين، اهتمامنا يبدأ من التفاصيل.'
  ];

  const lastMessageKey = 'gdcWelcomeLastMessageIndex';

  function chooseMessage() {
    let previousIndex = -1;
    try {
      previousIndex = Number.parseInt(localStorage.getItem(lastMessageKey) || '-1', 10);
    } catch (_) {
      // Continue with a random message when browser storage is unavailable.
    }

    const choices = messages.map((_, index) => index).filter(index => index !== previousIndex);
    const selectedIndex = choices[Math.floor(Math.random() * choices.length)];

    try {
      localStorage.setItem(lastMessageKey, String(selectedIndex));
    } catch (_) {
      // The greeting still works when browser storage is unavailable.
    }

    return messages[selectedIndex];
  }

  function showWelcomeMessage() {
    if (!document.body || document.getElementById('gdcWelcomeLayer')) return;

    const layer = document.createElement('div');
    layer.id = 'gdcWelcomeLayer';
    layer.className = 'gdc-welcome-layer';
    layer.setAttribute('role', 'presentation');

    const card = document.createElement('button');
    card.className = 'gdc-welcome-card';
    card.type = 'button';
    card.setAttribute('aria-label', 'إغلاق رسالة الترحيب والمتابعة');

    const emblem = document.createElement('span');
    emblem.className = 'gdc-welcome-emblem';
    emblem.setAttribute('aria-hidden', 'true');
    emblem.textContent = '✦';

    const brand = document.createElement('span');
    brand.className = 'gdc-welcome-brand';
    brand.textContent = 'GRAND DRY CLEAN';

    const heading = document.createElement('span');
    heading.className = 'gdc-welcome-heading';
    heading.textContent = 'أهلاً بيك';

    const message = document.createElement('span');
    message.className = 'gdc-welcome-message';
    message.textContent = chooseMessage();

    const hint = document.createElement('span');
    hint.className = 'gdc-welcome-hint';
    hint.textContent = 'اضغط على الرسالة للمتابعة';

    card.append(emblem, brand, heading, message, hint);
    layer.append(card);
    document.body.append(layer);

    const onKeydown = event => {
      if (event.key === 'Escape' && document.getElementById('gdcWelcomeLayer')) close();
    };

    const close = () => {
      document.removeEventListener('keydown', onKeydown);
      layer.classList.add('is-closing');
      window.setTimeout(() => layer.remove(), 180);
    };

    card.addEventListener('click', close, { once: true });
    layer.addEventListener('click', event => {
      if (event.target === layer) close();
    }, { once: true });
    document.addEventListener('keydown', onKeydown);

    card.focus({ preventScroll: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', showWelcomeMessage, { once: true });
  } else {
    showWelcomeMessage();
  }

  // Also show a fresh greeting when the browser restores this page from its back-forward cache.
  window.addEventListener('pageshow', event => {
    if (event.persisted) showWelcomeMessage();
  });
})();
