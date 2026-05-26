// Collections Plus - Background Service Worker

const STORAGE_KEY = 'cp_data';

// ====== Data ======
async function getData() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return result[STORAGE_KEY] || { collections: [], items: [] };
}

async function saveData(data) {
  await chrome.storage.local.set({ [STORAGE_KEY]: data });
}

// ====== Context Menu (recreate every startup, not just onInstalled) ======
async function buildContextMenu() {
  // Remove all first to avoid duplicates
  await chrome.contextMenus.removeAll();

  chrome.contextMenus.create({
    id: 'openSidePanel',
    title: '打开集锦增强器',
    contexts: ['page']
  });

  chrome.contextMenus.create({
    id: 'addToCollection',
    title: '添加到集锦增强器',
    contexts: ['page', 'link']
  });

  chrome.contextMenus.create({
    id: 'addSelection',
    title: '选中文本添加到集锦',
    contexts: ['selection']
  });

  // Dynamic submenu for quick-add to specific collection
  const data = await getData();
  if (data.collections.length > 0) {
    chrome.contextMenus.create({
      id: 'quickAddSeparator',
      type: 'separator',
      contexts: ['page']
    });
    for (const col of data.collections.slice(0, 5)) {
      chrome.contextMenus.create({
        id: `quick_${col.id}`,
        title: `→ ${col.name}`,
        parentId: undefined,
        contexts: ['page']
      });
    }
  }
}

// Build menu on startup
buildContextMenu();

// Also rebuild when storage changes (new collections created in sidepanel)
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local' && changes[STORAGE_KEY]) {
    buildContextMenu();
  }
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'openSidePanel') {
    await chrome.sidePanel.open({ windowId: tab.windowId });
    return;
  }

  const data = await getData();

  let url = info.linkUrl || info.pageUrl || tab.url;
  let title = tab.title || url;
  let note = '';

  if (info.menuItemId === 'addSelection' && info.selectionText) {
    url = info.pageUrl || tab.url;
    title = `[引用] ${tab.title}`;
    note = info.selectionText.slice(0, 300);
  }

  // Determine target collection
  let targetColId = data.collections[0]?.id || 'default';
  if (typeof info.menuItemId === 'string' && info.menuItemId.startsWith('quick_')) {
    targetColId = info.menuItemId.replace('quick_', '');
  }

  // Check duplicate
  if (data.items.some(i => i.url === url)) {
    chrome.action.setBadgeText({ text: '✓' });
    setTimeout(() => chrome.action.setBadgeText({ text: '' }), 1500);
    return;
  }

  // Ensure default collection exists
  if (!data.collections.find(c => c.id === targetColId)) {
    data.collections.push({ id: 'default', name: '默认集锦', color: '#89b4fa', createdAt: Date.now() });
  }

  const item = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    collectionId: targetColId,
    url,
    title,
    tags: [],
    note,
    addedAt: Date.now(),
    lastChecked: null,
    status: 'active'
  };

  data.items.push(item);
  await saveData(data);

  // Visual feedback
  chrome.action.setBadgeText({ text: '+' });
  chrome.action.setBadgeBackgroundColor({ color: '#89b4fa' });
  setTimeout(() => chrome.action.setBadgeText({ text: '' }), 2000);
});

// ====== Message Handlers ======
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'getData') {
    getData().then(sendResponse);
    return true;
  }
  if (msg.type === 'saveData') {
    saveData(msg.data).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.type === 'openInTab') {
    chrome.tabs.create({ url: msg.url });
    return false;
  }
});

// ====== Link Health Monitor (daily) ======
chrome.alarms.create('linkCheck', { periodInMinutes: 1440 });

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== 'linkCheck') return;
  const data = await getData();
  let changes = 0;
  for (const item of data.items) {
    try {
      const resp = await fetch(item.url, { method: 'HEAD', signal: AbortSignal.timeout(5000) });
      if (item.status !== 'active') { item.status = 'active'; changes++; }
    } catch {
      if (item.status !== 'broken') { item.status = 'broken'; changes++; }
    }
    item.lastChecked = Date.now();
  }
  if (changes > 0) await saveData(data);
});
