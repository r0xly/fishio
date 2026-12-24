import { Container, Point, Sprite, Texture, Ticker } from "pixi.js";
import { randomFloat, randomInt } from "../../../../../common/src/util/random";
import { BaseCollectable } from "../base-collectable";
import { CollectableType } from "../../../../../common/src/types/collectable-type";

/** The range (in pixels) that the orb moves during its hover animation. */
const ANIMATION_MOVEMENT_RANGE = 20;  

/** The minimum animation speed of an orb. */
const ANIMATION_SPEED_MIN = 1 / 400;

/** The maximum animation speed of an orb. */
const ANIMATION_SPEED_MAX = 1 / 200;

const SEED_CONSTANT = 1000000000000;

/** The minimum scale of an orb. */
const MIN_SCALE = 0.05;

/** The maximum scale of an orb. */
const MAX_SCALE = 0.1;

export const ORB_COLORS = 
[
    0xffebee,       // soft rose pink
    0xfff3e0,       // pastel peach
    0xffe0b2,       // warm apricot
    0xffccbc,       // pastel coral
    0xffe4e1,       // misty blush
    0xfff9c4,       // warm buttery yellow
    0xf8bbd0,       // cherry blossom pink
    0xfdebd0,       // creamy beige
    0xfad4c0,       // peachy cream
    0xffecb3,       // soft golden honey
    0xf57242,       // pastel orange 
];

/**
 * A collectable orb that floats around its spawn position.
 */
export class Orb extends BaseCollectable
{
    /** The seed of the hover animation for movement on the X-axis */
    private animationSeedX = Math.random() * SEED_CONSTANT;

    /** The seed of the hover animation for movement on the Y-axis */
    private animationSeedY = Math.random() * SEED_CONSTANT;

    /** How long the animation has been  */
    private animationElapsedTime = 0;

    /** The speed of the animation */
    private animationSpeed = 1;

    public type = CollectableType.orb; 
    
    /**
     * @param spawnX The X position where the orb will be spawned
     * @param spawnY The Y position where the orb will be spawned
     * @param pointsMultiplier This mulitiplies the number of points the player will get by eating the orb and scales it's size.
     * @param id This is the orb's unique id.
     */
    constructor(spawnX: number, spawnY: number, pointsMultiplier: number, id: number)
    {
        const texture = Texture.from("orb");

        super(spawnX, spawnY, pointsMultiplier, id, texture);

        this.animationSpeed = randomFloat(ANIMATION_SPEED_MIN, ANIMATION_SPEED_MAX);
        this.tint = ORB_COLORS[randomInt(1, ORB_COLORS.length)];
        this.scale = randomFloat(MIN_SCALE, MAX_SCALE) * pointsMultiplier;
        this.position.x = spawnX;
        this.position.y = spawnY;

    }

    /**
     * Advances the orb's hover animation.
     * 
     * @param ticker The ticker provided by the game loop.
     */
    tickAnimation(ticker: Ticker)
    {
        this.animationElapsedTime += ticker.deltaTime;

        this.x = this.spawnX + Math.cos(this.animationElapsedTime * this.animationSpeed + this.animationSeedX) * ANIMATION_MOVEMENT_RANGE;
        this.y = this.spawnY + Math.sin(this.animationElapsedTime * this.animationSpeed + this.animationSeedY) * ANIMATION_MOVEMENT_RANGE;
    }
}