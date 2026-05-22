import { useState, useEffect, useRef } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import useGameStore from './store/gameStore';
import { useAuth } from './AuthContext';
import { confirmGeoPassCheckout, fetchGeoPassEntitlement } from './store/geopassBilling';
import { confirmGeoPointsCheckout } from './store/geopointsBilling';
import { loadUserData, saveUserData, saveUserDataNow } from './store/supabaseSync';
import { detectMapRegion } from './utils/regionDetect';
import WorldMap from './components/WorldMap';
import ShopView from './components/ShopView';
import QuizView from './components/QuizView';
import InventoryView from './components/InventoryView';
import CollectionsView from './components/CollectionsView';
import AuthView from './components/AuthView';
import PasswordSetupView from './components/PasswordSetupView';
import PackOpening from './components/PackOpening';
import CountryPick from './components/CountryPick';

function isGoogleAuthUser(user) {
  const provider = user?.app_metadata?.provider;
  const providers = user?.app_metadata?.providers || [];
  const identities = user?.identities || [];
  return provider === 'google'
    || providers.includes('google')
    || identities.some((identity) => identity.provider === 'google');
}

function App() {
  const { user, logout, passwordRecovery } = useAuth();
  const isMapPreviewRoute = window.location.pathname === '/map';
  const [mapPreviewView, setMapPreviewView] = useState('dashboard');
  const {
    coins,
    geoPoints,
    levelUpPoints,
    exchangeTokens,
    currentView,
    setView,
    clearData,
    pendingLevelRewards,
    clearLevelRewards,
    setUid,
    setGeopassPlusActive,
    loadFromFirestore,
    geopassCredits,
    checkGeopassSeason,
  } = useGameStore();
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showPasswordSetup, setShowPasswordSetup] = useState(false);
  const [rewardQueue, setRewardQueue] = useState([]);
  const nextRewardIdRef = useRef(1);

  // Load user data when auth state resolves
  useEffect(() => {
    if (user === undefined) return; // still loading auth
    if (!user) {
      setShowPasswordSetup(false);
      setLoading(false);
      return;
    }

    setUid(user.uid, user.email);
    loadUserData(user.uid).then(async (data) => {
      if (data) {
        loadFromFirestore(data);
        // Check if GeoPass season has reset (monthly)
        const didReset = checkGeopassSeason();
        if (didReset) {
          await saveUserDataNow(user.uid, useGameStore.getState());
        }
        // Refresh map region at login so the current IP determines the map version.
        const region = await detectMapRegion();
        if (data.mapRegion !== region) {
          useGameStore.setState({ mapRegion: region });
          saveUserData(user.uid, useGameStore.getState());
        }
      } else {
        // New user — detect region from IP before the first save
        const region = await detectMapRegion();
        clearData({ preserveAuth: true });
        useGameStore.setState({ mapRegion: region, _firestoreReady: true });
        saveUserData(user.uid, useGameStore.getState());
        if (isGoogleAuthUser(user)) {
          setShowPasswordSetup(true);
        }
      }

      try {
        const entitlementActive = await fetchGeoPassEntitlement(user.uid);
        setGeopassPlusActive(entitlementActive);
      } catch (error) {
        console.error('Failed to refresh GeoPass+ entitlement', error);
      }

      setLoading(false);
    });
  }, [user, checkGeopassSeason, clearData, loadFromFirestore, setGeopassPlusActive, setUid]);

  useEffect(() => {
    if (!user) return;

    const url = new URL(window.location.href);
    const checkoutState = url.searchParams.get('checkout');
    const sessionId = url.searchParams.get('session_id');
    const purchaseType = url.searchParams.get('purchase');
    if (!checkoutState) return;

    let cancelled = false;

    const finalize = async () => {
      try {
        if (checkoutState === 'success' && sessionId) {
          if (purchaseType === 'geopoints') {
            const outcome = await confirmGeoPointsCheckout(sessionId);
            if (!cancelled) {
              const refreshed = await loadUserData(user.uid);
              if (refreshed) {
                loadFromFirestore(refreshed);
              }
              toast.success(outcome?.synced ? 'GeoPoints added to your account.' : 'Payment received, but GeoPoints are still syncing.');
            }
          } else {
            const active = await confirmGeoPassCheckout(sessionId);
            if (!cancelled) {
              setGeopassPlusActive(active);
              toast.success(active ? 'GeoPass+ unlocked.' : 'Payment received, but GeoPass+ is still syncing.');
            }
          }
        } else if (checkoutState === 'cancel' && !cancelled) {
          toast(purchaseType === 'geopoints' ? 'GeoPoints checkout was canceled.' : 'GeoPass+ checkout was canceled.');
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Failed to confirm checkout', error);
          toast.error(
            purchaseType === 'geopoints'
              ? (error.message || 'Could not confirm your GeoPoints purchase.')
              : (error.message || 'Could not confirm your GeoPass+ purchase.')
          );
        }
      } finally {
        url.searchParams.delete('checkout');
        url.searchParams.delete('session_id');
        url.searchParams.delete('purchase');
        window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
      }
    };

    finalize();

    return () => {
      cancelled = true;
    };
  }, [loadFromFirestore, setGeopassPlusActive, user]);

  const navigateTo = (view) => {
    toast.dismiss();
    setView(view);
  };

  const handlePlayClick = () => {
    navigateTo('quiz');
  };

  const closeActiveReward = () => {
    setRewardQueue(prev => prev.slice(1));
  };

  const queueLevelRewardUi = (reward) => {
    if (!reward) return null;
    const rewardId = nextRewardIdRef.current++;
    if (reward.type === 'countryPack') {
      const result = useGameStore.getState().openPack('general', { free: true });
      return result ? { id: rewardId, kind: 'pack', result, packName: `Level ${reward.level} Pack` } : null;
    }
    if (reward.type === 'countryPick') {
      return { id: rewardId, kind: 'pick', title: `Level ${reward.level} Country Pick` };
    }
    return null;
  };

  const collectLevelRewards = () => {
    const queued = bonusRewards.map(queueLevelRewardUi).filter(Boolean);
    if (queued.length > 0) {
      setRewardQueue(prev => [...prev, ...queued]);
    }
    clearLevelRewards();
  };

  const handleClearData = async () => {
    clearData({ preserveAuth: true });
    if (user) {
      await saveUserDataNow(user.uid, useGameStore.getState());
    }
    setShowClearConfirm(false);
  };

  const handleLogout = async () => {
    // Save before logout
    if (user) {
      await saveUserDataNow(user.uid, useGameStore.getState());
    }
    setUid(null, null);
    clearData();
    setShowPasswordSetup(false);
    await logout();
  };

  if (isMapPreviewRoute) {
    return (
      <>
        <Toaster
          position="bottom-center"
          toastOptions={{
            style: {
              background: '#151c2f',
              color: '#e2e8f0',
              border: '1px solid rgba(255,255,255,0.1)'
            }
          }}
        />
        <nav className="ps-navbar">
          <button className="ps-navbar-brand app-logo-mark" aria-label="GeoCollect map preview">
            <img src="/geocollect-navbar-logo.png" alt="GeoCollect" className="app-logo-wordmark" />
          </button>
          <div className="ps-navbar-tabs">
            <button className={`ps-nav-tab ${mapPreviewView === 'dashboard' ? 'active' : ''}`} onClick={() => setMapPreviewView('dashboard')}>Map</button>
            <button className={`ps-nav-tab ${mapPreviewView === 'quiz' ? 'active' : ''}`} onClick={() => setMapPreviewView('quiz')}>Play</button>
            <button className={`ps-nav-tab ${mapPreviewView === 'shop' ? 'active' : ''}`} onClick={() => setMapPreviewView('shop')}>Shop</button>
            <button className={`ps-nav-tab ${mapPreviewView === 'inventory' ? 'active' : ''}`} onClick={() => setMapPreviewView('inventory')}>Inventory</button>
            <button className={`ps-nav-tab ${mapPreviewView === 'collections' ? 'active' : ''}`} onClick={() => setMapPreviewView('collections')}>Collections</button>
          </div>
          <div className="ps-navbar-pills">
            <span className="ps-pill-tokens">🔄 89</span>
            <span className="ps-pill-geopoints">💠 320</span>
            <span className="ps-pill-levelup">⬆️ 740</span>
            <span className="ps-pill-coins">🪙 1,148</span>
          </div>
        </nav>
        <main className="main-content">
          {mapPreviewView === 'dashboard' && <WorldMap previewState={{ enabled: true, assignedMapRegion: 'INTL' }} />}
          {mapPreviewView === 'quiz' && <QuizView />}
          {mapPreviewView === 'shop' && <ShopView />}
          {mapPreviewView === 'inventory' && <InventoryView />}
          {mapPreviewView === 'collections' && <CollectionsView />}
        </main>
      </>
    );
  }

  // Auth loading
  if (user === undefined || loading) {
    return (
      <div className="auth-screen auth-loading-screen">
        <div className="auth-map-grid" aria-hidden="true" />
        <div className="auth-loading-card" role="status" aria-live="polite">
          <div className="auth-loading-mark" aria-hidden="true">
            <img src="/geocollect-logo-passport-v2.png" alt="" />
          </div>
          <h1>Preparing your atlas</h1>
          <p>Syncing your passport, packs, and latest map progress.</p>
          <div className="auth-loading-bar" aria-hidden="true">
            <span />
          </div>
        </div>
      </div>
    );
  }

  // Not logged in
  if (!user || passwordRecovery) {
    return <AuthView />;
  }

  if (showPasswordSetup) {
    return (
      <PasswordSetupView
        email={user.email}
        onDone={() => setShowPasswordSetup(false)}
      />
    );
  }

  // Level-up notification
  const levelRewards = pendingLevelRewards || [];
  const showLevelUp = levelRewards.length > 0;
  const highestLevel = showLevelUp ? Math.max(...levelRewards.filter(r => r.type === 'levelUp').map(r => r.level)) : 0;
  const bonusRewards = levelRewards.filter(r => r.type !== 'levelUp');
  const activeReward = rewardQueue[0] || null;

  return (
    <>
      <Toaster
        position="bottom-center"
        toastOptions={{
          style: {
            background: '#151c2f',
            color: '#e2e8f0',
            border: '1px solid rgba(255,255,255,0.1)'
          }
        }}
      />
      {(currentView === 'dashboard' || currentView === 'inventory' || currentView === 'shop' || currentView === 'quiz' || currentView === 'collections') ? (
        <nav className="ps-navbar">
          <button className="ps-navbar-brand app-logo-mark" onClick={() => navigateTo('dashboard')} aria-label="GeoCollect home">
            <img src="/geocollect-navbar-logo.png" alt="GeoCollect" className="app-logo-wordmark" />
          </button>
          <div className="ps-navbar-tabs">
            <button className={`ps-nav-tab ${currentView === 'dashboard' ? 'active' : ''}`} onClick={() => navigateTo('dashboard')}>Map</button>
            <button className={`ps-nav-tab ${currentView === 'quiz' ? 'active' : ''}`} onClick={handlePlayClick}>Play</button>
            <button className={`ps-nav-tab ${currentView === 'shop' ? 'active' : ''}`} onClick={() => navigateTo('shop')}>Shop</button>
            <button className={`ps-nav-tab ${currentView === 'inventory' ? 'active' : ''}`} onClick={() => navigateTo('inventory')}>Inventory</button>
            <button className={`ps-nav-tab ${currentView === 'collections' ? 'active' : ''}`} onClick={() => navigateTo('collections')}>Collections</button>
          </div>
          <div className="ps-navbar-pills">
            <span className="ps-pill-tokens">🔄 {exchangeTokens}</span>
            <span className="ps-pill-geopoints">💠 {geoPoints.toLocaleString()}</span>
            <span className="ps-pill-levelup">⬆️ {levelUpPoints.toLocaleString()}</span>
            <span className="ps-pill-coins">🪙 {coins.toLocaleString()}</span>
            <button
              className="ps-navbar-action"
              onClick={handleLogout}
              title="Log out"
              aria-label="Log out"
            >
              🚪
            </button>
          </div>
        </nav>
      ) : (
        <nav className="navbar">
          <button className="navbar-brand app-logo-mark" onClick={() => navigateTo('dashboard')} aria-label="GeoCollect home">
            <img src="/geocollect-navbar-logo.png" alt="GeoCollect" className="app-logo-wordmark" />
          </button>

          <div className="navbar-nav">
            <button
              className={`nav-btn ${currentView === 'dashboard' ? 'active' : ''}`}
              onClick={() => navigateTo('dashboard')}
            >
              🗺️ <span>Map</span>
            </button>
            <button
              className={`nav-btn ${currentView === 'quiz' ? 'active' : ''}`}
              onClick={handlePlayClick}
            >
              🧠 <span>Play</span>
            </button>
            <button
              className={`nav-btn ${currentView === 'shop' ? 'active' : ''}`}
              onClick={() => navigateTo('shop')}
            >
              🛒 <span>Shop</span>
            </button>
            <button
              className={`nav-btn ${currentView === 'inventory' ? 'active' : ''}`}
              onClick={() => navigateTo('inventory')}
            >
              🎒 <span>Inventory</span>
            </button>
            <button
              className={`nav-btn ${currentView === 'collections' ? 'active' : ''}`}
              onClick={() => navigateTo('collections')}
            >
              🏆 <span>Collections</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="token-display">
              <span>🔄</span>
              {exchangeTokens}
            </div>
            <div className="token-display geopoint-display">
              <span>💠</span>
              {geoPoints.toLocaleString()}
            </div>
            <div className="token-display levelup-display">
              <span>⬆️</span>
              {levelUpPoints.toLocaleString()}
            </div>
            <div className="coin-display">
              <span className="coin-icon">🪙</span>
              {coins.toLocaleString()}
            </div>
            <button
              className="clear-data-btn"
              onClick={handleLogout}
              title="Log out"
            >
              🚪
            </button>
            <button
              className="clear-data-btn"
              onClick={() => setShowClearConfirm(true)}
              title="Clear all saved data (dev)"
            >
              🗑️
            </button>
          </div>
        </nav>
      )}

      <main className="main-content">
        {currentView === 'dashboard' && <WorldMap />}
        {currentView === 'shop' && <ShopView />}
        {currentView === 'quiz' && <QuizView />}
        {currentView === 'inventory' && <InventoryView />}
        {currentView === 'collections' && <CollectionsView />}
      </main>

      {/* Level-up notification */}
      {showLevelUp && (
        <div className="modal-overlay" onClick={collectLevelRewards}>
          <div className="levelup-modal" onClick={e => e.stopPropagation()}>
            <div className="levelup-glow" />
            <div className="levelup-icon">⭐</div>
            <div className="levelup-title">Level Up!</div>
            <div className="levelup-level">Level {highestLevel}</div>
            <div className="levelup-coins">🪙 +{levelRewards.filter(r => r.type === 'levelUp').length * 50} coins</div>
            {bonusRewards.length > 0 && (
              <div className="levelup-bonuses">
                {bonusRewards.map((r, i) => (
                  <div key={i} className="levelup-bonus">
                    {r.type === 'countryPack' && '📦 Country Pack Earned!'}
                    {r.type === 'countryPick' && '🎁 Country Pick Earned!'}
                  </div>
                ))}
              </div>
            )}
            <button
              className="btn-primary"
              onClick={collectLevelRewards}
              style={{ marginTop: '20px' }}
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {activeReward?.kind === 'pack' && (
        <PackOpening
          key={activeReward.id}
          result={activeReward.result}
          packName={activeReward.packName}
          onClose={closeActiveReward}
          autoOpen
        />
      )}

      {activeReward?.kind === 'pick' && (
        <CountryPick
          key={activeReward.id}
          options={activeReward.options}
          title={activeReward.title}
          onClaimed={(result) => {
            const rewardId = nextRewardIdRef.current++;
            setRewardQueue(prev => [...prev, { id: rewardId, kind: 'pack', result, packName: activeReward.title }]);
          }}
          onClose={closeActiveReward}
        />
      )}

      {/* Clear data confirmation modal */}
      {showClearConfirm && (
        <div className="modal-overlay" onClick={() => setShowClearConfirm(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-icon">⚠️</div>
            <h3 className="modal-title">Reset All Progress?</h3>
            <p className="modal-desc">
              This will clear all collected countries, coins, and quiz history. This cannot be undone.
            </p>
            <div className="modal-btns">
              <button className="btn-danger" onClick={handleClearData}>
                Reset Everything
              </button>
              <button className="btn-secondary" onClick={() => setShowClearConfirm(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default App;
