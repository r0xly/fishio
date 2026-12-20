import { CollectableType } from "../../../../../common/src/types/collectable-type";
import { BaseCollectable } from "../base-collectable";

/** A collectable orb that grants points when claimed by a player. */
export class Orb extends BaseCollectable
{
    type = CollectableType.orb;
    points = 1;
}