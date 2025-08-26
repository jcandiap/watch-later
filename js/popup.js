// Get current tab info
chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
  const tab = tabs[0];
  document.getElementById('currentTitle').textContent = tab.title;
  document.getElementById('currentUrl').textContent = tab.url;
  
  // Check if already saved
  chrome.storage.local.get(['watchLaterTabs'], function(result) {
    const savedTabs = result.watchLaterTabs || [];
    const alreadySaved = savedTabs.some(saved => saved.url === tab.url);
    
    const saveBtn = document.getElementById('saveBtn');
    if (alreadySaved) {
      saveBtn.textContent = 'Already Saved';
      saveBtn.disabled = true;
    }
  });
});

// Categorize URL
function categorizeUrl(url, title) {
  const urlLower = url.toLowerCase();
  const titleLower = title.toLowerCase();
  
  // Social Networks
  if (urlLower.includes('facebook.com') || urlLower.includes('twitter.com') || 
      urlLower.includes('instagram.com') || urlLower.includes('linkedin.com') ||
      urlLower.includes('tiktok.com') || urlLower.includes('snapchat.com') ||
      urlLower.includes('reddit.com') || urlLower.includes('discord.com') ||
      urlLower.includes('x.com')) {
    return 'Social Networks';
  }
  
  // Videos
  if (urlLower.includes('youtube.com') || urlLower.includes('vimeo.com') ||
      urlLower.includes('netflix.com') || urlLower.includes('twitch.tv') ||
      urlLower.includes('dailymotion.com') || urlLower.includes('tiktok.com') ||
      titleLower.includes('video') || titleLower.includes('watch')) {
    return 'Videos';
  }
  
  // News & Articles
  if (urlLower.includes('medium.com') || urlLower.includes('blog') ||
      urlLower.includes('news') || urlLower.includes('article') ||
      urlLower.includes('cnn.com') || urlLower.includes('bbc.com') ||
      urlLower.includes('nytimes.com') || urlLower.includes('guardian.com') ||
      titleLower.includes('article') || titleLower.includes('news')) {
    return 'Articles & News';
  }
  
  // Shopping
  if (urlLower.includes('amazon.com') || urlLower.includes('ebay.com') ||
      urlLower.includes('shop') || urlLower.includes('store') ||
      urlLower.includes('buy') || urlLower.includes('cart')) {
    return 'Shopping';
  }
  
  // Documentation & Learning
  if (urlLower.includes('docs.') || urlLower.includes('documentation') ||
      urlLower.includes('tutorial') || urlLower.includes('learn') ||
      urlLower.includes('course') || urlLower.includes('stackoverflow.com') ||
      urlLower.includes('github.com') || urlLower.includes('developer.')) {
    return 'Learning & Docs';
  }
  
  return 'Other';
}

// Save current tab
document.addEventListener('DOMContentLoaded', function() {
  document.getElementById('saveBtn').addEventListener('click', function() {
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      const tab = tabs[0];
      const category = categorizeUrl(tab.url, tab.title);
      
      const newTab = {
        id: Date.now(),
        title: tab.title,
        url: tab.url,
        category: category,
        savedAt: new Date().toISOString()
      };
      
      chrome.storage.local.get(['watchLaterTabs'], function(result) {
        const savedTabs = result.watchLaterTabs || [];
        savedTabs.unshift(newTab);
        
        chrome.storage.local.set({watchLaterTabs: savedTabs}, function() {
          document.getElementById('saveBtn').textContent = 'Saved!';
          document.getElementById('saveBtn').disabled = true;
        });
      });
    });
  });
  
  // View saved tabs button
  document.getElementById('viewSavedBtn').addEventListener('click', function() {
    chrome.tabs.create({url: chrome.runtime.getURL('panel.html')});
  });
});