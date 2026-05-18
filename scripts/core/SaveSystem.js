// Global Game namespace
window.Game = window.Game || {};

/**
 * SaveSystem - LocalStorage State Persistence
 * Handles multiple save slots, autosaving, profile statistics, and state resets.
 */
Game.SaveSystem = {
    PREFIX: 'papas_pancakeria_slot_',

    // Default Profile template
    DEFAULT_DATA: {
        rank: 1,
        xp: 0,
        money: 0.00,
        day: 1,
        unlockedToppings: ['butter', 'blueberry', 'maple'],
        unlockedCustomers: ['cooper', 'prudence'],
        highScores: {} // Track personal customer highscores if wanted
    },

    /**
     * Checks if a save slot exists.
     */
    exists: function(slotNum) {
        return localStorage.getItem(this.PREFIX + slotNum) !== null;
    },

    /**
     * Loads a profile from a slot. If empty, returns default values.
     */
    load: function(slotNum) {
        const key = this.PREFIX + slotNum;
        const raw = localStorage.getItem(key);
        if (!raw) {
            return JSON.parse(JSON.stringify(this.DEFAULT_DATA));
        }
        try {
            const data = JSON.parse(raw);
            // Ensure deep-merging/fallback for any newly added structure in future patches
            return Object.assign({}, this.DEFAULT_DATA, data);
        } catch (e) {
            console.error("Failed to parse save data for slot " + slotNum + ", resetting.", e);
            return JSON.parse(JSON.stringify(this.DEFAULT_DATA));
        }
    },

    /**
     * Saves a profile to a slot.
     */
    save: function(slotNum, data) {
        const key = this.PREFIX + slotNum;
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (e) {
            console.error("Failed to save data for slot " + slotNum, e);
            return false;
        }
    },

    /**
     * Deletes a profile slot.
     */
    delete: function(slotNum) {
        const key = this.PREFIX + slotNum;
        localStorage.removeItem(key);
    },

    /**
     * Formats statistics summary for slot selection menu.
     */
    getStats: function(slotNum) {
        const key = this.PREFIX + slotNum;
        const raw = localStorage.getItem(key);
        if (!raw) {
            return 'Vacío - Click para iniciar';
        }
        try {
            const data = JSON.parse(raw);
            const r = data.rank || 1;
            const d = data.day || 1;
            const m = (data.money !== undefined) ? Number(data.money).toFixed(2) : '0.00';
            return `Día ${d} • Rango ${r} • Propinas $${m}`;
        } catch (e) {
            return 'Datos Corruptos - Click para Reestablecer';
        }
    }
};
