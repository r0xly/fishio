import { Sprite, Texture } from "pixi.js";

/** Minimum movement (squared) required to update rotation. */
const MIN_ROTATION_DISTANCE_SQUARED = 0.01;

/** Rotation offset to match sprite art orientation (radians). */
const ROTATION_OFFSET = 0;

/** How quickly rotation catches up to the heading between server positions. */
const ROTATION_SMOOTHING = 0.2;

/** Squared distance above which a target jump is treated as a wrap-around teleport. */
const TELEPORT_DISTANCE_SQUARED = 1000 * 1000;

/**
 * Visual sprite for a server-controlled agent.
 */
export class AgentSprite extends Sprite
{
    /** Target X position from the server. */
    targetX: number = 0;

    /** Target Y position from the server. */
    targetY: number = 0;

    /** Last server target position, used to derive a stable heading. */
    private previousTargetX?: number;

    /** Last server target Y position. */
    private previousTargetY?: number;

    /** Smoothed heading derived from successive server positions. */
    private targetRotation = 0;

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
        const previousX = this.previousTargetX;
        const previousY = this.previousTargetY;

        this.targetX = x;
        this.targetY = y;

        if (snap || previousX === undefined || previousY === undefined)
        {
            this.previousTargetX = x;
            this.previousTargetY = y;

            if (snap)
            {
                this.position.set(x, y);
            }

            return;
        }

        const dx = x - previousX;
        const dy = y - previousY;
        const distanceSquared = dx * dx + dy * dy;

        // Derive heading from the movement between server positions instead of the
        // interpolation error, which wobbles as the lagged sprite catches up.
        if (distanceSquared > MIN_ROTATION_DISTANCE_SQUARED && distanceSquared < TELEPORT_DISTANCE_SQUARED)
        {
            this.targetRotation = Math.atan2(dy, dx) + ROTATION_OFFSET;
        }

        this.previousTargetX = x;
        this.previousTargetY = y;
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
        if (distanceSquared > TELEPORT_DISTANCE_SQUARED)
        {
            this.position.set(this.targetX, this.targetY);
            return;
        }

        if (distanceSquared < MIN_ROTATION_DISTANCE_SQUARED)
        {
            this.position.set(this.targetX, this.targetY);
        }
        else
        {
            const t = Math.min(1, 0.2 * deltaTime);

            this.x += dx * t;
            this.y += dy * t;
        }

        let rotationDelta = this.targetRotation - this.rotation;
        rotationDelta = Math.atan2(Math.sin(rotationDelta), Math.cos(rotationDelta));

        this.rotation += rotationDelta * Math.min(1, ROTATION_SMOOTHING * deltaTime);
    }
}
