import { Container, Graphics, Ticker } from "pixi.js";
import { randomFloat, randomInt } from "../../../../common/src/util/random";
import { ORB_COLORS } from "./collectables/orb";

/** How long the curved collection animation takes, in seconds. */
const COLLECTION_DURATION = 1;

/** How far the curve pushes away from the fish before arcing back in. */
const CURVE_AWAY_OFFSET = 85;

/** How far the curve bends sideways, giving it an organic arc. */
const CURVE_SIDE_OFFSET = 50;

/** Radius of the collected orb particle. */
const PARTICLE_RADIUS = 9;

/** Opacity of the particle before the fade-out begins. */
const PARTICLE_ALPHA = 1;

/** Progress at which the particle begins shrinking and fading out. */
const FADE_START_PROGRESS = 0.65;

/** How much the particle shrinks as it reaches the fish. */
const PARTICLE_END_SCALE = 0.35;

/** A point with world coordinates, such as the local player's humanoid. */
interface TargetPosition
{
    x: number;
    y: number;
}

/**
 * A glowing particle anchored relative to the fish. It arcs out from where the orb was
 * collected (already inside the fish's radius), then tweens back into the fish while
 * following the fish's position and fading out.
 */
export class CollectTrail extends Container
{
    /** The glowing particle that travels along the curve. */
    private particle = new Graphics();

    /** The collect position relative to the fish when the animation started. */
    private startOffsetX: number;

    /** The collect position relative to the fish when the animation started. */
    private startOffsetY: number;

    /** The control offset that pushes the curve away from the fish. */
    private controlOffsetX: number;

    /** The control offset that pushes the curve away from the fish. */
    private controlOffsetY: number;

    /** The fish's last known position, used if the player despawns mid-animation. */
    private fishX: number;

    /** The fish's last known position, used if the player despawns mid-animation. */
    private fishY: number;

    /** Supplies the fish's current position each frame. */
    private getFish: () => TargetPosition | undefined;

    /** How much of the animation has elapsed, in seconds. */
    private elapsed = 0;

    /** The ticker used to advance the animation. */
    private ticker: Ticker;

    /**
     * @param x The world X position where the collectable was collected.
     * @param y The world Y position where the collectable was collected.
     * @param getFish Returns the fish's current position, or undefined if despawned.
     * @param ticker The ticker used to advance the animation.
     */
    constructor(x: number, y: number, getFish: () => TargetPosition | undefined, ticker: Ticker)
    {
        super();

        this.ticker = ticker;
        this.getFish = getFish;

        const fish = getFish();
        this.fishX = fish ? fish.x : x;
        this.fishY = fish ? fish.y : y;

        // The orb is collected inside the fish's radius, so start relative to the fish.
        this.startOffsetX = x - this.fishX;
        this.startOffsetY = y - this.fishY;

        let awayX = this.startOffsetX;
        let awayY = this.startOffsetY;
        let distance = Math.hypot(awayX, awayY);

        if (distance < 1)
        {
            const angle = randomFloat(0, Math.PI * 2);
            awayX = Math.cos(angle);
            awayY = Math.sin(angle);
            distance = 1;
        }

        awayX /= distance;
        awayY /= distance;

        const side = randomInt(0, 1) === 0 ? 1 : -1;
        const sideX = -awayY * side;
        const sideY = awayX * side;

        this.controlOffsetX = awayX * CURVE_AWAY_OFFSET + sideX * CURVE_SIDE_OFFSET;
        this.controlOffsetY = awayY * CURVE_AWAY_OFFSET + sideY * CURVE_SIDE_OFFSET;

        const color = ORB_COLORS[randomInt(0, ORB_COLORS.length - 1)];

        this.particle
            .circle(0, 0, PARTICLE_RADIUS * 2.2)
            .fill({ color: color, alpha: 0.25 })
            .circle(0, 0, PARTICLE_RADIUS)
            .fill({ color: color, alpha: 1 });

        this.position.set(x, y);
        this.alpha = PARTICLE_ALPHA;
        this.addChild(this.particle);

        this.ticker.add(this.tick, this);
    }

    /**
     * Advances the particle along a quadratic Bezier curve in fish-relative space.
     *
     * @param ticker The ticker provided by the game loop.
     */
    private tick = (ticker: Ticker) =>
    {
        this.elapsed += ticker.deltaTime / 60;

        const progress = Math.min(1, this.elapsed / COLLECTION_DURATION);
        const eased = progress * progress;

        const fish = this.getFish();

        if (fish)
        {
            this.fishX = fish.x;
            this.fishY = fish.y;
        }

        const inverse = 1 - eased;
        const startWeight = inverse * inverse;
        const controlWeight = 2 * inverse * eased;

        // Bezier from the fish-relative start offset to (0, 0), the fish's center.
        const offsetX = startWeight * this.startOffsetX + controlWeight * this.controlOffsetX;
        const offsetY = startWeight * this.startOffsetY + controlWeight * this.controlOffsetY;

        const fadeProgress = Math.max(0, (progress - FADE_START_PROGRESS) / (1 - FADE_START_PROGRESS));

        this.position.set(this.fishX + offsetX, this.fishY + offsetY);
        this.scale.set(1 - (1 - PARTICLE_END_SCALE) * fadeProgress);
        this.alpha = PARTICLE_ALPHA * (1 - fadeProgress);

        if (progress >= 1)
        {
            this.ticker.remove(this.tick, this);
            this.destroy({ children: true });
        }
    };
}
