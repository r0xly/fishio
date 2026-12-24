import { Container, Graphics, Ticker } from "pixi.js";
import { randomInt } from "../../../../common/src/util/random";

/** The starting radius of the collection burst ring. */
const BURST_START_RADIUS = 4;

/** The radius the burst ring grows to before it disappears. */
const BURST_END_RADIUS = 22;

/** The thickness of the burst ring. */
const BURST_LINE_WIDTH = 2;

/** The opacity of the burst ring when it first appears. */
const BURST_START_ALPHA = 0.5;

/** How fast the burst ring expands per second. */
const BURST_GROWTH_RATE = 70;

/** How fast the burst ring fades out per second. */
const BURST_FADE_RATE = 2;

const BURST_COLORS =
[
    0xfff9c4,       // warm buttery yellow
    0xf8bbd0,       // cherry blossom pink
    0xffecb3,       // soft golden honey
    0xffccbc,       // pastel coral
    0xffe0b2,       // warm apricot
];

/**
 * A short ring animation that plays where a collectable is collected.
 */
export class CollectBurst extends Container
{
    /** The ring of the burst. */
    private ring = new Graphics();

    /** The current radius of the ring. */
    private radius = BURST_START_RADIUS;

    /** The color of the burst ring. */
    private color = BURST_COLORS[randomInt(0, BURST_COLORS.length - 1)];

    /** The ticker used to advance the animation. */
    private ticker: Ticker;

    /**
     * @param x The X position at which the burst will play.
     * @param y The Y position at which the burst will play.
     * @param ticker The ticker used to advance the animation.
     */
    constructor(x: number, y: number, ticker: Ticker)
    {
        super();

        this.ticker = ticker;

        this.position.set(x, y);
        this.alpha = BURST_START_ALPHA;
        this.addChild(this.ring);

        this.drawRing();
        this.ticker.add(this.tick, this);
    }

    /**
     * Advances the burst animation each frame. The ring expands while fading out, and
     * destroys itself once it has fully faded.
     * 
     * @param ticker The ticker provided by the game loop.
     */
    private tick = (ticker: Ticker) =>
    {
        const deltaSeconds = ticker.deltaTime / 60;

        this.radius += BURST_GROWTH_RATE * deltaSeconds;
        this.alpha -= BURST_FADE_RATE * deltaSeconds;

        if (this.alpha <= 0 || this.radius >= BURST_END_RADIUS)
        {
            this.ticker.remove(this.tick, this);
            this.destroy({ children: true });
            return;
        }

        this.drawRing();
    };

    /**
     * Redraws the ring at its current radius.
     */
    private drawRing()
    {
        this.ring.clear();
        this.ring.circle(0, 0, this.radius).stroke({ width: BURST_LINE_WIDTH, color: this.color, alpha: 1 });
    }
}