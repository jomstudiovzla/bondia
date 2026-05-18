// Global Game namespace
window.Game = window.Game || {};

/**
 * Customer Entity & Profiles
 * Defines the personalities, patience thresholds, and unique vector rendering rules.
 */
Game.Customer = class {
    constructor(id) {
        let actualId = id;
        if (actualId === 'wallace') actualId = 'wally';
        const profile = Game.Customer.PROFILES[actualId] || Game.Customer.PROFILES['cooper'];
        this.id = actualId;
        this.name = profile.name;
        this.patienceMax = profile.patienceMax;
        this.patience = profile.patienceMax; // Starts full
        this.tipMultiplier = profile.tipMultiplier;
        
        // Dynamic animation properties
        this.blinkTimer = Math.random() * 3000 + 1000;
        this.isBlinking = false;
        
        // Spawn/Walk state variables
        this.x = -100;
        this.y = 285;
        this.targetX = 180;
        this.state = 'walking'; // walking, waiting, ordering, happy, angry
        
        // Generate their order immediately
        const activeSave = Game.GameManager ? Game.GameManager.activeSave : null;
        const toppingsList = activeSave ? activeSave.unlockedToppings : ['butter', 'blueberry', 'maple'];
        this.order = Game.Order.generateRandomOrder(this.id, toppingsList);
    }

    /**
     * Updates customer patience, blinking, and walk animations.
     */
    update(dt) {
        // Walk interpolation
        if (this.state === 'walking') {
            const speed = 150 * dt;
            if (this.x < this.targetX) {
                this.x += speed;
                if (this.x >= this.targetX) {
                    this.x = this.targetX;
                    this.state = 'waiting';
                    // Trigger order balloon when they arrive
                    if (Game.GameManager) {
                        Game.GameManager.onCustomerArrived(this);
                    }
                }
            }
        }

        // Patience decay (only when waiting/ordering)
        if (this.state === 'waiting' || this.state === 'ordering') {
            this.patience -= dt;
            if (this.patience < 0) this.patience = 0;
        }

        // Blink animation ticker
        this.blinkTimer -= dt * 1000;
        if (this.blinkTimer <= 0) {
            if (this.isBlinking) {
                this.isBlinking = false;
                this.blinkTimer = Math.random() * 4000 + 1500;
            } else {
                this.isBlinking = true;
                this.blinkTimer = 150; // Blink duration
            }
        }
    }

    /**
     * Main Vector Rendering function for Customers.
     */
    draw(ctx, breathingOffset = 0) {
        ctx.save();
        ctx.translate(this.x, this.y + breathingOffset);
        
        // Determine facial expression based on patience and state
        let expr = 'neutral';
        if (this.state === 'happy') expr = 'happy';
        else if (this.state === 'angry') expr = 'angry';
        else if (this.patience / this.patienceMax < 0.35) expr = 'annoyed';
        else if (this.patience / this.patienceMax < 0.65) expr = 'worried';

        // Retrieve custom rendering rule for this specific character profile
        const renderer = Game.Customer.PROFILES[this.id] || Game.Customer.PROFILES['cooper'];
        renderer.render(ctx, expr, this.isBlinking);

        // AAA Patience & Mood Bar Rendering
        if (this.state === 'waiting' || this.state === 'ordering' || this.state === 'seated') {
            const ratio = this.patience / this.patienceMax;
            
            // Draw floating patience bar
            ctx.save();
            ctx.translate(0, -60); // Centered above customer head
            
            // Bar background outline
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.beginPath();
            ctx.roundRect(-20, 0, 40, 6, 3);
            ctx.fill();
            
            // Bar fill based on ratio
            let color = '#10b981'; // Green
            if (ratio < 0.35) {
                color = Math.sin(Date.now() / 80) > 0 ? '#ef4444' : '#b91c1c'; // Pulsing warning red
            } else if (ratio < 0.65) {
                color = '#f59e0b'; // Gold
            }
            
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.roundRect(-20, 0, 40 * ratio, 6, 3);
            ctx.fill();
            
            // Draw mood emoji next to the bar
            let emoji = '😊';
            if (ratio < 0.35) emoji = '😡';
            else if (ratio < 0.65) emoji = '😐';
            
            ctx.font = '10px Outfit';
            ctx.textAlign = 'left';
            ctx.fillText(emoji, 24, 6);
            ctx.restore();
        }

        ctx.restore();
    }
};

// --------------------------------------------------------------------------
// DYNAMIC CUSTOMER PROFILES AND DESIGN SPECIFICATIONS
// --------------------------------------------------------------------------
Game.Customer.PROFILES = {
    // 1. COOPER (Friendly skater boy, backwards cap)
    cooper: {
        name: 'Cooper',
        patienceMax: 90, // 90 seconds
        tipMultiplier: 1.0,
        color: '#06b6d4',
        render: (ctx, expr, isBlinking) => {
            // Shoulders/Shirt
            ctx.fillStyle = '#06b6d4'; // Cyan shirt
            ctx.strokeStyle = '#083344';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(0, 75, 45, 25, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Head / Skin
            ctx.fillStyle = '#ffedd5'; // Light peach skin
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(0, 20, 32, 35, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Backwards Cap (Red cap body)
            ctx.fillStyle = '#ef4444';
            ctx.strokeStyle = '#7f1d1d';
            ctx.lineWidth = 4.5;
            
            // Cap dome
            ctx.beginPath();
            ctx.arc(0, -5, 30, Math.PI, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            
            // Cap brim (facing backwards, drawn as side block)
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.ellipse(32, -6, 12, 5, 0.25, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Hair (Brown, poking out below cap)
            ctx.fillStyle = '#78350f';
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 3;
            
            // Left bang
            ctx.beginPath();
            ctx.arc(-26, 8, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            
            // Right bang
            ctx.beginPath();
            ctx.arc(26, 8, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Face details
            drawFaceDetails(ctx, expr, isBlinking);
        }
    },

    // 2. PRUDENCE (Sweet girl with pigtails and a green bow)
    prudence: {
        name: 'Prudence',
        patienceMax: 100, // Very patient
        tipMultiplier: 1.1,
        color: '#ec4899',
        render: (ctx, expr, isBlinking) => {
            // Shoulders/Dress
            ctx.fillStyle = '#ec4899'; // Pink dress
            ctx.strokeStyle = '#500724';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(0, 75, 42, 24, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Pigtails (Yellow/Blonde bun spheres)
            ctx.fillStyle = '#fef08a';
            ctx.strokeStyle = '#713f12';
            ctx.lineWidth = 3.5;
            
            // Left Pigtail
            ctx.beginPath();
            ctx.arc(-34, -5, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            
            // Right Pigtail
            ctx.beginPath();
            ctx.arc(34, -5, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Head / Skin
            ctx.fillStyle = '#fff7ed'; // Soft cream skin
            ctx.strokeStyle = '#431407';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(0, 20, 30, 32, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Hair Fringe / Bangs (Blonde cover)
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.ellipse(0, -6, 26, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Hair Bows (Lime green bows on pigtails)
            ctx.fillStyle = '#a3e635';
            ctx.strokeStyle = '#365314';
            ctx.lineWidth = 2.5;
            
            // Left Bow
            ctx.beginPath();
            ctx.ellipse(-26, -14, 6, 4, 0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            
            // Right Bow
            ctx.beginPath();
            ctx.ellipse(26, -14, 6, 4, -0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Face details
            drawFaceDetails(ctx, expr, isBlinking);
        }
    },

    // 3. WALLY (The legendary old gentleman, mustache & suspenders)
    wally: {
        name: 'Wally',
        patienceMax: 110, // Extreme patience
        tipMultiplier: 1.0,
        color: '#f97316',
        render: (ctx, expr, isBlinking) => {
            // Shoulders/Tweed shirt
            ctx.fillStyle = '#e2e8f0'; // White shirt
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(0, 75, 46, 26, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Blue Suspenders
            ctx.fillStyle = '#1d4ed8';
            ctx.beginPath();
            ctx.roundRect(-22, 54, 8, 24, 2);
            ctx.roundRect(14, 54, 8, 24, 2);
            ctx.fill();

            // Head / Skin
            ctx.fillStyle = '#ffedd5'; // Peach skin
            ctx.strokeStyle = '#431407';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(0, 20, 28, 32, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Blue Fedora / Hat
            ctx.fillStyle = '#1e3a8a';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 4;
            
            // Brim
            ctx.beginPath();
            ctx.ellipse(0, -12, 38, 8, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            
            // Dome
            ctx.beginPath();
            ctx.roundRect(-22, -32, 44, 22, { tl: 8, tr: 8, bl: 0, br: 0 });
            ctx.fill();
            ctx.stroke();

            // Hat Band (Black)
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.rect(-22, -18, 44, 6);
            ctx.fill();

            // Face Details (Wally has glasses and mustache!)
            drawFaceDetails(ctx, expr, isBlinking);

            // Large White mustache
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(-12, 32, 14, 7, 0.25, 0, Math.PI * 2);
            ctx.ellipse(12, 32, 14, 7, -0.25, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }
    },

    // 4. PAPA LOUIE (The ultimate culinary legend!)
    papa_louie: {
        name: 'Papa Louie',
        patienceMax: 65, // Demanding!
        tipMultiplier: 2.0, // DOUBLE tips!
        color: '#10b981',
        render: (ctx, expr, isBlinking) => {
            // Shoulders/Chef coat
            ctx.fillStyle = '#ffffff'; // White chef coat
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(0, 75, 46, 26, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Red neck scarf
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.ellipse(0, 52, 16, 6, 0, 0, Math.PI * 2);
            ctx.fill();

            // Head / Skin
            ctx.fillStyle = '#fed7aa'; // Rich skin tone
            ctx.strokeStyle = '#431407';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(0, 20, 28, 30, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // High Chef Hat (Toque)
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 4.5;
            
            // Hat band
            ctx.beginPath();
            ctx.roundRect(-22, -18, 44, 10, 2);
            ctx.fill();
            ctx.stroke();
            
            // High fluffy top
            ctx.beginPath();
            ctx.moveTo(-22, -18);
            ctx.bezierCurveTo(-38, -55, 38, -55, 22, -18);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Face details
            drawFaceDetails(ctx, expr, isBlinking);

            // Huge Italian Black Mustache!
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.ellipse(-15, 30, 16, 8, 0.3, 0, Math.PI * 2);
            ctx.ellipse(15, 30, 16, 8, -0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }
    }
};

// --------------------------------------------------------------------------
// FACE DETAIL RENDERING UTILITY (EYES, EXPRESSIONS, BLINKING)
// --------------------------------------------------------------------------
function drawFaceDetails(ctx, expr, isBlinking) {
    ctx.save();

    // Eyebrows
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    let browOffset = 0;
    if (expr === 'annoyed' || expr === 'angry') browOffset = 4;
    else if (expr === 'happy' || expr === 'worried') browOffset = -2;

    // Left Eyebrow
    ctx.beginPath();
    if (expr === 'angry' || expr === 'annoyed') {
        ctx.moveTo(-18, 2 + browOffset);
        ctx.lineTo(-6, 6 + browOffset);
    } else if (expr === 'worried') {
        ctx.moveTo(-18, 6 + browOffset);
        ctx.lineTo(-6, 2 + browOffset);
    } else { // Neutral / Happy
        ctx.moveTo(-18, 3);
        ctx.lineTo(-6, 3);
    }
    ctx.stroke();

    // Right Eyebrow
    ctx.beginPath();
    if (expr === 'angry' || expr === 'annoyed') {
        ctx.moveTo(18, 2 + browOffset);
        ctx.lineTo(6, 6 + browOffset);
    } else if (expr === 'worried') {
        ctx.moveTo(18, 6 + browOffset);
        ctx.lineTo(6, 2 + browOffset);
    } else { // Neutral / Happy
        ctx.moveTo(18, 3);
        ctx.lineTo(6, 3);
    }
    ctx.stroke();

    // EYES
    if (isBlinking) {
        // Blinking lines
        ctx.strokeStyle = '#431407';
        ctx.lineWidth = 3.5;
        
        ctx.beginPath();
        ctx.moveTo(-17, 12);
        ctx.lineTo(-7, 12);
        ctx.moveTo(7, 12);
        ctx.lineTo(17, 12);
        ctx.stroke();
    } else if (expr === 'happy') {
        // Curved happy eye shapes (arcs facing up ^_^)
        ctx.strokeStyle = '#431407';
        ctx.lineWidth = 4;
        
        ctx.beginPath();
        ctx.arc(-12, 14, 5, Math.PI, 0);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(12, 14, 5, Math.PI, 0);
        ctx.stroke();
    } else {
        // Standard large circular eyeballs
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#431407';
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.arc(-12, 12, 6.5, 0, Math.PI * 2);
        ctx.arc(12, 12, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Pupils (Black circles)
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(-11, 12, 3, 0, Math.PI * 2);
        ctx.arc(13, 12, 3, 0, Math.PI * 2);
        ctx.fill();

        // Glisten reflect dots
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-12, 11, 1, 0, Math.PI * 2);
        ctx.arc(12, 11, 1, 0, Math.PI * 2);
        ctx.fill();
    }

    // MOUTH & ROSY CHEEKS
    if (expr === 'happy') {
        // Big open smile!
        ctx.fillStyle = '#b91c1c'; // Red inside mouth
        ctx.strokeStyle = '#431407';
        ctx.lineWidth = 3;
        
        ctx.beginPath();
        ctx.arc(0, 24, 11, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // White tongue/teeth line
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.rect(-6, 24, 12, 3);
        ctx.fill();

        // Rosy cheeks
        ctx.fillStyle = 'rgba(236, 72, 153, 0.4)';
        ctx.beginPath();
        ctx.arc(-20, 20, 6, 0, Math.PI * 2);
        ctx.arc(20, 20, 6, 0, Math.PI * 2);
        ctx.fill();
    } else if (expr === 'angry') {
        // Frowning angry mouth
        ctx.strokeStyle = '#431407';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 32, 8, Math.PI * 1.2, Math.PI * 1.8);
        ctx.stroke();
    } else if (expr === 'annoyed' || expr === 'worried') {
        // Straight line / nervous wiggle mouth
        ctx.strokeStyle = '#431407';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-6, 26);
        ctx.lineTo(6, 28);
        ctx.stroke();
    } else {
        // Neutral soft smile
        ctx.strokeStyle = '#431407';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 20, 7, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.stroke();
    }

    ctx.restore();
}

/**
 * Gets the customer color theme to style their HUD items.
 */
Game.Customer.getProfileColor = function(customerId) {
    const prof = this.PROFILES[customerId];
    return prof ? prof.color : '#f59e0b';
};
