import { Ticker } from "pixi.js";
import { randomFloat, randomInt } from "../../../../common/src/util/random";
import { BaseCollectable } from "./base-collectable";

/** How long the curved collection animation takes, in seconds. */
const COLLECTION_DURATION = 0.75;

/** How far the curve pushes away from the fish before arcing back in. */
const CURVE_AWAY_OFFSET = 35;

/** How far the curve bends sideways, giving it an organic arc. */
const CURVE_SIDE_OFFSET = 20;

/** How far from the fish's center the orb lines up with its original direction before entering. */
const CURVE_APPROACH_OFFSET = 25;

/** Progress at which the collectable begins shrinking and fading out. */
const FADE_START_PROGRESS = 0.65;

/** A point with world coordinates, such as the local player's humanoid. */
interface TargetPosition
{
    x: number;
    y: number;
}

/**
 * Curves a just-collected orb away from the fish and then back into it, following the
 * fish's position as the animation's origin. The orb's own sprite (scale, tint, texture)
 * is animated directly so nothing gets reset when the animation begins.
 */
export class CollectTrail
{
    /** The collectable being animated. */
    private readonly collectable: BaseCollectable;

    /** The orb's original scale before the animation shrinks it. */
    private readonly initialScaleX: number;

    /** The orb's original scale before the animation shrinks it. */
    private readonly initialScaleY: number;

    /** The collect position relative to the fish when the animation started. */
    private readonly startOffsetX: number;

    /** The collect position relative to the fish when the animation started. */
    private readonly startOffsetY: number;

    /** The first control offset that pushes the curve away and sideways from the fish. */
    private readonly control1OffsetX: number;

    /** The first control offset that pushes the curve away and sideways from the fish. */
    private readonly control1OffsetY: number;

    /** The second control offset that lines the return up with the original direction. */
    private readonly control2OffsetX: number;

    /** The second control offset that lines the return up with the original direction. */
    private readonly control2OffsetY: number;

    /** The fish's last known position, used if the player despawns mid-animation. */
    private fishX: number;

    /** The fish's last known position, used if the player despawns mid-animation. */
    private fishY: number;

    /** Supplies the fish's current position each frame. */
    private readonly getFish: () => TargetPosition | undefined;

    /** Checks whether a world position is within the camera's view. */
    private readonly isInView: (x: number, y: number) => boolean;

    /** How much of the animation has elapsed, in seconds. */
    private elapsed = 0;

    /** The ticker used to advance the animation. */
    private readonly ticker: Ticker;

    /**
     * @param collectable The collected orb to animate.
     * @param getFish Returns the fish's current position, or undefined if despawned.
     * @param isInView Checks whether a world position is within the camera's view.
     * @param ticker The ticker used to advance the animation.
     */
    constructor(
        collectable: BaseCollectable,
        getFish: () => TargetPosition | undefined,
        isInView: (x: number, y: number) => boolean,
        ticker: Ticker)
    {
        this.collectable = collectable;
        this.initialScaleX = collectable.scale.x;
        this.initialScaleY = collectable.scale.y;
        this.getFish = getFish;
        this.isInView = isInView;
        this.ticker = ticker;

        const fish = getFish();
        this.fishX = fish ? fish.x : collectable.x;
        this.fishY = fish ? fish.y : collectable.y;

        // The orb is collected inside the fish's radius, so start relative to the fish.
        this.startOffsetX = collectable.x - this.fishX;
        this.startOffsetY = collectable.y - this.fishY;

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

        this.control1OffsetX = awayX * (distance + CURVE_AWAY_OFFSET) + sideX * CURVE_SIDE_OFFSET;
        this.control1OffsetY = awayY * (distance + CURVE_AWAY_OFFSET) + sideY * CURVE_SIDE_OFFSET;
        this.control2OffsetX = awayX * CURVE_APPROACH_OFFSET;
        this.control2OffsetY = awayY * CURVE_APPROACH_OFFSET;

        this.ticker.add(this.tick, this);
    }

    /**
     * Advances the collectable along a cubic Bezier curve in fish-relative space. The
     * curve arcs away from the fish, then straightens so it enters the center from the
     * direction the orb was originally collected from.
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

        const visible = this.isInView(this.collectable.x, this.collectable.y)
            || this.isInView(this.fishX, this.fishY);

        this.collectable.renderable = visible;

        if (visible)
        {
            const inverse = 1 - eased;
            const startWeight = inverse * inverse * inverse;
            const control1Weight = 3 * inverse * inverse * eased;
            const control2Weight = 3 * inverse * eased * eased;

            // Cubic Bezier from the fish-relative start offset to (0, 0), the fish's center.
            const offsetX = startWeight * this.startOffsetX
                + control1Weight * this.control1OffsetX
                + control2Weight * this.control2OffsetX;
            const offsetY = startWeight * this.startOffsetY
                + control1Weight * this.control1OffsetY
                + control2Weight * this.control2OffsetY;

            this.collectable.position.set(this.fishX + offsetX, this.fishY + offsetY);

            const fadeProgress = Math.max(0, (progress - FADE_START_PROGRESS) / (1 - FADE_START_PROGRESS));
            const shrink = 1 - fadeProgress;

            this.collectable.scale.set(this.initialScaleX * shrink, this.initialScaleY * shrink);
            this.collectable.alpha = shrink;
        }

        if (progress >= 1)
        {
            this.ticker.remove(this.tick, this);
            this.collectable.destroy();
        }
    };
}
