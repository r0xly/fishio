import { Humanoid } from "../../../objects/humanoid";

/** Data representing a player connected to the server. */
export interface PlayerData 
{
    /** The player's humanoid. */
    humanoid?: Humanoid,

    /** A unqiue 18 character identifier for the user.  */
    userId: string,

    /** The name displayed by the player. Max of 20 characters. */
    displayName: string,
}