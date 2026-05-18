// Global Game namespace
window.Game = window.Game || {};

/**
 * BuildStation - Assembly & Topping Mesa
 * Manages pancake stacking, topping click-placement, syrup squirts, and orders delivery.
 */
Game.BuildStation = {
    pancakeStack: [],      // Pancakes currently on the active plate
    toppingsApplied: [],   // Array of toppings dropped on the stack: { id, rx, ry, side }
    
    activeIngredient: null, // Active topping brush/dispenser selected by player
    
    // Topping bins locations for sidebar selection
    bins: [],

    /**
     * Initializes the Build Station.
     */
    init: function() {
        this.pancakeStack = [];
        this.toppingsApplied = [];
        this.activeIngredient = null;
        this.bins = [];
    },

    /**
     * Adds a pancake to the current stack (transferred from Grill Station).
     */
    addPancake: function(pancake) {
        // Apply a tiny random visual offset to the stacking center for extra hand-crafted charm!
        const shiftX = Math.random() * 8 - 4;
        this.pancakeStack.push({
            side1State: pancake.side1State,
            side2State: pancake.side2State,
            side1Time: pancake.side1Time,
            side2Time: pancake.side2Time,
            rx: shiftX // relative horizontal shifting
        });
    },

    /**
     * Handles clicks in the Build Station.
     * Checks if clicked a bin to select an ingredient, clicked the plate to drop topping,
     * or clicked the deliver button.
     */
    handleBuildClick: function(mx, my) {
        const width = 960;
        const height = 540;

        // 1. Check Topping Bins (Right side menu)
        for (let i = 0; i < this.bins.length; i++) {
            const bin = this.bins[i];
            const dx = mx - bin.x;
            const dy = my - bin.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            if (dist <= bin.r) {
                // Select active ingredient
                this.activeIngredient = bin.id;
                Game.SoundManager.playFlip(); // feedback tick
                return true;
            }
        }

        // 2. Check "ENTREGAR" (Deliver) button collision (Left Side bottom)
        const delX = 90;
        const delY = 480;
        if (mx >= delX - 70 && mx <= delX + 70 && my >= delY - 20 && my <= delY + 20) {
            if (this.pancakeStack.length > 0) {
                this.deliverOrder();
            } else {
                // Cant deliver empty plate
                Game.SoundManager.playFlip();
            }
            return true;
        }

        // 3. Drop topping onto the pancake stack!
        if (this.activeIngredient && this.pancakeStack.length > 0) {
            const stackCenterX = 400;
            const stackCenterY = 320;
            const stackHeightY = stackCenterY - (this.pancakeStack.length * 10);

            // Elliptical boundary of stack
            const dx = mx - stackCenterX;
            const dy = my - stackHeightY;
            const inBoundary = (dx*dx) / (72*72) + (dy*dy) / (28*28);

            if (inBoundary <= 1.2) {
                // Play soft landing sound
                Game.SoundManager.playToppingDrop();
                
                // Get ingredient category details
                const ing = Game.Ingredients.ITEMS[this.activeIngredient];
                
                let side = 'center';
                if (ing.category === 'fruit') {
                    // Fruit placement categorizing
                    if (dx < -15) side = 'left';
                    else if (dx > 15) side = 'right';
                } else if (ing.category === 'syrup') {
                    side = 'all';
                }

                // Drop topping on the stack
                this.toppingsApplied.push({
                    id: this.activeIngredient,
                    rx: dx, // Store relative offsets
                    ry: dy,
                    side: side
                });

                // AAA Spawn beautiful food star splashes!
                if (Game.GameManager) {
                    const ingColor = ing.color || '#fcd34d';
                    Game.GameManager.spawnParticles(mx, my, 8, 'star', {
                        speedMin: 35, speedMax: 80, gravity: 100, scaleMin: 3.5, scaleMax: 7, colors: [ingColor, '#ffffff']
                    });
                }
                return true;
            }
        }
        
        return false;
    },

    /**
     * Triggered when clicking "ENTREGAR"
     */
    deliverOrder: function() {
        if (!Game.GameManager.activeServingCustomer) return;

        // Retrieve serving customer
        const customer = Game.GameManager.activeServingCustomer;
        
        // Triggers the scoring computations inside GameManager
        Game.GameManager.gradeOrder(customer, this.pancakeStack, this.toppingsApplied);
        
        // Reset plate states
        this.pancakeStack = [];
        this.toppingsApplied = [];
        this.activeIngredient = null;

        // Reset Grill Station plated pancakes list
        if (Game.GrillStation) {
            Game.GrillStation.platedPancakes = [];
        }
    },

    /**
     * Draws the Build Station view on Canvas.
     */
    draw: function(ctx) {
        const width = ctx.canvas.width;
        const height = ctx.canvas.height;

        // 1. Draw Kitchen counter background
        // Cream wooden shelves, turquoise walls
        ctx.fillStyle = '#115e59'; // Deep turquoise wall
        ctx.fillRect(0, 0, width, height);

        // Countertop (Polished light oak wood)
        ctx.fillStyle = '#fffbeb';
        ctx.fillRect(0, 420, width, height - 420);
        ctx.fillStyle = '#fef3c7'; // Rim
        ctx.fillRect(0, 420, width, 12);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(0, 432, width, 4);

        // Wood work surface under the plate
        ctx.fillStyle = '#d97706';
        ctx.fillRect(0, 436, width - 180, height - 436);

        // 2. The Ceramic Plate
        ctx.save();
        ctx.translate(400, 340);
        // Shadow plate
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        ctx.ellipse(0, 25, 140, 45, 0, 0, Math.PI * 2);
        ctx.fill();

        // Outer white ceramic rim
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, 20, 130, 40, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner ceramic ring
        ctx.fillStyle = '#f1f5f9';
        ctx.beginPath();
        ctx.ellipse(0, 20, 95, 28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 3. Draw Pancake stack!
        let currentY = 320;
        this.pancakeStack.forEach((pancake, idx) => {
            // Determine side state for color rendering
            let colorState = 'perfect';
            if (pancake.side1State === 'burnt' || pancake.side2State === 'burnt') colorState = 'burnt';
            else if (pancake.side1State === 'raw' || pancake.side2State === 'raw') colorState = 'raw';
            
            Game.Ingredients.ITEMS.pancake.draw(ctx, 400 + pancake.rx, currentY, colorState, 1.1);
            
            // Increment height for next pancake in stack
            currentY -= 10;
        });

        // 4. Draw Toppings Applied (Sorted by layer categories so Syrups render beautifully under fruits!)
        // Render order: 1. Syrups -> 2. Creams -> 3. Butters -> 4. Fruits
        const sortedToppings = [...this.toppingsApplied].sort((a, b) => {
            const catA = Game.Ingredients.ITEMS[a.id].category;
            const catB = Game.Ingredients.ITEMS[b.id].category;
            
            const order = { 'syrup': 1, 'cream': 2, 'butter': 3, 'fruit': 4 };
            return (order[catA] || 5) - (order[catB] || 5);
        });

        const stackHeightY = 320 - (this.pancakeStack.length * 10);
        sortedToppings.forEach(topping => {
            const ing = Game.Ingredients.ITEMS[topping.id];
            if (!ing) return;

            // Draw relative to stack height surface center
            const tx = 400 + topping.rx;
            const ty = stackHeightY + topping.ry;

            if (ing.category === 'syrup') {
                // Custom bounds radius for syrup waves
                ing.draw(ctx, 400, stackHeightY, 68, 1.1);
            } else {
                ing.draw(ctx, tx, ty, 1.1);
            }
        });

        // 5. Draw Right Sidebar Topping bins dispenser slots
        // Draw shelf background on right side
        ctx.fillStyle = '#0f172a'; // Grey metallic tray panel
        ctx.fillRect(width - 180, 0, 180, height);
        ctx.fillStyle = '#334155';
        ctx.fillRect(width - 180, 0, 4, height);

        // Populate dynamic bins list from unlocked toppings
        const unlocked = Game.GameManager.activeSave ? Game.GameManager.activeSave.unlockedToppings : ['butter', 'blueberry', 'maple'];
        this.bins = [];

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 11px Fredoka';
        ctx.textAlign = 'center';
        ctx.fillText('INGREDIENTES', width - 90, 20);

        unlocked.forEach((tid, idx) => {
            const ing = Game.Ingredients.ITEMS[tid];
            if (!ing) return;

            const bx = width - 90;
            const by = 60 + idx * 64;
            const br = 24;

            // Register bin coords for collision clicks
            this.bins.push({ id: tid, x: bx, y: by, r: br });

            // Draw circular metal tray container
            ctx.fillStyle = this.activeIngredient === tid ? '#f59e0b' : '#1e293b';
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(bx, by, br, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Inner tray cream slot
            ctx.fillStyle = '#fef3c7';
            ctx.beginPath();
            ctx.arc(bx, by, br - 4, 0, Math.PI * 2);
            ctx.fill();

            // Draw the ingredient representation inside
            if (ing.category === 'syrup') {
                // Squeeze bottle
                ctx.fillStyle = ing.color;
                ctx.beginPath();
                ctx.arc(bx, by, br - 12, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.font = '8px Fredoka';
                ctx.fillText('BOTella', bx, by + 3);
            } else {
                // Small thumbnail
                ing.draw(ctx, bx, by + 4, 1.0);
            }

            // Display floating title on hover or name text below
            ctx.fillStyle = '#94a3b8';
            ctx.font = 'bold 7px Fredoka';
            ctx.fillText(ing.name.toUpperCase(), bx, by + br + 8);
        });

        // 6. Deliver button on bottom left workspace
        ctx.save();
        ctx.translate(90, 480);
        ctx.fillStyle = this.pancakeStack.length > 0 ? '#10b981' : '#64748b'; // Green when stack populated
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-70, -20, 140, 40, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 13px Fredoka';
        ctx.textAlign = 'center';
        ctx.fillText('ENTREGAR PLATO', 0, 6);
        ctx.restore();

        // 7. Contextual visual helper alerts & arrows for absolute ease of use!
        ctx.save();
        const pulse = Math.sin(Date.now() / 150) * 2;
        
        if (this.pancakeStack.length === 0) {
            // Case A: No pancakes plated! Warn and guide them back to the Plancha
            ctx.fillStyle = 'rgba(239, 68, 68, 0.95)'; // Glowing warning red
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(140, 180 + pulse, 520, 44, 12);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#fff';
            ctx.font = 'bold 13px Fredoka';
            ctx.textAlign = 'center';
            ctx.fillText('⚠️ EL PLATO ESTÁ VACÍO. ¡VE A LA PLANCHA A COCINAR PANCAKES!', 400, 207 + pulse);
            
            // Draw a big cartoon helper pointing arrow to the left side station switcher
            ctx.fillStyle = '#fbbf24';
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(90, 175);
            ctx.lineTo(135, 175);
            ctx.lineTo(135, 185);
            ctx.lineTo(155, 165);
            ctx.lineTo(135, 145);
            ctx.lineTo(135, 155);
            ctx.lineTo(90, 155);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 8px Fredoka';
            ctx.textAlign = 'center';
            ctx.fillText('¡CLIC PLANCHA!', 120, 138);

        } else if (!this.activeIngredient) {
            // Case B: Has pancakes but no topping selected. Guide them to select a topping from the right
            ctx.fillStyle = 'rgba(245, 158, 11, 0.95)'; // Glowing gold
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(160, 140 + pulse, 480, 40, 12);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#fff';
            ctx.font = 'bold 12px Fredoka';
            ctx.textAlign = 'center';
            ctx.fillText('👈 SELECCIONA UN INGREDIENTE DEL PANEL DE LA DERECHA', 400, 165 + pulse);
            
            // Draw a big cartoon helper pointing arrow to the right sidebar
            ctx.fillStyle = '#f59e0b';
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(width - 230, height / 2 - 10 + pulse);
            ctx.lineTo(width - 195, height / 2 - 10 + pulse);
            ctx.lineTo(width - 195, height / 2 - 25 + pulse);
            ctx.lineTo(width - 182, height / 2 + pulse);
            ctx.lineTo(width - 195, height / 2 + 25 + pulse);
            ctx.lineTo(width - 195, height / 2 + 10 + pulse);
            ctx.lineTo(width - 230, height / 2 + 10 + pulse);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

        } else {
            // Case C: Topping selected! Guide them to click on the pancake stack to apply it
            ctx.fillStyle = 'rgba(16, 185, 129, 0.95)'; // Glowing emerald
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(130, 140 + pulse, 540, 40, 12);
            ctx.fill();
            ctx.stroke();

            // Get ingredient name
            const ingName = Game.Ingredients.ITEMS[this.activeIngredient].name.toUpperCase();
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 12px Fredoka';
            ctx.textAlign = 'center';
            ctx.fillText(`⚡ CLIC EN LA PILA DE PANCAKES PARA DECORAR CON ${ingName}`, 400, 165 + pulse);
            
            // Draw a pulsing visual target highlight/circle around the stack Center
            const stackHeightY = 320 - (this.pancakeStack.length * 10);
            ctx.strokeStyle = 'rgba(16, 185, 129, 0.8)';
            ctx.lineWidth = 3 + Math.abs(pulse);
            ctx.beginPath();
            ctx.ellipse(400, stackHeightY, 82, 32, 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Case D: If toppings are already applied, show a tiny helpful tip to deliver!
        if (this.toppingsApplied.length > 0 && this.pancakeStack.length > 0) {
            ctx.fillStyle = '#fbbf24'; // Flashing gold star box
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(20, 432 + pulse, 140, 18, 5);
            ctx.fill();
            ctx.stroke();
            
            ctx.fillStyle = '#451a03';
            ctx.font = 'bold 8px Fredoka';
            ctx.textAlign = 'center';
            ctx.fillText('👍 ¡LISTO PARA SERVIR!', 90, 444 + pulse);
        }

        ctx.restore();
    }
};
