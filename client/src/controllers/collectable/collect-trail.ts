import { Container, Graphics, Ticker } from "pixi.js";
import { randomFloat, randomInt } from "../../../../common/src/util/random";
import { ORB_COLORS } from "./collectables/orb";

/** How long the curved collection animation takes, in seconds. */
const COLLECTION_DURATION = 0.45;

/** How far the curve pushes away from the player before arcing back. */
const CURVE_AWAY_OFFSET = 45;

/** How far the curve bends sideways, giving it an organic arc. */
const CURVE_SIDE_OFFSET = 30;

/** Radius of the collected orb particle. */
const PARTICLE_RADIUS = 5;

/** Starting opacity of the particle. */
const PARTICLE_ALPHA = 0.8;

/** How much the particle shrinks as it reaches the player. */
const PARTICLE_END_SCALE = 0.25;

/** A point with world coordinates, such as the local player's humanoid. */
interface TargetPosition
{
    x: number;
    y: number;
}

/**
 * A subtle curved particle that drifts away from the player and then tweens back into
 * them, following the player's live position as the animation's destination.
 */
export class CollectTrail extends Container
{
    /** The glowing particle that travels along the curve. */
    private particle = new Graphics();

    /** The world position where the collectable was collected. */
    private startX: number;

    /** The world position where the collectable was collected. */
    private startY: number;

    /** The control point that pushes the curve away from the player. */
    private controlX: number;

    /** The control point that pushes the curve away from the player. */
    private controlY: number;

    /** The player's last known position, used if the player despawns mid-animation. */
    private targetX: number;

    /** The player's last known position, used if the player despawns mid-animation. */
    private targetY: number;

    /** Supplies the player's current position each frame. */
    private getTarget: () => TargetPosition | undefined;

    /** How much of the animation has elapsed, in seconds. */
    private elapsed = 0;

    /** The ticker used to advance the animation. */
    private ticker: Ticker;

    /**
     * @param x The X position where the collectable was collected.
     * @param y The Y position where the collectable was collected.
     * @param getTarget Returns the player's current position, or undefined if despawned.
     * @param ticker The ticker used to advance the animation.
     */
    constructor(x: number, y: number, getTarget: () => TargetPosition | undefined, ticker: Ticker)
    {
        super();

        this.ticker = ticker;
        this.getTarget = getTarget;
        this.startX = x;
        this.startY = y;

        const target = getTarget();
        this.targetX = target ? target.x : x;
        this.targetY = target ? target.y : y;

        // Point away from the player, plus a random perpendicular bend for the arc.
        let awayX = this.startX - this.targetX;
        let awayY = this.startY - this.targetY;
        const distance = Math.hypot(awayX, awayY);

        if (distance > 0)
        {
            awayX /= distance;
            awayY /= distance;
        }
        else
        {
            const angle = randomFloat(0, Math.PI * 2);
            awayX = Math.cos(angle);
            awayY = Math.sin(angle);
        }

        const side = randomInt(0, 1) === 0 ? 1 : -1;
        const sideX = -awayY * side;
        const sideY = awayX * side;

        this.controlX = this.startX + awayX * CURVE_AWAY_OFFSET + sideX * CURVE_SIDE_OFFSET;
        this.controlY = this.startY + awayY * CURVE_AWAY_OFFSET + sideY * CURVE_SIDE_OFFSET;

        const color = ORB_COLORS[randomInt(0, ORB_COLORS.length - 1)];

        this.particle
            .circle(0, 0, PARTICLE_RADIUS * 2)
            .fill({ color: color, alpha: 0.2 })
            .circle(0, 0, PARTICLE_RADIUS)
            .fill({ color: color, alpha: 1 });

        this.position.set(this.startX, this.startY);
        this.alpha = PARTICLE_ALPHA;
        this.addChild(this.particle);

        this.ticker.add(this.tick, this);
    }

    /**
     * Advances the particle along a quadratic Bezier curve toward the player.
     *
     * @param ticker The ticker provided by the game loop.
     */
    private tick = (ticker: Ticker) =>
    {
        this.elapsed += ticker.deltaTime / 60;

        const progress = Math.min(1, this.elapsed / COLLECTION_DURATION);
        const eased = progress * progress;

        const target = this.getTarget();

        if (target)
        {
            this.targetX = target.x;
            this.targetY = target.y;
        }

        const inverse = 1 - eased;
        const startWeight = inverse * inverse;
        const controlWeight = 2 * inverse * eased;
        const targetWeight = eased * eased;

        this.x = startWeight * this.startX + controlWeight * this.controlX + targetWeight * this.targetX;
        this.y = startWeight * this.startY + controlWeight * this.controlY + targetWeight * this.targetY;
        this.scale.set(1 - (1 - PARTICLE_END_SCALE) * eased);
        this.alpha = PARTICLE_ALPHA * (1 - 0.3 * eased);

        if (progress >= 1)
        {
            this.ticker.remove(this.tick, this);
            this.destroy({ children: true });
        }
    };
}
