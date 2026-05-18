// Global Game namespace
window.Game = window.Game || {};

/**
 * UIManager - Bridge between DOM overlays, CSS, and Canvas Gameplay.
 * Handles transitions, buttons, save-slot cards, level-up popups and day summaries.
 */
Game.UIManager = {
    activeStation: 'order', // order, grill, build
    selectedTicket: null,    // Ticket order currently highlighted on screen

    /**
     * Connects all HTML buttons, slot listeners, and registers HUD events.
     */
    init: function() {
        // Station Button Listeners
        document.getElementById('btn-station-order').addEventListener('click', () => this.switchStation('order'));
        document.getElementById('btn-station-grill').addEventListener('click', () => this.switchStation('grill'));
        document.getElementById('btn-station-build').addEventListener('click', () => this.switchStation('build'));

        // Side Floating Station Tabs Listeners
        document.getElementById('side-btn-station-order').addEventListener('click', () => this.switchStation('order'));
        document.getElementById('side-btn-station-grill').addEventListener('click', () => this.switchStation('grill'));
        document.getElementById('side-btn-station-build').addEventListener('click', () => this.switchStation('build'));

        // Main Menu Slot Actions
        document.getElementById('btn-play-1').addEventListener('click', () => this.startSlot(1));
        document.getElementById('btn-del-1').addEventListener('click', (e) => {
            e.stopPropagation();
            this.deleteSlot(1);
        });

        // Volume Toggle
        document.getElementById('btn-mute').addEventListener('click', () => this.toggleMute());

        // Pause Button & Overlay Button Listeners
        document.getElementById('btn-pause').addEventListener('click', () => {
            if (Game.GameManager) Game.GameManager.togglePause();
        });
        document.getElementById('btn-pause-resume').addEventListener('click', () => {
            if (Game.GameManager) Game.GameManager.togglePause();
        });
        document.getElementById('btn-pause-restart').addEventListener('click', () => {
            if (Game.GameManager) {
                Game.GameManager.togglePause(); // resume first
                this.startSlot(Game.GameManager.activeSlotNum); // restarts day
            }
        });
        document.getElementById('btn-pause-menu').addEventListener('click', () => {
            if (Game.GameManager) {
                Game.GameManager.togglePause();
                Game.GameManager.isPlaying = false;
                
                // Hide HUD, Station bar, and side tabs
                document.getElementById('hud-bar').classList.add('hidden');
                document.getElementById('station-bar').classList.add('hidden');
                document.getElementById('side-station-tabs').classList.add('hidden');
                document.getElementById('menu-screen').classList.remove('hidden');
                
                // Hide active order bubble
                document.getElementById('order-speech-bubble').classList.add('hidden');
                this.updateMenuSlots();
            }
        });

        // Credits Modal
        document.getElementById('btn-credits').addEventListener('click', () => this.showModal('credits-modal'));
        document.getElementById('btn-credits-close').addEventListener('click', () => this.hideModal('credits-modal'));

        // Next Day Button
        document.getElementById('btn-next-day').addEventListener('click', () => this.nextDay());

        // Review Screen Continue Button
        document.getElementById('btn-review-continue').addEventListener('click', () => {
            Game.SoundManager.playFlip();
            document.getElementById('review-screen').classList.add('hidden');
            this.switchStation('order');
        });

        // Rank Up Close Button
        document.getElementById('btn-rankup-close').addEventListener('click', () => this.closeRankUp());

        // Initial menu slots render
        this.updateMenuSlots();
    },

    /**
     * Switches visual gameplay stations (Order, Grill, Build).
     */
    switchStation: function(stationId) {
        if (!Game.GameManager.isPlaying) return;

        // Sound effect
        Game.SoundManager.playFlip();

        this.activeStation = stationId;

        // Update active class in switcher buttons
        document.querySelectorAll('.station-btn').forEach(btn => btn.classList.remove('active'));
        if (document.getElementById(`btn-station-${stationId}`)) {
            document.getElementById(`btn-station-${stationId}`).classList.add('active');
        }

        // Update active class in side switcher tabs
        document.querySelectorAll('.side-tab-btn').forEach(btn => btn.classList.remove('active'));
        if (document.getElementById(`side-btn-station-${stationId}`)) {
            document.getElementById(`side-btn-station-${stationId}`).classList.add('active');
        }

        // Notify GameManager to adjust internal render logic
        if (Game.GameManager) {
            Game.GameManager.setStation(stationId);
        }
    },

    /**
     * Redraws the Save slots cards listing.
     */
    updateMenuSlots: function() {
        const statsEl = document.getElementById('slot-1-stats');
        const delBtn = document.getElementById('btn-del-1');
        
        statsEl.textContent = Game.SaveSystem.getStats(1);
        
        if (Game.SaveSystem.exists(1)) {
            delBtn.classList.remove('hidden');
        } else {
            delBtn.classList.add('hidden');
        }
    },

    /**
     * Start playing selected slot number.
     */
    startSlot: function(slotNum) {
        // Initialize synthesized audio on user tap
        Game.SoundManager.init();
        Game.SoundManager.playVictory();

        // Hide Menu Screen
        document.getElementById('menu-screen').classList.add('hidden');

        // Load or create profile
        Game.GameManager.startNewGame(slotNum);
    },

    /**
     * Delete slot confirmation.
     */
    deleteSlot: function(slotNum) {
        if (confirm('¿Estás seguro de que deseas borrar este perfil? Todo el progreso se perderá permanentemente.')) {
            Game.SaveSystem.delete(slotNum);
            this.updateMenuSlots();
            Game.SoundManager.playPour(); // splash sound feedback
        }
    },

    /**
     * Updates HUD indicators (Money, Day, XP Bar).
     */
    updateHUD: function(profile) {
        document.getElementById('hud-day').textContent = profile.day;
        document.getElementById('hud-money').textContent = `$${profile.money.toFixed(2)}`;

        // Rank Title
        document.getElementById('hud-rank-badge').textContent = profile.rank;
        const title = Game.RankSystem.getTitle(profile.rank);
        document.getElementById('hud-rank-title').textContent = title;

        // Progress Bar Fill
        const needed = Game.RankSystem.getXpNeededForNextRank(profile.rank);
        const ratio = Math.min(1.0, profile.xp / needed) * 100;
        document.getElementById('hud-rank-progress').style.width = `${ratio}%`;
    },

    /**
     * Toggles mute state and updates DOM button label.
     */
    toggleMute: function() {
        const isMuted = Game.SoundManager.toggleMute();
        const btn = document.getElementById('btn-mute');
        btn.textContent = isMuted ? 'SONIDO: DESACTIVADO' : 'SONIDO: ACTIVADO';
        Game.SoundManager.playFlip();
    },

    /**
     * Appends a new physical ticket card to the sliding Ticket Rack.
     */
    addTicketToRack: function(order) {
        const rack = document.getElementById('ticket-rack');
        
        const ticketDiv = document.createElement('div');
        ticketDiv.className = 'hud-ticket';
        ticketDiv.id = `rack-ticket-${order.customerId}`;
        
        // Add ticket inner HTML (styled mini representation)
        const customerColor = Game.Customer.getProfileColor(order.customerId);
        ticketDiv.style.borderTop = `6px solid ${customerColor}`;
        
        ticketDiv.innerHTML = `
            <span class="hud-ticket-name">${order.customerId.toUpperCase()}</span>
            <span class="hud-ticket-items">🥞x${order.numPancakes}</span>
        `;

        // Click event to highlight/select ticket
        ticketDiv.addEventListener('click', () => {
            this.selectTicket(order);
        });

        rack.appendChild(ticketDiv);

        // Highlight newly taken tickets automatically!
        this.selectTicket(order);
    },

    /**
     * Highlights a ticket to make it "active" for reference during cooking/decorating.
     */
    selectTicket: function(order) {
        // Sound tick
        Game.SoundManager.playFlip();

        // Remove active class from other tickets
        document.querySelectorAll('.hud-ticket').forEach(t => t.classList.remove('active-ticket'));

        if (this.selectedTicket === order) {
            // Deselect if clicked already selected ticket
            this.selectedTicket = null;
        } else {
            this.selectedTicket = order;
            const target = document.getElementById(`rack-ticket-${order.customerId}`);
            if (target) {
                target.classList.add('active-ticket');
            }
        }
    },

    /**
     * Removes a ticket from the sliding rack when delivery completes.
     */
    removeTicketFromRack: function(customerId) {
        const ticket = document.getElementById(`rack-ticket-${customerId}`);
        if (ticket) {
            ticket.remove();
        }
        if (this.selectedTicket && this.selectedTicket.customerId === customerId) {
            this.selectedTicket = null;
        }
    },

    /**
     * Shows a beautiful individual review rating overlay when an order is served.
     */
    showOrderReview: function(data) {
        document.getElementById('rev-customer-name').textContent = data.customerName;
        
        // Reset bar widths to 0 first to enable the CSS transitions to animate outwards beautifully
        document.getElementById('rev-wait-fill').style.width = '0%';
        document.getElementById('rev-grill-fill').style.width = '0%';
        document.getElementById('rev-build-fill').style.width = '0%';

        // Apply the values after a tiny delay so that the CSS transition runs!
        setTimeout(() => {
            document.getElementById('rev-wait-fill').style.width = `${data.waitScore}%`;
            document.getElementById('rev-wait-text').textContent = `${Math.round(data.waitScore)}%`;

            document.getElementById('rev-grill-fill').style.width = `${data.grillScore}%`;
            document.getElementById('rev-grill-text').textContent = `${Math.round(data.grillScore)}%`;

            document.getElementById('rev-build-fill').style.width = `${data.buildScore}%`;
            document.getElementById('rev-build-text').textContent = `${Math.round(data.buildScore)}%`;
        }, 50);

        document.getElementById('rev-overall-circle').textContent = `${Math.round(data.avgSat)}%`;
        
        // Colors for circle based on satisfaction
        const circle = document.getElementById('rev-overall-circle');
        if (data.avgSat >= 80) {
            circle.style.background = 'radial-gradient(circle, #34d399 0%, #059669 100%)'; // green
        } else if (data.avgSat >= 50) {
            circle.style.background = 'radial-gradient(circle, #fbbf24 0%, #d97706 100%)'; // yellow/gold
        } else {
            circle.style.background = 'radial-gradient(circle, #fca5a5 0%, #ef4444 100%)'; // red
        }

        document.getElementById('rev-reward-tips').textContent = `$${data.earnedTip.toFixed(2)}`;
        document.getElementById('rev-reward-xp').textContent = `+${data.earnedXp} XP`;

        document.getElementById('review-screen').classList.remove('hidden');

        // Play victory/chime sound and spawn beautiful global FX particles
        if (data.avgSat >= 80) {
            Game.SoundManager.playVictory();
            // Burst massive amount of golden coins!
            Game.GameManager.spawnParticles(480, 270, 25, 'coin', {
                speedMin: 60, speedMax: 180, gravity: 220, scaleMin: 5, scaleMax: 9
            });
            // Heart burst!
            Game.GameManager.spawnParticles(480, 270, 10, 'emoji', {
                speedMin: 40, speedMax: 100, gravity: 80, scaleMin: 14, scaleMax: 20, emoji: '❤️'
            });
        } else if (data.avgSat >= 50) {
            Game.SoundManager.playFlip();
            // Coins burst
            Game.GameManager.spawnParticles(480, 270, 12, 'coin', {
                speedMin: 50, speedMax: 120, gravity: 220, scaleMin: 5, scaleMax: 9
            });
        } else {
            Game.SoundManager.playPour(); // sad splash sound
            // Angry emoji burst
            Game.GameManager.spawnParticles(480, 270, 5, 'emoji', {
                speedMin: 30, speedMax: 80, gravity: 80, scaleMin: 14, scaleMax: 20, emoji: '😡'
            });
        }
    },

    /**
     * Displays the Day Summary overlay screen.
     */
    showDaySummary: function(stats) {
        // Fade in HUD/Station elements out of view
        document.getElementById('hud-bar').classList.add('hidden');
        document.getElementById('station-bar').classList.add('hidden');
        document.getElementById('side-station-tabs').classList.add('hidden');

        // Populate values
        document.getElementById('sum-day-num').textContent = stats.day;
        document.getElementById('sum-customers-served').textContent = stats.served;
        
        // Animates Satisfaction bar progress
        document.getElementById('sum-satisfaction-fill').style.width = '0%';
        document.getElementById('sum-satisfaction-text').textContent = '0%';
        
        document.getElementById('sum-wait-score').textContent = Math.round(stats.avgWait) + '%';
        document.getElementById('sum-grill-score').textContent = Math.round(stats.avgGrill) + '%';
        document.getElementById('sum-build-score').textContent = Math.round(stats.avgBuild) + '%';

        document.getElementById('sum-tips').textContent = `+$${stats.tips.toFixed(2)}`;
        document.getElementById('sum-xp').textContent = `+${stats.xp} XP`;

        // Display screen
        const summaryScreen = document.getElementById('summary-screen');
        summaryScreen.classList.remove('hidden');

        // Slowly fill the progress bar inside timeout for gorgeous animation reveal!
        setTimeout(() => {
            document.getElementById('sum-satisfaction-fill').style.width = `${stats.avgSatisfaction}%`;
            document.getElementById('sum-satisfaction-text').textContent = Math.round(stats.avgSatisfaction) + '%';
            
            // Victory sound fanfare
            Game.SoundManager.playVictory();
        }, 300);
    },

    /**
     * Triggers transitions to Next Day.
     */
    nextDay: function() {
        Game.SoundManager.playFlip();
        document.getElementById('summary-screen').classList.add('hidden');
        
        // Let GameManager boot next day
        Game.GameManager.startNextDay();
    },

    /**
     * Displays Rank Up Screen overlay.
     */
    showRankUp: function(newRank, unlockedToppings, unlockedCustomers) {
        document.getElementById('rankup-badge-val').textContent = newRank;
        document.getElementById('rankup-name-val').textContent = Game.RankSystem.getTitle(newRank);

        const list = document.getElementById('rankup-unlocks-list');
        list.innerHTML = ''; // Clear previous

        // Append unlocked ingredient cards
        unlockedToppings.forEach(tid => {
            const ing = Game.Ingredients.ITEMS[tid];
            if (!ing) return;
            
            const card = document.createElement('div');
            card.className = 'unlock-item';
            card.innerHTML = `
                <div class="unlock-icon">${ing.icon}</div>
                <span class="unlock-label">${ing.name.toUpperCase()}</span>
            `;
            list.appendChild(card);
        });

        // Append unlocked customer cards
        unlockedCustomers.forEach(cid => {
            const prof = Game.Customer.PROFILES[cid];
            if (!prof) return;

            const card = document.createElement('div');
            card.className = 'unlock-item';
            card.innerHTML = `
                <div class="unlock-icon">👤</div>
                <span class="unlock-label">${prof.name.toUpperCase()}</span>
            `;
            list.appendChild(card);
        });

        document.getElementById('rankup-screen').classList.remove('hidden');
        Game.SoundManager.playVictory();
    },

    /**
     * Closes Rank Up Screen.
     */
    closeRankUp: function() {
        Game.SoundManager.playFlip();
        document.getElementById('rankup-screen').classList.add('hidden');
        
        // Autosave profile and proceed back to play loop
        Game.GameManager.postRankUpProceed();
    },

    // Standard modal helpers
    showModal: function(modalId) {
        Game.SoundManager.playFlip();
        document.getElementById(modalId).classList.remove('hidden');
    },

    hideModal: function(modalId) {
        Game.SoundManager.playFlip();
        document.getElementById(modalId).classList.add('hidden');
    }
};
