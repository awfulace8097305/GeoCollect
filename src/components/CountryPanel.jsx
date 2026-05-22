import useGameStore, { countriesData } from '../store/gameStore';
import { getRegionalCountry, isCountryAvailableInMap } from '../utils/mapRegions';

export default function CountryPanel() {
    const { selectedCountry, setSelectedCountry, collectedCountries, setView } = useGameStore();
    const mapRegion = useGameStore(s => s.mapRegionOverride || s.mapRegion);
    const collectedSet = new Set(collectedCountries);

    if (!selectedCountry) return null;

    const baseCountry = countriesData.countries.find(c => c.id === selectedCountry);
    if (!baseCountry || !isCountryAvailableInMap(baseCountry.id, mapRegion)) return null;
    const country = getRegionalCountry(baseCountry, mapRegion);

    const isCollected = collectedSet.has(selectedCountry);

    const close = () => setSelectedCountry(null);

    return (
        <>
            <div className="country-panel-overlay" onClick={close} />
            <div className="country-panel">
                <div className="panel-header">
                    <div className="panel-country-title">
                        <span className="panel-flag">{country.flag}</span>
                        <div>
                            <div className="panel-country-name">{country.name}</div>
                            <div className="panel-region">{country.region}</div>
                        </div>
                    </div>
                    <button className="panel-close" onClick={close}>✕</button>
                </div>

                {isCollected ? (
                    <div className="panel-body">
                        <div className="panel-stats">
                            <div className="stat-card">
                                <div className="stat-label">Capital City</div>
                                <div className="stat-value">{country.capital}</div>
                            </div>
                            {country.largest_city !== country.capital && (
                                <div className="stat-card">
                                    <div className="stat-label">Largest City</div>
                                    <div className="stat-value">{country.largest_city}</div>
                                </div>
                            )}
                            <div className="stat-card">
                                <div className="stat-label">Population</div>
                                <div className="stat-value">{country.population.toLocaleString()}</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-label">Land Area</div>
                                <div className="stat-value">{country.area.toLocaleString()} km²</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-label">Country Code</div>
                                <div className="stat-value">{country.alpha2}</div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="panel-locked">
                        <div className="lock-icon">🔒</div>
                        <p>
                            <strong>{country.name}</strong> hasn't been collected yet.
                            Visit the Shop to unlock it!
                        </p>
                        <button
                            className="shop-link-btn"
                            onClick={() => {
                                close();
                                setView('shop');
                            }}
                        >
                            🛒 Visit Shop
                        </button>
                    </div>
                )}
            </div>
        </>
    );
}
