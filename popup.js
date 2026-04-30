const defaultHeaders = [
    'strict-transport-security',
    'content-security-policy',
    'x-frame-options',
    'x-content-type-options',
    'referrer-policy',
    'permissions-policy',
    'cross-origin-opener-policy',
    'cross-origin-embedder-policy',
    'cross-origin-resource-policy'
];

document.getElementById('settings-btn').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
});

async function init() {
    const { mode = 'lightweight', customHeaders = [] } = await chrome.storage.local.get(['mode', 'customHeaders']);
    document.getElementById('mode-badge').textContent = mode === 'lightweight' ? 'Lightweight Mode' : 'Background Tracking';
    
    // Merge headers
    const allHeadersToCheck = [...new Set([...defaultHeaders, ...customHeaders.map(h => h.toLowerCase())])];

    const scoreBadge = document.getElementById('score-badge');

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url || tab.url.startsWith('chrome://')) {
        document.getElementById('url-display').textContent = 'Cannot check this page.';
        scoreBadge.textContent = 'N/A';
        return;
    }

    document.getElementById('url-display').textContent = tab.url;
    lastResults.url = tab.url;

    let headersMap = {};

    if (mode === 'background') {
        const response = await new Promise(resolve => {
            chrome.runtime.sendMessage({ action: 'getHeaders', tabId: tab.id }, resolve);
        });
        
        if (response && response.headers) {
            headersMap = response.headers;
        } else {
            renderMessage('No request captured. Please reload this page to intercept headers!');
            scoreBadge.textContent = 'N/A';
            return;
        }
    } else {
        // Lightweight mode
        try {
            const res = await fetch(tab.url, { method: 'HEAD' });
            for (let [key, value] of res.headers.entries()) {
                headersMap[key.toLowerCase()] = value;
            }
        } catch (err) {
            renderMessage('Failed to fetch headers: ' + err.message);
            scoreBadge.textContent = 'N/A';
            return;
        }
    }

    renderResults(headersMap, allHeadersToCheck);
}

function renderMessage(msg) {
    const list = document.getElementById('headers-list');
    list.innerHTML = `<li style="padding: 10px; color: var(--error);">${msg}</li>`;
}

const headerMetadata = {
    'strict-transport-security': {
        desc: 'Enforces secure (HTTP over SSL/TLS) connections to the server. Protects against man-in-the-middle attacks.',
        add: 'Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Strict-Transport-Security'
    },
    'content-security-policy': {
        desc: 'Controls resources the user agent is allowed to load. Mitigates XSS and data injection attacks.',
        add: 'Header set Content-Security-Policy "default-src \'self\';"',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy'
    },
    'x-frame-options': {
        desc: 'Indicates whether a browser should be allowed to render a page in a &lt;frame&gt;, &lt;iframe&gt;, &lt;embed&gt; or &lt;object&gt;. Protects against clickjacking.',
        add: 'Header always set X-Frame-Options "SAMEORIGIN"',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Frame-Options'
    },
    'x-content-type-options': {
        desc: 'Stops a browser from trying to MIME-sniff the content type. Forces it to stick with the declared content-type.',
        add: 'Header always set X-Content-Type-Options "nosniff"',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Content-Type-Options'
    },
    'referrer-policy': {
        desc: 'Controls how much referrer information (sent with the Referer header) should be included with requests.',
        add: 'Header always set Referrer-Policy "strict-origin-when-cross-origin"',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Referrer-Policy'
    },
    'permissions-policy': {
        desc: 'Allows a site to control which features and APIs can be used in the browser.',
        add: 'Header always set Permissions-Policy "geolocation=(), microphone=(), camera=()"',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Permissions-Policy'
    },
    'cross-origin-opener-policy': {
        desc: 'Ensures a top-level document does not share a browsing context group with cross-origin documents. Protects against cross-origin attacks.',
        add: 'Header always set Cross-Origin-Opener-Policy "same-origin"',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cross-Origin-Opener-Policy'
    },
    'cross-origin-embedder-policy': {
        desc: 'Prevents a document from loading any cross-origin resources that do not explicitly grant the document permission.',
        add: 'Header always set Cross-Origin-Embedder-Policy "require-corp"',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cross-Origin-Embedder-Policy'
    },
    'cross-origin-resource-policy': {
        desc: 'Conveys a desire that the browser blocks no-cors cross-origin/cross-site requests to the given resource.',
        add: 'Header always set Cross-Origin-Resource-Policy "same-origin"',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cross-Origin-Resource-Policy'
    }
};

const headerWeights = {
    'strict-transport-security': 2.0,
    'content-security-policy': 2.0,
    'x-frame-options': 1.5,
    'x-content-type-options': 1.0,
    'referrer-policy': 1.0,
    'permissions-policy': 1.0,
    'cross-origin-opener-policy': 0.5,
    'cross-origin-embedder-policy': 0.5,
    'cross-origin-resource-policy': 0.5
};

let lastResults = { url: '', items: [] };

function stripHtml(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
}

function buildCopyText(items, missingOnly) {
    const filtered = missingOnly ? items.filter(i => !i.present) : items;
    if (filtered.length === 0) return missingOnly ? 'No missing security headers — all good!' : '';

    const lines = [];
    lines.push(`SafeHeaders Report${lastResults.url ? ' — ' + lastResults.url : ''}`);
    lines.push(missingOnly ? 'Missing Security Headers:' : 'All Security Headers:');
    lines.push('');

    filtered.forEach(item => {
        lines.push(`[${item.present ? 'PRESENT' : 'MISSING'}] ${item.name}`);
        if (item.desc) lines.push(`  Description: ${item.desc}`);
        if (item.present && item.value) lines.push(`  Current Value: ${item.value}`);
        if (item.add) lines.push(`  Recommended: ${item.add}`);
        lines.push('');
    });

    return lines.join('\n').trim();
}

async function copyToClipboard(text, feedbackMsg) {
    const feedback = document.getElementById('copy-feedback');
    try {
        await navigator.clipboard.writeText(text);
        feedback.textContent = feedbackMsg;
        feedback.className = 'copy-feedback success';
    } catch (err) {
        feedback.textContent = 'Copy failed';
        feedback.className = 'copy-feedback error';
    }
    setTimeout(() => {
        feedback.textContent = '';
        feedback.className = 'copy-feedback';
    }, 2000);
}

document.getElementById('copy-all-btn').addEventListener('click', () => {
    const text = buildCopyText(lastResults.items, false);
    if (!text) return;
    copyToClipboard(text, 'Copied all!');
});

document.getElementById('copy-missing-btn').addEventListener('click', () => {
    const text = buildCopyText(lastResults.items, true);
    if (!text) return;
    copyToClipboard(text, 'Copied missing!');
});

function renderResults(headersMap, headersToCheck) {
    const list = document.getElementById('headers-list');
    list.innerHTML = '';

    let earnedWeight = 0;
    let totalWeight = 0;
    lastResults.items = [];

    headersToCheck.forEach(h => {
        const val = headersMap[h];
        const presents = !!val;
        
        const weight = headerWeights[h] || 1.0;
        totalWeight += weight;

        if (presents) earnedWeight += weight;

        // simple evaluation
        let statusCls = 'error';
        let statusText = 'Missing';

        if (presents) {
            statusCls = 'success';
            statusText = 'Present';
        }

        const metaForCopy = headerMetadata[h];
        lastResults.items.push({
            name: h,
            present: presents,
            value: val || '',
            desc: metaForCopy ? stripHtml(metaForCopy.desc) : '',
            add: metaForCopy ? metaForCopy.add : ''
        });

        const li = document.createElement('li');
        li.className = `header-item ${statusCls}`;
        
        const meta = headerMetadata[h];
        
        const itemTop = document.createElement('div');
        itemTop.className = 'item-top';
        itemTop.innerHTML = `
            <div style="display: flex; align-items: center; gap: 8px;">
                <span class="expand-icon">▶</span>
                <span class="header-name">${h}</span>
            </div>
            <span class="header-status">${statusText}</span>
        `;
        
        itemTop.addEventListener('click', () => {
            li.classList.toggle('expanded');
        });

        li.appendChild(itemTop);

        if (presents) {
            const valDiv = document.createElement('div');
            valDiv.className = 'header-value';
            valDiv.textContent = val;
            li.appendChild(valDiv);
        }

        const metaDiv = document.createElement('div');
        metaDiv.className = 'meta-section';
        metaDiv.innerHTML = meta ? `
            <p><strong>About:</strong> ${meta.desc}</p>
            <div class="code-block">
                <span><strong>How to add (Apache):</strong></span>
                <code>${meta.add}</code>
            </div>
            <a href="${meta.url}" target="_blank" class="ref-link">Read more on MDN</a>
        ` : `<p>No description available for customized header.</p>`;
        
        li.appendChild(metaDiv);
        list.appendChild(li);
    });

    let scoreText = 'N/A';
    let percentage = 0;

    if (totalWeight > 0) {
        percentage = (earnedWeight / totalWeight) * 100;
        const outOf10 = (earnedWeight / totalWeight) * 10;
        scoreText = outOf10.toFixed(1);
    }

    const scoreBadge = document.getElementById('score-badge');
    scoreBadge.textContent = scoreText;
    scoreBadge.className = 'score-badge';
    if (percentage >= 80) scoreBadge.classList.add('score-excellent');
    else if (percentage >= 50) scoreBadge.classList.add('score-good');
    else if (percentage >= 20) scoreBadge.classList.add('score-fair');
    else scoreBadge.classList.add('score-poor');
}

init();
