import { Position } from "../../../../common/src/util/position";

/** Data representing a player's humanoid state in the game world. */
export interface HumanoidData
{
    /** The position of the humanoid. */
    position: Position,

    /** The rotation (in radians) of the humanoid. */
    rotation: number,
    
    /** The points accumulated by the humanoid. */
    points: number,
}