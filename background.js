let mode = 'lightweight';
let headersCache = {};

// Initialize state
chrome.storage.local.get(['mode'], (res) => {
    if (res.mode) mode = res.mode;
});

// Listen for settings changes
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local' && changes.mode) {
        mode = changes.mode.newValue;
        if (mode === 'lightweight') {
            headersCache = {}; // clear cached headers
        }
    }
});

// Cleanup memory
chrome.tabs.onRemoved.addListener((tabId) => {
    delete headersCache[tabId];
});

// Intercept headers
chrome.webRequest.onHeadersReceived.addListener(
    (details) => {
        if (mode === 'background' && details.type === 'main_frame') {
            const formattedHeaders = {};
            details.responseHeaders.forEach(h => {
                formattedHeaders[h.name.toLowerCase()] = h.value;
            });
            headersCache[details.tabId] = {
                url: details.url,
                headers: formattedHeaders
            };
        }
    },
    { urls: ["<all_urls>"] },
    ["responseHeaders", "extraHeaders"]
);

// Serve headers to popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getHeaders' && request.tabId) {
        sendResponse(headersCache[request.tabId] || null);
    }
});
