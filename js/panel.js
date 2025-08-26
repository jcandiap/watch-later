let allTabs = [];
let currentFilter = 'all';
let searchTerm = '';

document.addEventListener('DOMContentLoaded', function() {
  loadSavedTabs();
  setupEventListeners();
});

function setupEventListeners() {
  // Search functionality
  document.getElementById('searchBox').addEventListener('input', function(e) {
    searchTerm = e.target.value.toLowerCase();
    filterTabs();
  });

  // Clear all button
  document.getElementById('clearAllBtn').addEventListener('click', function() {
    if (confirm('Are you sure you want to clear all saved tabs? This action cannot be undone.')) {
      chrome.storage.local.set({watchLaterTabs: []}, function() {
        allTabs = [];
        renderTabs();
        updateStats();
      });
    }
  });
}

function loadSavedTabs() {
  chrome.storage.local.get(['watchLaterTabs'], function(result) {
    allTabs = result.watchLaterTabs || [];
    createFilterButtons();
    renderTabs();
    updateStats();
  });
}

function createFilterButtons() {
  const categories = [...new Set(allTabs.map(tab => tab.category))];
  const filterButtons = document.getElementById('filterButtons');
  
  // Clear existing buttons except "All"
  filterButtons.innerHTML = '<button class="filter-btn active" data-category="all">All</button>';
  
  categories.forEach(category => {
    const count = allTabs.filter(tab => tab.category === category).length;
    const button = document.createElement('button');
    button.className = 'filter-btn';
    button.dataset.category = category;
    button.textContent = `${category} (${count})`;
    button.addEventListener('click', function() {
      // Remove active class from all buttons
      document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
      // Add active class to clicked button
      this.classList.add('active');
      currentFilter = category;
      filterTabs();
    });
    filterButtons.appendChild(button);
  });

  // Add event listener to "All" button
  document.querySelector('[data-category="all"]').addEventListener('click', function() {
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    this.classList.add('active');
    currentFilter = 'all';
    filterTabs();
  });
}

function renderTabs() {
  const container = document.getElementById('categoriesContainer');
  
  if (allTabs.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>No saved tabs yet</h2>
        <p>Use the Chrome extension to save tabs you want to watch later.</p>
      </div>`;
    return;
  }

  // Group tabs by category
  const categories = {};
  allTabs.forEach(tab => {
    if (!categories[tab.category]) {
      categories[tab.category] = [];
    }
    categories[tab.category].push(tab);
  });

  let html = '';
  Object.keys(categories).sort().forEach(category => {
    const tabs = categories[category];
    html += `
      <div class="category" data-category="${category}">
        <div class="category-header">
          <div class="category-title">
            ${category}
            <span class="category-count">${tabs.length}</span>
          </div>
        </div>
        <div class="category-tabs">
          <div class="tab-grid">`;
    
    tabs.forEach(tab => {
      const savedDate = new Date(tab.savedAt).toLocaleDateString();
      html += `
        <div class="saved-tab" data-url="${tab.url}" data-id="${tab.id}" data-title="${tab.title.toLowerCase()}" data-category="${category}">
          <div class="saved-tab-title">${tab.title}</div>
          <div class="saved-tab-url">${tab.url}</div>
          <div class="saved-tab-date">Saved on ${savedDate}</div>
          <button class="delete-btn" data-id="${tab.id}" title="Delete">×</button>
        </div>`;
    });
    
    html += `
          </div>
        </div>
      </div>`;
  });

  container.innerHTML = html;

  // Add event listeners to tabs and delete buttons
  container.querySelectorAll('.saved-tab').forEach(tabEl => {
    tabEl.addEventListener('click', function(e) {
      if (e.target.classList.contains('delete-btn')) return;
      const url = this.dataset.url;
      chrome.tabs.create({url: url});
    });
  });

  container.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const id = parseInt(this.dataset.id);
      deleteTab(id);
    });
  });

  // Apply current filters
  filterTabs();
}

function filterTabs() {
  const categories = document.querySelectorAll('.category');
  const tabs = document.querySelectorAll('.saved-tab');
  let visibleTabs = 0;

  // Filter tabs
  tabs.forEach(tab => {
    const matchesCategory = currentFilter === 'all' || tab.dataset.category === currentFilter;
    const matchesSearch = searchTerm === '' || 
                         tab.dataset.title.includes(searchTerm) || 
                         tab.querySelector('.saved-tab-url').textContent.toLowerCase().includes(searchTerm);
    
    if (matchesCategory && matchesSearch) {
      tab.classList.remove('hidden');
      visibleTabs++;
    } else {
      tab.classList.add('hidden');
    }
  });

  // Hide/show categories based on visible tabs
  categories.forEach(category => {
    const visibleTabsInCategory = category.querySelectorAll('.saved-tab:not(.hidden)').length;
    if (visibleTabsInCategory > 0) {
      category.classList.remove('hidden');
      // Update category count
      const countEl = category.querySelector('.category-count');
      countEl.textContent = visibleTabsInCategory;
    } else {
      category.classList.add('hidden');
    }
  });

  // Show no results message
  if (visibleTabs === 0 && allTabs.length > 0) {
    if (!document.querySelector('.no-results')) {
      const noResults = document.createElement('div');
      noResults.className = 'no-results';
      noResults.innerHTML = '<h2>No matching tabs found</h2><p>Try adjusting your search or filter.</p>';
      document.getElementById('categoriesContainer').appendChild(noResults);
    }
  } else {
    const noResults = document.querySelector('.no-results');
    if (noResults) {
      noResults.remove();
    }
  }
}

function deleteTab(id) {
  if (confirm('Delete this saved tab?')) {
    const filteredTabs = allTabs.filter(tab => tab.id !== id);
    
    chrome.storage.local.set({watchLaterTabs: filteredTabs}, function() {
      allTabs = filteredTabs;
      createFilterButtons();
      renderTabs();
      updateStats();
    });
  }
}

function updateStats() {
  const totalTabs = allTabs.length;
  const totalCategories = [...new Set(allTabs.map(tab => tab.category))].length;
  
  document.getElementById('totalTabs').textContent = `${totalTabs} saved tab${totalTabs !== 1 ? 's' : ''}`;
  document.getElementById('totalCategories').textContent = `${totalCategories} categor${totalCategories !== 1 ? 'ies' : 'y'}`;
}