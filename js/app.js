let listings = [];
let currentPage = 'home';

const categoryIcons = {
  electronics: '🔌',
  restaurants: '🍽️',
  automotive: '🚗',
  healthcare: '🏥',
  'real-estate': '🏠',
  construction: '🔨',
  education: '📚',
  beauty: '💇',
  'home-services': '🧹',
  'business-services': '💼'
};

function getCategoryKey(name) {
  const map = {
    'Electronics & Security': 'electronics',
    'إلكترونيات وأمن': 'electronics',
    'Restaurants & Cafes': 'restaurants',
    'مطاعم ومقاهي': 'restaurants',
    'Automotive': 'automotive',
    'سيارات': 'automotive',
    'Healthcare': 'healthcare',
    'رعاية صحية': 'healthcare',
    'Real Estate': 'real-estate',
    'عقارات': 'real-estate',
    'Construction': 'construction',
    'بناء ومقاولات': 'construction',
    'Education': 'education',
    'تعليم': 'education',
    'Beauty & Wellness': 'beauty',
    'جمال وعافية': 'beauty',
    'Home Services': 'home-services',
    'خدمات منزلية': 'home-services',
    'Business Services': 'business-services',
    'خدمات تجارية': 'business-services'
  };
  return map[name] || 'business-services';
}

async function loadListings() {
  try {
    const res = await fetch('data/listings.json');
    if (!res.ok) throw new Error('Failed to load');
    listings = await res.json();
    renderCurrentPage();
  } catch (e) {
    document.getElementById('app').innerHTML = `<div class="container" style="padding-top:120px;text-align:center"><p>${getText('common.error')}</p></div>`;
  }
}

function navigate(path) {
  closeMenu();
  const hash = path.startsWith('/') ? path : '/' + path;
  window.location.hash = hash;
}

function getRoute() {
  const hash = window.location.hash.replace('#', '') || '/';
  const parts = hash.split('/').filter(Boolean);
  return { route: parts[0] || 'home', id: parts[1] || null };
}

function renderCurrentPage() {
  const { route, id } = getRoute();
  currentPage = route;
  updateActiveNav();
  const app = document.getElementById('app');

  switch (route) {
    case 'home': renderHome(app); break;
    case 'browse': renderBrowse(app); break;
    case 'listing': renderDetail(app, id); break;
    case 'add': renderAdd(app); break;
    case 'about': renderAbout(app); break;
    default: renderHome(app);
  }

  setTimeout(initScrollAnimations, 100);
  document.getElementById('app').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function updateActiveNav() {
  document.querySelectorAll('.nav-links a').forEach(a => {
    a.classList.remove('active');
    const href = a.getAttribute('href');
    if (href === `#/${currentPage}` || (currentPage === 'home' && href === '#/')) {
      a.classList.add('active');
    }
  });
}

// --- HOME ---
function renderHome(app) {
  const featured = [...listings].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0)).slice(0, 6);
  const categories = getCategories();

  app.innerHTML = `
    <section class="hero">
      <div class="container hero-content fade-in-up">
        <div class="hero-badge">✦ ${listings.length} ${getText('about.stats.businesses')}</div>
        <h1 class="hero-title">${getText('hero.title').replace('Qatar', '<em>Qatar</em>')}</h1>
        <p class="hero-subtitle">${getText('hero.subtitle')}</p>
        <div class="hero-search">
          <input type="text" id="hero-search-input" placeholder="${getText('hero.searchPlaceholder')}" onkeydown="if(event.key==='Enter')navigate('/browse')">
          <button onclick="navigate('/browse')">${getText('hero.cta')} →</button>
        </div>
        <div class="hero-actions">
          <a href="#/browse" class="btn btn-primary" onclick="navigate('/browse')">${getText('hero.cta')} →</a>
          <a href="#/add" class="btn btn-secondary" onclick="navigate('/add')">+ ${getText('hero.ctaSecondary')}</a>
        </div>
      </div>
    </section>

    <section class="categories-section">
      <div class="container">
        <div class="section-header fade-in-up">
          <span class="section-tag">${getText('categories.title')}</span>
          <h2 class="section-title">${getText('categories.title')}</h2>
          <p class="section-subtitle">${getText('categories.subtitle')}</p>
        </div>
        <div class="categories-grid stagger" id="categories-grid">
          ${categories.map(c => `
            <a href="#/browse?cat=${c.key}" class="category-card" onclick="navigate('/browse')">
              <div class="category-icon" style="background:${c.color}15;color:${c.color}">${categoryIcons[c.key] || '📋'}</div>
              <div class="category-name">${c.name}</div>
              <div class="category-count">${c.count} ${getText('about.stats.businesses')}</div>
            </a>
          `).join('')}
        </div>
      </div>
    </section>

    <section class="featured-section">
      <div class="container">
        <div class="section-header fade-in-up">
          <span class="section-tag">⭐ ${getText('listings.featured')}</span>
          <h2 class="section-title">${getText('listings.featured')} ${getText('about.stats.businesses')}</h2>
          <p class="section-subtitle">${getText('listings.subtitle') || 'Trusted businesses handpicked for you'}</p>
        </div>
        <div class="listings-grid stagger" id="featured-grid">
          ${featured.map(item => renderListingCard(item)).join('')}
        </div>
        <div class="text-center mt-48">
          <a href="#/browse" class="btn btn-primary" onclick="navigate('/browse')">${getText('hero.cta')} →</a>
        </div>
      </div>
    </section>
  `;
}

// --- BROWSE ---
function renderBrowse(app) {
  const params = new URLSearchParams(window.location.hash.split('?')[1] || '');
  const catFilter = params.get('cat') || '';
  const categories = getCategories();

  app.innerHTML = `
    <section class="browse-section">
      <div class="container">
        <div class="browse-header fade-in-up">
          <h1>${getText('listingsPage.title')}</h1>
          <p>${getText('listingsPage.subtitle')}</p>
        </div>
        <div class="browse-controls fade-in-up">
          <div class="browse-search">
            <span class="search-icon">🔍</span>
            <input type="text" id="browse-search-input" placeholder="${getText('listings.searchPlaceholder')}" oninput="filterListings()">
          </div>
          <select class="browse-filter" id="browse-category-filter" onchange="filterListings()">
            <option value="">${getText('listings.allCategories')}</option>
            ${categories.map(c => `<option value="${c.key}" ${catFilter === c.key ? 'selected' : ''}>${c.name}</option>`).join('')}
          </select>
        </div>
        <div class="listings-grid stagger" id="browse-grid"></div>
        <div class="empty-state hidden" id="browse-empty">
          <div class="empty-state-icon">🔍</div>
          <h3>${getText('listings.noResults')}</h3>
        </div>
      </div>
    </section>
  `;

  if (catFilter) document.getElementById('browse-category-filter').value = catFilter;
  filterListings();
}

function filterListings() {
  const search = (document.getElementById('browse-search-input')?.value || '').toLowerCase();
  const cat = document.getElementById('browse-category-filter')?.value || '';
  const grid = document.getElementById('browse-grid');
  const empty = document.getElementById('browse-empty');

  if (!grid) return;

  let filtered = listings;

  if (cat) {
    const catNameEn = getText(`categories.${cat}`).toLowerCase();
    filtered = filtered.filter(l => l.category.toLowerCase() === catNameEn || getCategoryKey(l.category) === cat);
  }

  if (search) {
    filtered = filtered.filter(l =>
      l.name.toLowerCase().includes(search) ||
      l.nameAr.toLowerCase().includes(search) ||
      l.description.toLowerCase().includes(search) ||
      l.descriptionAr.toLowerCase().includes(search) ||
      l.category.toLowerCase().includes(search)
    );
  }

  if (filtered.length === 0) {
    grid.innerHTML = '';
    empty?.classList.remove('hidden');
    return;
  }

  empty?.classList.add('hidden');
  grid.innerHTML = filtered.map(item => renderListingCard(item)).join('');
  setTimeout(() => {
    grid.classList.add('visible');
  }, 50);
}

// --- DETAIL ---
function renderDetail(app, id) {
  const item = listings.find(l => l.id === id);
  if (!item) {
    navigate('/browse');
    return;
  }

  const initials = item.name.split(' ').slice(0, 2).map(w => w[0]).join('');

  app.innerHTML = `
    <section class="detail-section">
      <div class="container">
        <a href="#/browse" class="detail-back" onclick="navigate('/browse')">← ${getText('listing.backToListings')}</a>
        <div class="detail-card fade-in-up">
          <div class="detail-header">
            <div class="detail-header-top">
              <div>
                <div class="detail-category">${currentLang === 'ar' ? item.categoryAr : item.category}</div>
                <h1 class="detail-name">${currentLang === 'ar' ? item.nameAr : item.name}</h1>
              </div>
              <div class="detail-badges">
                ${item.featured ? `<span class="badge badge-featured">${getText('listings.featured')}</span>` : ''}
                ${item.verified ? `<span class="badge badge-verified">${getText('listings.verified')}</span>` : ''}
              </div>
            </div>
          </div>
          <div class="detail-body">
            <div class="detail-description">
              <p>${currentLang === 'ar' ? item.descriptionAr : item.description}</p>
            </div>
            <div class="detail-sidebar">
              ${item.whatsapp ? `
                <a href="https://wa.me/${item.whatsapp.replace(/[^0-9]/g, '')}" target="_blank" rel="noopener" class="detail-action-btn whatsapp">
                  <span class="icon">💬</span> ${getText('listing.whatsapp')}
                </a>
              ` : ''}
              ${item.phone ? `
                <a href="tel:${item.phone}" class="detail-action-btn call">
                  <span class="icon">📞</span> ${getText('listing.call')}
                </a>
              ` : ''}
              ${item.email ? `
                <a href="mailto:${item.email}" class="detail-action-btn email">
                  <span class="icon">✉️</span> ${getText('listing.email')}
                </a>
              ` : ''}
              ${item.website ? `
                <a href="${item.website}" target="_blank" rel="noopener" class="detail-action-btn website">
                  <span class="icon">🌐</span> ${getText('listing.website')}
                </a>
              ` : ''}
            </div>
          </div>
          ${item.address ? `
            <div class="detail-info">
              <div class="detail-info-item">
                <span class="detail-info-label">📍 ${getText('listing.location')}</span>
                <span class="detail-info-value">${currentLang === 'ar' ? item.addressAr : item.address}</span>
              </div>
              ${item.phone ? `
                <div class="detail-info-item">
                  <span class="detail-info-label">📞 ${getText('listing.contact')}</span>
                  <span class="detail-info-value">${item.phone}</span>
                </div>
              ` : ''}
            </div>
          ` : ''}
        </div>
      </div>
    </section>
  `;
}

// --- ADD LISTING ---
function renderAdd(app) {
  const categories = getCategories();

  app.innerHTML = `
    <section class="add-section">
      <div class="container">
        <div class="section-header fade-in-up">
          <span class="section-tag">+ ${getText('add.title')}</span>
          <h2 class="section-title">${getText('add.title')}</h2>
          <p class="section-subtitle">${getText('add.subtitle')}</p>
        </div>
        <div class="add-form fade-in-up" id="add-form">
          <div class="form-group">
            <label for="add-name">${getText('add.formName')} *</label>
            <input type="text" id="add-name" required>
          </div>
          <div class="form-group">
            <label for="add-category">${getText('add.formCategory')} *</label>
            <select id="add-category" required>
              <option value="">${getText('add.selectCategory')}</option>
              ${categories.map(c => `<option value="${c.key}">${c.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label for="add-phone">${getText('add.formPhone')} *</label>
            <input type="tel" id="add-phone" placeholder="+974 XXXX XXXX" required>
          </div>
          <div class="form-group">
            <label for="add-whatsapp">${getText('add.formWhatsapp')}</label>
            <input type="tel" id="add-whatsapp" placeholder="+974 XXXX XXXX">
          </div>
          <div class="form-group">
            <label for="add-email">${getText('add.formEmail')}</label>
            <input type="email" id="add-email">
          </div>
          <div class="form-group">
            <label for="add-website">${getText('add.formWebsite')}</label>
            <input type="url" id="add-website" placeholder="https://">
          </div>
          <div class="form-group">
            <label for="add-address">${getText('add.formAddress')}</label>
            <input type="text" id="add-address">
          </div>
          <div class="form-group">
            <label for="add-description">${getText('add.formDescription')} *</label>
            <textarea id="add-description" required></textarea>
          </div>
          <button class="btn btn-primary" style="width:100%;justify-content:center;padding:14px" onclick="submitListing()">
            ${getText('add.submit')}
          </button>
          <div class="form-success hidden" id="form-success">
            <div class="form-success-icon">✅</div>
            <h2>${getText('add.title')}</h2>
            <p>${getText('add.success')}</p>
            <button class="btn btn-primary mt-24" onclick="navigate('/')">${getText('nav.home')} →</button>
          </div>
        </div>
      </div>
    </section>
  `;
}

function submitListing() {
  const name = document.getElementById('add-name')?.value.trim();
  const category = document.getElementById('add-category')?.value;
  const phone = document.getElementById('add-phone')?.value.trim();
  const description = document.getElementById('add-description')?.value.trim();

  if (!name || !category || !phone || !description) {
    alert(currentLang === 'ar' ? 'يرجى ملء جميع الحقول المطلوبة' : 'Please fill in all required fields');
    return;
  }

  const form = document.getElementById('add-form');
  const success = document.getElementById('form-success');

  const data = {
    name,
    nameAr: name,
    category,
    categoryAr: document.getElementById('add-category')?.selectedOptions[0]?.text || category,
    phone,
    whatsapp: document.getElementById('add-whatsapp')?.value.trim() || '',
    email: document.getElementById('add-email')?.value.trim() || '',
    website: document.getElementById('add-website')?.value.trim() || '',
    address: document.getElementById('add-address')?.value.trim() || '',
    addressAr: document.getElementById('add-address')?.value.trim() || '',
    description,
    descriptionAr: description,
    featured: false,
    verified: false
  };

  if (form) form.querySelector('.btn-primary')?.classList.add('hidden');
  if (success) success.classList.remove('hidden');

  const sbUrl = SUPABASE_CONFIG?.url;
  const sbKey = SUPABASE_CONFIG?.anonKey;

  if (sbUrl && sbKey && sbUrl !== 'https://your-project-id.supabase.co') {
    fetch(`${sbUrl}/rest/v1/${SUPABASE_CONFIG.table}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': sbKey,
        'Authorization': `Bearer ${sbKey}`
      },
      body: JSON.stringify(data)
    }).catch(() => {});
  }
}

// --- ABOUT ---
function renderAbout(app) {
  const categories = getCategories();

  app.innerHTML = `
    <section class="about-section">
      <div class="container">
        <div class="about-header fade-in-up">
          <span class="section-tag">${getText('about.title')}</span>
          <h1 class="section-title">${getText('about.title')}</h1>
          <p class="section-subtitle">${getText('about.subtitle')}</p>
        </div>
        <div class="about-grid fade-in-up">
          <div class="about-text">
            <h2>${getText('about.mission')}</h2>
            <p>${getText('about.missionText')}</p>
          </div>
          <div class="about-text">
            <h2>${getText('about.story')}</h2>
            <p>${getText('about.storyText')}</p>
          </div>
        </div>
        <div class="stats-grid fade-in-up">
          <div class="stat-card">
            <div class="stat-number">${listings.length}</div>
            <div class="stat-label" data-i18n="about.stats.businesses">${getText('about.stats.businesses')}</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">${categories.length}</div>
            <div class="stat-label" data-i18n="about.stats.categories">${getText('about.stats.categories')}</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">10</div>
            <div class="stat-label" data-i18n="about.stats.cities">${getText('about.stats.cities')}</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">99.9%</div>
            <div class="stat-label" data-i18n="about.stats.uptime">${getText('about.stats.uptime')}</div>
          </div>
        </div>
      </div>
    </section>
  `;
}

// --- HELPERS ---
function renderListingCard(item) {
  const initials = item.name.split(' ').slice(0, 2).map(w => w[0]).join('');
  return `
    <div class="listing-card" onclick="navigate('/listing/${item.id}')">
      <div class="listing-card-image">
        <span class="initials">${initials}</span>
        <div class="listing-card-badges">
          ${item.featured ? `<span class="badge badge-featured">${getText('listings.featured')}</span>` : ''}
          ${item.verified ? `<span class="badge badge-verified">${getText('listings.verified')}</span>` : ''}
        </div>
      </div>
      <div class="listing-card-body">
        <div class="listing-card-category">${currentLang === 'ar' ? item.categoryAr : item.category}</div>
        <h3 class="listing-card-name">${currentLang === 'ar' ? item.nameAr : item.name}</h3>
        <p class="listing-card-desc">${currentLang === 'ar' ? item.descriptionAr : item.description}</p>
      </div>
      <div class="listing-card-footer">
        ${item.whatsapp ? `<a href="https://wa.me/${item.whatsapp.replace(/[^0-9]/g, '')}" target="_blank" rel="noopener" class="btn btn-gold" onclick="event.stopPropagation()">💬 ${getText('listing.whatsapp')}</a>` : ''}
        ${item.phone ? `<a href="tel:${item.phone}" class="btn btn-primary" onclick="event.stopPropagation()">📞 ${getText('listing.call')}</a>` : ''}
      </div>
    </div>
  `;
}

function getCategories() {
  const counts = {};
  listings.forEach(l => {
    const key = getCategoryKey(l.category);
    counts[key] = (counts[key] || 0) + 1;
  });
  const catKeys = [...new Set(listings.map(l => getCategoryKey(l.category)))];
  return catKeys.map(key => ({
    key,
    name: getText(`categories.${key}`),
    count: counts[key] || 0,
    color: ['#0d9488', '#d97706', '#2563eb', '#dc2626', '#7c3aed', '#059669', '#0891b2', '#db2777', '#ea580c', '#4f46e5'][catKeys.indexOf(key) % 10]
  }));
}

function toggleLang() {
  const newLang = currentLang === 'en' ? 'ar' : 'en';
  setLang(newLang);
}

function toggleMenu() {
  const links = document.getElementById('nav-links');
  const toggle = document.getElementById('menu-toggle');
  if (links && toggle) {
    links.classList.toggle('open');
    toggle.classList.toggle('open');
  }
}

function closeMenu() {
  const links = document.getElementById('nav-links');
  const toggle = document.getElementById('menu-toggle');
  if (links && toggle) {
    links.classList.remove('open');
    toggle.classList.remove('open');
  }
}

function initScrollAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.fade-in-up, .stagger').forEach(el => observer.observe(el));
}

// Navbar scroll effect
window.addEventListener('scroll', () => {
  const nav = document.getElementById('navbar');
  if (nav) nav.classList.toggle('scrolled', window.scrollY > 20);
});

// Hash routing
window.addEventListener('hashchange', renderCurrentPage);

// Init
document.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem('qb-lang');
  if (saved && (saved === 'en' || saved === 'ar')) {
    setLang(saved);
  }
  loadListings();
});
