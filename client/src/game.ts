import { Application, Container, Graphics, Point, RenderLayer, Sprite, Texture, Ticker, TilingSprite } from "pixi.js";
import { InputController } from "./controllers/input-controller";
import { PlayerController } from "./controllers/player-controller";
import { CameraController } from "./controllers/camera-controller";
import { CollisionController } from "./controllers/collision-controller";
import { PopupWindowController } from "./controllers/ui/popup-window-controller";
import { randomInt } from "../../common/src/util/random";
import { NetworkController } from "./controllers/network/network-controller";
import { CollectableController } from "./controllers/collectable/collectable-controller";
import { AgentController } from "./controllers/agents/agent-controller";
import { AgentSyncController } from "./controllers/agents/agent-sync-controller";
import { MAP_MAX_X, MAP_MAX_Y, MAP_MIN_X, MAP_MIN_Y } from "../../common/src/const";

export class Game
{
    uiLayer = new RenderLayer();
    workspace = new Container();
    
    popupWindowController = new PopupWindowController();
    collisionController = new CollisionController(this);
    playerController = new PlayerController(this);
    cameraController = new CameraController(this);
    inputController = new InputController(this);
    networkController = new NetworkController(this);
    collectableController = new CollectableController(this);
    agentController = new AgentController(this);
    agentSyncController = new AgentSyncController(this);

    constructor(public pixi: Application)
    {
        const map = new TilingSprite(
        { 
            texture: Texture.from("ocean-tile"), 
            width: MAP_MAX_X - MAP_MIN_X,
            height: MAP_MAX_Y - MAP_MIN_Y,
        });


        map.zIndex = -1;
        
        this.workspace.sortableChildren = true;
        pixi.stage.addChild(this.workspace);
        this.workspace.addChild(map);

        // Connect to the game server. The URL and display name are injected at build time
        // from the WS_URL and DISPLAY_NAME environment variables (see webpack.config.js).
        this.networkController.connect(process.env.WS_URL, process.env.DISPLAY_NAME);
    }
}