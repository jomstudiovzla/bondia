// Global Game namespace
window.Game = window.Game || {};

/**
 * GameManager - Primary Game Controller & Loop Orchestrator
 * Integrates stations, saves, scoring formulas, and canvas click boundaries.
 */
Game.GameManager = {
    canvas: null,
    ctx: null,
    isPlaying: false,
    isPaused: false,
    particles: [], // global active vector FX particle array
    
    // Active Profile slot number and state
    activeSlotNum: 1,
    activeSave: null,

    // Station tracking
    currentStation: 'order', // order, grill, build

    // Daily loop variables
    dayTimeLimit: 120,    // 120 seconds in a business day
    dayTimer: 0,
    isClosingTime: false,  // True when clock hits 5 PM, stops client arrivals
    customerSpawnTimer: 0,

    // Active entities in lobby/kitchen
    customerQueue: [],    // Customers waiting in lobby line at counter
    activeOrders: [],     // Customers seated, waiting for their custom plates
    activeServingCustomer: null, // Customer currently being served (ticket active)

    // Daily statistics for Summary calculations
    dailyServed: 0,
    dailyWaitScores: [],
    dailyGrillScores: [],
    dailyBuildScores: [],
    dailyTips: 0.00,
    dailyXp: 0,

    // Rank-up buffer storage to show popup AFTER summary closes
    rankUpBuffer: null,

    /**
     * Bootstraps the Canvas click events and starts animation loop.
     */
    init: function() {
        this.canvas = document.getElementById('game-canvas');
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');

        // Setup Event Listeners
        this.canvas.addEventListener('mousedown', (e) => this.handleCanvasClick(e));

        // Start HTML UI setup
        Game.UIManager.init();

        // Boot animation loop (RequestAnimationFrame)
        let lastTime = performance.now();
        const loop = (time) => {
            const dt = Math.min(0.1, (time - lastTime) / 1000); // capped dt
            lastTime = time;
            
            this.update(dt);
            this.render();
            
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    },

    /**
     * Triggers when selecting a slot and hitting "Jugar".
     */
    startNewGame: function(slotNum) {
        this.activeSlotNum = slotNum;
        this.activeSave = Game.SaveSystem.load(slotNum);
        
        this.isPlaying = true;
        this.currentStation = 'order';

        // Initialize stations
        Game.OrderStation.init();
        Game.GrillStation.init();
        Game.BuildStation.init();

        // HUD setup
        document.getElementById('hud-bar').classList.remove('hidden');
        document.getElementById('station-bar').classList.remove('hidden');
        document.getElementById('side-station-tabs').classList.remove('hidden');
        Game.UIManager.switchStation('order');
        Game.UIManager.updateHUD(this.activeSave);

        // Start day
        this.startDay();
    },

    /**
     * Prepares variables for the business day start.
     */
    startDay: function() {
        this.dayTimer = 0;
        this.isClosingTime = false;
        this.customerQueue = [];
        this.activeOrders = [];
        this.activeServingCustomer = null;

        // Reset daily tallies
        this.dailyServed = 0;
        this.dailyWaitScores = [];
        this.dailyGrillScores = [];
        this.dailyBuildScores = [];
        this.dailyTips = 0.00;
        this.dailyXp = 0;

        this.customerSpawnTimer = 3; // First customer arrives in 3s!

        // Auto-save day start
        Game.SaveSystem.save(this.activeSlotNum, this.activeSave);
    },

    /**
     * Increments day number and triggers startDay.
     */
    startNextDay: function() {
        this.activeSave.day++;
        Game.UIManager.updateHUD(this.activeSave);
        this.startDay();
        
        // Show controls again
        document.getElementById('hud-bar').classList.remove('hidden');
        document.getElementById('station-bar').classList.remove('hidden');
        document.getElementById('side-station-tabs').classList.remove('hidden');
        this.switchStation('order');
    },

    /**
     * Set active visual station.
     */
    setStation: function(stationId) {
        this.currentStation = stationId;
        
        // If switching to Build, select the customer who matches the active plating
        // In this simplified version, delivering grades the customer whose order matches UIManager.selectedTicket
        if (stationId === 'build' && Game.UIManager.selectedTicket) {
            const customer = this.activeOrders.find(c => c.order === Game.UIManager.selectedTicket);
            if (customer) {
                this.activeServingCustomer = customer;
            }
        } else if (stationId === 'build' && this.activeOrders.length > 0) {
            // Default to first customer waiting if none highlighted
            this.activeServingCustomer = this.activeOrders[0];
            Game.UIManager.selectTicket(this.activeOrders[0].order);
        }
    },

    /**
     * Day Timer percentage multiplier (for sunset color shifts).
     */
    getDayTimeFactor: function() {
        return Math.min(1.0, this.dayTimer / this.dayTimeLimit);
    },

    /**
     * Updates lobby queues, grill timers, spawners, and closing hour.
     */
    update: function(dt) {
        if (!this.isPlaying || this.isPaused) return;

        // 1. Increment Clock time
        if (!this.isClosingTime) {
            this.dayTimer += dt;
            if (this.dayTimer >= this.dayTimeLimit) {
                this.isClosingTime = true;
                console.log("Pancakeria is closed! No more customers spawn.");
            }
        }

        // 2. Customer Spawn sequence
        if (!this.isClosingTime) {
            this.customerSpawnTimer -= dt;
            if (this.customerSpawnTimer <= 0) {
                this.spawnCustomer();
                // Spawn next client in 20-30 seconds depending on rank complexity
                this.customerSpawnTimer = 22 + Math.random() * 12;
            }
        }

        // 3. Update active station logics
        Game.OrderStation.update(dt);
        Game.GrillStation.update(dt);

        // Update active orders patience (seated customers)
        this.activeOrders.forEach(customer => {
            customer.update(dt);
        });

        // 4. Check if day ended (all customers served AND shop is closed)
        if (this.isClosingTime && this.customerQueue.length === 0 && this.activeOrders.length === 0 && !this.rankUpBuffer) {
            this.endBusinessDay();
        }

        // 5. Update global FX particles
        this.particles.forEach(p => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.gravity) p.vy += p.gravity * dt;
            p.alpha -= dt * (p.decay || 1.0);
            if (p.spin) p.rotation += p.spin * dt;
            if (p.growth) p.scale += p.growth * dt;
        });
        this.particles = this.particles.filter(p => p.alpha > 0);
    },

    /**
     * Spawns a customer inside the counter queue.
     */
    spawnCustomer: function() {
        // Retrieve unlocked customer profiles suitable for current Rank save
        const pool = this.activeSave ? this.activeSave.unlockedCustomers : ['cooper', 'prudence', 'wally'];
        const chosenId = pool[Math.floor(Math.random() * pool.length)];

        const client = new Game.Customer(chosenId);
        this.customerQueue.push(client);
    },

    /**
     * Callback triggered by OrderStation when client reaches counter register.
     */
    onCustomerArrived: function(customer) {
        // Optional custom events
    },

    /**
     * Directs clicks to the active station coordinate boundaries.
     */
    handleCanvasClick: function(e) {
        if (!this.isPlaying) return;

        // Retrieve accurate Canvas coordinates
        const rect = this.canvas.getBoundingClientRect();
        
        // Scale factor in case canvas bounding box is CSS responsive resized
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;

        const mx = (e.clientX - rect.left) * scaleX;
        const my = (e.clientY - rect.top) * scaleY;

        // Route clicks based on current visible station
        if (this.currentStation === 'order') {
            // Check Clicked counter Register "TAKE ORDER" bubble button (x: 260, y: 220)
            const dx = mx - 260;
            const dy = my - 220;
            if (dx >= -66 && dx <= 66 && dy >= 0 && dy <= 32) {
                Game.OrderStation.takeOrder();
            }
        } else if (this.currentStation === 'grill') {
            Game.GrillStation.handleGrillClick(mx, my);
        } else if (this.currentStation === 'build') {
            Game.BuildStation.handleBuildClick(mx, my);
        }
    },

    /**
     * Grade Recipe Delivery: Waiting, Grill, and Build Score computations.
     */
    gradeOrder: function(customer, stack, toppings) {
        // 1. Waiting Score (Patience ratio)
        const waitScore = (customer.patience / customer.patienceMax) * 100;

        // 2. Grill Score
        let grillScore = 0;
        if (stack.length > 0) {
            let totalPancakeScore = 0;
            stack.forEach(p => {
                // Ideal cook duration is 8.0s per side
                const ideal = 8.0;
                const err1 = Math.abs(p.side1Time - ideal);
                const err2 = Math.abs(p.side2Time - ideal);
                
                // Pancake perfect score formula: 100 - (total error * 10)
                const pScore = Math.max(0, 100 - (err1 + err2) * 11);
                totalPancakeScore += pScore;
            });
            grillScore = totalPancakeScore / stack.length;
            
            // Penalize height count mismatches
            const pancakeCountDiff = Math.abs(stack.length - customer.order.numPancakes);
            grillScore = Math.max(0, grillScore - pancakeCountDiff * 25);
        }

        // 3. Build Score (Accuracy of applied toppings list)
        let buildScore = 0;
        const reqs = customer.order.toppings; // ordered list
        
        if (reqs.length === 0) {
            // Clean plain pancakes ordered
            buildScore = toppings.length === 0 ? 100 : Math.max(0, 100 - toppings.length * 15);
        } else {
            let matches = 0;
            let totalPoints = 0;

            reqs.forEach(req => {
                // Look for dropped toppings matching required ID
                const drops = toppings.filter(t => t.id === req.id);
                
                if (drops.length > 0) {
                    // Score quantity matches
                    const ing = Game.Ingredients.ITEMS[req.id];
                    if (ing.category === 'syrup') {
                        // Syrup drizzle presence is binary
                        matches += 1.0;
                    } else {
                        // Fruit counts match
                        const countDiff = Math.abs(drops.length - req.count);
                        const qtyScore = Math.max(0, 1.0 - (countDiff * 0.25));
                        
                        // Placement side match ratio (left/right/center)
                        let sideMatches = 0;
                        drops.forEach(d => {
                            if (d.side === req.side) sideMatches++;
                        });
                        const sideRatio = sideMatches / drops.length;

                        matches += (qtyScore * 0.5) + (sideRatio * 0.5);
                    }
                }
                totalPoints += 1.0;
            });

            // Calculate overall matching ratio
            buildScore = (matches / totalPoints) * 100;
            
            // Penalize excessive extra ingredients dropped that were not requested
            const extraDrops = toppings.filter(t => !reqs.some(r => r.id === t.id));
            buildScore = Math.max(0, buildScore - extraDrops.length * 10);
        }

        // 4. Overall Satisfaction Percent Average
        const avgSat = (waitScore + grillScore + buildScore) / 3;

        // 5. Tips & XP calculations
        const baseTip = 4.50;
        const earnedTip = baseTip * (avgSat / 100) * customer.tipMultiplier;
        const earnedXp = Math.round(120 * (avgSat / 100));

        // Add to Daily counts
        this.dailyServed++;
        this.dailyWaitScores.push(waitScore);
        this.dailyGrillScores.push(grillScore);
        this.dailyBuildScores.push(buildScore);
        this.dailyTips += earnedTip;
        this.dailyXp += earnedXp;

        // Add to profile saved data
        this.activeSave.money += earnedTip;
        
        // Remove ticket from sliding Rack
        Game.UIManager.removeTicketFromRack(customer.id);
        
        // Clean activeOrders list
        this.activeOrders = this.activeOrders.filter(c => c !== customer);

        // Trigger Rank XP gains
        const rankResult = Game.RankSystem.addXp(this.activeSave, earnedXp);
        
        // Update HUD
        Game.UIManager.updateHUD(this.activeSave);

        // Check if the player wants to show or bypass individual order review card
        const showReviews = document.getElementById('toggle-show-reviews') ? document.getElementById('toggle-show-reviews').checked : true;
        
        if (showReviews) {
            // Display beautiful AAA Order Review overlay panel
            Game.UIManager.showOrderReview({
                customerName: customer.name,
                waitScore: waitScore,
                grillScore: grillScore,
                buildScore: buildScore,
                avgSat: avgSat,
                earnedTip: earnedTip,
                earnedXp: earnedXp
            });
            Game.SoundManager.playCashRegister();
        } else {
            // Instant transition back to counter lobby for high-speed gameplay loop
            Game.UIManager.switchStation('order');
            Game.SoundManager.playCashRegister();
        }

        // Check if player leveled up. Store in buffer to show AFTER day closes!
        if (rankResult.leveledUp) {
            this.rankUpBuffer = rankResult;
        }

        // Save progress to localStorage
        Game.SaveSystem.save(this.activeSlotNum, this.activeSave);
    },

    /**
     * Daily work shifts close, compile and render Summary Screen.
     */
    endBusinessDay: function() {
        this.isPlaying = false;
        
        const served = this.dailyServed;
        const avgWait = served > 0 ? this.dailyWaitScores.reduce((a,b)=>a+b, 0)/served : 0;
        const avgGrill = served > 0 ? this.dailyGrillScores.reduce((a,b)=>a+b, 0)/served : 0;
        const avgBuild = served > 0 ? this.dailyBuildScores.reduce((a,b)=>a+b, 0)/served : 0;
        const avgSatisfaction = served > 0 ? (avgWait + avgGrill + avgBuild) / 3 : 0;

        const stats = {
            day: this.activeSave.day,
            served: served,
            avgWait: avgWait,
            avgGrill: avgGrill,
            avgBuild: avgBuild,
            avgSatisfaction: avgSatisfaction,
            tips: this.dailyTips,
            xp: this.dailyXp
        };

        Game.UIManager.showDaySummary(stats);
    },

    /**
     * Proceeds after summary screen closes. If rank up pending, show rank up.
     */
    postRankUpProceed: function() {
        this.rankUpBuffer = null;
        // Autosave profile and start next day
        Game.SaveSystem.save(this.activeSlotNum, this.activeSave);
        this.startNextDay();
    },

    /**
     * Checks buffer after summary screen.
     */
    postSummaryNextDayCheck: function() {
        if (this.rankUpBuffer) {
            const buf = this.rankUpBuffer;
            Game.UIManager.showRankUp(buf.newRank, buf.unlockedIngredients, buf.unlockedCustomers);
        } else {
            this.startNextDay();
        }
    },

    /**
     * Primary Canvas Renderer loop.
     */
    render: function() {
        if (!this.isPlaying) return;

        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw active visible station
        if (this.currentStation === 'order') {
            Game.OrderStation.draw(this.ctx);
        } else if (this.currentStation === 'grill') {
            Game.GrillStation.draw(this.ctx);
        } else if (this.currentStation === 'build') {
            Game.BuildStation.draw(this.ctx);
        }

        // Draw active Ticket overlay inside the canvas on Grill/Build stations for convenience!
        if ((this.currentStation === 'grill' || this.currentStation === 'build') && Game.UIManager.selectedTicket) {
            // Draw ticket on top-right of canvas view (x: 820, y: 16)
            Game.Order.drawTicket(this.ctx, 820, 16, Game.UIManager.selectedTicket);
        }

        // Draw active global AAA FX particles on top of everything!
        this.particles.forEach(p => {
            this.ctx.save();
            this.ctx.globalAlpha = p.alpha;
            this.ctx.translate(p.x, p.y);
            if (p.rotation) this.ctx.rotate(p.rotation);
            
            if (p.type === 'star') {
                this.ctx.fillStyle = p.color || '#fcd34d';
                this.ctx.beginPath();
                for (let i = 0; i < 5; i++) {
                    this.ctx.lineTo(Math.cos((18 + i * 72) * Math.PI / 180) * p.scale, -Math.sin((18 + i * 72) * Math.PI / 180) * p.scale);
                    this.ctx.lineTo(Math.cos((54 + i * 72) * Math.PI / 180) * (p.scale/2), -Math.sin((54 + i * 72) * (Math.PI / 180)) * (p.scale/2));
                }
                this.ctx.closePath();
                this.ctx.fill();
            } else if (p.type === 'coin') {
                this.ctx.fillStyle = '#fbbf24';
                this.ctx.strokeStyle = '#d97706';
                this.ctx.lineWidth = 1.5;
                this.ctx.beginPath();
                this.ctx.arc(0, 0, p.scale, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.stroke();
                
                this.ctx.fillStyle = '#78350f';
                this.ctx.font = 'bold 7px Fredoka';
                this.ctx.textAlign = 'center';
                this.ctx.fillText('$', 0, 2.5);
            } else if (p.type === 'smoke') {
                this.ctx.fillStyle = p.color || 'rgba(255,255,255,0.45)';
                this.ctx.beginPath();
                this.ctx.arc(0, 0, p.scale, 0, Math.PI * 2);
                this.ctx.fill();
            } else if (p.type === 'spark') {
                this.ctx.fillStyle = p.color || '#f97316';
                this.ctx.beginPath();
                this.ctx.arc(0, 0, p.scale, 0, Math.PI * 2);
                this.ctx.fill();
            } else if (p.type === 'emoji') {
                this.ctx.font = `${p.scale}px Outfit`;
                this.ctx.textAlign = 'center';
                this.ctx.fillText(p.emoji || '❤️', 0, p.scale / 3);
            }
            this.ctx.restore();
        });
    },

    /**
     * Spawns rich vector FX particles with speed, decay, gravity and growth properties.
     */
    spawnParticles: function(x, y, count, type, config = {}) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = (config.speedMin || 20) + Math.random() * ((config.speedMax || 80) - (config.speedMin || 20));
            this.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed + (config.vxBias || 0),
                vy: Math.sin(angle) * speed + (config.vyBias || 0),
                gravity: config.gravity || 0,
                alpha: config.alpha || 1.0,
                decay: (config.decayMin || 0.8) + Math.random() * ((config.decayMax || 1.8) - (config.decayMin || 0.8)),
                scale: (config.scaleMin || 4) + Math.random() * ((config.scaleMax || 10) - (config.scaleMin || 4)),
                rotation: Math.random() * Math.PI * 2,
                spin: Math.random() * 4 - 2,
                type: type,
                color: config.colors ? config.colors[Math.floor(Math.random() * config.colors.length)] : null,
                emoji: config.emoji || null,
                growth: config.growth || 0
            });
        }
    },

    /**
     * Pauses or Resumes the active gameplay day and toggles the pause screen overlay.
     */
    togglePause: function() {
        if (!this.isPlaying) return;
        this.isPaused = !this.isPaused;
        
        if (this.isPaused) {
            document.getElementById('pause-screen').classList.remove('hidden');
        } else {
            document.getElementById('pause-screen').classList.add('hidden');
        }
        Game.SoundManager.playFlip();
    }
};

// --------------------------------------------------------------------------
// DYNAMIC NEXT DAY OVERWRITE ON UIManager SWITCH BACK
// --------------------------------------------------------------------------
Game.UIManager.nextDay = function() {
    Game.SoundManager.playFlip();
    document.getElementById('summary-screen').classList.add('hidden');
    
    // Let GameManager check for buffer, if empty procedes to next day
    Game.GameManager.postSummaryNextDayCheck();
};

// Initialize the game automatically when window scripts complete loading!
window.addEventListener('load', () => {
    Game.GameManager.init();
});
