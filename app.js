// ========== 默认值 ==========

const PRESET_FRPC_WEB = 'frpc-web-config';

const DEFAULTS_FRPS = {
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
};

function createDefaultFrpcInstance(user = '') {
    return {
        id: ++frpcIdCounter,
        user,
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
        logMaxDays: 3,
        services: []
    };
}

// ========== 状态管理 ==========

const state = {
    frps: { ...DEFAULTS_FRPS },
    serverAddr: '',
    serverPort: 7000,
    frpcList: [],
    activeFrpcId: null
};

let frpcIdCounter = 0;
let serviceIdCounter = 0;

function getActiveFrpc() {
    return state.frpcList.find(f => f.id === state.activeFrpcId);
}

// ========== 初始化 ==========

document.addEventListener('DOMContentLoaded', init);

function init() {
    loadFromStorage();
    if (state.frpcList.length === 0) {
        const inst = createDefaultFrpcInstance('client-1');
        state.frpcList.push(inst);
        state.activeFrpcId = inst.id;
    }
    syncStateToForm();
    renderFrpcTabs();
    syncFrpcWebService();
    renderServices();
    updateOutput();
}

// ========== frps 表单同步 ==========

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
    toggleGroupDisabled('frps-webserver', !f.webServerEnabled);
    toggleGroupDisabled('frps-log', !f.logEnabled);
    saveToStorage();
    updateOutput();
}

// ========== 共享连接配置 ==========

function onConnectionInput() {
    state.serverAddr = document.getElementById('serverAddr').value.trim();
    state.serverPort = parseInt(document.getElementById('serverPort').value) || 7000;
    saveToStorage();
    updateOutput();
}

// ========== frpc 实例管理 ==========

function addFrpc() {
    const idx = state.frpcList.length + 1;
    const inst = createDefaultFrpcInstance(`client-${idx}`);
    state.frpcList.push(inst);
    state.activeFrpcId = inst.id;
    syncFrpcWebService();
    syncStateToForm();
    renderFrpcTabs();
    renderServices();
    saveToStorage();
    updateOutput();
}

function removeFrpc(id) {
    if (state.frpcList.length <= 1) return;
    state.frpcList = state.frpcList.filter(f => f.id !== id);
    if (state.activeFrpcId === id) {
        state.activeFrpcId = state.frpcList[0].id;
    }
    syncStateToForm();
    renderFrpcTabs();
    renderServices();
    saveToStorage();
    updateOutput();
}

function switchFrpc(id) {
    state.activeFrpcId = id;
    syncStateToForm();
    renderFrpcTabs();
    renderServices();
}

function renderFrpcTabs() {
    const container = document.getElementById('frpcTabs');
    if (!container) return;
    container.innerHTML = state.frpcList.map(f => {
        const active = f.id === state.activeFrpcId;
        return `<span class="frpc-tab${active ? ' active' : ''}" onclick="switchFrpc(${f.id})">
            ${escHtml(f.user || '新客户端')}
            ${state.frpcList.length > 1 ? `<button class="frpc-tab-del" data-frpc-id="${f.id}" onclick="event.stopPropagation(); onFrpcTabDel(this, ${f.id})" title="删除">×</button>` : ''}
        </span>`;
    }).join('') + `<button class="frpc-tab-add" onclick="addFrpc()">+</button>`;
}

function onFrpcTabDel(btn, id) {
    const inst = state.frpcList.find(f => f.id === id);
    if (!inst) return;
    const name = inst.user || '新客户端';

    const overlay = document.createElement('div');
    overlay.className = 'confirm-overlay';
    overlay.innerHTML = `
        <div class="confirm-box card">
            <h2>确认删除</h2>
            <p>即将删除客户端 <strong>${escHtml(name)}</strong> 及其所有服务，此操作不可恢复。</p>
            <p>请输入 <strong>${escHtml(name)}</strong> 以确认删除：</p>
            <input type="text" id="confirmDeleteInput" placeholder="${escAttr(name)}" autofocus>
            <div class="confirm-actions">
                <button class="btn-secondary" onclick="this.closest('.confirm-overlay').remove()">取消</button>
                <button class="btn-danger" id="confirmDeleteBtn" disabled>删除</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);

    const input = overlay.querySelector('#confirmDeleteInput');
    const delBtn = overlay.querySelector('#confirmDeleteBtn');
    input.addEventListener('input', () => {
        delBtn.disabled = input.value.trim() !== name;
    });
    delBtn.addEventListener('click', () => {
        overlay.remove();
        removeFrpc(id);
    });
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.remove();
    });
}

function onFrpcInput() {
    const c = getActiveFrpc();
    if (!c) return;
    c.user = document.getElementById('frpcUser').value.trim();
    const svcTitle = document.getElementById('servicesTitle');
    if (svcTitle) svcTitle.textContent = c.user ? `STCP 服务 (${c.user})` : 'STCP 服务';
    renderFrpcTabs();
    saveToStorage();
    updateOutput();
}

function onFrpcAdvancedInput() {
    const c = getActiveFrpc();
    if (!c) return;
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
    toggleGroupDisabled('frpc-webserver', !c.webServerEnabled);
    toggleGroupDisabled('frpc-log', !c.logEnabled);
    syncFrpcWebService();
    renderServices();
    saveToStorage();
    updateOutput();
}

// ========== 预置服务：frpc web 面板 ==========

function syncFrpcWebService() {
    const c = getActiveFrpc();
    if (!c) return;
    const existing = c.services.find(s => s.name === PRESET_FRPC_WEB);
    if (c.webServerEnabled) {
        const port = c.webServerPort || 7400;
        if (existing) {
            existing.localPort = port;
        } else {
            c.services.push({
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
            c.services = c.services.filter(s => s.name !== PRESET_FRPC_WEB);
        }
    }
}

// ========== 表单同步 ==========

function toggleGroupDisabled(group, disabled) {
    document.querySelectorAll(`[data-group="${group}"]`).forEach(el => el.disabled = disabled);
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
    toggleGroupDisabled('frps-webserver', !f.webServerEnabled);
    toggleGroupDisabled('frps-log', !f.logEnabled);

    document.getElementById('serverAddr').value = state.serverAddr;
    document.getElementById('serverPort').value = state.serverPort;

    const c = getActiveFrpc();
    if (c) {
        document.getElementById('frpcUser').value = c.user;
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
        toggleGroupDisabled('frpc-webserver', !c.webServerEnabled);
        toggleGroupDisabled('frpc-log', !c.logEnabled);

        const svcTitle = document.getElementById('servicesTitle');
        if (svcTitle) svcTitle.textContent = c.user ? `STCP 服务 (${c.user})` : 'STCP 服务';
    }
}

// ========== 服务管理 ==========

function addService() {
    const c = getActiveFrpc();
    if (!c) return;
    c.services.push({
        id: ++serviceIdCounter,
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
    const c = getActiveFrpc();
    if (!c) return;
    c.services = c.services.filter(s => s.id !== id);
    renderServices();
    saveToStorage();
    updateOutput();
}

function updateServiceBrief(id) {
    const c = getActiveFrpc();
    if (!c) return;
    const card = document.querySelector(`.service-card[data-id="${id}"]`);
    if (!card) return;
    const svc = c.services.find(s => s.id === id);
    if (!svc) return;
    const text = card.querySelector('.brief-text');
    if (text) text.textContent = `${svc.localIP}:${svc.localPort || '?'} → ${svc.visitorPort || '?'}`;
    const enc = card.querySelector('.emoji-enc');
    if (enc) enc.textContent = svc.useEncryption ? '🔒' : '🔓';
    const comp = card.querySelector('.emoji-comp');
    if (comp) comp.textContent = svc.useCompression ? '📦' : '📄';
}

function updateServiceField(id, field, value) {
    const c = getActiveFrpc();
    if (!c) return;
    const svc = c.services.find(s => s.id === id);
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
    const c = getActiveFrpc();
    const container = document.getElementById('servicesList');
    if (!c || c.services.length === 0) {
        container.innerHTML = '<p class="empty-hint">暂无服务，点击上方按钮添加</p>';
        return;
    }

    container.innerHTML = c.services.map(s => `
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
            addr: f.webServerAddr, port: f.webServerPort,
            user: f.webServerUser, password: f.webServerPassword
        });
    }
    if (f.logEnabled) {
        appendLog(lines, { to: f.logTo, level: f.logLevel, maxDays: f.logMaxDays });
    }
    return lines.join('\n');
}

function generateFrpcServerToml(inst) {
    const f = state.frps;
    let lines = [];
    if (inst.user) {
        lines.push(`user = ${tomlValue(inst.user)}`);
    }
    lines.push(`serverAddr = ${tomlValue(state.serverAddr || 'x.x.x.x')}`);
    lines.push(`serverPort = ${state.serverPort}`);
    lines.push(`auth.method = ${tomlValue(f.authMethod)}`);
    if (f.authToken) {
        lines.push(`auth.token = ${tomlValue(f.authToken)}`);
    }
    lines.push(`transport.tls.enable = ${tomlBool(inst.tlsEnable)}`);
    if (inst.proxyURL) {
        lines.push(`transport.proxyURL = ${tomlValue(inst.proxyURL)}`);
    }
    if (inst.webServerEnabled) {
        appendWebServer(lines, 'webServer', {
            addr: inst.webServerAddr, port: inst.webServerPort,
            user: inst.webServerUser, password: inst.webServerPassword
        });
    }
    if (inst.logEnabled) {
        appendLog(lines, { to: inst.logTo, level: inst.logLevel, maxDays: inst.logMaxDays });
    }
    for (const svc of inst.services) {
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
    let lines = [];
    lines.push(`serverAddr = ${tomlValue(state.serverAddr || 'x.x.x.x')}`);
    lines.push(`serverPort = ${state.serverPort}`);
    lines.push(`auth.method = ${tomlValue(f.authMethod)}`);
    if (f.authToken) {
        lines.push(`auth.token = ${tomlValue(f.authToken)}`);
    }
    for (const inst of state.frpcList) {
        for (const svc of inst.services) {
            const name = svc.name || 'unnamed';
            const serverName = inst.user ? `${inst.user}.${name}` : name;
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
    }
    return lines.join('\n');
}

// ========== 输出渲染 ==========

function updateOutput() {
    const tabsContainer = document.getElementById('outputTabs');
    const panesContainer = document.getElementById('outputPanes');

    const tabs = [{ key: 'frps', label: 'frps.toml', hint: '服务器' }];
    state.frpcList.forEach(inst => {
        const name = inst.user || 'unnamed';
        tabs.push({ key: `frpc-server-${inst.id}`, label: `frpc-${name}.toml`, hint: name });
    });
    tabs.push({ key: 'frpc-visitor', label: 'frpc-visitor.toml', hint: '访问端' });

    tabsContainer.innerHTML = tabs.map((t, i) => `
        <button class="tab${i === 0 ? ' active' : ''}" data-tab="${t.key}" onclick="switchTab('${t.key}')">
            ${t.label}
            <span class="tab-label">${escHtml(t.hint)}</span>
        </button>
    `).join('');

    panesContainer.innerHTML = tabs.map((t, i) => {
        let content = '';
        let deployHint = '';
        if (t.key === 'frps') {
            content = generateFrpsToml();
            deployHint = '部署到公网服务器';
        } else if (t.key === 'frpc-visitor') {
            content = generateFrpcVisitorToml();
            deployHint = '部署到需要访问服务的机器';
        } else {
            const inst = state.frpcList.find(f => `frpc-server-${f.id}` === t.key);
            content = inst ? generateFrpcServerToml(inst) : '';
            deployHint = `部署到 ${inst ? escHtml(inst.user || 'unnamed') : ''} 机器`;
        }
        return `
            <div class="tab-pane${i === 0 ? ' active' : ''}" id="pane-${t.key}">
                <div class="pane-header">
                    <span class="deploy-hint">${deployHint}</span>
                    <div class="pane-actions">
                        <button class="btn-small" onclick="copyConfig('${t.key}')">复制</button>
                        <button class="btn-small" onclick="downloadConfig('${t.key}')">下载</button>
                    </div>
                </div>
                <pre><code>${highlightToml(escHtml(content))}</code></pre>
            </div>
        `;
    }).join('');
}

// ========== 标签页切换 ==========

function switchTab(tab) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    const tabEl = document.querySelector(`[data-tab="${tab}"]`);
    const paneEl = document.getElementById(`pane-${tab}`);
    if (tabEl) tabEl.classList.add('active');
    if (paneEl) paneEl.classList.add('active');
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

function getConfigContent(key) {
    if (key === 'frps') return generateFrpsToml();
    if (key === 'frpc-visitor') return generateFrpcVisitorToml();
    const inst = state.frpcList.find(f => `frpc-server-${f.id}` === key);
    return inst ? generateFrpcServerToml(inst) : '';
}

function getConfigFilename(key) {
    if (key === 'frps') return 'frps.toml';
    if (key === 'frpc-visitor') return 'frpc-visitor.toml';
    const inst = state.frpcList.find(f => `frpc-server-${f.id}` === key);
    return inst ? `frpc-${inst.user || 'server'}.toml` : 'frpc-server.toml';
}

function copyConfig(key) {
    const text = getConfigContent(key);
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

function downloadConfig(key) {
    const text = getConfigContent(key);
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = getConfigFilename(key);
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
            if (parsed.frpcList) {
                // 新格式
                Object.assign(state.frps, parsed.frps);
                state.serverAddr = parsed.serverAddr || '';
                state.serverPort = parsed.serverPort || 7000;
                state.frpcList = parsed.frpcList || [];
                state.activeFrpcId = parsed.activeFrpcId;
            } else if (parsed.frps) {
                // 旧格式：frpc + services
                Object.assign(state.frps, parsed.frps);
                const inst = createDefaultFrpcInstance(parsed.frpc?.user || '');
                Object.assign(inst, parsed.frpc);
                inst.id = ++frpcIdCounter;
                inst.services = parsed.services || [];
                state.serverAddr = parsed.frpc?.serverAddr || '';
                state.serverPort = parsed.frpc?.serverPort || 7000;
                state.frpcList = [inst];
                state.activeFrpcId = inst.id;
            } else {
                // 最旧格式
                state.frps.bindPort = parsed.bindPort || 7000;
                state.frps.authToken = parsed.authToken || '';
                state.serverAddr = parsed.serverAddr || '';
                state.serverPort = parsed.bindPort || 7000;
                const inst = createDefaultFrpcInstance();
                inst.services = parsed.services || [];
                state.frpcList = [inst];
                state.activeFrpcId = inst.id;
            }
            // 重建计数器
            frpcIdCounter = Math.max(frpcIdCounter, ...state.frpcList.map(f => f.id));
            state.frpcList.forEach(inst => {
                inst.services.forEach(s => {
                    s.useEncryption = s.useEncryption ?? true;
                    s.useCompression = s.useCompression ?? true;
                    s.allowUsers = s.allowUsers ?? '*';
                    serviceIdCounter = Math.max(serviceIdCounter, s.id);
                });
            });
        }
    } catch (e) {
        console.warn('加载配置失败:', e);
    }
}

// ========== 清空 ==========

function clearAll() {
    if (!confirm('确定清空所有配置？')) return;
    state.frps = { ...DEFAULTS_FRPS };
    state.serverAddr = '';
    state.serverPort = 7000;
    state.frpcList = [];
    state.activeFrpcId = null;
    frpcIdCounter = 0;
    serviceIdCounter = 0;
    const inst = createDefaultFrpcInstance('client-1');
    state.frpcList.push(inst);
    state.activeFrpcId = inst.id;
    syncStateToForm();
    renderFrpcTabs();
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

function highlightToml(html) {
    // 先保护已有 HTML 实体，避免正则误匹配
    const tokens = [];
    let idx = 0;
    html = html.replace(/&[a-z]+;|&#\d+;/g, m => {
        tokens.push(m);
        return `\x00T${idx++}\x00`;
    });

    // 注释
    html = html.replace(/(#.*)/g, '<span class="hl-comment">$1</span>');
    // 段落头 [[...]]
    html = html.replace(/(\[\[.*?\]\])/g, '<span class="hl-section">$1</span>');
    // 布尔值
    html = html.replace(/\b(true|false)\b/g, '<span class="hl-bool">$1</span>');
    // 字符串 "..."
    html = html.replace(/(&quot;.*?&quot;)/g, '<span class="hl-string">$1</span>');
    // 数字（独立的数字，不在标签内）
    html = html.replace(/(?<![a-zA-Z"-])\b(\d+)\b/g, '<span class="hl-number">$1</span>');
    // 键名（xxx.yyy = 之前的部分）
    html = html.replace(/^(\s*)([\w.]+)(\s*=)/gm, '$1<span class="hl-key">$2</span>$3');

    // 恢复保护的实体
    html = html.replace(/\x00T(\d+)\x00/g, (_, i) => tokens[i]);
    return html;
}
