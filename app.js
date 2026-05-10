// 默认值
const DEFAULTS = {
    frps: {
        bindAddr: '0.0.0.0',
        bindPort: 7000,
        authMethod: 'token',
        authToken: '',
        tlsForce: false,
        webServerEnabled: true,
        webServerAddr: '127.0.0.1',
        webServerPort: 7500,
        webServerUser: 'admin',
        webServerPassword: 'admin',
        logEnabled: false,
        logTo: './frps.log',
        logLevel: 'info',
        logMaxDays: 3
    },
    frpc: {
        user: '',
        serverAddr: '',
        serverPort: 7000,
        tlsEnable: false,
        proxyURL: '',
        webServerEnabled: true,
        webServerAddr: '127.0.0.1',
        webServerPort: 7400,
        webServerUser: 'admin',
        webServerPassword: 'admin',
        logEnabled: false,
        logTo: './frpc.log',
        logLevel: 'info',
        logMaxDays: 3
    }
};

// 状态管理
const state = {
    frps: { ...DEFAULTS.frps },
    frpc: { ...DEFAULTS.frpc },
    services: []
};

let serviceIdCounter = 0;

// ========== 初始化 ==========

document.addEventListener('DOMContentLoaded', init);

// 预置服务名称常量
const PRESET_FRPC_WEB = 'frpc-web-config';

function init() {
    loadFromStorage();
    syncStateToForm();
    syncFrpcWebService();
    renderServices();
    updateOutput();
}

// ========== 表单 ↔ State 同步 ==========

function onFrpsInput() {
    const f = state.frps;
    f.bindAddr = document.getElementById('frpsBindAddr').value.trim();
    f.bindPort = parseInt(document.getElementById('frpsBindPort').value) || 7000;
    f.authToken = document.getElementById('frpsAuthToken').value;
    saveToStorage();
    updateOutput();
}

function onFrpsAdvancedInput() {
    const f = state.frps;
    f.tlsForce = document.getElementById('frpsTlsForce').checked;
    f.webServerEnabled = document.getElementById('frpsWebServerEnabled').checked;
    f.webServerAddr = document.getElementById('frpsWebServerAddr').value.trim();
    f.webServerPort = parseInt(document.getElementById('frpsWebServerPort').value) || 7500;
    f.webServerUser = document.getElementById('frpsWebServerUser').value;
    f.webServerPassword = document.getElementById('frpsWebServerPassword').value;
    f.logEnabled = document.getElementById('frpsLogEnabled').checked;
    f.logTo = document.getElementById('frpsLogTo').value.trim();
    f.logLevel = document.getElementById('frpsLogLevel').value;
    f.logMaxDays = parseInt(document.getElementById('frpsLogMaxDays').value) || 3;
    toggleAdvancedFields('frps');
    saveToStorage();
    updateOutput();
}

function onFrpcInput() {
    const c = state.frpc;
    c.user = document.getElementById('frpcUser').value.trim();
    c.serverAddr = document.getElementById('frpcServerAddr').value.trim();
    c.serverPort = parseInt(document.getElementById('frpcServerPort').value) || 7000;
    saveToStorage();
    updateOutput();
}

function onFrpcAdvancedInput() {
    const c = state.frpc;
    c.tlsEnable = document.getElementById('frpcTlsEnable').checked;
    c.proxyURL = document.getElementById('frpcProxyURL').value.trim();
    c.webServerEnabled = document.getElementById('frpcWebServerEnabled').checked;
    c.webServerAddr = document.getElementById('frpcWebServerAddr').value.trim();
    c.webServerPort = parseInt(document.getElementById('frpcWebServerPort').value) || 7400;
    c.webServerUser = document.getElementById('frpcWebServerUser').value;
    c.webServerPassword = document.getElementById('frpcWebServerPassword').value;
    c.logEnabled = document.getElementById('frpcLogEnabled').checked;
    c.logTo = document.getElementById('frpcLogTo').value.trim();
    c.logLevel = document.getElementById('frpcLogLevel').value;
    c.logMaxDays = parseInt(document.getElementById('frpcLogMaxDays').value) || 3;
    toggleAdvancedFields('frpc');
    syncFrpcWebService();
    renderServices();
    saveToStorage();
    updateOutput();
}

// ========== 预置服务：frpc web 面板 ==========

function syncFrpcWebService() {
    const existing = state.services.find(s => s.name === PRESET_FRPC_WEB);
    if (state.frpc.webServerEnabled) {
        const port = state.frpc.webServerPort || 7400;
        if (existing) {
            existing.localPort = port;
        } else {
            state.services.push({
                id: ++serviceIdCounter,
                name: PRESET_FRPC_WEB,
                localIP: '127.0.0.1',
                localPort: port,
                secretKey: '',
                visitorPort: '',
                useEncryption: true,
                useCompression: true,
                allowUsers: '*',
                preset: true
            });
        }
    } else {
        if (existing && existing.preset) {
            state.services = state.services.filter(s => s.name !== PRESET_FRPC_WEB);
        }
    }
}

function toggleAdvancedFields(prefix) {
    const enabled = document.getElementById(prefix + 'WebServerEnabled').checked;
    const fields = document.querySelectorAll(`[data-group="${prefix}-webserver"]`);
    fields.forEach(el => el.disabled = !enabled);

    const logEnabled = document.getElementById(prefix + 'LogEnabled').checked;
    const logFields = document.querySelectorAll(`[data-group="${prefix}-log"]`);
    logFields.forEach(el => el.disabled = !logEnabled);
}

function syncStateToForm() {
    const f = state.frps;
    document.getElementById('frpsBindAddr').value = f.bindAddr;
    document.getElementById('frpsBindPort').value = f.bindPort;
    document.getElementById('frpsAuthToken').value = f.authToken;

    document.getElementById('frpsTlsForce').checked = f.tlsForce;
    document.getElementById('frpsWebServerEnabled').checked = f.webServerEnabled;
    document.getElementById('frpsWebServerAddr').value = f.webServerAddr;
    document.getElementById('frpsWebServerPort').value = f.webServerPort;
    document.getElementById('frpsWebServerUser').value = f.webServerUser;
    document.getElementById('frpsWebServerPassword').value = f.webServerPassword;
    document.getElementById('frpsLogEnabled').checked = f.logEnabled;
    document.getElementById('frpsLogTo').value = f.logTo;
    document.getElementById('frpsLogLevel').value = f.logLevel;
    document.getElementById('frpsLogMaxDays').value = f.logMaxDays;
    toggleAdvancedFields('frps');

    const c = state.frpc;
    document.getElementById('frpcUser').value = c.user;
    document.getElementById('frpcServerAddr').value = c.serverAddr;
    document.getElementById('frpcServerPort').value = c.serverPort;

    document.getElementById('frpcTlsEnable').checked = c.tlsEnable;
    document.getElementById('frpcProxyURL').value = c.proxyURL;
    document.getElementById('frpcWebServerEnabled').checked = c.webServerEnabled;
    document.getElementById('frpcWebServerAddr').value = c.webServerAddr;
    document.getElementById('frpcWebServerPort').value = c.webServerPort;
    document.getElementById('frpcWebServerUser').value = c.webServerUser;
    document.getElementById('frpcWebServerPassword').value = c.webServerPassword;
    document.getElementById('frpcLogEnabled').checked = c.logEnabled;
    document.getElementById('frpcLogTo').value = c.logTo;
    document.getElementById('frpcLogLevel').value = c.logLevel;
    document.getElementById('frpcLogMaxDays').value = c.logMaxDays;
    toggleAdvancedFields('frpc');
}

// ========== 服务管理 ==========

function addService() {
    const id = ++serviceIdCounter;
    state.services.push({
        id,
        name: '',
        localIP: '127.0.0.1',
        localPort: '',
        secretKey: '',
        visitorPort: '',
        useEncryption: true,
        useCompression: true,
        allowUsers: '*'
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

function updateServiceBrief(id) {
    const card = document.querySelector(`.service-card[data-id="${id}"]`);
    if (!card) return;
    const svc = state.services.find(s => s.id === id);
    if (!svc) return;
    const text = card.querySelector('.brief-text');
    if (text) text.textContent = `${svc.localIP}:${svc.localPort || '?'} → ${svc.visitorPort || '?'}`;
    const enc = card.querySelector('.emoji-enc');
    if (enc) enc.textContent = svc.useEncryption ? '🔒' : '🔓';
    const comp = card.querySelector('.emoji-comp');
    if (comp) comp.textContent = svc.useCompression ? '📦' : '📄';
}

function updateServiceField(id, field, value) {
    const svc = state.services.find(s => s.id === id);
    if (!svc) return;

    if (['localPort', 'visitorPort'].includes(field)) {
        svc[field] = parseInt(value) || 0;
    } else if (['useEncryption', 'useCompression'].includes(field)) {
        svc[field] = value;
    } else {
        svc[field] = value;
    }

    if (field === 'name') {
        const card = document.querySelector(`.service-card[data-id="${id}"]`);
        if (card) {
            const title = card.querySelector('.service-title');
            if (title) title.textContent = value || '新服务';
        }
    }

    if (['localIP', 'localPort', 'visitorPort', 'useEncryption', 'useCompression'].includes(field)) {
        updateServiceBrief(id);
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
        <details class="service-card" data-id="${s.id}">
            <summary class="service-summary">
                <span class="service-title">${escHtml(s.name || '新服务')}</span>
                <span class="service-brief"><span class="brief-text">${escHtml(s.localIP)}:${s.localPort || '?'} → ${s.visitorPort || '?'}</span> <span class="emoji-enc">${s.useEncryption ? '🔒' : '🔓'}</span> <span class="emoji-comp">${s.useCompression ? '📦' : '📄'}</span></span>
                <button class="btn-delete${s.preset ? ' btn-disabled' : ''}" onclick="event.stopPropagation(); ${s.preset ? '' : `removeService(${s.id})`}" title="${s.preset ? '自动生成，关闭 webServer 后移除' : '删除'}">×</button>
            </summary>
            <div class="service-body">
                <div class="form-row">
                    <div class="form-group">
                        <label>服务名称</label>
                        <input type="text" value="${escAttr(s.name)}"
                            oninput="updateServiceField(${s.id}, 'name', this.value)"
                            placeholder="例如: ssh-home"${s.preset ? ' disabled' : ''}>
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
                        <label>👁 访问端口 (bindPort)</label>
                        <input type="number" class="input-visitor" value="${s.visitorPort}"
                            oninput="updateServiceField(${s.id}, 'visitorPort', this.value)"
                            placeholder="6000">
                    </div>
                </div>
                <details class="advanced-options">
                    <summary>高级选项</summary>
                    <div class="advanced-content">
                        <div class="form-row checkbox-row">
                            <label class="checkbox-label">
                                <input type="checkbox" ${s.useEncryption ? 'checked' : ''}
                                    onchange="updateServiceField(${s.id}, 'useEncryption', this.checked)">
                                传输加密 (useEncryption)
                            </label>
                            <label class="checkbox-label">
                                <input type="checkbox" ${s.useCompression ? 'checked' : ''}
                                    onchange="updateServiceField(${s.id}, 'useCompression', this.checked)">
                                传输压缩 (useCompression)
                            </label>
                        </div>
                        <div class="form-group">
                            <label>允许用户 (allowUsers)</label>
                            <input type="text" value="${escAttr(s.allowUsers)}"
                                oninput="updateServiceField(${s.id}, 'allowUsers', this.value)"
                                placeholder="* 或 user1,user2">
                        </div>
                    </div>
                </details>
            </div>
        </details>
    `).join('');
}

// ========== TOML 生成 ==========

function tomlValue(v) {
    return typeof v === 'number' ? v : `"${v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function tomlBool(val) {
    return val ? 'true' : 'false';
}

function appendWebServer(lines, prefix, ws) {
    lines.push(`${prefix}.addr = ${tomlValue(ws.addr)}`);
    lines.push(`${prefix}.port = ${ws.port}`);
    lines.push(`${prefix}.user = ${tomlValue(ws.user)}`);
    lines.push(`${prefix}.password = ${tomlValue(ws.password)}`);
}

function appendLog(lines, log) {
    lines.push(`log.to = ${tomlValue(log.to)}`);
    lines.push(`log.level = ${tomlValue(log.level)}`);
    lines.push(`log.maxDays = ${log.maxDays}`);
}

function generateFrpsToml() {
    const f = state.frps;
    let lines = [];
    lines.push(`bindAddr = ${tomlValue(f.bindAddr)}`);
    lines.push(`bindPort = ${f.bindPort}`);
    lines.push(`auth.method = ${tomlValue(f.authMethod)}`);
    if (f.authToken) {
        lines.push(`auth.token = ${tomlValue(f.authToken)}`);
    }
    lines.push(`transport.tls.force = ${tomlBool(f.tlsForce)}`);
    if (f.webServerEnabled) {
        appendWebServer(lines, 'webServer', {
            addr: f.webServerAddr,
            port: f.webServerPort,
            user: f.webServerUser,
            password: f.webServerPassword
        });
    }
    if (f.logEnabled) {
        appendLog(lines, { to: f.logTo, level: f.logLevel, maxDays: f.logMaxDays });
    }
    return lines.join('\n');
}

function generateFrpcServerToml() {
    const f = state.frps;
    const c = state.frpc;
    let lines = [];
    if (c.user) {
        lines.push(`user = ${tomlValue(c.user)}`);
    }
    lines.push(`serverAddr = ${tomlValue(c.serverAddr || 'x.x.x.x')}`);
    lines.push(`serverPort = ${c.serverPort}`);
    lines.push(`auth.method = ${tomlValue(f.authMethod)}`);
    if (f.authToken) {
        lines.push(`auth.token = ${tomlValue(f.authToken)}`);
    }
    lines.push(`transport.tls.enable = ${tomlBool(c.tlsEnable)}`);
    if (c.proxyURL) {
        lines.push(`transport.proxyURL = ${tomlValue(c.proxyURL)}`);
    }
    if (c.webServerEnabled) {
        appendWebServer(lines, 'webServer', {
            addr: c.webServerAddr,
            port: c.webServerPort,
            user: c.webServerUser,
            password: c.webServerPassword
        });
    }
    if (c.logEnabled) {
        appendLog(lines, { to: c.logTo, level: c.logLevel, maxDays: c.logMaxDays });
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
        lines.push(`transport.useEncryption = ${tomlBool(svc.useEncryption)}`);
        lines.push(`transport.useCompression = ${tomlBool(svc.useCompression)}`);
        if (svc.allowUsers) {
            const users = svc.allowUsers.split(',').map(u => u.trim()).filter(Boolean);
            if (users.length === 1) {
                lines.push(`allowUsers = [${tomlValue(users[0])}]`);
            } else if (users.length > 1) {
                lines.push(`allowUsers = [${users.map(u => tomlValue(u)).join(', ')}]`);
            }
        }
    }
    return lines.join('\n');
}

function generateFrpcVisitorToml() {
    const f = state.frps;
    const c = state.frpc;
    let lines = [];
    lines.push(`serverAddr = ${tomlValue(c.serverAddr || 'x.x.x.x')}`);
    lines.push(`serverPort = ${c.serverPort}`);
    lines.push(`auth.method = ${tomlValue(f.authMethod)}`);
    if (f.authToken) {
        lines.push(`auth.token = ${tomlValue(f.authToken)}`);
    }
    lines.push(`transport.tls.enable = ${tomlBool(c.tlsEnable)}`);
    if (c.proxyURL) {
        lines.push(`transport.proxyURL = ${tomlValue(c.proxyURL)}`);
    }
    if (c.webServerEnabled) {
        appendWebServer(lines, 'webServer', {
            addr: c.webServerAddr,
            port: c.webServerPort,
            user: c.webServerUser,
            password: c.webServerPassword
        });
    }
    if (c.logEnabled) {
        appendLog(lines, { to: c.logTo, level: c.logLevel, maxDays: c.logMaxDays });
    }
    for (const svc of state.services) {
        const name = svc.name || 'unnamed';
        const serverName = c.user ? `${c.user}.${name}` : name;
        lines.push('');
        lines.push('[[visitors]]');
        lines.push(`name = ${tomlValue(name + '-visitor')}`);
        lines.push('type = "stcp"');
        if (svc.secretKey) {
            lines.push(`secretKey = ${tomlValue(svc.secretKey)}`);
        }
        lines.push(`serverName = ${tomlValue(serverName)}`);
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
    if (fieldId.startsWith('frps')) {
        onFrpsInput();
    }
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
            // 兼容旧格式（扁平 state）和新格式
            if (parsed.frps) {
                Object.assign(state.frps, parsed.frps);
                Object.assign(state.frpc, parsed.frpc);
                state.services = parsed.services || [];
            } else {
                // 旧格式迁移
                state.frps.bindPort = parsed.bindPort || 7000;
                state.frps.authToken = parsed.authToken || '';
                state.frpc.serverAddr = parsed.serverAddr || '';
                state.frpc.serverPort = parsed.bindPort || 7000;
                state.services = parsed.services || [];
            }
            serviceIdCounter = state.services.length > 0
                ? Math.max(...state.services.map(s => s.id))
                : 0;
            // 为旧服务补充新字段
            state.services.forEach(s => {
                s.useEncryption = s.useEncryption ?? true;
                s.useCompression = s.useCompression ?? true;
                s.allowUsers = s.allowUsers ?? '*';
            });
        }
    } catch (e) {
        console.warn('加载配置失败:', e);
    }
}

// ========== 清空 ==========

function clearAll() {
    if (!confirm('确定清空所有配置？')) return;
    state.frps = { ...DEFAULTS.frps };
    state.frpc = { ...DEFAULTS.frpc };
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
