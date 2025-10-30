// Global state
let currentMarketId = null;
let currentMarketName = null;
let marketCatalogue = {};

// Utility function to show status messages
function showStatus(elementId, message, type) {
    const element = document.getElementById(elementId);
    element.textContent = message;
    element.className = `status-message ${type}`;
    element.style.display = 'block';

    // Auto-hide after 5 seconds
    setTimeout(() => {
        element.style.display = 'none';
    }, 5000);
}

// Authentication
document.getElementById('auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const appKey = document.getElementById('app-key').value;
    const sessionToken = document.getElementById('session-token').value;

    try {
        const response = await fetch('/api/authenticate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ appKey, sessionToken })
        });

        const data = await response.json();

        if (data.success) {
            showStatus('auth-status', 'Authentication successful!', 'success');
            document.getElementById('auth-section').style.display = 'none';
            document.getElementById('main-app').style.display = 'block';
        } else {
            showStatus('auth-status', `Authentication failed: ${data.error}`, 'error');
        }
    } catch (error) {
        showStatus('auth-status', `Error: ${error.message}`, 'error');
    }
});

// Load Account Funds
document.getElementById('load-funds').addEventListener('click', async () => {
    try {
        const response = await fetch('/api/account-funds');
        const data = await response.json();

        if (data.success) {
            const funds = data.funds;
            const infoHtml = `
                <p><strong>Available Balance:</strong> £${funds.availableToBetBalance || 'N/A'}</p>
                <p><strong>Exposure:</strong> £${funds.exposure || 'N/A'}</p>
                <p><strong>Retained Commission:</strong> £${funds.retainedCommission || 'N/A'}</p>
                <p><strong>Discount Rate:</strong> ${funds.discountRate || 'N/A'}%</p>
            `;
            document.getElementById('account-info').innerHTML = infoHtml;
        } else {
            document.getElementById('account-info').innerHTML = `<p class="error">Error: ${data.error}</p>`;
        }
    } catch (error) {
        document.getElementById('account-info').innerHTML = `<p class="error">Error: ${error.message}</p>`;
    }
});

// Load Event Types
document.getElementById('load-events').addEventListener('click', async () => {
    try {
        const response = await fetch('/api/event-types');
        const data = await response.json();

        if (data.success) {
            const eventTypesDiv = document.getElementById('event-types');
            eventTypesDiv.innerHTML = '';

            data.eventTypes.forEach(item => {
                const eventType = item.eventType;
                const marketCount = item.marketCount;

                const card = document.createElement('div');
                card.className = 'event-card';
                card.innerHTML = `
                    <h3>${eventType.name}</h3>
                    <p>ID: ${eventType.id}</p>
                    <p>Markets: ${marketCount}</p>
                `;

                card.addEventListener('click', () => {
                    document.getElementById('event-type-select').value = eventType.id;
                    showStatus('auth-status', `Selected: ${eventType.name}`, 'info');
                });

                eventTypesDiv.appendChild(card);
            });
        } else {
            showStatus('auth-status', `Error loading events: ${data.error}`, 'error');
        }
    } catch (error) {
        showStatus('auth-status', `Error: ${error.message}`, 'error');
    }
});

// Load Markets
document.getElementById('load-markets').addEventListener('click', async () => {
    const eventTypeId = document.getElementById('event-type-select').value;
    const marketType = document.getElementById('market-type').value;
    const country = document.getElementById('country').value;

    try {
        const response = await fetch(`/api/markets?eventTypeId=${eventTypeId}&marketType=${marketType}&country=${country}`);
        const data = await response.json();

        if (data.success) {
            const marketsDiv = document.getElementById('markets-list');
            marketsDiv.innerHTML = '';

            if (data.markets.length === 0) {
                marketsDiv.innerHTML = '<p>No markets found matching the criteria.</p>';
                return;
            }

            data.markets.forEach(market => {
                marketCatalogue[market.marketId] = market;

                const marketDiv = document.createElement('div');
                marketDiv.className = 'market-item';

                const marketStartTime = new Date(market.marketStartTime);
                const eventName = market.event ? market.event.name : 'Unknown Event';

                marketDiv.innerHTML = `
                    <h4>${market.marketName}</h4>
                    <p><strong>Event:</strong> ${eventName}</p>
                    <p><strong>Market ID:</strong> ${market.marketId}</p>
                    <p><strong>Start Time:</strong> ${marketStartTime.toLocaleString()}</p>
                    <p><strong>Runners:</strong> ${market.runners.length}</p>
                `;

                marketDiv.addEventListener('click', () => {
                    // Remove previous selection
                    document.querySelectorAll('.market-item').forEach(item => {
                        item.classList.remove('selected');
                    });

                    marketDiv.classList.add('selected');
                    loadMarketPrices(market.marketId);
                });

                marketsDiv.appendChild(marketDiv);
            });
        } else {
            showStatus('auth-status', `Error loading markets: ${data.error}`, 'error');
        }
    } catch (error) {
        showStatus('auth-status', `Error: ${error.message}`, 'error');
    }
});

// Load Market Prices
async function loadMarketPrices(marketId) {
    currentMarketId = marketId;
    const market = marketCatalogue[marketId];

    try {
        // Show market info
        const marketInfoDiv = document.getElementById('current-market-info');
        marketInfoDiv.innerHTML = `
            <h3>${market.marketName}</h3>
            <p><strong>Market ID:</strong> ${marketId}</p>
        `;

        const response = await fetch(`/api/market-prices?marketId=${marketId}`);
        const data = await response.json();

        if (data.success && data.marketBook.length > 0) {
            const marketBook = data.marketBook[0];
            const pricesDiv = document.getElementById('market-prices');
            pricesDiv.innerHTML = '';

            // Create a map of selection IDs to runner names
            const runnerNames = {};
            market.runners.forEach(runner => {
                runnerNames[runner.selectionId] = runner.runnerName;
            });

            marketBook.runners.forEach(runner => {
                const runnerDiv = document.createElement('div');
                runnerDiv.className = 'runner-item';

                const runnerName = runnerNames[runner.selectionId] || `Selection ${runner.selectionId}`;
                const isActive = runner.status === 'ACTIVE';

                let pricesHtml = '';
                if (isActive && runner.ex) {
                    const backPrices = runner.ex.availableToBack || [];
                    const layPrices = runner.ex.availableToLay || [];

                    const bestBack = backPrices[0] || { price: '-', size: '-' };
                    const bestLay = layPrices[0] || { price: '-', size: '-' };

                    pricesHtml = `
                        <div class="runner-prices">
                            <div class="price-box back" data-price="${bestBack.price}" data-side="BACK" data-selection="${runner.selectionId}" data-name="${runnerName}">
                                <h5>BACK (Bet For)</h5>
                                <div class="price-value">${bestBack.price}</div>
                                <div class="price-size">£${bestBack.size}</div>
                            </div>
                            <div class="price-box lay" data-price="${bestLay.price}" data-side="LAY" data-selection="${runner.selectionId}" data-name="${runnerName}">
                                <h5>LAY (Bet Against)</h5>
                                <div class="price-value">${bestLay.price}</div>
                                <div class="price-size">£${bestLay.size}</div>
                            </div>
                        </div>
                    `;
                } else {
                    pricesHtml = '<p>No prices available (market may be suspended)</p>';
                }

                runnerDiv.innerHTML = `
                    <div class="runner-header">
                        <span class="runner-name">${runnerName}</span>
                        <span class="runner-status ${isActive ? 'active' : 'suspended'}">${runner.status}</span>
                    </div>
                    ${pricesHtml}
                `;

                pricesDiv.appendChild(runnerDiv);
            });

            // Add click handlers for price boxes
            document.querySelectorAll('.price-box').forEach(box => {
                box.addEventListener('click', () => {
                    const price = box.dataset.price;
                    const side = box.dataset.side;
                    const selectionId = box.dataset.selection;
                    const selectionName = box.dataset.name;

                    if (price !== '-') {
                        populateBetForm(marketId, selectionId, selectionName, side, price);
                    }
                });
            });
        } else {
            document.getElementById('market-prices').innerHTML = '<p>No price data available</p>';
        }
    } catch (error) {
        showStatus('auth-status', `Error loading prices: ${error.message}`, 'error');
    }
}

// Populate Bet Form
function populateBetForm(marketId, selectionId, selectionName, side, price) {
    document.getElementById('bet-market-id').value = marketId;
    document.getElementById('bet-selection-id').value = selectionId;
    document.getElementById('bet-selection-name').value = selectionName;
    document.getElementById('bet-side').value = side;
    document.getElementById('bet-price').value = price;

    // Scroll to bet form
    document.getElementById('bet-form').scrollIntoView({ behavior: 'smooth' });
}

// Place Bet
document.getElementById('bet-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const marketId = document.getElementById('bet-market-id').value;
    const selectionId = document.getElementById('bet-selection-id').value;
    const side = document.getElementById('bet-side').value;
    const price = document.getElementById('bet-price').value;
    const size = document.getElementById('bet-size').value;

    if (!marketId || !selectionId) {
        showStatus('bet-result', 'Please select a runner from the market prices above', 'error');
        return;
    }

    if (confirm(`Place ${side} bet of £${size} at odds ${price}?`)) {
        try {
            const response = await fetch('/api/place-bet', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ marketId, selectionId, side, price, size })
            });

            const data = await response.json();

            if (data.success) {
                const result = data.result;
                let message = `Bet Status: ${result.status}\n`;

                if (result.instructionReports && result.instructionReports.length > 0) {
                    const report = result.instructionReports[0];
                    if (report.status === 'SUCCESS') {
                        message += `Bet placed successfully!\nBet ID: ${report.betId}`;
                        showStatus('bet-result', message, 'success');
                    } else {
                        message += `Bet failed: ${report.errorCode}`;
                        showStatus('bet-result', message, 'error');
                    }
                } else {
                    showStatus('bet-result', message, 'info');
                }
            } else {
                showStatus('bet-result', `Error: ${data.error}`, 'error');
            }
        } catch (error) {
            showStatus('bet-result', `Error: ${error.message}`, 'error');
        }
    }
});

// Logout
document.getElementById('logout-btn').addEventListener('click', async () => {
    if (confirm('Are you sure you want to logout?')) {
        try {
            await fetch('/api/logout', { method: 'POST' });
            location.reload();
        } catch (error) {
            alert(`Error logging out: ${error.message}`);
        }
    }
});

// Auto-refresh prices every 5 seconds if a market is selected
setInterval(() => {
    if (currentMarketId) {
        loadMarketPrices(currentMarketId);
    }
}, 5000);
