import { useState, useMemo } from 'react';
import { Search, SlidersHorizontal, ArrowUpDown, ArrowUpAZ, ArrowDownAZ, X } from 'lucide-react';
import useGameStore, { countriesData, EXCHANGE_EXCLUSIVE_IDS, SPECIAL_COUNTRY_IDS } from '../store/gameStore';
import { getRegionalCountries, getRegionalCountry, isCountryAvailableInMap } from '../utils/mapRegions';

const ALL_REGIONS = countriesData.regions;

const SORT_OPTIONS = [
  { key: 'alpha', label: 'Alphabetical' },
  { key: 'quantity', label: 'Quantity' },
  { key: 'area', label: 'Size (Area)' },
  { key: 'population', label: 'Population' },
];

export default function InventoryView() {
  const { inventory, exchangeTokens, sellCountry, redeemTokens } = useGameStore();
  const mapRegion = useGameStore(s => s.mapRegionOverride || s.mapRegion);
  const [confirmSell, setConfirmSell] = useState(null);
  const [redeemOpen, setRedeemOpen] = useState(false);

  // Search, filter, sort state
  const [search, setSearch] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedRegions, setSelectedRegions] = useState([]);
  const [dupsOnly, setDupsOnly] = useState(false);
  const [singlesOnly, setSinglesOnly] = useState(false);
  const [sortKey, setSortKey] = useState('alpha');
  const [sortAsc, setSortAsc] = useState(true);

  const ownedCountries = useMemo(() =>
    Object.entries(inventory)
      .filter(([_, qty]) => qty > 0)
      .map(([id, qty]) => {
        const country = countriesData.countries.find(c => c.id === id);
        if (!country || !isCountryAvailableInMap(country.id, mapRegion)) return null;
        return { ...getRegionalCountry(country, mapRegion), quantity: qty };
      })
      .filter(Boolean),
    [inventory, mapRegion]
  );

  const filtered = useMemo(() => {
    let list = ownedCountries;

    // Search
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(c =>
        c.name.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q) ||
        c.capital.toLowerCase().includes(q)
      );
    }

    // Region filter
    if (selectedRegions.length > 0) {
      list = list.filter(c => selectedRegions.includes(c.region));
    }

    // Quantity filters
    if (dupsOnly) list = list.filter(c => c.quantity > 1);
    if (singlesOnly) list = list.filter(c => c.quantity === 1);

    // Sort — for alpha, "asc" = A→Z; for numeric, "asc" = big→small
    list = [...list].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'alpha': cmp = a.name.localeCompare(b.name); break;
        case 'quantity': cmp = b.quantity - a.quantity; break;
        case 'area': cmp = (b.area || 0) - (a.area || 0); break;
        case 'population': cmp = (b.population || 0) - (a.population || 0); break;
      }
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [ownedCountries, search, selectedRegions, dupsOnly, singlesOnly, sortKey, sortAsc]);

  const totalCards = ownedCountries.reduce((sum, c) => sum + c.quantity, 0);
  const activeFilterCount = selectedRegions.length + (dupsOnly ? 1 : 0) + (singlesOnly ? 1 : 0);

  const toggleRegion = (region) => {
    setSelectedRegions(prev =>
      prev.includes(region) ? prev.filter(r => r !== region) : [...prev, region]
    );
  };

  const clearFilters = () => {
    setSelectedRegions([]);
    setDupsOnly(false);
    setSinglesOnly(false);
  };

  const handleSell = (countryId) => {
    const qty = inventory[countryId] || 0;
    if (qty <= 1) {
      setConfirmSell(countryId);
    } else {
      sellCountry(countryId);
    }
  };

  const confirmSellLast = () => {
    if (confirmSell) {
      sellCountry(confirmSell);
      setConfirmSell(null);
    }
  };

  const handleRedeem = (countryId) => {
    redeemTokens(countryId);
    setRedeemOpen(false);
  };

  const redeemableCountries = getRegionalCountries(countriesData.countries, mapRegion).filter(
    c => !inventory[c.id] && !EXCHANGE_EXCLUSIVE_IDS.includes(c.id) && !SPECIAL_COUNTRY_IDS.has(c.id)
  );

  const cycleSortKey = () => {
    const idx = SORT_OPTIONS.findIndex(o => o.key === sortKey);
    setSortKey(SORT_OPTIONS[(idx + 1) % SORT_OPTIONS.length].key);
  };

  return (
    <div className="inv-root">
      {/* Header */}
      <div className="inv-header">
        <div className="inv-header-row">
          <div>
            <p className="inv-section-label">Inventory</p>
            <h1 className="inv-title">{totalCards} Cards ({ownedCountries.length} Countries)</h1>
          </div>
          <span className="inv-token-pill">🔄 {exchangeTokens}</span>
        </div>

        {exchangeTokens >= 100 && (
          <button className="inv-redeem-btn" onClick={() => setRedeemOpen(true)}>
            Redeem 100 🔄 → Pick a Country
          </button>
        )}
      </div>

      {/* Search + Filter + Sort toolbar */}
      <div className="inv-toolbar">
        <div className="inv-search-wrap">
          <Search className="inv-search-icon" size={16} />
          <input
            className="inv-search"
            type="text"
            placeholder="Search..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button className="inv-search-clear" onClick={() => setSearch('')}>
              <X size={14} />
            </button>
          )}
        </div>

        <div className="inv-toolbar-actions">
          <button
            className={`inv-tool-icon ${filterOpen ? 'active' : ''}`}
            onClick={() => setFilterOpen(!filterOpen)}
            title="Filter"
          >
            <SlidersHorizontal size={18} />
            {activeFilterCount > 0 && <span className="inv-tool-badge">{activeFilterCount}</span>}
          </button>

          <button
            className="inv-sort-btn"
            onClick={cycleSortKey}
            title={`Sort: ${SORT_OPTIONS.find(o => o.key === sortKey).label}`}
          >
            <ArrowUpDown size={16} />
            <span className="inv-sort-label">
              {SORT_OPTIONS.find(o => o.key === sortKey).label}
            </span>
          </button>

          <button
            className="inv-tool-icon"
            onClick={() => setSortAsc(!sortAsc)}
            title={sortAsc ? 'Ascending' : 'Descending'}
          >
            {sortAsc ? <ArrowDownAZ size={18} /> : <ArrowUpAZ size={18} />}
          </button>
        </div>
      </div>

      {/* Filter panel */}
      {filterOpen && (
        <div className="inv-filter-panel">
          <div className="inv-filter-section">
            <p className="inv-section-label">Region</p>
            <div className="inv-filter-chips">
              {ALL_REGIONS.map(r => (
                <button
                  key={r}
                  className={`inv-chip ${selectedRegions.includes(r) ? 'active' : ''}`}
                  onClick={() => toggleRegion(r)}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="inv-filter-section">
            <p className="inv-section-label">Quantity</p>
            <div className="inv-filter-chips">
              <button
                className={`inv-chip ${dupsOnly ? 'active' : ''}`}
                onClick={() => { setDupsOnly(!dupsOnly); setSinglesOnly(false); }}
              >
                Duplicates only
              </button>
              <button
                className={`inv-chip ${singlesOnly ? 'active' : ''}`}
                onClick={() => { setSinglesOnly(!singlesOnly); setDupsOnly(false); }}
              >
                Singles only
              </button>
            </div>
          </div>

          {activeFilterCount > 0 && (
            <button className="inv-clear-filters" onClick={clearFilters}>
              Clear all filters
            </button>
          )}
        </div>
      )}

      {/* Country list */}
      <div className="inv-list">
        {ownedCountries.length === 0 ? (
          <p className="inv-empty">No countries yet. Open packs in the Shop!</p>
        ) : filtered.length === 0 ? (
          <p className="inv-empty">No countries match your search/filters.</p>
        ) : (
          <>
            <p className="inv-result-count">{filtered.length} result{filtered.length !== 1 ? 's' : ''}</p>
            {filtered.map(country => (
              <div key={country.id} className="inv-row">
                <span className="inv-row-flag">{country.flag}</span>
                <div className="inv-row-info">
                  <div className="inv-row-name-line">
                    <span className="inv-row-name">{country.name}</span>
                    {country.quantity > 1 && (
                      <span className="inv-qty-badge">x{country.quantity}</span>
                    )}
                  </div>
                  <span className="inv-row-region">{country.region}</span>
                </div>
                {SPECIAL_COUNTRY_IDS.has(country.id) ? (
                  <span className="inv-qty-badge">Completion Bonus</span>
                ) : (
                  <button className="inv-sell-btn" onClick={() => handleSell(country.id)}>
                    Sell (5 🔄)
                  </button>
                )}
              </div>
            ))}
          </>
        )}
      </div>

      {/* Confirm sell last copy modal */}
      {confirmSell && (
        <div className="inv-overlay" onClick={() => setConfirmSell(null)}>
          <div className="inv-modal" onClick={e => e.stopPropagation()}>
            <div className="inv-modal-icon">⚠️</div>
            <h2 className="inv-modal-title">Sell Last Copy?</h2>
            <p className="inv-modal-desc">
              This will remove {getRegionalCountry(countriesData.countries.find(c => c.id === confirmSell), mapRegion)?.name} from your map!
            </p>
            <div className="inv-modal-actions">
              <button className="inv-danger-btn" onClick={confirmSellLast}>Sell Anyway</button>
              <button className="inv-outline-btn" onClick={() => setConfirmSell(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Token redemption country picker */}
      {redeemOpen && (
        <div className="inv-overlay" onClick={() => setRedeemOpen(false)}>
          <div className="inv-picker" onClick={e => e.stopPropagation()}>
            <div className="inv-picker-header">
              <h2 className="inv-modal-title">Pick a Country</h2>
              <p className="inv-modal-desc">Spend 100 🔄 to add any country to your collection</p>
            </div>
            <div className="inv-picker-grid">
              {redeemableCountries.map(c => (
                <div key={c.id} className="inv-picker-item" onClick={() => handleRedeem(c.id)}>
                  <div className="inv-picker-flag">{c.flag}</div>
                  <div className="inv-picker-name">{c.name}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
