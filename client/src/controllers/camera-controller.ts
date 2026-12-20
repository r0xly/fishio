import { Camera } from "pixi-game-camera";
import { Game } from "../game";
import { applyMatrix, Ticker } from "pixi.js";

/** The percentage of the screen that the camera is allowed to move before it follows the player. */
const CAMERA_MOVE_TOLERANCE = 0.1;

/** The amount that the zoom scale changes with each scroll wheel tick. */
const ZOOM_STEP = 0.5;

/** This indicates how far out the camera can zoom. */
const MIN_ZOOM_SCALE = 0.5;

/** This indicates how far in the camera can zoom. */
const MAX_ZOOM_SCALE = 2;

/**
 * Controls the game camera, handling zooming and following the player.
 */
export class CameraController
{
    /** The scale of the camera. A scale of 1 would indicate no zoom; a scale of 2 would indicate that the camera is at 200% zoom. */
    private zoomScale = 1;

    /** The camera object that applies the camera transformations. */
    camera: Camera;

    /** The current X offset of the camera. */
    x = 0;

    /** The current Y offset of the camera. */
    y = 0;

    constructor(private game: Game)
    {
        this.camera = new Camera(game.pixi.ticker);

        game.pixi.ticker.add((ticker) => 
        {
            this.update(ticker)
        });

        window.addEventListener("wheel", (event) => 
        {
            const direction = Math.sign(event.deltaY);  // -1 for zoom in, +1 for zoom out
            let zoom = this.zoomScale;

            if (direction < 0) 
            {
                zoom = Math.min(MAX_ZOOM_SCALE, zoom + ZOOM_STEP);
            } else {
                zoom = Math.max(MIN_ZOOM_SCALE, zoom - ZOOM_STEP);
            }

            this.setZoom(zoom);
        });
    }

    /**
     * Zooms the camera in and out.
     * 
     * @param scale The scale of the camera.
     */
    setZoom(scale: number)
    {
        this.game.workspace.scale = scale;

        this.zoomScale = scale;
    }

    /**
     * Returns the world-space bounding box of the current view.
     *
     * @returns The world-space boundaries of the visible area.
     */
    getViewBounds()
    {
        const halfWidth = (this.game.pixi.screen.width / 2) / this.zoomScale;
        const halfHeight = (this.game.pixi.screen.height / 2) / this.zoomScale;

        return {
            left: -this.x - halfWidth,
            top: -this.y - halfHeight,
            right: -this.x + halfWidth,
            bottom: -this.y + halfHeight,
        };
    }

    /**
     * Updates the camera's position to follow the player.
     * 
     * @param ticker The ticker provided by the game loop.
     */
    private update(ticker: Ticker)
    {
        const humanoid = this.game.playerController.humanoid;

        if (!humanoid)
        {
            return;
        }
        
        const halfScreenWidth = this.game.pixi.screen.width / 2;
        const halfSceenHeight = this.game.pixi.screen.height / 2;

        const widthBound = (halfScreenWidth / this.zoomScale) * CAMERA_MOVE_TOLERANCE;
        const heightBound = (halfSceenHeight / this.zoomScale) * CAMERA_MOVE_TOLERANCE;

        const topBound = -this.y - heightBound;
        const bottomBound = -this.y + heightBound;
        const rightBound = -this.x + widthBound;
        const leftBound = -this.x - widthBound;
        
        if (humanoid.x > rightBound)
            this.x = -humanoid.x + widthBound;
        if (humanoid.x < leftBound)
            this.x = -humanoid.x - widthBound;
        if (humanoid.y > bottomBound)
            this.y = -humanoid.y + heightBound;
        if (humanoid.y < topBound)
            this.y = -humanoid.y - heightBound;

        this.game.workspace.x = this.x * this.zoomScale + halfScreenWidth;
        this.game.workspace.y = this.y * this.zoomScale + halfSceenHeight;

    }
}