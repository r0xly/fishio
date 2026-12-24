import { curveEps, nextPow2, Point, Ticker } from "pixi.js";
import { Game } from "../game";
import { Humanoid } from "../objects/humanoid";
import { setPlayerLocation } from "../../../common/src/network/messages/client-to-server/set-player-location";
import { ClaimCollectable } from "../../../common/src/network/messages/client-to-server/claim-collectable";
import { CollectableType } from "../../../common/src/types/collectable-type";
import { EatPlayer } from "../../../common/src/network/messages/client-to-server/eat-player";
import { Respawn } from "../../../common/src/network/messages/client-to-server/respawn";
import { PopupWindow } from "./ui/popup-window";
import { ButtonData } from "./ui/button-data";
import { PopupWindowController } from "./ui/popup-window-controller";
import { MAP_MAX_X, MAP_MAX_Y, MAP_MIN_X, MAP_MIN_Y } from "../../../common/src/const";
import { randomInt } from "../../../common/src/util/random";

/** The movement speed of the player. */
const PLAYER_SPEED = 4;

/** The movement speed of the player while running. */
const PLAYER_RUN_SPEED = 8;

/** The speed at which the player rotates toward the target rotation. */
const ROTATION_SPEED = 7;

/** The animation time multiplier. Numbers below one will slow down the animation. */
const ANIMATION_SPEED_SCALE = 1 / 10;

/** How much (in radians) the fish's animation will rotate. */
const ANIMATION_RANGE = Math.PI / 10;

/** Extra collection radius added only for orbs. */
const ORB_COLLECT_RADIUS_OFFSET = 20;

/**
 * Controls the local player's humanoid, including movement, rotation, and the hover animation.
 */
export class PlayerController
{
    /** The rotation of the player (not including the animation's rotation). */
    private currentRotation = 0;

    /** The rotation which the player wants to achieve (not including the animation's rotation). */
    private targetRotation = 0;

    /** The the current rotation of the animation. The humanoid's real rotation will eqaul currentRotation + rotationAnimationOffset.*/
    private rotationAnimationOffset = 0;

    /** The current time of the animation. */
    private animationTime = 0;

    /** The popup window shown when the player dies. */
    private respawnWindow: PopupWindow;

    /** The local player's humanoid. Undefined if the player is not spawned. */
    humanoid?: Humanoid;

    constructor(private game: Game)
    {
        const respawnMessage = new Respawn();
        const respawnWidnow = new PopupWindow("You died");
        const respawnButton = new ButtonData("Respawn", () => 
        {
            this.game.networkController.messages.sendMessage(respawnMessage);
            this.game.popupWindowController.clearWindow();
        });

        respawnWidnow.addButton(respawnButton);
        this.respawnWindow = respawnWidnow;

        game.pixi.ticker.add((ticker) => 
        {
            this.update(ticker);
        });
    }

    /**
     * Spawns the local player.
     */
    spawnPlayer()
    {
        /** Prevents humanoid duplicaiton. */
        if (this.humanoid)
        {
            this.despawnPlayer();
        }

        this.humanoid = new Humanoid(this.game.networkController.players.localPlayer.displayName);
        this.humanoid.x = randomInt(MAP_MIN_X, MAP_MAX_X);
        this.humanoid.y = randomInt(MAP_MIN_Y, MAP_MAX_Y);
        this.game.workspace.addChild(this.humanoid);
    }

    /**
     * Removes the local player.
     * 
     * @param playerDied True if the player is being despawned because of a death. This will enable a respawn screen.
     */
    despawnPlayer(playerDied: boolean = false)
    {
        if (this.humanoid)
        {
            this.humanoid.destroy();
            this.humanoid = undefined;

            if (playerDied)
            {
                this.game.popupWindowController.showWindow(this.respawnWindow);
            }
        }

    }

    /**
     * An update tick for all player logic.
     * 
     * @param ticker 
     */
    private update(ticker: Ticker)
    {
        const humanoid = this.humanoid;

        if (humanoid === undefined)
        {
            return;
        }

        const collisionController = this.game.collisionController;
        const deltaTime = ticker.deltaTime;
        const players = this.game.networkController.players.getPlayers();

        const moveDirection = new Point(this.game.inputController.getHorizontalAxis(), this.game.inputController.getVerticalAxis()).normalize();

        // Prevents nan / undefined numbers when there is no inout
        moveDirection.x = moveDirection.x || 0;
        moveDirection.y = moveDirection.y || 0;

        /** The new, desired updated position of the player. */
        let currentSpeed = PLAYER_SPEED;

        if (this.game.inputController.isKeyDown(" "))
        {
            currentSpeed = PLAYER_RUN_SPEED;
        }

        const newX = humanoid.x + (currentSpeed * deltaTime * moveDirection.x);
        const newY = humanoid.y + (currentSpeed * deltaTime * moveDirection.y);

        /** True if the player's humanoid is actively moving. */
        const isMoving = moveDirection.x !== 0 || moveDirection.y !== 0;

        /**
         * Movement logic.
         */

        if (!collisionController.pointCollides(newX, humanoid.y) && (MAP_MIN_X < newX && newX < MAP_MAX_X)) 
        {
            humanoid.x = newX;
        }
        if (!collisionController.pointCollides(humanoid.x, newY) && (MAP_MIN_Y < newY && newY < MAP_MAX_Y)) 
        {
            humanoid.y = newY;                
        }

        /**
         * Rotation and animation logic
         */

        if (moveDirection.x !== 0 || moveDirection.y !== 0 && !(moveDirection.x === 0 && moveDirection.y === 0))        // This only updates the target rotation when the player is moving.
        {
            this.targetRotation = Math.atan2(moveDirection.y, moveDirection.x);
        }

        if (isMoving || (!isMoving && Math.abs(this.rotationAnimationOffset) > 0.05)) 
        {
            this.rotationAnimationOffset = Math.sin(this.animationTime) * ANIMATION_RANGE;
            this.animationTime += ticker.deltaTime * ANIMATION_SPEED_SCALE;
        }

        // Calculate shortest angular difference (-PI to PI)
        let delta = this.targetRotation - this.currentRotation;
        delta = Math.atan2(Math.sin(delta), Math.cos(delta));

        // Apply linear step toward target rotation
        this.currentRotation += delta * Math.min(ROTATION_SPEED * ticker.deltaTime * 0.016, 1);

        // Set final rotation with animation offset
        humanoid.fish.rotation = this.currentRotation + this.rotationAnimationOffset;

        this.game.networkController.messages.sendMessage(new setPlayerLocation(humanoid.x, humanoid.y, humanoid.fish.rotation));

        /**
         * Collectable collection and player eating.
         */

        this.game.collectableController.forEachCollectable((collectable) =>
        {
            const deltaX = collectable.x - humanoid.x;
            const deltaY = collectable.y - humanoid.y;
            const eatRadius = humanoid.height / 2
                + (collectable.type === CollectableType.orb ? ORB_COLLECT_RADIUS_OFFSET : 0);

            if (deltaX * deltaX + deltaY * deltaY <= eatRadius * eatRadius)
            {
                const claimCollectableMessage = new ClaimCollectable(collectable.type, collectable.id);

                this.game.networkController.messages.sendMessage(claimCollectableMessage);
            }
        });

        for (const player of players)
        {
            if (player.humanoid)
            {
                const distance = player.humanoid.position.subtract(this.humanoid.position).magnitude();

                if (distance - (player.humanoid.height / 2) <= (humanoid.height) / 2)
                {
                    this.game.networkController.messages.sendMessage(new EatPlayer(player.userId));
                }
            }
        }
    }
}