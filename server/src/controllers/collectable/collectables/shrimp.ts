import { CollectableType } from "../../../../../common/src/types/collectable-type";
import { BaseCollectable } from "../base-collectable";

/** A collectable shrimp that grants points when claimed by a player. */
export class Shrimp extends BaseCollectable
{
    type = CollectableType.shrimp;
    points = 25;
}