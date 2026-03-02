import useGameStore, { countriesData } from '../store/gameStore';

export default function ShopView() {
    const { coins, collectedCountries, currentRegionIndex, buyCountry, earnCoins } = useGameStore();
    const collectedSet = new Set(collectedCountries);

    // Check if all regions complete
    if (currentRegionIndex >= countriesData.regions.length) {
        return (
            <div className="shop-complete">
                <div className="shop-complete-icon">🏆</div>
                <h2>All Countries Collected!</h2>
                <p>You've completed your world collection. Amazing work!</p>
            </div>
        );
    }

    const regionName = countriesData.regions[currentRegionIndex];
    const regionCountries = countriesData.countries.filter(c => c.region === regionName);
    const purchasedCount = regionCountries.filter(c => collectedSet.has(c.id)).length;
    const progress = (purchasedCount / regionCountries.length) * 100;

    const handleBuy = (countryId) => {
        buyCountry(countryId);
    };

    return (
        <div className="shop-view" onClick={(e) => e.stopPropagation()}>
            <div className="shop-header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <div className="shop-region-label">Region {currentRegionIndex + 1} of {countriesData.regions.length}</div>
                        <div className="shop-region-name">{regionName}</div>
                    </div>
                    <button
                        className="btn-small"
                        style={{ background: 'rgba(251, 191, 36, 0.1)', color: 'var(--coin)', border: '1px solid rgba(251, 191, 36, 0.3)', borderRadius: 'var(--radius-full)' }}
                        onClick={() => earnCoins(100)}
                    >
                        +100 Coins (Dev)
                    </button>
                </div>
                <div className="shop-progress">
                    <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${progress}%` }} />
                    </div>
                    <div className="progress-text">
                        {purchasedCount} / {regionCountries.length} countries collected
                    </div>
                </div>
            </div>

            <div className="shop-grid">
                {regionCountries.map(country => {
                    const owned = collectedSet.has(country.id);
                    const canAfford = coins >= country.price;

                    return (
                        <div key={country.id} className={`shop-card ${owned ? 'purchased' : ''}`}>
                            <span className="shop-card-flag">{country.flag}</span>
                            <div className="shop-card-info">
                                <div className="shop-card-name">{country.name}</div>
                                <div className="shop-card-price">🪙 {country.price}</div>
                            </div>
                            {owned ? (
                                <button className="buy-btn owned" disabled>
                                    ✓ Owned
                                </button>
                            ) : (
                                <button
                                    className="buy-btn"
                                    disabled={!canAfford}
                                    onClick={() => handleBuy(country.id)}
                                >
                                    {canAfford ? 'Buy' : 'Need coins'}
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
