import { tool } from 'langchain';
import { TavilySearch } from '@langchain/tavily';

export function loggedTool(name, description, schema, callback) {
  return tool(async input => {
    console.info(JSON.stringify({ event: 'tool_execution', name, input }));
    return JSON.stringify(await callback(input));
  }, { name, description, schema });
}
export function searchTool() {
  if (!process.env.TAVILY_API_KEY) throw new Error('Configure TAVILY_API_KEY');
  return new TavilySearch({ tavilyApiKey: process.env.TAVILY_API_KEY, maxResults: 5, searchDepth: 'basic', topic: 'general' });
}
