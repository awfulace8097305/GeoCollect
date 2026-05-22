import { useState } from 'react';
import '../styles/playground.css';

function Playground() {
  const [activeDesign, setActiveDesign] = useState(0);

  const designs = [
    { id: 0, name: 'Cyber Strike', theme: 'cyberstrike', desc: 'Electric blue with neon accents' },
    { id: 1, name: 'Matrix Code', theme: 'matrix', desc: 'Green terminal with digital rain' },
    { id: 2, name: 'Midnight Gaming', theme: 'midnight', desc: 'Deep blue with glowing edges' },
    { id: 3, name: 'Toxic Glow', theme: 'toxic', desc: 'Lime green with dark shadows' },
    { id: 4, name: 'Arctic Tech', theme: 'arctic', desc: 'Ice blue with sharp angles' },
    { id: 5, name: 'Forest Hacker', theme: 'forest', desc: 'Dark green with tech vibes' },
  ];

  return (
    <div className="playground-container">
      <nav className="playground-nav">
        <div className="playground-brand">
          <span>🎨</span>
          <span>UI Design Playground</span>
        </div>
        <a href="/" className="back-link">← Back to GeoCollect</a>
      </nav>

      <div className="playground-sidebar">
        <h3>6 Design Themes</h3>
        {designs.map((design) => (
          <button
            key={design.id}
            className={`design-tab ${activeDesign === design.id ? 'active' : ''}`}
            onClick={() => setActiveDesign(design.id)}
          >
            <span className="design-number">{design.id + 1}</span>
            <div>
              <div className="design-tab-name">{design.name}</div>
              <div className="design-tab-desc">{design.desc}</div>
            </div>
          </button>
        ))}
      </div>

      <div className={`playground-content theme-${designs[activeDesign].theme}`}>
        <div className="design-header">
          <div>
            <h2>{designs[activeDesign].name}</h2>
            <p className="design-subtitle">{designs[activeDesign].desc}</p>
          </div>
          <span className="design-badge">Design {activeDesign + 1}/6</span>
        </div>
        <div className="design-showcase">
          {activeDesign === 0 && <CyberStrikeDesign />}
          {activeDesign === 1 && <MatrixDesign />}
          {activeDesign === 2 && <MidnightDesign />}
          {activeDesign === 3 && <ToxicDesign />}
          {activeDesign === 4 && <ArcticDesign />}
          {activeDesign === 5 && <ForestDesign />}
        </div>
      </div>
    </div>
  );
}

// Design 1: Cyber Strike
function CyberStrikeDesign() {
  return (
    <div className="app-mockup cyberstrike-theme">
      <div className="mockup-nav">
        <div className="nav-brand">GEOCOLLECT</div>
        <div className="nav-items">
          <button className="nav-item active">MAP</button>
          <button className="nav-item">QUIZ</button>
          <button className="nav-item">SHOP</button>
        </div>
        <div className="nav-coins">1250</div>
      </div>
      <div className="mockup-content">
        <div className="map-placeholder">
          <div className="map-stat">45 / 194</div>
          <div className="map-region">EUROPE</div>
        </div>
        <div className="side-panel">
          <div className="panel-header">SHOP</div>
          <div className="shop-item">
            <span>FRANCE</span>
            <button className="buy-btn-cyberstrike">BUY</button>
          </div>
          <div className="shop-item">
            <span>GERMANY</span>
            <button className="buy-btn-cyberstrike">BUY</button>
          </div>
          <div className="shop-item">
            <span>ITALY</span>
            <button className="buy-btn-cyberstrike owned">OWNED</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Design 2: Matrix Code
function MatrixDesign() {
  return (
    <div className="app-mockup matrix-theme">
      <div className="mockup-nav">
        <div className="nav-brand">GEOCOLLECT</div>
        <div className="nav-items">
          <button className="nav-item active">MAP</button>
          <button className="nav-item">QUIZ</button>
          <button className="nav-item">SHOP</button>
        </div>
        <div className="nav-coins">1250</div>
      </div>
      <div className="mockup-content">
        <div className="map-placeholder">
          <div className="map-stat">45 / 194</div>
          <div className="map-region">EUROPE</div>
        </div>
        <div className="side-panel">
          <div className="panel-header">SHOP</div>
          <div className="shop-item">
            <span>FRANCE</span>
            <button className="buy-btn-matrix">BUY</button>
          </div>
          <div className="shop-item">
            <span>GERMANY</span>
            <button className="buy-btn-matrix">BUY</button>
          </div>
          <div className="shop-item">
            <span>ITALY</span>
            <button className="buy-btn-matrix owned">OWNED</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Design 3: Midnight Gaming
function MidnightDesign() {
  return (
    <div className="app-mockup midnight-theme">
      <div className="mockup-nav">
        <div className="nav-brand">GEOCOLLECT</div>
        <div className="nav-items">
          <button className="nav-item active">MAP</button>
          <button className="nav-item">QUIZ</button>
          <button className="nav-item">SHOP</button>
        </div>
        <div className="nav-coins">1250</div>
      </div>
      <div className="mockup-content">
        <div className="map-placeholder">
          <div className="map-stat">45 / 194</div>
          <div className="map-region">EUROPE</div>
        </div>
        <div className="side-panel">
          <div className="panel-header">SHOP</div>
          <div className="shop-item">
            <span>FRANCE</span>
            <button className="buy-btn-midnight">BUY</button>
          </div>
          <div className="shop-item">
            <span>GERMANY</span>
            <button className="buy-btn-midnight">BUY</button>
          </div>
          <div className="shop-item">
            <span>ITALY</span>
            <button className="buy-btn-midnight owned">OWNED</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Design 4: Toxic Glow
function ToxicDesign() {
  return (
    <div className="app-mockup toxic-theme">
      <div className="mockup-nav">
        <div className="nav-brand">GEOCOLLECT</div>
        <div className="nav-items">
          <button className="nav-item active">MAP</button>
          <button className="nav-item">QUIZ</button>
          <button className="nav-item">SHOP</button>
        </div>
        <div className="nav-coins">1250</div>
      </div>
      <div className="mockup-content">
        <div className="map-placeholder">
          <div className="map-stat">45 / 194</div>
          <div className="map-region">EUROPE</div>
        </div>
        <div className="side-panel">
          <div className="panel-header">SHOP</div>
          <div className="shop-item">
            <span>FRANCE</span>
            <button className="buy-btn-toxic">BUY</button>
          </div>
          <div className="shop-item">
            <span>GERMANY</span>
            <button className="buy-btn-toxic">BUY</button>
          </div>
          <div className="shop-item">
            <span>ITALY</span>
            <button className="buy-btn-toxic owned">OWNED</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Design 5: Arctic Tech
function ArcticDesign() {
  return (
    <div className="app-mockup arctic-theme">
      <div className="mockup-nav">
        <div className="nav-brand">GEOCOLLECT</div>
        <div className="nav-items">
          <button className="nav-item active">MAP</button>
          <button className="nav-item">QUIZ</button>
          <button className="nav-item">SHOP</button>
        </div>
        <div className="nav-coins">1250</div>
      </div>
      <div className="mockup-content">
        <div className="map-placeholder">
          <div className="map-stat">45 / 194</div>
          <div className="map-region">EUROPE</div>
        </div>
        <div className="side-panel">
          <div className="panel-header">SHOP</div>
          <div className="shop-item">
            <span>FRANCE</span>
            <button className="buy-btn-arctic">BUY</button>
          </div>
          <div className="shop-item">
            <span>GERMANY</span>
            <button className="buy-btn-arctic">BUY</button>
          </div>
          <div className="shop-item">
            <span>ITALY</span>
            <button className="buy-btn-arctic owned">OWNED</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Design 6: Forest Hacker
function ForestDesign() {
  return (
    <div className="app-mockup forest-theme">
      <div className="mockup-nav">
        <div className="nav-brand">GEOCOLLECT</div>
        <div className="nav-items">
          <button className="nav-item active">MAP</button>
          <button className="nav-item">QUIZ</button>
          <button className="nav-item">SHOP</button>
        </div>
        <div className="nav-coins">1250</div>
      </div>
      <div className="mockup-content">
        <div className="map-placeholder">
          <div className="map-stat">45 / 194</div>
          <div className="map-region">EUROPE</div>
        </div>
        <div className="side-panel">
          <div className="panel-header">SHOP</div>
          <div className="shop-item">
            <span>FRANCE</span>
            <button className="buy-btn-forest">BUY</button>
          </div>
          <div className="shop-item">
            <span>GERMANY</span>
            <button className="buy-btn-forest">BUY</button>
          </div>
          <div className="shop-item">
            <span>ITALY</span>
            <button className="buy-btn-forest owned">OWNED</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Playground;
