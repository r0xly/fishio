import { Sprite, Texture } from "pixi.js";

/** Minimum movement (squared) required to update rotation. */
const MIN_ROTATION_DISTANCE_SQUARED = 0.01;

/** Rotation offset to match sprite art orientation (radians). */
const ROTATION_OFFSET = 0;

/** How quickly rotation catches up to movement direction. */
const ROTATION_SMOOTHING = 0.28;

/**
 * Visual sprite for a server-controlled agent.
 */
export class AgentSprite extends Sprite
{
    /** Target X position from the server. */
    targetX: number = 0;

    /** Target Y position from the server. */
    targetY: number = 0;

    /**
     * @param textureAlias The texture alias to use for the agent sprite.
     * @param scale The sprite scale.
     */
    constructor(textureAlias: string, scale: number = 1)
    {
        super(Texture.from(textureAlias));

        this.anchor.set(0.5);
        this.scale.set(scale);
    }

    /**
     * Sets the target position to interpolate toward.
     *
     * @param x Target world X position.
     * @param y Target world Y position.
     * @param snap If true, immediately move to the target.
     */
    setTarget(x: number, y: number, snap: boolean = false): void
    {
        this.targetX = x;
        this.targetY = y;

        if (snap)
        {
            this.position.set(x, y);
        }
    }

    /**
     * Moves the sprite toward its target position.
     *
     * @param deltaTime Frame delta in frames (60fps-based, from Pixi ticker).
     */
    updatePosition(deltaTime: number): void
    {
        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const distanceSquared = dx * dx + dy * dy;

        // Snap on very large jumps (e.g. wrap-around teleport).
        if (distanceSquared > 1000 * 1000)
        {
            this.position.set(this.targetX, this.targetY);
            return;
        }

        if (distanceSquared < MIN_ROTATION_DISTANCE_SQUARED)
        {
            this.position.set(this.targetX, this.targetY);
            return;
        }

        const t = Math.min(1, 0.2 * deltaTime);
        const moveX = dx * t;
        const moveY = dy * t;

        this.x += moveX;
        this.y += moveY;

        const targetRotation = Math.atan2(moveY, moveX) + ROTATION_OFFSET;
        let rotationDelta = targetRotation - this.rotation;
        rotationDelta = Math.atan2(Math.sin(rotationDelta), Math.cos(rotationDelta));

        this.rotation += rotationDelta * Math.min(1, ROTATION_SMOOTHING * deltaTime);
    }
}
