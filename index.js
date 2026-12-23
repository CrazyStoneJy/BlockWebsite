const form = document.getElementById('form');
const input = document.getElementById('input_block_list');
const empty = document.getElementById('empty');
const count = document.getElementById('count');
const status = document.getElementById('status');
const list = document.getElementById('sites');
const focusSwitch = document.getElementById('focus-switch');
const focusContent = document.getElementById('focus-content');
let sites = [];
let history = [];
let loadedSites = new Set();
const historyList = document.getElementById('history-list');
const historyEmpty = document.getElementById('history-empty');

function renderHistory() {
    historyList.replaceChildren();
    historyEmpty.hidden = history.length > 0;
    history.forEach(site => {
        const row = document.createElement('li');
        const name = document.createElement('span');
        name.className = 'site-name';
        name.textContent = site;
        const restore = document.createElement('button');
        restore.type = 'button';
        restore.className = 'small-action';
        restore.textContent = '重新添加';
        restore.addEventListener('click', () => {
            if (sites.includes(site)) {
                status.textContent = '网站已在清单中。';
                return;
            }
            sites.push(site);
            changed('重新添加成功。', () => {
                loadedSites.add(site);
                history = history.filter(item => item !== site);
                renderHistory();
                chrome.storage.local.set({ removedSiteHistory: history }, () => {
                    if (chrome.runtime.lastError) status.textContent = '历史记录保存失败。';
                });
            });
        });
        row.append(name, restore);
        historyList.append(row);
    });
}

function rememberRemovedSite(site) {
    if (!loadedSites.has(site)) return;
    loadedSites.delete(site);
    history = [site, ...history.filter(item => item !== site)].slice(0, 5);
    renderHistory();
    chrome.storage.local.set({ removedSiteHistory: history }, () => {
        if (chrome.runtime.lastError) status.textContent = '历史记录保存失败。';
    });
}

function render() {
    list.replaceChildren();
    count.textContent = sites.length + ' 个网站';
    empty.hidden = sites.length > 0;
    sites.forEach((site, index) => {
        const row = document.createElement('li');
        const icon = document.createElement('span');
        icon.className = 'site-icon';
        icon.textContent = site.charAt(0).toUpperCase();
        const name = document.createElement('span');
        name.className = 'site-name';
        name.textContent = site;
        const edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'small-action';
        edit.textContent = '编辑';
        edit.addEventListener('click', () => {
            const field = document.createElement('input');
            field.className = 'edit-field';
            field.value = site;
            field.setAttribute('aria-label', '编辑网站地址');
            const confirm = document.createElement('button');
            confirm.type = 'button';
            confirm.className = 'small-action';
            confirm.textContent = '完成';
            const finish = () => {
                const value = field.value.trim();
                if (!value || /[;；\s]/.test(value) || sites.some((s, i) => i !== index && s === value)) {
                    status.textContent = '请输入不重复的单个网站地址。';
                    return;
                }
                sites[index] = value;
                changed('修改成功。');
            };
            row.replaceChildren(field, confirm);
            confirm.addEventListener('click', finish);
            field.addEventListener('keydown', event => {
                if (event.key === 'Enter') finish();
                if (event.key === 'Escape') render();
            });
            field.focus();
            field.select();
        });
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'small-action remove';
        remove.textContent = '删除';
        remove.addEventListener('click', () => {
            const [removed] = sites.splice(index, 1);
            changed('删除成功。');
            rememberRemovedSite(removed);
        });
        row.append(icon, name, edit, remove);
        list.append(row);
    });
}

function updateBlockRules() {
    chrome.runtime.sendMessage({
        type: "updateRules"
    });
}

let statusTimer;

function updateFocusAppearance() {
    const paused = !focusSwitch.checked;
    focusContent.inert = paused;
    focusContent.closest('.panel').classList.toggle('is-paused', paused);
}

updateFocusAppearance();
let focusSwitchChanged = false;
chrome.storage.sync.get('focusEnabled', result => {
    if (chrome.runtime.lastError || focusSwitchChanged) return;
    focusSwitch.checked = typeof result.focusEnabled === 'boolean' ? result.focusEnabled : true;
    updateFocusAppearance();
});

focusSwitch.addEventListener('change', () => {
    focusSwitchChanged = true;
    updateFocusAppearance();
    chrome.storage.sync.set({ focusEnabled: focusSwitch.checked }, () => {
        if (chrome.runtime.lastError) status.textContent = '开关状态保存失败。';
    });
    clearTimeout(statusTimer);
    status.classList.remove('success');
    status.textContent = focusSwitch.checked ? '专注模式已开启。' : '专注模式已关闭。';
    if (focusSwitch.checked) {
        chrome.runtime.sendMessage({
            type: "updateRules"
        });
    } else {
        chrome.runtime.sendMessage({
            type: "clear"
        });
    }
});

function changed(successMessage, onSaved) {
    clearTimeout(statusTimer);
    status.classList.remove('success');
    status.textContent = '清单有未保存的更改';
    chrome.storage.sync.set({
        blockList: sites.join(';')
    }, () => {
        if (chrome.runtime.lastError) {
            status.textContent = '清单保存失败';
            return;
        }

        updateBlockRules();
        if (onSaved) onSaved();
        status.textContent = successMessage;
        status.classList.add('success');
        statusTimer = setTimeout(() => {
            status.textContent = '';
            status.classList.remove('success');
        }, 2500);
    });
    render();
}

chrome.storage.sync.get('blockList', result => {
    sites = (result.blockList || '').split(';').map(s => s.trim()).filter(Boolean);
    loadedSites = new Set(sites);
    render();
});

chrome.storage.local.get('removedSiteHistory', result => {
    history = Array.isArray(result.removedSiteHistory)
        ? result.removedSiteHistory.filter(item => typeof item === 'string').slice(0, 5)
        : [];
    renderHistory();
});

form.addEventListener('submit', event => {
    event.preventDefault();
    const entries = input.value.split(/[;；\s]+/).map(s => s.trim()).filter(Boolean);
    if (!entries.length) return;
    const updatedSites = [...new Set([...sites, ...entries])];
    if (updatedSites.length === sites.length) {
        status.textContent = '网站已在清单中。';
        return;
    }
    sites = updatedSites;
    input.value = '';
    changed('添加成功。');
    input.focus();
});

