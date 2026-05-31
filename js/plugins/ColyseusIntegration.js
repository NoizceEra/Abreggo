/*:
 * @target MZ
 * @plugindesc Connects RPG Maker MZ to a Colyseus Server for MMO gameplay.
 * @author Antigravity
 * @help ColyseusIntegration.js
 * 
 * Make sure colyseus.js is loaded before this plugin.
 */

var ColyseusIntegration = ColyseusIntegration || {};

ColyseusIntegration.client = new Colyseus.Client("ws://localhost:2567");
ColyseusIntegration.room = null;
ColyseusIntegration.otherPlayers = {};

// Basic connection hook
const _Scene_Map_onMapLoaded = Scene_Map.prototype.onMapLoaded;
Scene_Map.prototype.onMapLoaded = function() {
    _Scene_Map_onMapLoaded.call(this);
    
    if (!ColyseusIntegration.room) {
        ColyseusIntegration.client.joinOrCreate("world").then(room => {
            console.log("Joined Colyseus Room!", room.name);
            ColyseusIntegration.room = room;

            room.state.players.onAdd((player, sessionId) => {
                console.log("Player joined!", sessionId);
                if (sessionId !== room.sessionId) {
                    ColyseusIntegration.otherPlayers[sessionId] = player;
                    // TODO: Spawn a Game_Event character on map for this player
                }
            });

            room.state.players.onRemove((player, sessionId) => {
                console.log("Player left!", sessionId);
                delete ColyseusIntegration.otherPlayers[sessionId];
                // TODO: Remove character from map
            });

            room.state.players.onChange((player, sessionId) => {
                if (sessionId !== room.sessionId) {
                    // Update remote player position/direction
                    // This is a simplified outline; real implementation requires hooking into Game_CharacterBase
                }
            });

        }).catch(e => {
            console.error("JOIN ERROR", e);
        });
    }
};

// Intercept local player movement to send to server
const _Game_Player_moveStraight = Game_Player.prototype.moveStraight;
Game_Player.prototype.moveStraight = function(d) {
    if (this.canPass(this.x, this.y, d)) {
        if (ColyseusIntegration.room) {
            // Predict movement locally
            _Game_Player_moveStraight.call(this, d);
            // Send new position to server
            ColyseusIntegration.room.send("move", {
                x: this._x,
                y: this._y,
                direction: this._direction,
                mapId: $gameMap.mapId()
            });
        } else {
            _Game_Player_moveStraight.call(this, d);
        }
    } else {
        this.setDirection(d);
    }
};
