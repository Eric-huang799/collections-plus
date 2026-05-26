// Collections Plus — Optimized Side Panel

let appData = { collections: [], items: [] };
let activeCol = null;
let activeTab = 'collections';
let selectedItems = new Set();
let editingNote = null;     // item ID currently editing note inline

document.addEventListener('DOMContentLoaded', async () => {
  await loadData();
  renderAll();
  setupAllEvents();
  updateBadge();

  // 实时监听存储变化（右键添加时自动刷新）
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local' && changes['cp_data']) {
      appData = changes['cp_data'].newValue || { collections: [], items: [] };
      renderAll();
      updateBadge();
    }
  });
});

async function loadData() { appData = await chrome.runtime.sendMessage({ type: 'getData' }); }
async function save() { await chrome.runtime.sendMessage({ type: 'saveData', data: appData }); }
function updateBadge() {
  document.getElementById('itemCount').textContent = `${appData.items.length} 条收藏`;
}

// ==================== RENDER ====================
function renderAll() { renderColStrip(); renderItems(); renderExportOptions(); }

function renderColStrip() {
  const el = document.getElementById('colStrip');
  let html = '';
  html += `<div class="col-chip ${!activeCol?'active':''}" data-colid="__all__"><span class="col-name">全部</span><span class="count">${appData.items.length}</span></div>`;
  for (const c of appData.collections) {
    const n = appData.items.filter(i => i.collectionId === c.id).length;
    html += `<div class="col-chip ${activeCol===c.id?'active':''}" data-colid="${c.id}"><span class="col-dot" style="background:${c.color}"></span><span class="col-name">${esc(c.name)}</span><span class="count">${n}</span><span class="del" data-colid="${c.id}">x</span></div>`;
  }
  html += `<span class="add-col-btn" id="addColBtn" title="新建集锦">+</span>`;
  el.innerHTML = html;
}

function renderItems() {
  const el = document.getElementById('itemsList');
  let items = appData.items;
  if (activeCol) items = items.filter(i => i.collectionId === activeCol);
  items.sort((a, b) => b.addedAt - a.addedAt);

  if (items.length === 0) {
    el.innerHTML = `<div class="empty-hint">还没有收藏。<br>右键网页 → <b>添加到集锦增强器</b><br>或按 <kbd>Ctrl+Shift+S</kbd> 收藏当前页</div>`;
    return;
  }

  el.innerHTML = items.map(item => {
    const col = appData.collections.find(c => c.id === item.collectionId);
    const selClass = selectedItems.has(item.id) ? ' selected' : '';
    const favicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(item.url)}&sz=32`;
    return `
    <div class="item${selClass}" data-itemid="${item.id}">
      <div class="item-header">
        <img class="item-favicon" src="${favicon}" loading="lazy" onerror="this.style.display='none'" alt="">
        <div style="flex:1;min-width:0">
          <div class="item-title" data-url="${item.url}">${esc(item.title)}</div>
          <div class="item-url">${esc(item.url.slice(0,80))}</div>
        </div>
        <span style="font-size:10px;color:var(--sub);white-space:nowrap">${col?.name||''}</span>
      </div>
      ${editingNote === item.id
        ? `<textarea class="note-inline" data-itemid="${item.id}" placeholder="输入批注...">${esc(item.note||'')}</textarea>`
        : (item.note ? `<div class="note-text" data-itemid="${item.id}">${esc(item.note.slice(0,150))}</div>` : '')}
      <div class="item-tags">
        ${item.tags.map(t => `<span class="tag" data-itemid="${item.id}" data-tag="${t}">${t}<span class="x">×</span></span>`).join('')}
        <span class="tag-add-btn" data-itemid="${item.id}">+ 标签</span>
        ${!editingNote || editingNote!==item.id ? `<span class="tag-add-btn" data-itemid="${item.id}" data-action="note">批注</span>` : ''}
        ${item.status==='broken' ? '<span style="background:var(--red);color:var(--bg);padding:2px 6px;border-radius:10px;font-size:10px">失效</span>' : ''}
        <span style="flex:1"></span>
        <span style="font-size:10px;color:var(--sub)">${timeAgo(item.addedAt)}</span>
        <button class="btn danger small btn-del-item" data-itemid="${item.id}">删</button>
      </div>
    </div>`;
  }).join('');
}

function renderExportOptions() {
  const sel = document.getElementById('exportCol');
  sel.innerHTML = '<option value="all">全部集锦</option>' +
    appData.collections.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
}

// ==================== EVENTS ====================
function setupAllEvents() {
  // Tabs
  document.querySelectorAll('.tab').forEach(t => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      activeTab = t.dataset.tab;
      document.getElementById('viewCollections').classList.toggle('hidden', activeTab !== 'collections');
      document.getElementById('viewSearch').classList.toggle('hidden', activeTab !== 'search');
      document.getElementById('viewExport').classList.toggle('hidden', activeTab !== 'export');
    });
  });

  // Quick Add current page
  document.getElementById('btnQuickAdd').addEventListener('click', quickAdd);

  // Keyboard shortcut (Ctrl+Shift+S handled by manifest commands; Delete for removing selected)
  document.addEventListener('keydown', async (e) => {
    if (e.key === 'Delete' && selectedItems.size > 0) {
      for (const id of selectedItems) {
        appData.items = appData.items.filter(i => i.id !== id);
      }
      selectedItems.clear();
      await save(); renderAll(); updateBadge();
    }
    if (e.key === 'Escape') {
      if (editingNote) { editingNote = null; renderItems(); }
      selectedItems.clear(); renderItems();
    }
  });

  // Collection strip: filter, delete, add
  document.getElementById('colStrip').addEventListener('click', async (e) => {
    if (e.target.classList.contains('del')) {
      const colId = e.target.dataset.colid;
      if (!confirm('删除此集锦？条目会移入默认集锦。')) return;
      appData.collections = appData.collections.filter(c => c.id !== colId);
      appData.items.forEach(i => { if (i.collectionId === colId) i.collectionId = appData.collections[0]?.id || 'default'; });
      if (activeCol === colId) activeCol = null;
      await save(); renderAll();
      return;
    }
    if (e.target.id === 'addColBtn') {
      const name = prompt('集锦名称:');
      if (!name) return;
      const colors = ['#89b4fa','#a6e3a1','#f9e2af','#f38ba8','#cba6f7','#94e2d5'];
      appData.collections.push({ id: Date.now().toString(36), name, color: colors[appData.collections.length % colors.length], createdAt: Date.now() });
      await save(); renderAll();
      return;
    }
    const chip = e.target.closest('.col-chip');
    if (chip) {
      activeCol = chip.dataset.colid === '__all__' ? null : chip.dataset.colid;
      renderAll();
    }
  });

  // Items list: all interactions via delegation
  document.getElementById('itemsList').addEventListener('click', async (e) => {
    const itemEl = e.target.closest('.item');
    if (!itemEl) return;
    const itemId = itemEl.dataset.itemid;

    // Open URL
    if (e.target.classList.contains('item-title')) { openUrl(e.target.dataset.url); return; }
    // Delete
    if (e.target.classList.contains('btn-del-item')) { await deleteItem(itemId); return; }
    // Add tag
    if (e.target.classList.contains('tag-add-btn')) {
      if (e.target.dataset.action === 'note') { await startEditNote(itemId); return; }
      await addTag(itemId); return;
    }
    // Remove tag
    if (e.target.closest('.tag')) {
      const tagEl = e.target.closest('.tag');
      await removeTag(itemId, tagEl.dataset.tag); return;
    }
    // Edit note
    if (e.target.classList.contains('note-text')) { await startEditNote(itemId); return; }
    // Multi-select with Ctrl/Cmd+click
    if (e.ctrlKey || e.metaKey) {
      if (selectedItems.has(itemId)) selectedItems.delete(itemId); else selectedItems.add(itemId);
      renderItems(); return;
    }
  });

  // Inline note: save on Enter, cancel on Escape
  document.getElementById('itemsList').addEventListener('keydown', async (e) => {
    if (!editingNote) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const ta = document.querySelector(`.note-inline[data-itemid="${editingNote}"]`);
      if (ta) {
        const item = appData.items.find(i => i.id === editingNote);
        if (item) { item.note = ta.value; await save(); }
      }
      editingNote = null; renderItems();
    }
    if (e.key === 'Escape') { editingNote = null; renderItems(); }
  });

  // Search
  document.getElementById('searchInput').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    const results = q ? appData.items.filter(i =>
      i.title.toLowerCase().includes(q) || i.url.toLowerCase().includes(q) ||
      i.tags.some(t => t.toLowerCase().includes(q)) ||
      (i.note && i.note.toLowerCase().includes(q))
    ) : [];
    const el = document.getElementById('searchResults');
    el.innerHTML = results.length === 0 && q
      ? '<div class="empty-hint">无匹配</div>'
      : results.map(i => {
        const favicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(i.url)}&sz=32`;
        return `<div class="item" data-itemid="${i.id}">
          <div class="item-header">
            <img class="item-favicon" src="${favicon}" loading="lazy" onerror="this.style.display='none'" alt="">
            <div style="flex:1;min-width:0">
              <div class="item-title" data-url="${i.url}">${esc(i.title)}</div>
              <div class="item-url">${esc(i.url.slice(0,80))}</div>
            </div>
          </div>
          ${i.note ? `<div class="note-text">${esc(i.note.slice(0,100))}</div>` : ''}
          <div class="item-tags">${i.tags.map(t => `<span class="tag">${t}</span>`).join('')}</div>
        </div>`;
      }).join('');
    // Attach click to search result titles
    el.querySelectorAll('.item-title').forEach(t => { t.addEventListener('click', () => openUrl(t.dataset.url)); });
  });

  // Export
  document.getElementById('btnExportMD').addEventListener('click', exportMD);
  document.getElementById('btnExportJSON').addEventListener('click', exportJSON);
  document.getElementById('btnExportCSV').addEventListener('click', exportCSV);
  document.getElementById('btnCheckLinks').addEventListener('click', checkLinks);
}

// ==================== ACTIONS ====================
async function quickAdd() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;
  const data = await getDataRaw();
  if (data.items.some(i => i.url === tab.url)) { flashMsg('已收藏过'); return; }
  const targetCol = activeCol || data.collections[0]?.id || 'default';
  if (!data.collections.find(c => c.id === targetCol)) {
    data.collections.push({ id: 'default', name: '默认集锦', color: '#89b4fa', createdAt: Date.now() });
  }
  data.items.push({ id: genId(), collectionId: targetCol, url: tab.url, title: tab.title, tags: [], note: '', addedAt: Date.now(), lastChecked: null, status: 'active' });
  await saveDataRaw(data);
  await loadData(); renderAll(); updateBadge();
  flashMsg('已收藏');
}

async function getDataRaw() {
  const r = await chrome.storage.local.get('cp_data');
  return r['cp_data'] || { collections: [], items: [] };
}
async function saveDataRaw(data) { await chrome.storage.local.set({ cp_data: data }); }

function flashMsg(msg) {
  const el = document.getElementById('btnQuickAdd');
  const orig = el.textContent;
  el.textContent = msg; el.style.background = 'var(--green)';
  setTimeout(() => { el.textContent = orig; el.style.background = ''; }, 1500);
}

async function addTag(itemId) {
  const tag = prompt('标签 (逗号分隔):');
  if (!tag) return;
  const item = appData.items.find(i => i.id === itemId);
  if (!item) return;
  item.tags = [...new Set([...item.tags, ...tag.split(',').map(t => t.trim()).filter(Boolean)])];
  await save(); renderItems();
}

async function removeTag(itemId, tag) {
  const item = appData.items.find(i => i.id === itemId);
  if (!item) return;
  item.tags = item.tags.filter(t => t !== tag);
  await save(); renderItems();
}

async function startEditNote(itemId) {
  editingNote = itemId;
  renderItems();
  setTimeout(() => { const ta = document.querySelector(`.note-inline[data-itemid="${itemId}"]`); if (ta) ta.focus(); }, 50);
}

async function deleteItem(itemId) {
  appData.items = appData.items.filter(i => i.id !== itemId);
  selectedItems.delete(itemId);
  await save(); renderAll(); updateBadge();
}

function openUrl(url) { chrome.runtime.sendMessage({ type: 'openInTab', url }); }

// ==================== EXPORT ====================
function exportMD() {
  const colId = document.getElementById('exportCol').value;
  let items = colId === 'all' ? appData.items : appData.items.filter(i => i.collectionId === colId);
  const md = items.map(i => `- [${i.title}](${i.url})  \n  ${i.tags.map(t=>'#'+t).join(' ')} ${i.note ? '_'+i.note+'_' : ''}`).join('\n\n');
  download(`collections_${fdate()}.md`, `# Collections Plus\n\n${md}`);
}
function exportJSON() { download(`collections_${fdate()}.json`, JSON.stringify(appData, null, 2)); }
function exportCSV() {
  const csv = 'title,url,tags,note\n' + appData.items.map(i => `"${i.title}","${i.url}","${i.tags.join(';')}","${i.note||''}"`).join('\n');
  download(`collections_${fdate()}.csv`, csv);
}
async function checkLinks() {
  let broken = 0, checked = 0;
  for (const item of appData.items) {
    try { await fetch(item.url, { method: 'HEAD', mode: 'no-cors' }); item.status = 'active'; }
    catch { item.status = 'broken'; broken++; }
    item.lastChecked = Date.now(); checked++;
  }
  await save(); renderItems();
  document.getElementById('linkStats').textContent = `已检测 ${checked} 条，${broken} 条失效`;
}

// ==================== HELPERS ====================
function esc(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function fdate() { const d = new Date(); return `${d.getFullYear()}${(d.getMonth()+1).toString().padStart(2,'0')}${d.getDate().toString().padStart(2,'0')}`; }
function timeAgo(ts) { const s = (Date.now() - ts) / 1000; if (s < 60) return '刚刚'; if (s < 3600) return Math.floor(s/60)+'分钟前'; if (s < 86400) return Math.floor(s/3600)+'小时前'; return Math.floor(s/86400)+'天前'; }
function download(filename, content) { const b = new Blob([content], {type:'text/plain'}); const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = filename; a.click(); URL.revokeObjectURL(u); }
