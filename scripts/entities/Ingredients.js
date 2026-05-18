// Global Game namespace
window.Game = window.Game || {};

/**
 * Ingredients Definition Database
 * Stores unlock levels, display names, and high-performance vector rendering formulas for all foods.
 */
Game.Ingredients = {
    // ----------------------------------------------------------------------
    // CATEGORY DEFINITIONS
    // ----------------------------------------------------------------------
    CATEGORIES: {
        PANCAKE: 'pancake',
        BUTTER: 'butter',
        FRUIT: 'fruit',
        SYRUP: 'syrup',
        CREAM: 'cream'
    },

    // ----------------------------------------------------------------------
    // INGREDIENTS LIST
    // ----------------------------------------------------------------------
    ITEMS: {
        // Pancake base
        pancake: {
            id: 'pancake',
            name: 'Pancake',
            category: 'pancake',
            unlockRank: 1,
            color: '#f59e0b',
            icon: '🥞',
            // Custom vector canvas drawing method
            draw: (ctx, x, y, state = 'perfect', scale = 1) => {
                ctx.save();
                ctx.translate(x, y);
                ctx.scale(scale, scale);

                let fillCol, strokeCol, innerCol;
                if (state === 'raw') {
                    fillCol = '#fef3c7'; // Pale yellow-beige
                    strokeCol = '#f59e0b';
                    innerCol = '#fffbeb';
                } else if (state === 'perfect') {
                    fillCol = '#d97706'; // Golden brown
                    strokeCol = '#78350f';
                    innerCol = '#f59e0b';
                } else if (state === 'burnt') {
                    fillCol = '#451a03'; // Dark charcoal brown
                    strokeCol = '#1c0a00';
                    innerCol = '#271000';
                }

                // 3D Rim / Height (Thickness)
                ctx.fillStyle = strokeCol;
                ctx.beginPath();
                ctx.ellipse(0, 4, 70, 22, 0, 0, Math.PI * 2);
                ctx.fill();

                // Main body ellipse
                ctx.fillStyle = fillCol;
                ctx.strokeStyle = strokeCol;
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.ellipse(0, 0, 70, 20, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                // Fluffy Center / Inner Golden highlight ring
                ctx.fillStyle = innerCol;
                ctx.beginPath();
                ctx.ellipse(0, -2, 54, 14, 0, 0, Math.PI * 2);
                ctx.fill();

                // Cook dimples/spots
                ctx.fillStyle = strokeCol;
                ctx.globalAlpha = 0.2;
                
                // Spot 1
                ctx.beginPath();
                ctx.ellipse(-25, -4, 8, 4, 0.2, 0, Math.PI * 2);
                ctx.fill();
                
                // Spot 2
                ctx.beginPath();
                ctx.ellipse(20, 2, 12, 5, -0.1, 0, Math.PI * 2);
                ctx.fill();

                // Spot 3
                ctx.beginPath();
                ctx.ellipse(5, -6, 6, 3, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.restore();
            }
        },

        // 1. Butter (Unlocked Rank 1)
        butter: {
            id: 'butter',
            name: 'Mantequilla',
            category: 'butter',
            unlockRank: 1,
            color: '#fef08a',
            icon: '🧈',
            draw: (ctx, x, y, scale = 1) => {
                ctx.save();
                ctx.translate(x, y);
                ctx.scale(scale, scale);

                // Drawing an isometric yellow butter block
                ctx.lineWidth = 3;
                ctx.strokeStyle = '#ca8a04';
                
                // Front-right panel
                ctx.fillStyle = '#facc15';
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(15, 6);
                ctx.lineTo(15, -4);
                ctx.lineTo(0, -10);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Front-left panel
                ctx.fillStyle = '#eab308';
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(-15, 6);
                ctx.lineTo(-15, -4);
                ctx.lineTo(0, -10);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Top panel
                ctx.fillStyle = '#fef08a';
                ctx.beginPath();
                ctx.moveTo(0, -10);
                ctx.lineTo(15, -16);
                ctx.lineTo(0, -22);
                ctx.lineTo(-15, -16);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.restore();
            }
        },

        // 2. Blueberries (Unlocked Rank 1)
        blueberry: {
            id: 'blueberry',
            name: 'Arándanos',
            category: 'fruit',
            unlockRank: 1,
            color: '#1e3a8a',
            icon: '🫐',
            draw: (ctx, x, y, scale = 1) => {
                ctx.save();
                ctx.translate(x, y);
                ctx.scale(scale, scale);

                // Small 3D blue orb
                const grad = ctx.createRadialGradient(-3, -3, 1, 0, 0, 9);
                grad.addColorStop(0, '#60a5fa');
                grad.addColorStop(0.3, '#2563eb');
                grad.addColorStop(1, '#1e3a8a');

                ctx.fillStyle = grad;
                ctx.strokeStyle = '#1d4ed8';
                ctx.lineWidth = 2.5;

                ctx.beginPath();
                ctx.arc(0, 0, 8, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                // Crown/Star-shaped tip in top-center
                ctx.fillStyle = '#1e293b';
                ctx.beginPath();
                ctx.arc(-1, -2, 2, 0, Math.PI * 2);
                ctx.fill();

                // Glistening white sparkle dot
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(3, -3, 1.5, 0, Math.PI * 2);
                ctx.fill();

                ctx.restore();
            }
        },

        // 3. Strawberries (Unlocked Rank 2)
        strawberry: {
            id: 'strawberry',
            name: 'Fresas',
            category: 'fruit',
            unlockRank: 2,
            color: '#ef4444',
            icon: '🍓',
            draw: (ctx, x, y, scale = 1) => {
                ctx.save();
                ctx.translate(x, y);
                ctx.scale(scale, scale);

                // Heart-shaped red strawberry vector
                ctx.strokeStyle = '#7f1d1d';
                ctx.lineWidth = 3;
                
                const grad = ctx.createRadialGradient(-2, -3, 2, 0, 2, 12);
                grad.addColorStop(0, '#fca5a5');
                grad.addColorStop(0.2, '#ef4444');
                grad.addColorStop(1, '#991b1b');
                
                ctx.fillStyle = grad;
                
                ctx.beginPath();
                ctx.moveTo(0, -8);
                // Left curve
                ctx.bezierCurveTo(-12, -12, -12, 4, 0, 10);
                // Right curve
                ctx.bezierCurveTo(12, 4, 12, -12, 0, -8);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Golden seeds
                ctx.fillStyle = '#fde047';
                const seedCoords = [
                    [-4, -3], [4, -3], [0, 0], [-5, 3], [5, 3], [0, 6]
                ];
                seedCoords.forEach(c => {
                    ctx.beginPath();
                    ctx.ellipse(c[0], c[1], 1, 1.8, 0.2, 0, Math.PI * 2);
                    ctx.fill();
                });

                // Green cap leaf
                ctx.fillStyle = '#22c55e';
                ctx.strokeStyle = '#15803d';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(0, -8);
                ctx.lineTo(-6, -11);
                ctx.lineTo(-2, -7);
                ctx.lineTo(0, -13);
                ctx.lineTo(2, -7);
                ctx.lineTo(6, -11);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.restore();
            }
        },

        // 4. Bananas (Unlocked Rank 3)
        banana: {
            id: 'banana',
            name: 'Plátano',
            category: 'fruit',
            unlockRank: 3,
            color: '#fef08a',
            icon: '🍌',
            draw: (ctx, x, y, scale = 1) => {
                ctx.save();
                ctx.translate(x, y);
                ctx.scale(scale, scale);

                // Banana slice: creamy yellow circle with a textured inner ring
                ctx.lineWidth = 3;
                ctx.strokeStyle = '#eab308';
                ctx.fillStyle = '#fef9c3';

                ctx.beginPath();
                ctx.arc(0, 0, 9, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                // Inner core ring
                ctx.strokeStyle = '#fef08a';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(0, 0, 4, 0, Math.PI * 2);
                ctx.stroke();

                // Center core seeds
                ctx.fillStyle = '#854d0e';
                ctx.globalAlpha = 0.6;
                const seedAngles = [0, Math.PI * 0.67, Math.PI * 1.33];
                seedAngles.forEach(ang => {
                    const sx = Math.cos(ang) * 1.8;
                    const sy = Math.sin(ang) * 1.8;
                    ctx.beginPath();
                    ctx.arc(sx, sy, 0.7, 0, Math.PI * 2);
                    ctx.fill();
                });

                ctx.restore();
            }
        },

        // 5. Maple Syrup (Unlocked Rank 1)
        maple: {
            id: 'maple',
            name: 'Sirope de Arce',
            category: 'syrup',
            unlockRank: 1,
            color: '#b45309',
            icon: '🍯',
            // Draw a beautiful syrup layer. Points is an array of coords of pancake pile or circular radius.
            draw: (ctx, x, y, boundsRadius = 55, scale = 1) => {
                ctx.save();
                ctx.translate(x, y);
                ctx.scale(scale, scale);

                ctx.strokeStyle = '#78350f';
                ctx.lineWidth = 3;
                ctx.fillStyle = 'rgba(180, 83, 9, 0.85)'; // Translucent syrup

                // Draw interlocking wavy syrup curves
                ctx.beginPath();
                ctx.moveTo(-boundsRadius * 0.6, -3);
                ctx.bezierCurveTo(-boundsRadius * 0.3, 10, -boundsRadius * 0.1, -12, boundsRadius * 0.2, 5);
                ctx.bezierCurveTo(boundsRadius * 0.5, 14, boundsRadius * 0.7, -6, boundsRadius * 0.8, -2);
                ctx.bezierCurveTo(boundsRadius * 0.9, -15, boundsRadius * 0.3, -22, 0, -18);
                ctx.bezierCurveTo(-boundsRadius * 0.4, -14, -boundsRadius * 0.8, -10, -boundsRadius * 0.6, -3);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Extra glistening drip lines
                ctx.fillStyle = 'rgba(251, 191, 36, 0.6)';
                ctx.beginPath();
                ctx.ellipse(boundsRadius * 0.1, -1, boundsRadius * 0.4, 4, 0.1, 0, Math.PI * 2);
                ctx.fill();

                ctx.restore();
            }
        },

        // 6. Strawberry Syrup (Unlocked Rank 2)
        strawberry_syrup: {
            id: 'strawberry_syrup',
            name: 'Sirope de Fresa',
            category: 'syrup',
            unlockRank: 2,
            color: '#dc2626',
            icon: '🍓🍯',
            draw: (ctx, x, y, boundsRadius = 55, scale = 1) => {
                ctx.save();
                ctx.translate(x, y);
                ctx.scale(scale, scale);

                ctx.strokeStyle = '#7f1d1d';
                ctx.lineWidth = 3;
                ctx.fillStyle = 'rgba(220, 38, 38, 0.85)'; // Glistening red syrup

                ctx.beginPath();
                ctx.moveTo(-boundsRadius * 0.7, -4);
                ctx.bezierCurveTo(-boundsRadius * 0.4, 8, -boundsRadius * 0.1, -10, boundsRadius * 0.3, 6);
                ctx.bezierCurveTo(boundsRadius * 0.6, 12, boundsRadius * 0.8, -8, boundsRadius * 0.85, -1);
                ctx.bezierCurveTo(boundsRadius * 0.9, -16, boundsRadius * 0.3, -20, 0, -16);
                ctx.bezierCurveTo(-boundsRadius * 0.3, -13, -boundsRadius * 0.8, -11, -boundsRadius * 0.7, -4);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Shine overlay
                ctx.fillStyle = 'rgba(254, 202, 202, 0.4)';
                ctx.beginPath();
                ctx.ellipse(-boundsRadius * 0.15, -4, boundsRadius * 0.3, 3, -0.05, 0, Math.PI * 2);
                ctx.fill();

                ctx.restore();
            }
        },

        // 7. Whipped Cream (Unlocked Rank 2)
        whipped_cream: {
            id: 'whipped_cream',
            name: 'Crema Batida',
            category: 'cream',
            unlockRank: 2,
            color: '#f8fafc',
            icon: '🧁',
            draw: (ctx, x, y, scale = 1) => {
                ctx.save();
                ctx.translate(x, y);
                ctx.scale(scale, scale);

                // Fluffy white whipped cream vector swirl
                ctx.strokeStyle = '#cbd5e1';
                ctx.lineWidth = 3;
                ctx.fillStyle = '#ffffff';

                // Shadow ellipse underneath
                ctx.fillStyle = 'rgba(0,0,0,0.15)';
                ctx.beginPath();
                ctx.ellipse(0, 10, 16, 5, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.moveTo(-15, 8);
                ctx.bezierCurveTo(-22, 6, -18, -4, -8, 0);
                ctx.bezierCurveTo(-14, -8, -4, -12, 0, -6);
                ctx.bezierCurveTo(4, -12, 14, -8, 8, 0);
                ctx.bezierCurveTo(18, -4, 22, 6, 15, 8);
                ctx.bezierCurveTo(20, 14, -20, 14, -15, 8);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Swirl center detail lines
                ctx.strokeStyle = '#e2e8f0';
                ctx.lineWidth = 2.5;
                
                ctx.beginPath();
                ctx.moveTo(-8, 3);
                ctx.quadraticCurveTo(-2, -2, 0, -6);
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(8, 3);
                ctx.quadraticCurveTo(2, -2, 0, -6);
                ctx.stroke();

                ctx.restore();
            }
        }
    },

    // ----------------------------------------------------------------------
    // UTILITY METHODS
    // ----------------------------------------------------------------------

    /**
     * Checks if an ingredient is unlocked at a given rank.
     */
    isUnlocked: function(ingredientId, rank) {
        const item = this.ITEMS[ingredientId];
        if (!item) return false;
        return rank >= item.unlockRank;
    },

    /**
     * Gets a list of all unlocked items for a given rank.
     */
    getUnlockedItems: function(rank) {
        const list = [];
        for (let key in this.ITEMS) {
            if (this.ITEMS[key].unlockRank <= rank) {
                list.push(this.ITEMS[key]);
            }
        }
        return list;
    }
};
