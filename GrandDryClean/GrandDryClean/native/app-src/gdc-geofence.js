import { Capacitor } from '@capacitor/core';
import { GdcGeofence } from '@poac/gdc-geofence';

let activating = false;
let loadedConfig = null;
let loadedBranches = null;

function addStyles() {
  if (document.getElementById('gdc-geofence-style')) return;
  const style = document.createElement('style');
  style.id = 'gdc-geofence-style';
  style.textContent = `
    .gdc-geofence-card{box-sizing:border-box;margin:18px auto 16px;max-width:820px;padding:15px 16px;border:1px solid rgba(11,81,58,.22);border-radius:16px;background:linear-gradient(135deg,#fffefa,#f2f7f3);box-shadow:0 5px 16px rgba(6,63,48,.07);color:#183b30;font-family:inherit;direction:rtl;text-align:right}
    .gdc-geofence-card h2{font-size:16px;margin:0 0 7px;color:#063f30}
    .gdc-geofence-card p{font-size:13px;line-height:1.8;margin:0 0 11px}
    .gdc-geofence-actions{display:flex;gap:8px;flex-wrap:wrap}
    .gdc-geofence-btn{border:0;border-radius:999px;background:#07513d;color:#fff;padding:10px 17px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}
    .gdc-geofence-btn.secondary{background:#e6eee8;color:#174b39;border:1px solid #c5d8cb}
    .gdc-geofence-status{font-size:12px;margin-top:10px;line-height:1.75;min-height:18px;color:#34574a;white-space:pre-line}
  `;
  document.head.appendChild(style);
}

function pageHost() {
  return document.querySelector('main') || document.querySelector('.page-shell') || document.body;
}

function setStatus(message) {
  const status = document.getElementById('gdc-geofence-status');
  if (status) status.textContent = message;
}

async function loadBranchConfiguration() {
  if (loadedConfig && loadedBranches) return { config: loadedConfig, branches: loadedBranches };

  const [branchesResponse, configResponse] = await Promise.all([
    fetch('data/branches.json', { cache: 'no-store' }),
    fetch('data/geofence-config.json', { cache: 'no-store' })
  ]);
  if (!branchesResponse.ok) throw new Error('تعذر تحميل قائمة فروع المغسلة.');
  if (!configResponse.ok) throw new Error('ملف إعدادات تنبيهات الفروع غير موجود.');

  const sourceBranches = await branchesResponse.json();
  const config = await configResponse.json();
  const branchConfig = config.branches || {};
  const valid = [];
  const missing = [];

  for (const branch of sourceBranches) {
    if (!branch || branch.is_active !== true) continue;
    const point = branchConfig[String(branch.id)] || {};
    const latitude = Number(point.latitude ?? branch.latitude);
    const longitude = Number(point.longitude ?? branch.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180 || point.latitude == null || point.longitude == null) {
      missing.push(String(branch.name || branch.id));
      continue;
    }
    valid.push({
      id: String(branch.id),
      name: String(branch.name || 'Grand Dry Clean'),
      latitude,
      longitude,
      radiusMeters: Number(point.radiusMeters || config.radiusMeters || 150)
    });
  }

  loadedConfig = config;
  loadedBranches = { valid, missing };
  return { config, branches: loadedBranches };
}

function makePanel() {
  if (document.getElementById('gdc-geofence-panel')) return;
  addStyles();

  const panel = document.createElement('section');
  panel.className = 'gdc-geofence-card';
  panel.id = 'gdc-geofence-panel';
  panel.setAttribute('aria-label', 'تنبيهات فروع Grand Dry Clean');

  const heading = document.createElement('h2');
  heading.textContent = 'تنبيهات فروع GRAND DRY CLEAN';

  const copy = document.createElement('p');
  copy.textContent = 'بموافقتك، يمكن للتطبيق تنبيهك عند دخول نطاق أحد الفروع حتى إذا لم تكن صفحة المغسلة مفتوحة. يعتمد التنبيه على مناطق جغرافية محفوظة على الهاتف، ولا يرسل موقعك إلى خادم. يتطلب السماح بالموقع طوال الوقت وتفعيل الإشعارات.';

  const actions = document.createElement('div');
  actions.className = 'gdc-geofence-actions';

  const enable = document.createElement('button');
  enable.className = 'gdc-geofence-btn';
  enable.type = 'button';
  enable.textContent = 'تفعيل تنبيهات الفروع';
  enable.addEventListener('click', activate);

  const stop = document.createElement('button');
  stop.className = 'gdc-geofence-btn secondary';
  stop.type = 'button';
  stop.textContent = 'إيقاف التنبيهات';
  stop.addEventListener('click', stopMonitoring);

  const settings = document.createElement('button');
  settings.className = 'gdc-geofence-btn secondary';
  settings.type = 'button';
  settings.textContent = 'إعدادات التطبيق';
  settings.addEventListener('click', openSettings);

  const status = document.createElement('div');
  status.className = 'gdc-geofence-status';
  status.id = 'gdc-geofence-status';
  status.setAttribute('role', 'status');

  actions.append(enable, stop, settings);
  panel.append(heading, copy, actions, status);
  pageHost().appendChild(panel);
}

async function openSettings() {
  try {
    await GdcGeofence.openAppSettings();
  } catch (_) {
    setStatus('افتح إعدادات الهاتف ثم التطبيقات ثم Grand Dry Clean، وراجع صلاحيات الموقع والإشعارات.');
  }
}

async function activate() {
  if (activating) return;
  activating = true;
  try {
    setStatus('جارٍ التحقق من إعدادات الفروع…');
    const { config, branches } = await loadBranchConfiguration();
    if (!branches.valid.length) {
      const names = branches.missing.length ? '\n- ' + branches.missing.join('\n- ') : '';
      setStatus('لم يتم تسجيل إحداثيات GPS للفروع بعد. يلزم إدخال خط العرض وخط الطول في data/geofence-config.json أولًا.' + names);
      return;
    }

    setStatus('جارٍ طلب موافقتك على الموقع والإشعارات…');
    await GdcGeofence.requestPermissions();
    const permission = await GdcGeofence.getStatus();
    if (!permission.hasForegroundLocation) {
      setStatus('لم يتم منح صلاحية الموقع الدقيق أثناء استخدام التطبيق. اسمح بالموقع الدقيق ثم أعد المحاولة.');
      return;
    }
    if (!permission.hasNotifications) {
      setStatus('يلزم السماح بالإشعارات حتى يصلك تنبيه الفرع. فعّل الإشعارات من إعدادات التطبيق ثم أعد المحاولة.');
      await openSettings();
      return;
    }
    if (!permission.hasBackgroundLocation) {
      setStatus('للتنبيه والتطبيق مغلق: افتح إعدادات التطبيق ثم الأذونات ثم الموقع واختر «السماح طوال الوقت»، وبعدها ارجع واضغط تفعيل مرة أخرى.');
      await openSettings();
      return;
    }

    const result = await GdcGeofence.startMonitoring({
      branches: branches.valid,
      cooldownHours: Number(config.cooldownHours || 4)
    });
    let message = `تم تفعيل التنبيه لـ ${result.monitored || branches.valid.length} فرع.`;
    if (branches.missing.length) message += `\nلم يتم تفعيل ${branches.missing.length} فرع لعدم تسجيل إحداثياته.`;
    setStatus(message);
  } catch (error) {
    setStatus(error?.message || 'تعذر تفعيل تنبيهات الفروع. راجع الصلاحيات ثم حاول مرة أخرى.');
  } finally {
    activating = false;
  }
}

async function stopMonitoring() {
  try {
    await GdcGeofence.stopMonitoring();
    setStatus('تم إيقاف مراقبة مواقع الفروع على هذا الهاتف.');
  } catch (error) {
    setStatus(error?.message || 'تعذر إيقاف التنبيهات.');
  }
}

async function refreshStatus() {
  try {
    const status = await GdcGeofence.getStatus();
    if (status.hasForegroundLocation && status.hasBackgroundLocation && status.hasNotifications) {
      const current = document.getElementById('gdc-geofence-status');
      if (current && !current.textContent.includes('تم تفعيل')) {
        setStatus('الصلاحيات مكتملة. اضغط «تفعيل تنبيهات الفروع» لتسجيل المواقع على هاتفك.');
      }
    }
  } catch (_) {
    // Native bridge can be unavailable while the WebView is still starting.
  }
}

if (Capacitor.isNativePlatform()) {
  const init = () => {
    makePanel();
    refreshStatus();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refreshStatus();
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
}
