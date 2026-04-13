import { useState, useEffect, useRef } from 'react';
import { Toaster } from 'react-hot-toast';
import useGameStore from './store/gameStore';
import { useAuth } from './AuthContext';
import { loadUserData, saveUserData, saveUserDataNow } from './store/firestoreSync';
import { detectMapRegion } from './utils/regionDetect';
import WorldMap from './components/WorldMap';
import ShopView from './components/ShopView';
import QuizView from './components/QuizView';
import InventoryView from './components/InventoryView';
import AuthView from './components/AuthView';
import PackOpening from './components/PackOpening';
import CountryPick from './components/CountryPick';

function App() {
  const { user, logout } = useAuth();
  const { coins, exchangeTokens, currentView, setView, clearData, pendingLevelRewards, clearLevelRewards, setUid, loadFromFirestore, geopassCredits, checkGeopassSeason } = useGameStore();
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [rewardQueue, setRewardQueue] = useState([]);
  const nextRewardIdRef = useRef(1);

  // Load user data from Firestore when auth state resolves
  useEffect(() => {
    if (user === undefined) return; // still loading auth
    if (!user) {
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
        // Backfill mapRegion for existing users who signed up before this feature
        if (!data.mapRegion) {
          const region = await detectMapRegion();
          useGameStore.setState({ mapRegion: region });
          saveUserData(user.uid, useGameStore.getState());
        }
      } else {
        // New user — detect region from IP and lock it permanently
        const region = await detectMapRegion();
        useGameStore.setState({ mapRegion: region, _firestoreReady: true });
        saveUserData(user.uid, useGameStore.getState());
      }
      setLoading(false);
    });
  }, [user]);

  const handlePlayClick = () => {
    setView('quiz');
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
    clearData();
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
    clearData();
    setUid(null, null);
    await logout();
  };

  // Auth loading
  if (user === undefined || loading) {
    return (
      <div className="auth-screen">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <div className="auth-logo">🌍</div>
          <p style={{ color: 'var(--text-muted)' }}>Loading...</p>
        </div>
      </div>
    );
  }

  // Not logged in
  if (!user) {
    return <AuthView />;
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
      {(currentView === 'inventory' || currentView === 'shop') ? (
        <nav className="ps-navbar">
          <span className="ps-navbar-brand" onClick={() => setView('dashboard')}>✈ GeoCollect</span>
          <div className="ps-navbar-tabs">
            <button className={`ps-nav-tab ${currentView === 'dashboard' ? 'active' : ''}`} onClick={() => setView('dashboard')}>Map</button>
            <button className={`ps-nav-tab ${currentView === 'quiz' ? 'active' : ''}`} onClick={handlePlayClick}>Play</button>
            <button className={`ps-nav-tab ${currentView === 'shop' ? 'active' : ''}`} onClick={() => setView('shop')}>Shop</button>
            <button className={`ps-nav-tab ${currentView === 'inventory' ? 'active' : ''}`} onClick={() => setView('inventory')}>Inventory</button>
          </div>
          <div className="ps-navbar-pills">
            <span className="ps-pill-tokens">🔄 {exchangeTokens}</span>
            <span className="ps-pill-coins">🪙 {coins.toLocaleString()}</span>
          </div>
        </nav>
      ) : (
        <nav className="navbar">
          <div className="navbar-brand" onClick={() => setView('dashboard')}>
            <span className="globe-icon">🌍</span>
            GeoCollect
          </div>

          <div className="navbar-nav">
            <button
              className={`nav-btn ${currentView === 'dashboard' ? 'active' : ''}`}
              onClick={() => setView('dashboard')}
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
              onClick={() => setView('shop')}
            >
              🛒 <span>Shop</span>
            </button>
            <button
              className={`nav-btn ${currentView === 'inventory' ? 'active' : ''}`}
              onClick={() => setView('inventory')}
            >
              🎒 <span>Inventory</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="token-display">
              <span>🔄</span>
              {exchangeTokens}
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
        />
      )}

      {activeReward?.kind === 'pick' && (
        <CountryPick
          key={activeReward.id}
          options={activeReward.options}
          title={activeReward.title}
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
