import { Sprite, Texture } from "pixi.js";

/** Minimum movement (squared) required to update rotation. */
const MIN_ROTATION_DISTANCE_SQUARED = 0.01;

/** Rotation offset to match sprite art orientation (radians). */
const ROTATION_OFFSET = 0;

/** How quickly the smoothed heading follows new server movement directions (per sync). */
const HEADING_SMOOTHING = 0.2;

/** How quickly rotation catches up to the smoothed heading (per 60fps frame). */
const ROTATION_SMOOTHING = 0.18;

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

    /** Smoothed unit heading vector across server syncs. */
    private headingX = 0;

    /** Smoothed unit heading Y component. */
    private headingY = 0;

    /** Smoothed heading toward which the sprite rotates. */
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
            this.headingX = 0;
            this.headingY = 0;

            if (snap)
            {
                this.position.set(x, y);
            }

            return;
        }

        const dx = x - previousX;
        const dy = y - previousY;
        const distanceSquared = dx * dx + dy * dy;

        this.previousTargetX = x;
        this.previousTargetY = y;

        // Server positions are integer-rounded at 20Hz, so a raw atan2 of each
        // short step has degrees of quantization noise. Low-pass the direction
        // vector over several syncs to filter that noise out.
        if (distanceSquared > MIN_ROTATION_DISTANCE_SQUARED && distanceSquared < TELEPORT_DISTANCE_SQUARED)
        {
            const length = Math.sqrt(distanceSquared);
            const stepX = dx / length;
            const stepY = dy / length;

            if (this.headingX === 0 && this.headingY === 0)
            {
                this.headingX = stepX;
                this.headingY = stepY;
            }
            else
            {
                this.headingX += (stepX - this.headingX) * HEADING_SMOOTHING;
                this.headingY += (stepY - this.headingY) * HEADING_SMOOTHING;
            }

            this.targetRotation = Math.atan2(this.headingY, this.headingX) + ROTATION_OFFSET;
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
