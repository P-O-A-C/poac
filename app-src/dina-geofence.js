import { Capacitor } from '@capacitor/core';
import { DinaGeofence } from '@poac/dina-geofence';
const DEFAULT_RADIUS_METERS = 150;
const DEFAULT_COOLDOWN_HOURS = 4;
let activating = false;

function addStyles() {
  if (document.getElementById('dc-geofence-style')) return;
  const style = document.createElement('style');
  style.id = 'dc-geofence-style';
  style.textContent = `
    .dc-geofence-card{margin:18px auto 12px;max-width:760px;padding:14px 16px;border:1px solid #d99eaf;border-radius:16px;background:linear-gradient(135deg,#fff9f8,#fff0f3);box-shadow:0 5px 14px rgba(174,108,129,.08);color:#49343a;font-family:inherit;direction:rtl;text-align:right}
    .dc-geofence-card h2{font-size:16px;margin:0 0 7px;color:#744653}
    .dc-geofence-card p{font-size:13px;line-height:1.75;margin:0 0 10px}
    .dc-geofence-actions{display:flex;gap:8px;flex-wrap:wrap}
    .dc-geofence-btn{border:0;border-radius:999px;background:#a95d73;color:#fff;padding:10px 17px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}
    .dc-geofence-btn.secondary{background:#ead2d9;color:#68434e}
    .dc-geofence-status{font-size:12px;margin-top:9px;line-height:1.6;min-height:18px;color:#674b53}
  `;
  document.head.appendChild(style);
}

function getHost() {
  return document.querySelector('main') || document.body;
}

function makePanel() {
  if (document.getElementById('dc-geofence-panel')) return;
  addStyles();
  const panel = document.createElement('section');
  panel.className = 'dc-geofence-card';
  panel.id = 'dc-geofence-panel';
  const heading = document.createElement('h2');
  heading.textContent = 'تنبيهات فروع Dina’s Corner';
  const copy = document.createElement('p');
  copy.textContent = 'بموافقتك، يمكن للتطبيق تنبيهك عند دخول نطاق أحد الفروع حتى عندما لا تكون صفحة المنيو مفتوحة. يستخدم التطبيق مناطق جغرافية على الهاتف، ولا يحتاج هذا التنبيه إلى إرسال موقعك إلى خادم.';
  const actions = document.createElement('div');
  actions.className = 'dc-geofence-actions';
  const enable = document.createElement('button');
  enable.className = 'dc-geofence-btn';
  enable.type = 'button';
  enable.textContent = 'تفعيل تنبيهات الفروع';
  enable.addEventListener('click', activate);
  const settings = document.createElement('button');
  settings.className = 'dc-geofence-btn secondary';
  settings.type = 'button';
  settings.textContent = 'إعدادات الصلاحيات';
  settings.addEventListener('click', openSettings);
  const status = document.createElement('div');
  status.className = 'dc-geofence-status';
  status.id = 'dc-geofence-status';
  status.setAttribute('role','status');
  actions.append(enable, settings);
  panel.append(heading, copy, actions, status);
  getHost().appendChild(panel);
}

function setStatus(message) {
  const el = document.getElementById('dc-geofence-status');
  if (el) el.textContent = message;
}

async function loadBranches() {
  const response = await fetch('data/locations.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('تعذر تحميل بيانات الفروع.');
  const rows = await response.json();
  return rows.filter(row => row && row.is_active && Number.isFinite(Number(row.latitude)) && Number.isFinite(Number(row.longitude)))
    .map(row => ({
      id: String(row.id || row.name),
      name: String(row.name || 'Dina’s Corner'),
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      radiusMeters: DEFAULT_RADIUS_METERS
    }));
}

async function openSettings() {
  try {
    await DinaGeofence.openAppSettings();
  } catch (error) {
    setStatus('افتح إعدادات التطبيق من إعدادات الهاتف واسمح بالموقع والإشعارات.');
  }
}

async function activate() {
  if (activating) return;
  activating = true;
  try {
    setStatus('جارٍ طلب موافقتك على الموقع والإشعارات…');
    await DinaGeofence.requestPermissions();
    const status = await DinaGeofence.getStatus();
    if (!status.hasForegroundLocation) {
      setStatus('لم يتم منح صلاحية الموقع أثناء استخدام التطبيق. يمكنك إعادة المحاولة أو تعديل الصلاحيات من إعدادات الهاتف.');
      return;
    }
    if (!status.hasNotifications) {
      setStatus('يلزم السماح بالإشعارات حتى يصلك تنبيه الفرع. افتح إعدادات التطبيق وفعّل الإشعارات.');
      return;
    }
    if (!status.hasBackgroundLocation) {
      setStatus(Capacitor.getPlatform() === 'ios' ? 'للتنبيه والتطبيق مغلق، افتح إعدادات iPhone ثم Dina’s Corner ثم Location واختر Always، وفعّل الإشعارات، وبعدها ارجع واضغط تفعيل مرة أخرى.' : 'للتنبيه والتطبيق مغلق، افتح إعدادات التطبيق ثم الموقع واختر «السماح طوال الوقت»، وبعدها ارجع واضغط تفعيل مرة أخرى.');
      await openSettings();
      return;
    }
    const branches = await loadBranches();
    if (!branches.length) {
      setStatus('لا توجد فروع بإحداثيات صالحة حاليًا.');
      return;
    }
    const result = await DinaGeofence.startMonitoring({ branches, cooldownHours: DEFAULT_COOLDOWN_HOURS });
    setStatus(`تم تفعيل التنبيه لنطاق ${branches.length} فروع. يمكنك إيقافه أو تغيير الصلاحيات من إعدادات الهاتف.`);
  } catch (error) {
    setStatus(error?.message || 'لم نتمكن من تفعيل تنبيهات الفروع. راجع الصلاحيات وحاول مرة أخرى.');
  } finally {
    activating = false;
  }
}

async function refreshStatus() {
  try {
    const status = await DinaGeofence.getStatus();
    if (status.hasBackgroundLocation && status.hasForegroundLocation && status.hasNotifications) {
      const current = document.getElementById('dc-geofence-status');
      if (current && !current.textContent.includes('تم تفعيل')) {
        setStatus('الصلاحيات مكتملة. اضغط «تفعيل تنبيهات الفروع» لتسجيل مواقع الفروع على هاتفك.');
      }
    }
  } catch (_) { /* WebView may still be initializing. */ }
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
