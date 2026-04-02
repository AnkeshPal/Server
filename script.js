// 1. CONFIGURATION - REPLACE WITH YOUR RENDER URL
const API_BASE_URL = "https://home-server-sru8.onrender.com"; 

let currentPath = "/mnt/sda1"; 

// 2. Core Loader
async function loadFiles(path = currentPath) {
    currentPath = path;
    const listElement = document.getElementById('fileList');
    const status = document.getElementById('status');
    const selectAllBox = document.getElementById('selectAll');
    
    if (selectAllBox) selectAllBox.checked = false;
    status.innerHTML = `<span class="loading-pulse">🔄 Syncing: ${path}</span>`;

    try {
        // Updated to use Absolute URL for GitHub Pages compatibility
        const response = await fetch(`${API_BASE_URL}/api/files?path=${encodeURIComponent(path)}`);
        const files = await response.json();
        
        listElement.innerHTML = '';

        if (path !== "/mnt/sda1") {
            const parentPath = path.split('/').slice(0, -1).join('/') || "/mnt/sda1";
            listElement.innerHTML += `
                <tr class="back-row">
                    <td></td>
                    <td colspan="3" onclick="loadFiles('${parentPath}')" style="cursor:pointer;">⬅️ .. (Parent Directory)</td>
                </tr>`;
        }

        files.forEach(file => {
            const isFolder = file.type === 2;
            const fullPath = `${path}/${file.name}`;
            
            listElement.innerHTML += `
                <tr class="file-row">
                    <td><input type="checkbox" class="file-checkbox" value="${fullPath}" onchange="updateToolbar()"></td>
                    <td class="${isFolder ? 'folder' : 'file'}" onclick="${isFolder ? `loadFiles('${fullPath}')` : `downloadFile('${fullPath}')`}" style="cursor:pointer;">
                        ${isFolder ? '📁' : '📄'} ${file.name}
                    </td>
                    <td>${isFolder ? 'Folder' : 'File'}</td>
                    <td>${file.size > 0 ? (file.size / 1048576).toFixed(2) : '--'}</td>
                </tr>`;
        });

        status.innerText = `Location: ${path}`;
        updateToolbar();
    } catch (err) {
        status.innerText = "Offline: " + err.message;
    }
}

// 3. Action Handlers (Refreshes on success)
async function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('path', currentPath);
    document.getElementById('status').innerText = "📤 Uploading...";
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/upload`, { method: 'POST', body: formData });
        if (response.ok) {
            event.target.value = ''; 
            loadFiles(); 
        }
    } catch (err) { alert("Upload failed"); }
}

async function createNewFolder() {
    const folderName = prompt("Enter new folder name:");
    if (!folderName) return;

    try {
        const response = await fetch(`${API_BASE_URL}/api/mkdir`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: `${currentPath}/${folderName}` })
        });
        if (response.ok) loadFiles(); 
    } catch (err) { alert("Failed to create folder"); }
}

async function deleteSelected() {
    const selected = Array.from(document.querySelectorAll('.file-checkbox:checked')).map(cb => cb.value);
    if (!confirm(`Delete ${selected.length} items?`)) return;

    try {
        const response = await fetch(`${API_BASE_URL}/api/delete`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paths: selected })
        });
        if (response.ok) loadFiles(); 
    } catch (err) { alert("Delete failed"); }
}

// 4. Helpers
function updateToolbar() {
    const count = document.querySelectorAll('.file-checkbox:checked').length;
    document.getElementById('deleteSelectedBtn').disabled = count === 0;
    document.getElementById('downloadSelectedBtn').disabled = count === 0;
}

function toggleSelectAll(master) {
    document.querySelectorAll('.file-checkbox').forEach(cb => cb.checked = master.checked);
    updateToolbar();
}

function downloadFile(path) {
    window.location.href = `${API_BASE_URL}/api/download?path=${encodeURIComponent(path)}`;
}

function downloadSelected() {
    const selected = Array.from(document.querySelectorAll('.file-checkbox:checked')).map(cb => cb.value);
    selected.forEach((path, index) => {
        setTimeout(() => downloadFile(path), index * 800);
    });
}

// --- 5. SMART AUTO-REFRESH (Every 5 Seconds) ---
setInterval(() => {
    // Only auto-refresh if no checkboxes are checked (user isn't busy)
    const isUserBusy = document.querySelectorAll('.file-checkbox:checked').length > 0;
    if (!isUserBusy) {
        loadFiles(currentPath);
    }
}, 5000);

loadFiles();