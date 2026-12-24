import { SpeciesId } from "../../../common/src/data/species-id";

export interface AgentSpeciesData 
{
    speciesTexture: string[];
    minScale?: number;
    maxScale?: number;
}

export const AgentSpeciesDataById: Record<SpeciesId, AgentSpeciesData> = 
{
    [SpeciesId.krillion]: 
    {
        speciesTexture: ["orb"],
    },
    
    [SpeciesId.shrimp]: 
    {
        speciesTexture: ["shrimp-agent-1", "shrimp-agent-2", "shrimp-agent-3", "shrimp-agent-4"],
        //speciesTexture: ["DELETETHIS"],
        minScale: 0.8,
        maxScale: 1.1,
    },
};
