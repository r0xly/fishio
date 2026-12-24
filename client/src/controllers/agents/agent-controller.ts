import { Game } from "../../game";
import { MessageId } from "../../../../common/src/network/messages/message-id";
import { AgentsData } from "../../../../common/src/network/messages/server-to-client/agents-data";
import { AgentData } from "../../../../common/src/network/messages/server-to-client/agent-data";
import { AgentAdded } from "../../../../common/src/network/messages/server-to-client/agent-added";
import { AgentRemoved } from "../../../../common/src/network/messages/server-to-client/agent-removed";
import { AgentSpeciesDataById } from "../../data/agent-species-data";
import { SpeciesId } from "../../../../common/src/data/species-id";
import { AgentSprite } from "./agent-sprite";

/**
 * Tracks and renders agents based on server messages.
 */
export class AgentController
{
    /** Active agent sprites, keyed by their unique agent id. */
    private readonly agents = new Map<number, AgentSprite>();

    /**
     * @param game The game instance.
     */
    constructor(private readonly game: Game)
    {
        game.networkController.messages.on(MessageId.agentsData, (message: AgentsData) =>
        {
            if (this.agents.size > 0)
            {
                console.warn(`Received agentsData while ${this.agents.size} agent(s) already exist locally. Clearing local agents and replacing with server snapshot.`);
                this.clearAgents();
            }

            for (const agentData of message.agents)
            {
                if (this.agents.has(agentData.agentId))
                {
                    console.warn(`Duplicate agent id <${agentData.agentId}> received in agentsData. Replacing existing local agent.`);
                    this.removeAgent(agentData.agentId);
                }

                this.createAgent(agentData.agentId, agentData.speciesId, agentData.x, agentData.y);
            }

            console.log(`Synced ${this.agents.size} agent(s) from agentsData.`);
        });

        game.networkController.messages.on(MessageId.agentData, (message: AgentData) =>
        {
            if (this.agents.has(message.agentId))
            {
                this.removeAgent(message.agentId);
            }

            this.createAgent(message.agentId, message.speciesId, message.x, message.y);
        });

        game.networkController.messages.on(MessageId.agentAdded, (message: AgentAdded) =>
        {
            if (this.agents.has(message.agentId))
            {
                console.warn(`Received agentAdded for existing agent id <${message.agentId}>. Replacing existing local agent.`);
                this.removeAgent(message.agentId);
            }

            this.createAgent(message.agentId, message.speciesId, message.x, message.y);
        });

        game.networkController.messages.on(MessageId.agentRemoved, (message: AgentRemoved) =>
        {
            const agent = this.agents.get(message.agentId);

            if (!agent)
            {
                console.warn(`Received agentRemoved for unknown agent id <${message.agentId}>.`);
                return;
            }

            this.removeAgent(message.agentId);
        });
    }

    /**
     * Creates and stores an agent sprite.
     *
     * @param agentId The agent's unique identifier.
     * @param speciesId The agent's species id.
     * @param x The world X position.
     * @param y The world Y position.
     */
    private createAgent(agentId: number, speciesId: number, x: number, y: number): void
    {
        const textureAlias = this.getTextureAliasForAgent(agentId, speciesId);

        if (!textureAlias)
        {
            console.warn(`Could not determine texture for agent id <${agentId}>, species <${speciesId}>. Agent will not be created.`);
            return;
        }

        const speciesData = AgentSpeciesDataById[speciesId as SpeciesId];
        const minScale = speciesData?.minScale ?? 1;
        const maxScale = speciesData?.maxScale ?? minScale;
        const scale = minScale + Math.random() * (maxScale - minScale);
        const agentSprite = new AgentSprite(textureAlias, scale);
        agentSprite.position.set(x, y);
        agentSprite.setTarget(x, y, true);

        this.agents.set(agentId, agentSprite);
        this.game.workspace.addChild(agentSprite);
    }

    /**
     * Gets the texture alias for an agent based on its species and id.
     *
     * @param agentId The agent's unique identifier.
     * @param speciesId The agent's species id.
     *
     * @returns The texture alias, or undefined if none is available.
     */
    private getTextureAliasForAgent(agentId: number, speciesId: number): string | undefined
    {
        const speciesData = AgentSpeciesDataById[speciesId as SpeciesId];

        if (!speciesData)
        {
            console.warn(`No species data found for species id <${speciesId}>.`);
            return undefined;
        }

        if (speciesData.speciesTexture.length === 0)
        {
            console.warn(`Species id <${speciesId}> has no textures configured.`);
            return undefined;
        }

        const textureIndex = Math.abs(agentId) % speciesData.speciesTexture.length;
        return speciesData.speciesTexture[textureIndex];
    }

    /**
     * Removes and destroys an agent by id.
     *
     * @param agentId The id of the agent to remove.
     */
    private removeAgent(agentId: number): void
    {
        const agent = this.agents.get(agentId);

        if (!agent)
        {
            return;
        }

        this.agents.delete(agentId);
        agent.destroy();
    }

    /**
     * Removes and destroys all tracked agents.
     */
    private clearAgents(): void
    {
        for (const agentId of Array.from(this.agents.keys()))
        {
            this.removeAgent(agentId);
        }
    }

    /**
     * Gets an agent sprite by id.
     *
     * @param agentId The agent id.
     *
     * @returns The agent sprite, or undefined if not found.
     */
    getAgent(agentId: number): AgentSprite | undefined
    {
        return this.agents.get(agentId);
    }

    /**
     * Gets all tracked agent sprites.
     *
     * @returns An array of tracked agent sprites.
     */
    getAgents(): AgentSprite[]
    {
        return Array.from(this.agents.values());
    }
}
