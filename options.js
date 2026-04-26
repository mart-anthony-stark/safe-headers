let customHeaders = [];

const modeRadios = document.querySelectorAll('input[name="mode"]');
const newHeaderInput = document.getElementById('new-header-input');
const addHeaderBtn = document.getElementById('add-header-btn');
const headersList = document.getElementById('custom-headers-list');

// Load stored data
document.addEventListener('DOMContentLoaded', async () => {
    const data = await chrome.storage.local.get(['mode', 'customHeaders']);
    
    // Set Mode
    const mode = data.mode || 'lightweight';
    document.querySelector(`input[value="${mode}"]`).checked = true;

    // Set Headers
    if (data.customHeaders) {
        customHeaders = data.customHeaders;
    }
    renderHeaders();
});

// Mode listeners
modeRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
        chrome.storage.local.set({ mode: e.target.value });
        showToast();
    });
});

// Add header listener
addHeaderBtn.addEventListener('click', addHeader);
newHeaderInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addHeader();
});

function addHeader() {
    const val = newHeaderInput.value.trim().toLowerCase();
    if (!val) return;
    
    if (customHeaders.includes(val)) {
        newHeaderInput.value = '';
        return;
    }

    customHeaders.push(val);
    saveHeaders();
    renderHeaders();
    newHeaderInput.value = '';
}

function removeHeader(header) {
    customHeaders = customHeaders.filter(h => h !== header);
    saveHeaders();
    renderHeaders();
}

function saveHeaders() {
    chrome.storage.local.set({ customHeaders });
    showToast();
}

function renderHeaders() {
    headersList.innerHTML = '';
    customHeaders.forEach(h => {
        const li = document.createElement('li');
        
        const span = document.createElement('span');
        span.textContent = h;
        
        const btn = document.createElement('button');
        btn.textContent = 'Remove';
        btn.className = 'delete-btn';
        btn.addEventListener('click', () => removeHeader(h));

        li.appendChild(span);
        li.appendChild(btn);
        headersList.appendChild(li);
    });
}

function showToast() {
    const toast = document.getElementById('status-message');
    toast.classList.remove('hidden');
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 2000);
}
