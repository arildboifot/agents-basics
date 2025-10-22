import { createOpenAI } from "@ai-sdk/openai";
import { cosineSimilarity, embed, embedMany, type EmbeddingModel } from "ai";

const generateChunks = (input: string): string[] => {
  return input
    .trim()
    .split(".")
    .filter((i) => i !== "");
};

type MemoryChunk = {
  embedding: number[];
  text: string;
};

type MemoryEntry = {
  fullValue: string;
  chunks: MemoryChunk[];
};

const memoryTree = new Map<string, Map<string, MemoryEntry>>();

const setMemory = (
  memoryScope: string,
  key: string,
  fullValue: string,
  chunks: MemoryChunk[]
) => {
  if (!memoryTree.has(memoryScope)) {
    memoryTree.set(memoryScope, new Map());
  }
  memoryTree.get(memoryScope)!.set(key, { fullValue, chunks });
};

const getMemory = (
  memoryScope: string,
  key: string
): MemoryEntry | undefined => {
  return memoryTree.get(memoryScope)?.get(key);
};

const deleteMemory = (memoryScope: string, key: string): boolean => {
  const scopeMap = memoryTree.get(memoryScope);
  return scopeMap ? scopeMap.delete(key) : false;
};

const deleteScope = (memoryScope: string): boolean => {
  return memoryTree.delete(memoryScope);
};

const getAllChunksByScope = (
  memoryScope: string
): Array<{ key: string; embedding: number[]; value: string }> => {
  const scopeMap = memoryTree.get(memoryScope);
  if (!scopeMap) return [];

  const chunks: Array<{ key: string; embedding: number[]; value: string }> = [];
  for (const [key, entry] of scopeMap) {
    for (const chunk of entry.chunks) {
      chunks.push({ key, embedding: chunk.embedding, value: chunk.text });
    }
  }
  return chunks;
};

const findRelevantContent = async (
  memoryScope: string,
  query: string,
  embeddingModel: EmbeddingModel
) => {
  const { embedding } = await embed({
    model: embeddingModel,
    value: query,
  });
  const chunks = getAllChunksByScope(memoryScope);
  const context = chunks
    .map((item) => ({
      document: item,
      similarity: cosineSimilarity(embedding, item.embedding),
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 3)
    .map((r) => {
      return {
        key: r.document.key,
        content: r.document.value,
      };
    });

  return context;
};

const getEmbeddingModel = async (openApiKey: string) => {
  const openai = createOpenAI({
    apiKey: openApiKey,
  });
  const embeddingModel = openai.textEmbeddingModel("text-embedding-3-small");

  return { model: openai, embeddingModel };
};

export const createMemoryApi = (openApiKey: string, memoryScope: string) => {
  const write = async (values: Array<{ key: string; value: string }>) => {
    const { embeddingModel } = await getEmbeddingModel(openApiKey);

    const promises = values.map(async ({ key, value }) => {
      const chunkTexts = generateChunks(value);
      const { embeddings } = await embedMany({
        model: embeddingModel,
        values: chunkTexts,
      });

      const chunks: MemoryChunk[] = embeddings.map((embedding, i) => ({
        embedding,
        text: chunkTexts[i]!,
      }));

      setMemory(memoryScope, key, value, chunks);
    });

    await Promise.all(promises);
  };

  const read = (keys: string[]) => {
    return keys.map((key) => getMemory(memoryScope, key)?.fullValue);
  };

  const search = async (keys: string[]) => {
    const { embeddingModel } = await getEmbeddingModel(openApiKey);

    const promises = keys.map(async (key) => {
      return await findRelevantContent(memoryScope, key, embeddingModel);
    });

    return await Promise.all(promises);
  };

  const deleteKeys = (keys: string[]) => {
    return keys.map((key) => deleteMemory(memoryScope, key));
  };

  const clear = () => {
    return deleteScope(memoryScope);
  };

  return {
    write,
    read,
    search,
    deleteKeys,
    clear,
  };
};
