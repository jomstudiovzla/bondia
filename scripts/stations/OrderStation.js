// Global Game namespace
window.Game = window.Game || {};

/**
 * OrderStation - Lobby Counter Management
 * Renders the restaurant front-end, manages client queue flow, and takes order tickets.
 */
Game.OrderStation = {
    activeCustomer: null, // Customer currently being served at the register

    /**
     * Initializes the Order Station.
     */
    init: function() {
        this.activeCustomer = null;
    },

    /**
     * Updates queue physics, walking, and patience timers.
     */
    update: function(dt) {
        const queue = Game.GameManager.customerQueue;
        
        // Update all customers in queue
        queue.forEach((customer, index) => {
            // Index 0 stands at counter (targetX = 260), others stack behind (targetX = 260 - index * 90)
            customer.targetX = 260 - index * 90;
            customer.update(dt);
        });

        // Set active customer
        if (queue.length > 0) {
            const first = queue[0];
            if (first.state === 'waiting') {
                this.activeCustomer = first;
                first.state = 'ordering';
                
                // Play bell chime if just arrived at register
                Game.SoundManager.playBell();
                
                // Show order balloon overlay via HTML
                const bubble = document.getElementById('order-speech-bubble');
                if (bubble) {
                    bubble.classList.remove('hidden');
                    bubble.querySelector('.bubble-content').innerHTML = `¡Hola! Soy <strong>${first.name}</strong>. ¿Me preparas unos pancakes doraditos?`;
                    
                    // Automatically hide greeting text after 2 seconds (2000ms)
                    setTimeout(() => {
                        // Make sure we only hide it if the same customer is still at the register ordering
                        if (first && first.state === 'ordering') {
                            bubble.classList.add('hidden');
                        }
                    }, 2000);
                }
            }
        } else {
            this.activeCustomer = null;
            const bubble = document.getElementById('order-speech-bubble');
            if (bubble) bubble.classList.add('hidden');
        }
    },

    /**
     * Takes the order of the customer currently at the register.
     */
    takeOrder: function() {
        if (!this.activeCustomer || this.activeCustomer.state !== 'ordering') return;

        // Play flip/writing sound effect
        Game.SoundManager.playFlip();

        const customer = this.activeCustomer;
        customer.state = 'seated';

        // Find an empty seat index (from 0 to 3) in activeOrders
        const activeOrders = Game.GameManager.activeOrders;
        const occupiedSeats = activeOrders.map(c => c.seatIndex);
        let seatIndex = 0;
        for (let s = 0; s < 4; s++) {
            if (!occupiedSeats.includes(s)) {
                seatIndex = s;
                break;
            }
        }

        // Exact Y-aligned seating heights to place customers sitting behind table tops
        const seatCoords = [
            { x: 590, y: 260 }, // Seat 0 (Table 1 left)
            { x: 710, y: 260 }, // Seat 1 (Table 1 right)
            { x: 750, y: 260 }, // Seat 2 (Table 2 left)
            { x: 870, y: 260 }  // Seat 3 (Table 2 right)
        ];

        const targetSeat = seatCoords[seatIndex];
        customer.x = targetSeat.x;
        customer.y = targetSeat.y;
        customer.seatIndex = seatIndex;

        // Add ticket to HUD Rack via UIManager
        Game.UIManager.addTicketToRack(customer.order);

        // Remove from counter queue and place in waiting queue
        Game.GameManager.customerQueue.shift();
        Game.GameManager.activeOrders.push(customer);

        // Hide order speech bubble
        const bubble = document.getElementById('order-speech-bubble');
        if (bubble) bubble.classList.add('hidden');

        // Play cash pour sound to denote order taken
        setTimeout(() => { Game.SoundManager.playPour(); }, 200);
    },

    /**
     * Draws the Order Station graphics on Canvas.
     */
    draw: function(ctx) {
        const width = ctx.canvas.width;
        const height = ctx.canvas.height;
        const breathingOffset = Math.sin(Date.now() / 200) * 3;

        // ---------------------------------------------------------
        // LAYER 1: WALLPAPER BACKGROUND & WINDOW
        // ---------------------------------------------------------
        // Shift colors based on hour of day (GameManager.timeOfDay)
        const timeFactor = Game.GameManager ? Game.GameManager.getDayTimeFactor() : 0.2;
        
        // Base Wall Paint (Warm retro cream-yellow)
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(0, 0, width, height);

        // Striped wallpaper details (cozy retro pattern)
        ctx.fillStyle = '#fde3a7';
        for (let x = 10; x < width; x += 32) {
            ctx.fillRect(x, 0, 8, height);
        }

        // Skirting board (Wood base)
        ctx.fillStyle = '#451a03';
        ctx.fillRect(0, 360, width, 12);
        
        // Floor planks (Warm dark brown wood)
        ctx.fillStyle = '#78350f';
        ctx.fillRect(0, 372, width, height - 372);
        
        // Floor Diagonal seams
        ctx.strokeStyle = '#5c2505';
        ctx.lineWidth = 5;
        for (let i = -100; i < width; i += 60) {
            ctx.beginPath();
            ctx.moveTo(i, 372);
            ctx.lineTo(i + 150, height);
            ctx.stroke();
        }

        // ---------------------------------------------------------
        // LAYER 2: WINDOW & DOORS
        // ---------------------------------------------------------
        // The Sky Window
        ctx.save();
        ctx.translate(width - 190, 50);
        
        // Wood window trim
        ctx.fillStyle = '#854d0e';
        ctx.beginPath();
        ctx.roundRect(0, 0, 130, 130, 8);
        ctx.fill();

        // Sky View inside window
        const skyGrad = ctx.createLinearGradient(0, 0, 0, 110);
        if (timeFactor < 0.6) {
            skyGrad.addColorStop(0, '#60a5fa'); // sky blue
            skyGrad.addColorStop(1, '#93c5fd');
        } else {
            skyGrad.addColorStop(0, '#f97316'); // Sunset orange
            skyGrad.addColorStop(0.5, '#ec4899'); // Sunset pink
            skyGrad.addColorStop(1, '#8b5cf6'); // Sunset purple
        }
        ctx.fillStyle = skyGrad;
        ctx.fillRect(8, 8, 114, 114);

        // Sun / Moon
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(30, 30, 12, 0, Math.PI * 2);
        ctx.fill();

        // Glass reflection diagonals
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(15, 8);
        ctx.lineTo(110, 110);
        ctx.stroke();

        // Wooden grid bars
        ctx.strokeStyle = '#854d0e';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(65, 8);
        ctx.lineTo(65, 122);
        ctx.moveTo(8, 65);
        ctx.lineTo(122, 65);
        ctx.stroke();
        ctx.restore();

        // Entrance Door on far left
        ctx.save();
        ctx.fillStyle = '#5c2505'; // Dark mahogany door
        ctx.fillRect(0, 130, 95, 230);
        
        // Door frame
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 5;
        ctx.strokeRect(0, 130, 95, 230);

        // Door window glass
        ctx.fillStyle = '#93c5fd';
        ctx.fillRect(15, 145, 65, 80);
        ctx.strokeStyle = '#451a03';
        ctx.strokeRect(15, 145, 65, 80);
        
        // "OPEN" wooden sign inside window
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.roundRect(25, 175, 45, 18, 4);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 9px Fredoka';
        ctx.textAlign = 'center';
        ctx.fillText('OPEN', 47, 187);

        // Door knob
        ctx.fillStyle = '#fbbf24'; // Brass knob
        ctx.beginPath();
        ctx.arc(80, 250, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // ---------------------------------------------------------
        // LAYER 3: DECORATIONS (CHALK MENU, POSTER, LAMPS)
        // ---------------------------------------------------------
        // Retro Chalkboard Menu behind counter
        ctx.save();
        ctx.translate(160, 40);
        // Slate frame
        ctx.fillStyle = '#854d0e';
        ctx.beginPath();
        ctx.roundRect(0, 0, 180, 120, 6);
        ctx.fill();
        // Slate interior
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(6, 6, 168, 108);

        // Chalk text
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px Fredoka';
        ctx.textAlign = 'center';
        ctx.fillText('PANCake MENU', 90, 22);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(15, 28);
        ctx.lineTo(165, 28);
        ctx.stroke();

        ctx.font = '8px Outfit';
        ctx.textAlign = 'left';
        ctx.fillText('• Stack of 2 ..... $4.50', 16, 46);
        ctx.fillText('• Stack of 3 ..... $5.50', 16, 62);
        ctx.fillText('• Fruit Topping .. $1.00', 16, 78);
        ctx.fillText('• Syrup / Butter . $0.50', 16, 94);
        
        ctx.fillStyle = '#fef08a';
        ctx.font = 'italic bold 8px Fredoka';
        ctx.fillText('Bon Dia!', 130, 108);
        ctx.restore();

        // Framed Poster of Smiling Pancake
        ctx.save();
        ctx.translate(365, 50);
        ctx.fillStyle = '#854d0e';
        ctx.fillRect(0, 0, 70, 90);
        ctx.fillStyle = '#fffbeb';
        ctx.fillRect(4, 4, 62, 82);
        
        // Smiliy pancake drawing
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#78350f';
        ctx.beginPath();
        ctx.ellipse(35, 45, 22, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // Butter block
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(28, 38, 8, 5);

        // Smiling eyes
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(28, 44, 1.5, 0, Math.PI*2);
        ctx.arc(42, 44, 1.5, 0, Math.PI*2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // ---------------------------------------------------------
        // LAYER 4: CHAIR BACKRESTS
        // ---------------------------------------------------------
        const seatXCoords = [590, 710, 750, 870];
        seatXCoords.forEach(seatX => {
            ctx.save();
            ctx.fillStyle = '#5c2505'; // Dark wood
            // Draw 2 slender vertical spindles for backrest
            ctx.fillRect(seatX - 16, 260, 4, 100);
            ctx.fillRect(seatX + 12, 260, 4, 100);
            // Draw horizontal backrest arch slats
            ctx.beginPath();
            ctx.roundRect(seatX - 18, 255, 36, 12, 4);
            ctx.roundRect(seatX - 18, 275, 36, 8, 2);
            ctx.fill();
            ctx.restore();
        });

        // ---------------------------------------------------------
        // LAYER 5: SEATED CUSTOMERS
        // ---------------------------------------------------------
        // Seated customers sit beautifully on top of the backrests, but behind tables/seat cushions
        Game.GameManager.activeOrders.forEach(customer => {
            if (customer.state === 'seated') {
                customer.draw(ctx, breathingOffset);
            }
        });

        // ---------------------------------------------------------
        // LAYER 6: CHAIR CUSHIONS, LEGS & TABLES
        // ---------------------------------------------------------
        seatXCoords.forEach(seatX => {
            ctx.save();
            // Draw Slender legs (front-facing diagonal angles)
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(seatX - 15, 356); ctx.lineTo(seatX - 20, 395);
            ctx.moveTo(seatX + 15, 356); ctx.lineTo(seatX + 20, 395);
            ctx.moveTo(seatX - 10, 356); ctx.lineTo(seatX - 14, 385);
            ctx.moveTo(seatX + 10, 356); ctx.lineTo(seatX + 14, 385);
            ctx.stroke();

            // Draw padded seat cushions (Warm caramel tan leather)
            ctx.fillStyle = '#b45309';
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(seatX, 356, 19, 5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        });

        // Draw 2 Lobby Tables
        const tableCenters = [650, 810];
        tableCenters.forEach(tx => {
            ctx.save();
            // Pedestal central column leg
            ctx.fillStyle = '#451a03';
            ctx.fillRect(tx - 6, 350, 12, 90);

            // Table base ellipse
            ctx.fillStyle = '#1c1917';
            ctx.beginPath();
            ctx.ellipse(tx, 436, 26, 6, 0, 0, Math.PI * 2);
            ctx.fill();

            // Table top rim and wood plate (Warm golden honey wood)
            ctx.fillStyle = '#d97706';
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.ellipse(tx, 348, 54, 13, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Table top lighter glare reflection overlay
            ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.beginPath();
            ctx.ellipse(tx, 345, 48, 10, 0, 0, Math.PI * 2);
            ctx.fill();

            // Decorative Clay Pot with Green Sprouts sitting on table!
            ctx.fillStyle = '#c2410c'; // Clay
            ctx.beginPath();
            ctx.moveTo(tx - 8, 335);
            ctx.lineTo(tx - 6, 348);
            ctx.lineTo(tx + 6, 348);
            ctx.lineTo(tx + 8, 335);
            ctx.closePath();
            ctx.fill();
            
            // Green leaf bulb sprouts
            ctx.fillStyle = '#22c55e';
            ctx.beginPath();
            ctx.arc(tx - 3, 330, 4, 0, Math.PI*2);
            ctx.arc(tx + 3, 330, 4, 0, Math.PI*2);
            ctx.arc(tx, 326, 3, 0, Math.PI*2);
            ctx.fill();
            ctx.restore();
        });

        // ---------------------------------------------------------
        // LAYER 7: CEILING HANGING BISTRO LAMPS (CASTING LIGHT CONES)
        // ---------------------------------------------------------
        const lampXCoords = [350, 730];
        lampXCoords.forEach(lx => {
            ctx.save();
            // Hanging black cord
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(lx, 0);
            ctx.lineTo(lx, 80);
            ctx.stroke();

            // Golden Bell Lampshade
            ctx.fillStyle = '#eab308';
            ctx.strokeStyle = '#713f12';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(lx, 80, 16, 7, 0, 0, Math.PI*2);
            ctx.fill();
            ctx.stroke();
            
            // Lightbulb glow dot
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(lx, 81, 4, 0, Math.PI * 2);
            ctx.fill();

            // Semi-translucent yellow light cone extending down to floor
            const coneGrad = ctx.createLinearGradient(lx, 82, lx, height);
            coneGrad.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
            coneGrad.addColorStop(1, 'rgba(253, 224, 71, 0.00)');
            
            ctx.fillStyle = coneGrad;
            ctx.beginPath();
            ctx.moveTo(lx - 12, 82);
            ctx.lineTo(lx - 120, height);
            ctx.lineTo(lx + 120, height);
            ctx.lineTo(lx + 12, 82);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        });

        // ---------------------------------------------------------
        // LAYER 8: CUSTOMERS IN QUEUE & THE FRONT COUNTER
        // ---------------------------------------------------------
        // 1. Draw queue customers (standing behind the counter)
        const queue = Game.GameManager.customerQueue;
        for (let i = queue.length - 1; i >= 0; i--) {
            queue[i].draw(ctx, breathingOffset);
        }

        // 2. Front Mahogany Counter
        ctx.fillStyle = '#854d0e'; // Counter front wood
        ctx.fillRect(150, 370, 340, 170); // Y: 370 to 540
        
        ctx.fillStyle = '#451a03'; // Skirting line base on counter bottom
        ctx.fillRect(150, 520, 340, 20);

        // Left and Right wooden column bevel highlights on the counter
        ctx.fillStyle = '#5c2505';
        ctx.fillRect(150, 370, 14, 150);
        ctx.fillRect(476, 370, 14, 150);

        // Counter top shiny wood rim
        ctx.fillStyle = '#a16207'; // Golden honey top
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(140, 350, 360, 20, 6);
        ctx.fill();
        ctx.stroke();

        // 3. Cash Register on counter top
        ctx.save();
        ctx.translate(400, 295); // Sitting on counter top at Y = 350
        ctx.fillStyle = '#94a3b8'; // Grey chassis
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(0, 30, 46, 25, 4); // base
        ctx.moveTo(8, 30);
        ctx.lineTo(16, 12);
        ctx.lineTo(38, 12);
        ctx.lineTo(42, 30);
        ctx.closePath(); // keyboard slope
        ctx.fill();
        ctx.stroke();

        // Screen
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(16, 4, 20, 10);
        ctx.fillStyle = '#22c55e'; // screen green digits
        ctx.fillRect(19, 7, 8, 4);

        // Scanner details
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(10, 36, 6, 3);
        ctx.restore();

        // ---------------------------------------------------------
        // LAYER 9: UI FLOATING TOMAR ORDEN BUTTON
        // ---------------------------------------------------------
        if (this.activeCustomer && this.activeCustomer.state === 'ordering') {
            ctx.save();
            ctx.translate(260, 220 + Math.sin(Date.now() / 150) * 4); // Centered above standing queue customer
            
            // Glowing green prompt bubble
            ctx.fillStyle = '#10b981';
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(-66, 0, 132, 32, 10);
            ctx.fill();
            ctx.stroke();
            
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 11px Fredoka';
            ctx.textAlign = 'center';
            ctx.fillText('TOMAR ORDEN', 0, 19);
            ctx.restore();
        }
    }
};
