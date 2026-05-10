// 状态管理
const state = {
    serverAddr: '',
    bindPort: 7000,
    authToken: '',
    services: []
};

let serviceIdCounter = 0;

// ========== 初始化 ==========

document.addEventListener('DOMContentLoaded', init);

function init() {
    loadFromStorage();
    syncStateToForm();
    renderServices();
    updateOutput();
}

// ========== 服务器配置表单 ==========

function onServerInput() {
    state.serverAddr = document.getElementById('serverAddr').value.trim();
    state.bindPort = parseInt(document.getElementById('bindPort').value) || 7000;
    state.authToken = document.getElementById('authToken').value;
    saveToStorage();
    updateOutput();
}

function syncStateToForm() {
    document.getElementById('serverAddr').value = state.serverAddr;
    document.getElementById('bindPort').value = state.bindPort;
    document.getElementById('authToken').value = state.authToken;
}

// ========== 服务管理 ==========

function addService() {
    const id = ++serviceIdCounter;
    state.services.push({
        id,
        name: '',
        localIP: '127.0.0.1',
        localPort: '',
        visitorPort: '',
        secretKey: ''
    });
    renderServices();
    saveToStorage();
    updateOutput();
}

function removeService(id) {
    state.services = state.services.filter(s => s.id !== id);
    renderServices();
    saveToStorage();
    updateOutput();
}

function updateServiceField(id, field, value) {
    const svc = state.services.find(s => s.id === id);
    if (!svc) return;

    if (['localPort', 'visitorPort'].includes(field)) {
        svc[field] = parseInt(value) || 0;
    } else {
        svc[field] = value;
    }

    if (field === 'name') {
        const el = document.querySelector(`.service-card[data-id="${id}"] .service-title`);
        if (el) el.textContent = value || '新服务';
    }

    saveToStorage();
    updateOutput();
}

function renderServices() {
    const container = document.getElementById('servicesList');

    if (state.services.length === 0) {
        container.innerHTML = '<p class="empty-hint">暂无服务，点击上方按钮添加</p>';
        return;
    }

    container.innerHTML = state.services.map(s => `
        <div class="service-card" data-id="${s.id}">
            <div class="service-header">
                <span class="service-title">${escHtml(s.name || '新服务')}</span>
                <button class="btn-delete" onclick="removeService(${s.id})" title="删除">×</button>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>服务名称</label>
                    <input type="text" value="${escAttr(s.name)}"
                        oninput="updateServiceField(${s.id}, 'name', this.value)"
                        placeholder="例如: ssh-home">
                </div>
                <div class="form-group">
                    <label>共享密钥 (secretKey)</label>
                    <div class="input-with-btn">
                        <input type="text" value="${escAttr(s.secretKey)}"
                            oninput="updateServiceField(${s.id}, 'secretKey', this.value)"
                            placeholder="密钥">
                        <button class="btn-small" onclick="generateRandomService(${s.id}, 'secretKey')">随机</button>
                    </div>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>本地地址 (localIP)</label>
                    <input type="text" value="${escAttr(s.localIP)}"
                        oninput="updateServiceField(${s.id}, 'localIP', this.value)">
                </div>
                <div class="form-group">
                    <label>本地端口 (localPort)</label>
                    <input type="number" value="${s.localPort}"
                        oninput="updateServiceField(${s.id}, 'localPort', this.value)"
                        placeholder="22">
                </div>
                <div class="form-group">
                    <label>访问端口 (visitorPort)</label>
                    <input type="number" value="${s.visitorPort}"
                        oninput="updateServiceField(${s.id}, 'visitorPort', this.value)"
                        placeholder="6000">
                </div>
            </div>
        </div>
    `).join('');
}

// ========== TOML 生成 ==========

function tomlValue(v) {
    return typeof v === 'number' ? v : `"${v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function generateFrpsToml() {
    let lines = [];
    lines.push(`bindPort = ${state.bindPort}`);
    if (state.authToken) {
        lines.push(`auth.token = ${tomlValue(state.authToken)}`);
    }
    return lines.join('\n');
}

function generateFrpcServerToml() {
    const addr = state.serverAddr || 'x.x.x.x';
    let lines = [];
    lines.push(`serverAddr = ${tomlValue(addr)}`);
    lines.push(`serverPort = ${state.bindPort}`);
    if (state.authToken) {
        lines.push(`auth.token = ${tomlValue(state.authToken)}`);
    }
    for (const svc of state.services) {
        lines.push('');
        lines.push('[[proxies]]');
        lines.push(`name = ${tomlValue(svc.name || 'unnamed')}`);
        lines.push('type = "stcp"');
        if (svc.secretKey) {
            lines.push(`secretKey = ${tomlValue(svc.secretKey)}`);
        }
        lines.push(`localIP = ${tomlValue(svc.localIP)}`);
        lines.push(`localPort = ${svc.localPort || 0}`);
    }
    return lines.join('\n');
}

function generateFrpcVisitorToml() {
    const addr = state.serverAddr || 'x.x.x.x';
    let lines = [];
    lines.push(`serverAddr = ${tomlValue(addr)}`);
    lines.push(`serverPort = ${state.bindPort}`);
    if (state.authToken) {
        lines.push(`auth.token = ${tomlValue(state.authToken)}`);
    }
    for (const svc of state.services) {
        const name = svc.name || 'unnamed';
        lines.push('');
        lines.push('[[visitors]]');
        lines.push(`name = ${tomlValue(name + '-visitor')}`);
        lines.push('type = "stcp"');
        if (svc.secretKey) {
            lines.push(`secretKey = ${tomlValue(svc.secretKey)}`);
        }
        lines.push(`serverName = ${tomlValue(name)}`);
        lines.push('bindAddr = "127.0.0.1"');
        lines.push(`bindPort = ${svc.visitorPort || 0}`);
    }
    return lines.join('\n');
}

function updateOutput() {
    document.getElementById('output-frps').textContent = generateFrpsToml();
    document.getElementById('output-frpc-server').textContent = generateFrpcServerToml();
    document.getElementById('output-frpc-visitor').textContent = generateFrpcVisitorToml();
}

// ========== 标签页切换 ==========

function switchTab(tab) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    document.getElementById(`pane-${tab}`).classList.add('active');
}

// ========== 随机生成 ==========

function randomHex(bytes) {
    return Array.from(crypto.getRandomValues(new Uint8Array(bytes)))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
}

function generateRandom(fieldId) {
    document.getElementById(fieldId).value = randomHex(16);
    onServerInput();
}

function generateRandomService(id, field) {
    const key = randomHex(16);
    updateServiceField(id, field, key);
    const card = document.querySelector(`.service-card[data-id="${id}"]`);
    if (card) {
        const input = card.querySelector(`input[oninput*="'${field}'"]`);
        if (input) input.value = key;
    }
}

// ========== 复制 / 下载 ==========

const CONFIG_FILES = {
    'frps': 'frps.toml',
    'frpc-server': 'frpc-server.toml',
    'frpc-visitor': 'frpc-visitor.toml'
};

function getConfigContent(type) {
    switch (type) {
        case 'frps': return generateFrpsToml();
        case 'frpc-server': return generateFrpcServerToml();
        case 'frpc-visitor': return generateFrpcVisitorToml();
    }
}

function copyConfig(type) {
    const text = getConfigContent(type);
    navigator.clipboard.writeText(text).then(() => {
        const btn = event.target;
        const orig = btn.textContent;
        btn.textContent = '已复制';
        btn.classList.add('copied');
        setTimeout(() => {
            btn.textContent = orig;
            btn.classList.remove('copied');
        }, 1500);
    });
}

function downloadConfig(type) {
    const text = getConfigContent(type);
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = CONFIG_FILES[type];
    a.click();
    URL.revokeObjectURL(url);
}

// ========== localStorage ==========

function saveToStorage() {
    localStorage.setItem('frp-stcp-config', JSON.stringify(state));
}

function loadFromStorage() {
    try {
        const saved = localStorage.getItem('frp-stcp-config');
        if (saved) {
            const parsed = JSON.parse(saved);
            state.serverAddr = parsed.serverAddr || '';
            state.bindPort = parsed.bindPort || 7000;
            state.authToken = parsed.authToken || '';
            state.services = parsed.services || [];
            serviceIdCounter = state.services.length > 0
                ? Math.max(...state.services.map(s => s.id))
                : 0;
        }
    } catch (e) {
        console.warn('加载配置失败:', e);
    }
}

// ========== 清空 ==========

function clearAll() {
    if (!confirm('确定清空所有配置？')) return;
    state.serverAddr = '';
    state.bindPort = 7000;
    state.authToken = '';
    state.services = [];
    serviceIdCounter = 0;
    syncStateToForm();
    renderServices();
    saveToStorage();
    updateOutput();
}

// ========== 工具函数 ==========

function escHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function escAttr(str) {
    return str.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
