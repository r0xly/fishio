import { Assets, Circle, Container, Point, Sprite, Text } from "pixi.js";
import { DEFAULT_POINTS } from "../../../common/src/const";

/**
 * The fish that a player controls. Renders a fish sprite, a name tag, and a points display.
 */
export class Humanoid extends Sprite
{
    /** The fish sprite of the humanoid. */
    fish: Sprite;

    /** The current points of the player. */
    private points: number = DEFAULT_POINTS;

    /** The text that displays the humanoid's current points. */
    private pointsText: Text;

    /**
     * Updates the humanoid's points and resizes it based on the new value.
     * 
     * @param points The new points value.
     */
    setPoints(points: number)
    {
        this.points = points;
        this.pointsText.text = points;
        this.scale.set(Math.sqrt(this.points / 100))
    }

    /**
     * @param name The display name shown above the humanoid.
     */
    constructor(name?: string )
    {
        super(Assets.get("circle"));


        const fish = Sprite.from("alice-fish");
        const fishWidthHeightRatio = fish.width / fish.height; 

        fish.height = this.height;
        fish.width = fish.height * fishWidthHeightRatio;
        fish.anchor.set(0.5);


        this.fish = fish;
        this.addChild(this.fish);
        this.anchor.set(0.5);


        
        const points = new Text(
        { 
            text: this.points,
            resolution: 2,
            style: 
            {
                fontFamily: "impact",
                fontSize: 25,
                fill: '#ff6dd6ff',
                fontWeight: "bolder",
                stroke: { color: '#000000', width: 5, join: 'round' },
            },
        });

        this.pointsText = points;
        points.anchor = new Point(0.5, 0)
        points.y = -110;
        points.zIndex = 100;
        
        this.addChild(points)
            
        if (name)
        {
            const nameTag = new Text(
            { 
                text: name,
                resolution: 2,
                style: 
                {
                    fontWeight: "bold",
                    fontFamily: "impact",
                    fontSize: 30,
                    fill: 0xffffff,
                    stroke: { color: '#000000', width: 5, join: 'round' },
                },

            });
            
            nameTag.anchor = new Point(0.5, 0)
            nameTag.y = -145;
            nameTag.zIndex = 100;
            
            this.addChild(nameTag);


        }

    }

}