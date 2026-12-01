import { useSyncExternalStore } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import './PwaStatus.css';

const UPDATE_CHECK_MS = 60 * 60 * 1000;

const subscribeOnline = (callback) => {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
};

/** 註冊 service worker，並在離線、或有新版本時顯示提示條 */
export default function PwaStatus() {
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine);
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    // 裝成 App 後可能好幾天不關，瀏覽器不會主動檢查新版
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      setInterval(() => {
        if (navigator.onLine) registration.update().catch(() => {});
      }, UPDATE_CHECK_MS);
    },
  });

  if (online && !needRefresh) return null;

  return (
    <div className="pwa-status" role="status">
      {!online && <div className="pwa-status-item">目前離線，地圖與 AI 對話暫時無法使用</div>}
      {needRefresh && (
        <div className="pwa-status-item">
          <span>有新版本可以使用</span>
          <button type="button" className="pwa-status-primary" onClick={() => updateServiceWorker(true)}>
            重新整理
          </button>
          <button type="button" onClick={() => setNeedRefresh(false)}>稍後</button>
        </div>
      )}
    </div>
  );
}
