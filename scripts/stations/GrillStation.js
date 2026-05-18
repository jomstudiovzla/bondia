// Global Game namespace
window.Game = window.Game || {};

/**
 * GrillStation - Interactive Cooking Plancha
 * Manages pancake baking, flipping, double-sided cook timers, steam animations, and plating.
 */
Game.GrillStation = {
    // 4 Slots for cooking
    // Each slot: null OR { side1Time: 0, side2Time: 0, currentSide: 1, state: 'raw' }
    slots: [null, null, null, null],
    
    // Plate where cooked pancakes are placed before sending to build station
    platedPancakes: [], // Array of pancake objects: { state1: 'perfect', state2: 'perfect' }

    // Rising steam wave particles
    steamParticles: [],

    /**
     * Initializes the grill.
     */
    init: function() {
        this.slots = [null, null, null, null];
        this.platedPancakes = [];
        this.steamParticles = [];
    },

    /**
     * Updates cooking progress and steam particles.
     */
    update: function(dt) {
        // 1. Update Cooking progress
        this.slots.forEach((pancake, idx) => {
            if (!pancake) return;

            // Increment active cooking side time
            if (pancake.currentSide === 1) {
                pancake.side1Time += dt;
            } else {
                pancake.side2Time += dt;
            }

            // Determine active side cook state
            const activeTime = pancake.currentSide === 1 ? pancake.side1Time : pancake.side2Time;
            
            let sideState = 'raw';
            if (activeTime >= 5.5 && activeTime <= 10.5) {
                sideState = 'perfect';
            } else if (activeTime > 10.5) {
                sideState = 'burnt';
            }

            // The overall pancake state matches the worst of the two sides
            const s1State = getSideState(pancake.side1Time);
            const s2State = pancake.currentSide === 2 ? getSideState(pancake.side2Time) : 'raw';
            
            if (s1State === 'burnt' || s2State === 'burnt') pancake.state = 'burnt';
            else if (s1State === 'raw' || s2State === 'raw') pancake.state = 'raw';
            else pancake.state = 'perfect';

            // 2. Spawn Steam particles over cooking pancakes
            if (Math.random() < 0.12) {
                const coordinates = this.getSlotCoords(idx);
                this.steamParticles.push({
                    x: coordinates.x + (Math.random() * 40 - 20),
                    y: coordinates.y + (Math.random() * 10 - 5),
                    vy: -(25 + Math.random() * 20),
                    vx: (Math.random() * 10 - 5),
                    alpha: 0.6,
                    scale: 4 + Math.random() * 8
                });
            }

            // AAA Grease crackle sizzle pops
            if (Math.random() < 0.08) {
                const coordinates = this.getSlotCoords(idx);
                Game.GameManager.spawnParticles(coordinates.x + (Math.random() * 50 - 25), coordinates.y + (Math.random() * 14 - 7), 1, 'spark', {
                    speedMin: 20, speedMax: 50, vyBias: -30, gravity: 80, scaleMin: 2, scaleMax: 4, colors: ['#f97316', '#fbbf24', '#ef4444']
                });
            }
        });

        // 3. Update Steam Particles
        this.steamParticles.forEach(p => {
            p.y += p.vy * dt;
            p.x += p.vx * dt;
            p.alpha -= dt * 0.55;
        });
        this.steamParticles = this.steamParticles.filter(p => p.alpha > 0);
    },

    /**
     * Handles slot click actions.
     * Empty Slot -> Pour Batter
     * Cooking Slot (Side 1) -> Flip Pancake
     * Cooking Slot (Side 2) -> Plate Pancake
     */
    handleGrillClick: function(mx, my) {
        for (let i = 0; i < 4; i++) {
            const coords = this.getSlotCoords(i);
            // Collision detection with ellipse radius (approx 75x35)
            const dx = mx - coords.x;
            const dy = my - coords.y;
            const clickRadius = (dx * dx) / (70 * 70) + (dy * dy) / (25 * 25);

            if (clickRadius <= 1.0) {
                const pancake = this.slots[i];
                if (!pancake) {
                    // 1. Pour Batter!
                    Game.SoundManager.playPour();
                    this.slots[i] = {
                        side1Time: 0,
                        side2Time: 0,
                        currentSide: 1,
                        state: 'raw'
                    };
                    // AAA Steam puff particle explosion
                    Game.GameManager.spawnParticles(coords.x, coords.y, 8, 'smoke', {
                        speedMin: 15, speedMax: 40, decayMin: 1.0, decayMax: 1.8, scaleMin: 6, scaleMax: 12, colors: ['#fff7ed', '#ffedd5']
                    });
                } else if (pancake.currentSide === 1) {
                    // 2. Flip Pancake!
                    Game.SoundManager.playFlip();
                    pancake.currentSide = 2;
                    // AAA Flip golden sparkles burst
                    Game.GameManager.spawnParticles(coords.x, coords.y, 10, 'star', {
                        speedMin: 35, speedMax: 80, gravity: 120, scaleMin: 3, scaleMax: 6, colors: ['#fca5a5', '#fbbf24', '#ffffff']
                    });
                } else {
                    // 3. Plate Pancake to Build Station plate!
                    Game.SoundManager.playToppingDrop();
                    
                    // Finalize pancake cooking states for scoring
                    const finalPancake = {
                        side1State: getSideState(pancake.side1Time),
                        side2State: getSideState(pancake.side2Time),
                        side1Time: pancake.side1Time,
                        side2Time: pancake.side2Time
                    };

                    this.platedPancakes.push(finalPancake);
                    
                    // AAA Plating stars burst
                    Game.GameManager.spawnParticles(coords.x, coords.y, 15, 'star', {
                        speedMin: 40, speedMax: 100, gravity: 120, scaleMin: 3, scaleMax: 8, colors: ['#6ee7b7', '#34d399', '#ffffff']
                    });

                    // Automatically transfer to Build Station pile if we plate it
                    if (Game.BuildStation) {
                        Game.BuildStation.addPancake(finalPancake);
                    }

                    this.slots[i] = null; // Free up slot
                }
                return true;
            }
        }
        return false;
    },

    /**
     * Gets absolute center coordinates for a slot index.
     */
    getSlotCoords: function(idx) {
        // Layout: 2x2 grid centered on the plancha surface
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        return {
            x: 280 + col * 400,
            y: 200 + row * 190
        };
    },

    /**
     * Draws the Grill view on Canvas.
     */
    draw: function(ctx) {
        const width = ctx.canvas.width;
        const height = ctx.canvas.height;

        // 1. Polished Stainless Plancha Metallic Base
        const metalGrad = ctx.createLinearGradient(0, 0, 0, height);
        metalGrad.addColorStop(0, '#64748b'); // Slate grey
        metalGrad.addColorStop(0.3, '#475569');
        metalGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = metalGrad;
        ctx.fillRect(0, 0, width, height);

        // Plancha borders / Grill seams
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 8;
        ctx.strokeRect(0, 0, width, height);
        
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(width / 2, 0);
        ctx.lineTo(width / 2, height); // Grill division line
        ctx.stroke();

        // 2. Draw 4 Grill Rings
        for (let i = 0; i < 4; i++) {
            const coords = this.getSlotCoords(i);
            
            // Heat slot shadow
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.ellipse(coords.x, coords.y, 82, 30, 0, 0, Math.PI * 2);
            ctx.fill();

            // Cast-iron ring
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.ellipse(coords.x, coords.y, 80, 28, 0, 0, Math.PI * 2);
            ctx.stroke();

            // Heat glow
            ctx.fillStyle = 'rgba(239, 68, 68, 0.08)'; // Subtle red glow
            ctx.beginPath();
            ctx.ellipse(coords.x, coords.y, 75, 25, 0, 0, Math.PI * 2);
            ctx.fill();

            // Dynamic visual helper prompt for empty slot
            if (!this.slots[i]) {
                ctx.save();
                ctx.translate(coords.x, coords.y);
                const pulse = Math.sin(Date.now() / 200) * 1.5;
                
                // Semi-translucent cartoon yellow pill
                ctx.fillStyle = 'rgba(245, 158, 11, 0.85)'; // Yellow-Orange
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(-46, -9 + pulse, 92, 18, 6);
                ctx.fill();
                ctx.stroke();

                // Text
                ctx.fillStyle = '#fff';
                ctx.font = 'bold 8px Fredoka';
                ctx.textAlign = 'center';
                ctx.fillText('🍳 VERTER MASA', 0, 3 + pulse);
                ctx.restore();
            }
        }

        // 3. Draw Cooking Pancakes
        this.slots.forEach((pancake, idx) => {
            if (!pancake) return;

            const coords = this.getSlotCoords(idx);
            
            // Draw current side pancake graphics using Ingredients method
            let sideState = 'raw';
            const activeTime = pancake.currentSide === 1 ? pancake.side1Time : pancake.side2Time;
            sideState = getSideState(activeTime);

            Game.Ingredients.ITEMS.pancake.draw(ctx, coords.x, coords.y, sideState, 1.0);

            // Draw circular dial timer around the pancake
            this.drawTimerDial(ctx, coords.x, coords.y, pancake);

            // Dynamic visual helper prompt for active pancake actions
            ctx.save();
            ctx.translate(coords.x, coords.y + 15);
            const pulse = Math.sin(Date.now() / 150) * 1.5;

            if (pancake.currentSide === 1) {
                // Side 1 -> Click to flip
                ctx.fillStyle = 'rgba(249, 115, 22, 0.9)'; // Orange
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(-54, -9 + pulse, 108, 18, 6);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = '#fff';
                ctx.font = 'bold 8px Fredoka';
                ctx.textAlign = 'center';
                ctx.fillText('🔄 CLIC: VOLTEAR', 0, 3 + pulse);
            } else {
                // Side 2 -> Click to plate
                ctx.fillStyle = 'rgba(16, 185, 129, 0.9)'; // Emerald green
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(-52, -9 + pulse, 104, 18, 6);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = '#fff';
                ctx.font = 'bold 8px Fredoka';
                ctx.textAlign = 'center';
                ctx.fillText('🍽️ CLIC: EMPLATAR', 0, 3 + pulse);
            }
            ctx.restore();
        });

        // 4. Draw Rising Steam particles
        ctx.save();
        ctx.fillStyle = '#f8fafc';
        this.steamParticles.forEach(p => {
            ctx.globalAlpha = p.alpha;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.scale, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();

        // 5. plated/pancakes indicator on HUD/corner if needed
        ctx.fillStyle = '#fffbeb';
        ctx.strokeStyle = '#854d0e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(16, height - 90, 160, 40, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#78350f';
        ctx.font = 'bold 11px Fredoka';
        ctx.fillText(`PLATO: ${this.platedPancakes.length} PANCAKES`, 28, height - 66);
    },

    /**
     * Renders a glowing radial timer gauge around a cooking pancake.
     */
    drawTimerDial: function(ctx, x, y, pancake) {
        ctx.save();
        ctx.translate(x, y - 40); // Hovering above the pancake slot

        // Timer Dial background
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const activeTime = pancake.currentSide === 1 ? pancake.side1Time : pancake.side2Time;
        
        // Arc properties (0 to 12 seconds represented by full circle)
        const maxTime = 12;
        const factor = Math.min(1.0, activeTime / maxTime);
        const startAngle = -Math.PI / 2;
        const endAngle = startAngle + (Math.PI * 2 * factor);

        // Draw perfect sweet spot sector (e.g. 5.5s to 10.5s -> angle sectors)
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)'; // Glistening green
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 18, startAngle + (Math.PI * 2 * (5.5 / 12)), startAngle + (Math.PI * 2 * (10.5 / 12)));
        ctx.stroke();

        // Draw current cook progression line
        let progressCol = '#f59e0b'; // orange for raw
        if (activeTime >= 5.5 && activeTime <= 10.5) progressCol = '#10b981'; // green for perfect
        else if (activeTime > 10.5) progressCol = '#ef4444'; // red for burnt

        ctx.strokeStyle = progressCol;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 18, startAngle, endAngle);
        ctx.stroke();

        // Text display ("S1" or "S2")
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px Fredoka';
        ctx.textAlign = 'center';
        ctx.fillText(`LADO ${pancake.currentSide}`, 0, 4);

        // Percentage cook numerical hover text
        ctx.font = 'bold 7px Outfit';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(Math.floor(factor * 100) + '%', 0, 14);

        ctx.restore();
    }
};

// --------------------------------------------------------------------------
// LOCAL HELPER METHODS
// --------------------------------------------------------------------------

/**
 * Returns 'raw', 'perfect', or 'burnt' depending on cook duration.
 */
function getSideState(time) {
    if (time < 5.5) return 'raw';
    if (time <= 10.5) return 'perfect';
    return 'burnt';
}
