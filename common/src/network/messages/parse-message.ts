import { BitStream } from "bit-buffer";
import { messageRegistry } from "./message-decorator";
import { MessageParseException } from "../network-errors/message-parse-exception";
import { BaseMessage } from "./base-message";

/**
 * Parses a message buffer and deserializes it into its matching message class.
 * 
 * @param messageBuffer A buffer containing the serialized message data.
 * 
 * @returns The deserialized message. Throws a message parse exception if the message id is not registered.
 */
export function parseMessage(messageBuffer: ArrayBuffer): BaseMessage
{
    const bitStream = new BitStream(messageBuffer);
    const messageId = bitStream.readUint8();
    const messageClass = messageRegistry[messageId];

    if (messageClass)
    {
        return messageClass.deserialize(messageBuffer);
    } 
    else
    {
        throw new MessageParseException(`Failed to parse message. Message id >${messageId}< is not registered. Message: ${messageBuffer}`);
    }
}