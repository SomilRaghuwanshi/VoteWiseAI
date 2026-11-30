import { apiClient, getApiErrorMessage } from "./api";
import { AiChatApiResponse, AiChatRequestPayload } from "@/types/ai";

export const aiService = {
  /**
   * Sends a user prompt and prior chat history to POST /api/v1/ai/chat (also exposed at /api/ai/chat).
   */
  async sendMessage(payload: AiChatRequestPayload): Promise<AiChatApiResponse> {
    try {
      const response = await apiClient.post<AiChatApiResponse>("/ai/chat", payload, {
        timeout: 30000,
      });

      const data = response.data;
      if (!data || !data.success || typeof data.reply !== "string") {
        throw new Error("Received an unexpected response from VoteWise AI Assistant.");
      }

      return data;
    } catch (error) {
      throw new Error(
        getApiErrorMessage(
          error,
          "VoteWise AI Assistant could not respond right now. Please try again."
        )
      );
    }
  },
};
