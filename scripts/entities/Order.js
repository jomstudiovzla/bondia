// Global Game namespace
window.Game = window.Game || {};

/**
 * Order Entity
 * Represents a customer order/recipe ticket.
 */
Game.Order = class {
    constructor(customerId) {
        this.customerId = customerId;
        this.numPancakes = 2; // Default 2 pancakes
        this.cookLevel = 'perfect'; // perfect (standard cook time)
        
        // Toppings requested on the ticket
        // Structure of each topping item:
        // { id: 'butter', count: 2, side: 'center' }
        // { id: 'maple', count: 1, side: 'all' }
        this.toppings = [];
    }

    /**
     * Renders a highly polished visual ticket layout on HTML5 Canvas.
     * Useful for drawing the expanded ticket when hover/clicked or when rendering in the station views.
     */
    static drawTicket(ctx, x, y, order, width = 110, height = 180) {
        ctx.save();
        ctx.translate(x, y);

        // Draw Ticket Body (physical creamy cardboard paper card)
        ctx.fillStyle = '#fffbeb';
        ctx.strokeStyle = '#854d0e';
        ctx.lineWidth = 4;
        
        // Rounded card
        ctx.beginPath();
        ctx.roundRect(0, 0, width, height, 10);
        ctx.fill();
        ctx.stroke();

        // Top Border Header Color
        const customerColor = Game.Customer.getProfileColor(order.customerId);
        ctx.fillStyle = customerColor;
        ctx.beginPath();
        ctx.roundRect(0, 0, width, 24, { tl: 8, tr: 8, bl: 0, br: 0 });
        ctx.fill();
        ctx.stroke();

        // Customer Name
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px Fredoka';
        ctx.textAlign = 'center';
        ctx.fillText(order.customerId.toUpperCase(), width / 2, 16);

        // Dotted separation lines
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);

        // Section 1: Pancakes & Cook Time
        ctx.beginPath();
        ctx.moveTo(8, 60);
        ctx.lineTo(width - 8, 60);
        ctx.stroke();

        // Draw Pancake Stack Icon
        ctx.fillStyle = '#f59e0b';
        ctx.setLineDash([]); // Reset dash
        
        // Render simple stacked pancake icon on ticket
        ctx.save();
        ctx.translate(width / 2 - 28, 42); // Shift slightly left to accommodate checkbox
        for(let i = 0; i < order.numPancakes; i++) {
            ctx.fillStyle = '#d97706';
            ctx.beginPath();
            ctx.ellipse(20, i * -4, 16, 5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.ellipse(20, i * -4 - 1, 14, 4, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        // Cook Level Label on ticket
        ctx.fillStyle = '#78350f';
        ctx.font = 'bold 9px Fredoka';
        ctx.textAlign = 'left';
        ctx.fillText(`${order.numPancakes} PAN`, 45, 54);

        // Pancake Stack Checkbox (Real-time tracking of plated pancakes)
        const platedCount = (Game.BuildStation && Game.BuildStation.pancakeStack) ? Game.BuildStation.pancakeStack.length : 0;
        const isPancakesCompleted = platedCount >= order.numPancakes;

        ctx.save();
        ctx.translate(width - 22, 38);
        if (isPancakesCompleted) {
            ctx.fillStyle = '#10b981'; // Green checkbox
            ctx.strokeStyle = '#047857';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(0, 0, 14, 14, 3);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#fff';
            ctx.font = 'bold 10px Fredoka';
            ctx.textAlign = 'center';
            ctx.fillText('✓', 7, 11);
        } else {
            ctx.fillStyle = 'rgba(0,0,0,0.05)';
            ctx.strokeStyle = '#b45309';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(0, 0, 14, 14, 3);
            ctx.fill();
            ctx.stroke();
        }
        ctx.restore();

        // Section 2: Toppings Layout drawing
        let currentY = 75;
        
        // Draw visual icons representing each topping
        order.toppings.forEach(topping => {
            const ing = Game.Ingredients.ITEMS[topping.id];
            if (!ing) return;

            // Determine if topping is completed
            const appliedCount = (Game.BuildStation && Game.BuildStation.toppingsApplied) ? 
                Game.BuildStation.toppingsApplied.filter(t => t.id === topping.id && (ing.category === 'syrup' || t.side === topping.side)).length : 0;
            const isCompleted = appliedCount >= topping.count;

            // Topping row outline
            ctx.fillStyle = isCompleted ? 'rgba(16, 185, 129, 0.12)' : 'rgba(251, 191, 36, 0.12)'; // Soft green if done, soft gold otherwise
            ctx.strokeStyle = isCompleted ? 'rgba(16, 185, 129, 0.2)' : 'rgba(251, 191, 36, 0.2)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(6, currentY - 11, width - 12, 26, 6); // taller row (26px) for stacked column info
            ctx.fill();
            ctx.stroke();

            // Draw small thumbnail icon on ticket
            ctx.font = '13px Outfit';
            ctx.textAlign = 'left';
            ctx.fillText(ing.icon, 10, currentY + 7);

            // Topping name (Top of column)
            ctx.fillStyle = '#451a03';
            ctx.font = 'bold 8px Fredoka';
            ctx.fillText(ing.name.toUpperCase(), 28, currentY - 2);

            // Quantity and positioning details (Bottom of same column!)
            ctx.fillStyle = '#854d0e';
            ctx.font = 'bold 7px Outfit';
            ctx.textAlign = 'left';
            
            let posLabel = '';
            if (topping.side === 'left') posLabel = 'IZQUIERDA';
            else if (topping.side === 'right') posLabel = 'DERECHA';
            else if (topping.side === 'center') posLabel = 'CENTRO';
            else if (topping.side === 'all') posLabel = 'TODO';
            
            ctx.fillText(`${topping.count}x [${posLabel}]`, 28, currentY + 10);

            // Topping Checkbox on the right
            ctx.save();
            ctx.translate(width - 22, currentY - 5);
            if (isCompleted) {
                ctx.fillStyle = '#10b981'; // Green checkbox
                ctx.strokeStyle = '#047857';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(0, 0, 14, 14, 3);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = '#fff';
                ctx.font = 'bold 10px Fredoka';
                ctx.textAlign = 'center';
                ctx.fillText('✓', 7, 11);
            } else {
                ctx.fillStyle = 'rgba(0,0,0,0.05)';
                ctx.strokeStyle = '#b45309';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(0, 0, 14, 14, 3);
                ctx.fill();
                ctx.stroke();
            }
            ctx.restore();

            currentY += 29; // Taller spacer to accommodate larger rows
        });

        ctx.restore();
    }

    /**
     * Generates a random pancake order suitable for the player's current progression level.
     */
    static generateRandomOrder(customerId, unlockedToppings) {
        const order = new Game.Order(customerId);
        
        // Stack Height: Rank 1 -> 2 pancakes. Rank 2+ -> 2 or 3 pancakes.
        const canTriple = unlockedToppings.includes('strawberry');
        order.numPancakes = (canTriple && Math.random() > 0.5) ? 3 : 2;

        // Categorize unlocked ingredients to build cohesive recipes
        const fruits = [];
        const syrups = [];
        const creams = [];
        const butters = [];

        unlockedToppings.forEach(tid => {
            const ing = Game.Ingredients.ITEMS[tid];
            if (!ing) return;
            if (ing.category === 'fruit') fruits.push(tid);
            else if (ing.category === 'syrup') syrups.push(tid);
            else if (ing.category === 'cream') creams.push(tid);
            else if (ing.category === 'butter') butters.push(tid);
        });

        // 1. Roll Butter (highly probable, e.g. 70% chance)
        if (butters.length > 0 && Math.random() < 0.75) {
            order.toppings.push({
                id: butters[0],
                count: Math.random() > 0.4 ? 2 : 1, // 1 or 2 butter pats
                side: 'center'
            });
        }

        // 2. Roll Fruit toppings (0, 1, or 2 different fruits in split arrangement)
        if (fruits.length > 0 && Math.random() < 0.8) {
            const chosenFruit = fruits[Math.floor(Math.random() * fruits.length)];
            
            // Layout placement options
            const layoutRoll = Math.random();
            if (layoutRoll < 0.4) {
                // Centered fruits
                order.toppings.push({
                    id: chosenFruit,
                    count: 4,
                    side: 'center'
                });
            } else {
                // Split layout fruits (e.g. left side)
                order.toppings.push({
                    id: chosenFruit,
                    count: 3,
                    side: 'left'
                });

                // Option to add a second distinct fruit on the opposite side if unlocked
                if (fruits.length > 1 && Math.random() > 0.5) {
                    const secondFruit = fruits.find(f => f !== chosenFruit) || chosenFruit;
                    order.toppings.push({
                        id: secondFruit,
                        count: 3,
                        side: 'right'
                    });
                }
            }
        }

        // 3. Roll Whipped Cream
        if (creams.length > 0 && Math.random() < 0.6) {
            order.toppings.push({
                id: creams[0],
                count: 1,
                side: 'center'
            });
        }

        // 4. Roll Syrup (90% chance to have a syrup drizzle)
        if (syrups.length > 0 && Math.random() < 0.9) {
            const chosenSyrup = syrups[Math.floor(Math.random() * syrups.length)];
            order.toppings.push({
                id: chosenSyrup,
                count: 1, // Syrups are continuous, counts as 1 continuous drizzle
                side: 'all'
            });
        }

        return order;
    }
};
