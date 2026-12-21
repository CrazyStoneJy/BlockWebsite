const form = document.getElementById('form');
const input = document.getElementById('input_block_list');
const empty = document.getElementById('empty');
const count = document.getElementById('count');
const status = document.getElementById('status');
const list = document.getElementById('sites');
let sites = [];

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
                changed();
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
            sites.splice(index, 1);
            changed();
        });
        row.append(icon, name, edit, remove);
        list.append(row);
    });
}

function changed() {
    status.textContent = '清单有未保存的更改';
    render();
}

chrome.storage.sync.get('blockList', result => {
    sites = (result.blockList || '').split(';').map(s => s.trim()).filter(Boolean);
    render();
});

form.addEventListener('submit', event => {
    event.preventDefault();
    const entries = input.value.split(/[;；\s]+/).map(s => s.trim()).filter(Boolean);
    if (!entries.length) return;
    sites = [...new Set([...sites, ...entries])];
    input.value = '';
    changed();
    input.focus();
});

