document.addEventListener('DOMContentLoaded', () => {
    // State
    let releaseNotes = [];
    let activeFilter = 'all';
    let searchQuery = '';
    let selectedText = '';
    let selectedNoteContext = null;

    // DOM Elements
    const feedGrid = document.getElementById('feedGrid');
    const refreshBtn = document.getElementById('refreshBtn');
    const syncIcon = document.getElementById('syncIcon');
    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const filterPills = document.getElementById('filterPills');
    const feedStatus = document.getElementById('feedStatus');
    const statusText = document.getElementById('statusText');
    const lastFetchTimeEl = document.getElementById('lastFetchTime');
    const selectionPopover = document.getElementById('selectionPopover');
    const tweetSelectionBtn = document.getElementById('tweetSelectionBtn');
    const toastContainer = document.getElementById('toastContainer');

    // Modal Elements
    const tweetModal = document.getElementById('tweetModal');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const modalTag = document.getElementById('modalTag');
    const modalDate = document.getElementById('modalDate');
    const tweetTextarea = document.getElementById('tweetTextarea');
    const charCounter = document.getElementById('charCounter');
    const tweetWarning = document.getElementById('tweetWarning');
    const copyTweetBtn = document.getElementById('copyTweetBtn');
    const postTweetBtn = document.getElementById('postTweetBtn');

    // Init
    fetchNotes(false);

    // Event Listeners
    refreshBtn.addEventListener('click', () => fetchNotes(true));
    
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().strip();
        clearSearchBtn.style.display = searchQuery ? 'flex' : 'none';
        renderFeed();
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        renderFeed();
        searchInput.focus();
    });

    filterPills.addEventListener('click', (e) => {
        if (e.target.classList.contains('pill')) {
            // Remove active class from all
            filterPills.querySelectorAll('.pill').forEach(pill => pill.classList.remove('active'));
            // Add active to clicked
            e.target.classList.add('active');
            activeFilter = e.target.dataset.type;
            renderFeed();
        }
    });

    // Close Modal
    closeModalBtn.addEventListener('click', hideModal);
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) hideModal();
    });

    // Text Area Counter
    tweetTextarea.addEventListener('input', updateCharCounter);

    // Copy Tweet
    copyTweetBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(tweetTextarea.value)
            .then(() => {
                showToast('Tweet content copied to clipboard!', 'success');
            })
            .catch(err => {
                showToast('Failed to copy text: ' + err, 'error');
            });
    });

    // Post Tweet
    postTweetBtn.addEventListener('click', () => {
        const text = tweetTextarea.value;
        const twitterUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(twitterUrl, '_blank');
        hideModal();
        showToast('Opened X composer in a new tab!', 'info');
    });

    // Text Selection Event
    document.addEventListener('mouseup', handleTextSelection);
    document.addEventListener('keyup', handleTextSelection);
    
    tweetSelectionBtn.addEventListener('click', () => {
        if (selectedText) {
            openTweetModal(selectedText, selectedNoteContext);
            hideSelectionPopover();
        }
    });

    // Helper: String strip
    String.prototype.strip = function() {
        return this.replace(/^\s+|\s+$/g, '');
    };

    // Fetch Release Notes
    function fetchNotes(force = false) {
        setLoading(true);
        const url = `/api/release-notes${force ? '?refresh=true' : ''}`;
        
        fetch(url)
            .then(res => res.json())
            .then(res => {
                if (res.success) {
                    releaseNotes = res.data;
                    const dateStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                    lastFetchTimeEl.textContent = dateStr;
                    
                    let sourceMsg = "Synced from live Google Cloud feed.";
                    if (res.source === "cache") sourceMsg = "Loaded from system cache.";
                    statusText.textContent = `${res.count} updates loaded successfully. ${sourceMsg}`;
                    
                    showToast('Feed synced successfully!', 'success');
                    renderFeed();
                } else {
                    throw new Error(res.error);
                }
            })
            .catch(err => {
                console.error(err);
                statusText.textContent = "Error syncing release notes.";
                showToast('Failed to sync release notes: ' + err.message, 'error');
                
                // If we have previous data, keep displaying it
                if (releaseNotes.length === 0) {
                    renderEmptyState("Something went wrong while fetching data. Click 'Sync Feed' to try again.");
                }
            })
            .finally(() => {
                setLoading(false);
            });
    }

    // Set Loading State
    function setLoading(isLoading) {
        if (isLoading) {
            refreshBtn.classList.add('syncing');
            refreshBtn.disabled = true;
            statusText.textContent = "Syncing with Google Cloud repository...";
            
            // Show skeletons
            feedGrid.innerHTML = `
                <div class="skeleton-card"></div>
                <div class="skeleton-card"></div>
                <div class="skeleton-card"></div>
            `;
        } else {
            refreshBtn.classList.remove('syncing');
            refreshBtn.disabled = false;
        }
    }

    // Render Feed based on Filters & Search
    function renderFeed() {
        const filtered = releaseNotes.filter(note => {
            // Apply category filter
            const matchesType = activeFilter === 'all' || 
                               (activeFilter === 'Issue' && (note.type === 'Issue' || note.type === 'Fix')) ||
                               note.type.toLowerCase() === activeFilter.toLowerCase();
            
            // Apply search query
            const matchesSearch = !searchQuery || 
                                 note.type.toLowerCase().includes(searchQuery) ||
                                 note.date.toLowerCase().includes(searchQuery) ||
                                 note.content_text.toLowerCase().includes(searchQuery);
            
            return matchesType && matchesSearch;
        });

        if (filtered.length === 0) {
            renderEmptyState("No release notes found matching your search criteria.");
            return;
        }

        feedGrid.innerHTML = '';
        filtered.forEach(note => {
            const card = document.createElement('article');
            card.className = 'card';
            card.dataset.id = note.id;
            card.dataset.date = note.date;
            card.dataset.type = note.type;
            
            const tagClass = getTagClass(note.type);
            
            card.innerHTML = `
                <div>
                    <div class="card-header">
                        <span class="card-tag ${tagClass}">${note.type}</span>
                        <span class="card-date">${note.date}</span>
                    </div>
                    <div class="card-body">
                        ${note.content_html}
                    </div>
                </div>
                <div class="card-footer">
                    <button class="btn-share" title="Share update on X">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path>
                        </svg>
                        <span>Tweet Update</span>
                    </button>
                </div>
            `;

            // Share Button Event
            card.querySelector('.btn-share').addEventListener('click', () => {
                // Prepare a clean tweet template using the update's text content
                const tweetText = `📢 BigQuery ${note.type} (${note.date}):\n\n"${truncateText(note.content_text, 180)}"\n\nDetails: ${note.link} #BigQuery #GoogleCloud`;
                openTweetModal(tweetText, note);
            });

            feedGrid.appendChild(card);
        });
    }

    // Get Class name for category tags
    function getTagClass(type) {
        const t = type.toLowerCase();
        if (t.includes('feature')) return 'feature';
        if (t.includes('announcement')) return 'announcement';
        if (t.includes('issue') || t.includes('fix')) return 'issue';
        if (t.includes('deprecation')) return 'deprecation';
        return 'update';
    }

    // Render Empty State
    function renderEmptyState(message) {
        feedGrid.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" width="48" height="48" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="8" y1="12" x2="16" y2="12"></line>
                </svg>
                <h3>No Updates Found</h3>
                <p>${message}</p>
            </div>
        `;
    }

    // Truncate text utility
    function truncateText(text, limit) {
        if (text.length <= limit) return text;
        return text.substring(0, limit) + '...';
    }

    // Modal Controllers
    function openTweetModal(text, note) {
        if (note) {
            modalTag.textContent = note.type;
            modalTag.className = `preview-tag ${getTagClass(note.type)}`;
            modalDate.textContent = note.date;
        } else {
            modalTag.textContent = "Selection";
            modalTag.className = "preview-tag update";
            modalDate.textContent = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
        }
        
        tweetTextarea.value = text;
        tweetModal.classList.add('open');
        updateCharCounter();
        tweetTextarea.focus();
    }

    function hideModal() {
        tweetModal.classList.remove('open');
    }

    function updateCharCounter() {
        const count = tweetTextarea.value.length;
        charCounter.textContent = `${count} / 280`;
        
        if (count > 280) {
            charCounter.className = 'char-counter danger';
            tweetWarning.style.display = 'flex';
        } else if (count > 250) {
            charCounter.className = 'char-counter warning';
            tweetWarning.style.display = 'none';
        } else {
            charCounter.className = 'char-counter';
            tweetWarning.style.display = 'none';
        }
    }

    // Text Selection Popover Handler
    function handleTextSelection(e) {
        // Don't trigger when clicking inside the popover itself
        if (selectionPopover.contains(e.target)) return;

        const selection = window.getSelection();
        const text = selection.toString().strip();

        if (!text || text.length < 5) {
            hideSelectionPopover();
            return;
        }

        // Check if the selection is inside a card body
        let node = selection.anchorNode;
        let isInsideCardBody = false;
        let cardEl = null;

        while (node) {
            if (node.classList && node.classList.contains('card-body')) {
                isInsideCardBody = true;
                cardEl = node.closest('.card');
                break;
            }
            node = node.parentNode;
        }

        if (!isInsideCardBody || !cardEl) {
            hideSelectionPopover();
            return;
        }

        // Store active selected text and card context
        selectedText = `📢 BigQuery ${cardEl.dataset.type} Highlight:\n\n"${truncateText(text, 180)}"\n\n#BigQuery #GoogleCloud`;
        selectedNoteContext = {
            type: cardEl.dataset.type,
            date: cardEl.dataset.date
        };

        // Position popover above the selection
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();

        selectionPopover.style.top = `${rect.top + window.scrollY}px`;
        selectionPopover.style.left = `${rect.left + rect.width / 2 + window.scrollX}px`;
        selectionPopover.style.display = 'block';
    }

    function hideSelectionPopover() {
        selectionPopover.style.display = 'none';
        selectedText = '';
        selectedNoteContext = null;
    }

    // Toast Notification Creator
    function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        let icon = '';
        if (type === 'success') {
            icon = `<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
        } else if (type === 'error') {
            icon = `<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
        } else {
            icon = `<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
        }

        toast.innerHTML = `${icon}<span>${message}</span>`;
        toastContainer.appendChild(toast);

        // Auto remove toast
        setTimeout(() => {
            toast.classList.add('hide');
            toast.addEventListener('animationend', () => {
                toast.remove();
            });
        }, 3000);
    }
});
