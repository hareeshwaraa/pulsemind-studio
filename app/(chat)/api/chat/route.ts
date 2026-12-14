import {
  convertToCoreMessages,
  CoreMessage,
  Message,
  StreamData,
  streamObject,
  streamText,
} from 'ai';
import { z } from 'zod';

import { customModel } from '@/ai';
import { models } from '@/ai/models';
import { buildSystemPrompt } from '@/ai/prompts';
import { getChatById, getDocumentById } from '@/db/cached-queries';
import {
  deleteChatById,
  saveChat,
  saveDocument,
  saveMessages,
  saveSuggestions,
} from '@/db/mutations';
import { createClient } from '@/lib/supabase/server';
import { MessageRole } from '@/lib/supabase/types';
import {
  evaluateSafeMath,
  extractWebPageSummary,
  validatePublicHttpUrl,
} from '@/lib/tools';
import {
  generateUUID,
  getMostRecentUserMessage,
  sanitizeResponseMessages,
} from '@/lib/utils';

import { generateTitleFromUserMessage } from '../../actions';

export const maxDuration = 60;

type AllowedTools =
  | 'createDocument'
  | 'updateDocument'
  | 'requestSuggestions'
  | 'getWeather'
  | 'evaluateMath'
  | 'fetchWebSummary';

const blocksTools: AllowedTools[] = [
  'createDocument',
  'updateDocument',
  'requestSuggestions',
];

const utilityTools: AllowedTools[] = [
  'getWeather',
  'evaluateMath',
  'fetchWebSummary',
];

const allTools: AllowedTools[] = [...blocksTools, ...utilityTools];

async function getUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error('Unauthorized');
  }

  return user;
}

function formatMessageContent(message: CoreMessage): string {
  if (message.role === 'user') {
    return typeof message.content === 'string'
      ? message.content
      : JSON.stringify(message.content);
  }

  if (message.role === 'tool') {
    return JSON.stringify(
      message.content.map((content) => ({
        type: content.type || 'tool-result',
        toolCallId: content.toolCallId,
        toolName: content.toolName,
        result: content.result,
      }))
    );
  }

  if (message.role === 'assistant') {
    if (typeof message.content === 'string') {
      return JSON.stringify([{ type: 'text', text: message.content }]);
    }

    return JSON.stringify(
      message.content.map((content) => {
        if (content.type === 'text') {
          return {
            type: 'text',
            text: content.text,
          };
        }
        return {
          type: 'tool-call',
          toolCallId: content.toolCallId,
          toolName: content.toolName,
          args: content.args,
        };
      })
    );
  }

  return '';
}

export async function POST(request: Request) {
  const {
    id,
    messages,
    modelId,
    personaId,
    customInstructions,
  }: {
    id: string;
    messages: Array<Message>;
    modelId: string;
    personaId?: string;
    customInstructions?: string;
  } = await request.json();

  const user = await getUser();

  if (!user) {
    return new Response('Unauthorized', { status: 401 });
  }

  const model = models.find((m) => m.id === modelId);

  if (!model) {
    return new Response('Model not found', { status: 404 });
  }

  const coreMessages = convertToCoreMessages(messages);
  const userMessage = getMostRecentUserMessage(coreMessages);

  if (!userMessage) {
    return new Response('No user message found', { status: 400 });
  }

  try {
    const chat = await getChatById(id);

    if (!chat) {
      const title = await generateTitleFromUserMessage({
        message: userMessage,
      });
      await saveChat({ id, userId: user.id, title });
    } else if (chat.user_id !== user.id) {
      return new Response('Unauthorized', { status: 401 });
    }

    await saveMessages({
      chatId: id,
      messages: [
        {
          id: generateUUID(),
          chat_id: id,
          role: userMessage.role as MessageRole,
          content: formatMessageContent(userMessage),
          created_at: new Date().toISOString(),
        },
      ],
    });

    const streamingData = new StreamData();
    const resolvedSystemPrompt = buildSystemPrompt(
      personaId,
      customInstructions
    );

    const result = await streamText({
      model: customModel(model.apiIdentifier),
      system: resolvedSystemPrompt,
      messages: coreMessages,
      maxSteps: 5,
      experimental_activeTools: allTools,
      tools: {
        getWeather: {
          description: 'Get the current weather at a location',
          parameters: z.object({
            latitude: z.number(),
            longitude: z.number(),
          }),
          execute: async ({ latitude, longitude }) => {
            const response = await fetch(
              `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m&hourly=temperature_2m&daily=sunrise,sunset&timezone=auto`
            );

            return response.json();
          },
        },
        evaluateMath: {
          description:
            'Evaluate arithmetic or scientific math expressions deterministically (supports +, -, *, /, %, ^, sqrt, abs, round, floor, ceil, sin, cos, tan, log, ln, pi, e)',
          parameters: z.object({
            expression: z
              .string()
              .describe('Mathematical expression to evaluate'),
          }),
          execute: async ({ expression }) => {
            return evaluateSafeMath(expression);
          },
        },
        fetchWebSummary: {
          description:
            'Fetch and extract readable title, meta description, and text excerpt from a public http/https webpage URL for summarization',
          parameters: z.object({
            url: z.string().describe('Public http or https URL to inspect'),
          }),
          execute: async ({ url }) => {
            try {
              const safeUrl = validatePublicHttpUrl(url);
              const response = await fetch(safeUrl.toString(), {
                signal: AbortSignal.timeout(8000),
                headers: {
                  'User-Agent': 'PulseMindStudio/1.0',
                },
              });

              if (!response.ok) {
                return {
                  url: safeUrl.toString(),
                  error: `Failed to fetch URL (HTTP ${response.status})`,
                };
              }

              const html = await response.text();
              return extractWebPageSummary(html, safeUrl.toString());
            } catch (error) {
              return {
                url,
                error:
                  error instanceof Error
                    ? error.message
                    : 'Unable to fetch webpage',
              };
            }
          },
        },
        createDocument: {
          description: 'Create a document for a writing or coding activity',
          parameters: z.object({
            title: z.string(),
          }),
          execute: async ({ title }) => {
            const docId = generateUUID();
            let draftText = '';

            streamingData.append({ type: 'id', content: docId });
            streamingData.append({ type: 'title', content: title });
            streamingData.append({ type: 'clear', content: '' });

            const { fullStream } = await streamText({
              model: customModel(model.apiIdentifier),
              system:
                'Write about the given topic. Markdown is supported. Use headings wherever appropriate.',
              prompt: title,
            });

            for await (const delta of fullStream) {
              if (delta.type === 'text-delta') {
                draftText += delta.textDelta;
                streamingData.append({
                  type: 'text-delta',
                  content: delta.textDelta,
                });
              }
            }

            streamingData.append({ type: 'finish', content: '' });

            if (user && user.id) {
              await saveDocument({
                id: docId,
                title,
                content: draftText,
                userId: user.id,
              });
            }

            return {
              id: docId,
              title,
              content:
                'A document was created and is now visible to the user.',
            };
          },
        },
        updateDocument: {
          description: 'Update a document with the given description',
          parameters: z.object({
            id: z.string().describe('The ID of the document to update'),
            description: z
              .string()
              .describe('The description of changes that need to be made'),
          }),
          execute: async ({ id: docId, description }) => {
            const document = await getDocumentById(docId);

            if (!document) {
              return {
                error: 'Document not found',
              };
            }

            const { content: currentContent } = document;
            let draftText = '';

            streamingData.append({
              type: 'clear',
              content: document.title,
            });

            const { fullStream } = await streamText({
              model: customModel(model.apiIdentifier),
              system:
                'You are a helpful writing assistant. Based on the description, please update the piece of writing.',
              experimental_providerMetadata: {
                openai: {
                  prediction: {
                    type: 'content',
                    content: currentContent,
                  },
                },
              },
              messages: [
                {
                  role: 'user',
                  content: description,
                },
                { role: 'user', content: currentContent },
              ],
            });

            for await (const delta of fullStream) {
              if (delta.type === 'text-delta') {
                draftText += delta.textDelta;
                streamingData.append({
                  type: 'text-delta',
                  content: delta.textDelta,
                });
              }
            }

            streamingData.append({ type: 'finish', content: '' });

            if (user && user.id) {
              await saveDocument({
                id: docId,
                title: document.title,
                content: draftText,
                userId: user.id,
              });
            }

            return {
              id: docId,
              title: document.title,
              content: 'The document has been updated successfully.',
            };
          },
        },
        requestSuggestions: {
          description: 'Request suggestions for a document',
          parameters: z.object({
            documentId: z
              .string()
              .describe('The ID of the document to request edits'),
          }),
          execute: async ({ documentId }) => {
            const document = await getDocumentById(documentId);

            if (!document || !document.content) {
              return {
                error: 'Document not found',
              };
            }

            const suggestions: Array<{
              originalText: string;
              suggestedText: string;
              description: string;
              id: string;
              documentId: string;
              isResolved: boolean;
            }> = [];

            const { elementStream } = await streamObject({
              model: customModel(model.apiIdentifier),
              system:
                'You are a helpful writing assistant. Given a piece of writing, please offer suggestions to improve it and describe the change. Return full sentences instead of single words. Max 5 suggestions.',
              prompt: document.content,
              output: 'array',
              schema: z.object({
                originalSentence: z.string().describe('The original sentence'),
                suggestedSentence: z
                  .string()
                  .describe('The suggested sentence'),
                description: z
                  .string()
                  .describe('The description of the suggestion'),
              }),
            });

            for await (const element of elementStream) {
              const suggestion = {
                originalText: element.originalSentence,
                suggestedText: element.suggestedSentence,
                description: element.description,
                id: generateUUID(),
                documentId,
                isResolved: false,
              };

              streamingData.append({
                type: 'suggestion',
                content: suggestion,
              });

              suggestions.push(suggestion);
            }

            if (user && user.id) {
              const userId = user.id;

              await saveSuggestions({
                suggestions: suggestions.map((suggestion) => ({
                  ...suggestion,
                  userId,
                  createdAt: new Date(),
                  documentCreatedAt: document.created_at,
                })),
              });
            }

            return {
              id: documentId,
              title: document.title,
              message: 'Suggestions have been added to the document',
            };
          },
        },
      },
      onFinish: async ({ responseMessages }) => {
        if (user && user.id) {
          try {
            const responseMessagesWithoutIncompleteToolCalls =
              sanitizeResponseMessages(responseMessages);

            await saveMessages({
              chatId: id,
              messages: responseMessagesWithoutIncompleteToolCalls.map(
                (message) => {
                  const messageId = generateUUID();

                  if (message.role === 'assistant') {
                    streamingData.appendMessageAnnotation({
                      messageIdFromServer: messageId,
                    });
                  }

                  return {
                    id: messageId,
                    chat_id: id,
                    role: message.role as MessageRole,
                    content: formatMessageContent(message),
                    created_at: new Date().toISOString(),
                  };
                }
              ),
            });
          } catch (error) {
            console.error('Failed to save chat:', error);
          }
        }

        streamingData.close();
      },
      experimental_telemetry: {
        isEnabled: true,
        functionId: 'stream-text',
      },
    });

    return result.toDataStreamResponse({
      data: streamingData,
    });
  } catch (error) {
    console.error('Error in chat route:', error);
    if (error instanceof Error && error.message === 'Chat ID already exists') {
      await saveMessages({
        chatId: id,
        messages: [
          {
            id: generateUUID(),
            chat_id: id,
            role: userMessage.role as MessageRole,
            content: formatMessageContent(userMessage),
            created_at: new Date().toISOString(),
          },
        ],
      });
    } else {
      throw error;
    }
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return new Response('Not Found', { status: 404 });
  }

  const user = await getUser();

  try {
    const chat = await getChatById(id);

    if (!chat) {
      return new Response('Chat not found', { status: 404 });
    }

    if (chat.user_id !== user.id) {
      return new Response('Unauthorized', { status: 401 });
    }

    await deleteChatById(id, user.id);

    return new Response('Chat deleted', { status: 200 });
  } catch (error) {
    console.error('Error deleting chat:', error);
    return new Response('An error occurred while processing your request', {
      status: 500,
    });
  }
}
