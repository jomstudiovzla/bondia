// Global Game namespace
window.Game = window.Game || {};

/**
 * RankSystem - Player Progression and Unlocks
 * Defines leveling curves, ranks, titles, and item/customer unlocks.
 */
Game.RankSystem = {
    // Array of rank titles
    TITLES: [
        "Novato de la Plancha",      // Rank 1
        "Aprendiz del Apilado",      // Rank 2
        "Entusiasta de la Masa",     // Rank 3
        "Caballero del Sirope",      // Rank 4
        "Gran Maestro del Pancake",  // Rank 5
        "Leyenda de la Pancakeria"   // Rank 6+
    ],

    // Unlocks defined per rank
    UNLOCKS: {
        2: {
            ingredients: ['strawberry', 'strawberry_syrup', 'whipped_cream'],
            customers: ['wally'],
            label: "Sirope de Fresa, Crema Batida, Fresas y al elegante Wally!"
        },
        3: {
            ingredients: ['banana'],
            customers: ['papa_louie'],
            label: "Plátanos Frescos y al Legendario Papa Louie!"
        }
    },

    /**
     * Gets Rank Title by Rank number.
     */
    getTitle: function(rank) {
        const idx = Math.max(0, rank - 1);
        if (idx < this.TITLES.length) {
            return this.TITLES[idx];
        }
        return this.TITLES[this.TITLES.length - 1];
    },

    /**
     * Calculates the XP needed to level up FROM the current rank.
     */
    getXpNeededForNextRank: function(currentRank) {
        // Progressive scaling curve: Rank 1 -> 300, Rank 2 -> 600, Rank 3 -> 1000, etc.
        if (currentRank === 1) return 300;
        if (currentRank === 2) return 600;
        if (currentRank === 3) return 1000;
        return currentRank * 400; // Formula for Rank 4+
    },

    /**
     * Adds XP and handles potential leveling up.
     * Returns an object: { leveledUp: boolean, newRank: number, unlockedIngredients: [], unlockedCustomers: [] }
     */
    addXp: function(profile, xpGained) {
        profile.xp += xpGained;
        
        let leveledUp = false;
        let originalRank = profile.rank;
        let unlockedIngredients = [];
        let unlockedCustomers = [];

        while (true) {
            let needed = this.getXpNeededForNextRank(profile.rank);
            if (profile.xp >= needed) {
                profile.xp -= needed;
                profile.rank++;
                leveledUp = true;
                
                // Add unlocks for the newly achieved rank
                const rankUnlocks = this.UNLOCKS[profile.rank];
                if (rankUnlocks) {
                    if (rankUnlocks.ingredients) {
                        unlockedIngredients.push(...rankUnlocks.ingredients);
                        profile.unlockedToppings.push(...rankUnlocks.ingredients);
                    }
                    if (rankUnlocks.customers) {
                        unlockedCustomers.push(...rankUnlocks.customers);
                        profile.unlockedCustomers.push(...rankUnlocks.customers);
                    }
                }
            } else {
                break;
            }
        }

        // Clean duplicates from profile unlocks just in case
        profile.unlockedToppings = [...new Set(profile.unlockedToppings)];
        profile.unlockedCustomers = [...new Set(profile.unlockedCustomers)];

        return {
            leveledUp: leveledUp,
            originalRank: originalRank,
            newRank: profile.rank,
            unlockedIngredients: unlockedIngredients,
            unlockedCustomers: unlockedCustomers
        };
    }
};
