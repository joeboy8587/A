import { Client } from '@notionhq/client';

let connectionSettings: any;

async function getAccessToken() {
  if (connectionSettings && connectionSettings.settings.expires_at && new Date(connectionSettings.settings.expires_at).getTime() > Date.now()) {
    return connectionSettings.settings.access_token;
  }
  
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=notion',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  const accessToken = connectionSettings?.settings?.access_token || connectionSettings.settings?.oauth?.credentials?.access_token;

  if (!connectionSettings || !accessToken) {
    throw new Error('Notion not connected');
  }
  return accessToken;
}

/**
 * Get a fresh Notion client (tokens expire, so never cache this)
 */
export async function getUncachableNotionClient() {
  const accessToken = await getAccessToken();
  return new Client({ auth: accessToken });
}

/**
 * Get all databases in the Notion workspace
 */
export async function listNotionDatabases() {
  const notion = await getUncachableNotionClient();
  const response = await notion.search({
    sort: {
      direction: 'descending',
      timestamp: 'last_edited_time'
    }
  });
  // Filter for databases manually
  return response.results.filter((item: any) => item.object === 'database');
}

/**
 * Get all pages in the Notion workspace
 */
export async function listNotionPages() {
  const notion = await getUncachableNotionClient();
  const response = await notion.search({
    filter: {
      property: 'object',
      value: 'page'
    },
    sort: {
      direction: 'descending',
      timestamp: 'last_edited_time'
    },
    page_size: 50 // Get recent pages
  });
  return response.results;
}

/**
 * Read a Notion page's content (blocks)
 */
export async function readNotionPage(pageId: string) {
  const notion = await getUncachableNotionClient();
  
  // Get page metadata
  const page = await notion.pages.retrieve({ page_id: pageId });
  
  // Get page content (blocks)
  const blocks = await notion.blocks.children.list({ block_id: pageId });
  
  return {
    page,
    blocks: blocks.results
  };
}

/**
 * Query a Notion database
 */
export async function queryNotionDatabase(databaseId: string, filter?: any) {
  const notion = await getUncachableNotionClient();
  // Use the correct API - databases.retrieve to get database, then search for pages
  const pages = await notion.search({
    filter: {
      property: 'object',
      value: 'page'
    },
    page_size: 100
  });
  // Filter pages that belong to the database
  return pages.results.filter((page: any) => {
    return page.parent?.database_id === databaseId;
  });
}

/**
 * Create a new page in Notion (for evidence)
 */
export async function createNotionPage(
  parentId: string,
  title: string,
  content: any[]
) {
  const notion = await getUncachableNotionClient();
  
  const response = await notion.pages.create({
    parent: { page_id: parentId },
    properties: {
      title: {
        title: [
          {
            text: {
              content: title
            }
          }
        ]
      }
    },
    children: content
  });
  
  return response;
}

/**
 * Add content blocks to an existing Notion page
 */
export async function appendNotionBlocks(pageId: string, blocks: any[]) {
  const notion = await getUncachableNotionClient();
  const response = await notion.blocks.children.append({
    block_id: pageId,
    children: blocks
  });
  return response;
}

/**
 * Extract text content from Notion blocks (for Josiah's context)
 */
export function extractTextFromBlocks(blocks: any[]): string {
  let text = '';
  
  for (const block of blocks) {
    if (block.type === 'paragraph' && block.paragraph?.rich_text) {
      const paragraphText = block.paragraph.rich_text
        .map((rt: any) => rt.plain_text)
        .join('');
      text += paragraphText + '\n\n';
    } else if (block.type === 'heading_1' && block.heading_1?.rich_text) {
      const headingText = block.heading_1.rich_text
        .map((rt: any) => rt.plain_text)
        .join('');
      text += '# ' + headingText + '\n\n';
    } else if (block.type === 'heading_2' && block.heading_2?.rich_text) {
      const headingText = block.heading_2.rich_text
        .map((rt: any) => rt.plain_text)
        .join('');
      text += '## ' + headingText + '\n\n';
    } else if (block.type === 'heading_3' && block.heading_3?.rich_text) {
      const headingText = block.heading_3.rich_text
        .map((rt: any) => rt.plain_text)
        .join('');
      text += '### ' + headingText + '\n\n';
    } else if (block.type === 'bulleted_list_item' && block.bulleted_list_item?.rich_text) {
      const itemText = block.bulleted_list_item.rich_text
        .map((rt: any) => rt.plain_text)
        .join('');
      text += '- ' + itemText + '\n';
    } else if (block.type === 'numbered_list_item' && block.numbered_list_item?.rich_text) {
      const itemText = block.numbered_list_item.rich_text
        .map((rt: any) => rt.plain_text)
        .join('');
      text += '1. ' + itemText + '\n';
    } else if (block.type === 'code' && block.code?.rich_text) {
      const codeText = block.code.rich_text
        .map((rt: any) => rt.plain_text)
        .join('');
      text += '```\n' + codeText + '\n```\n\n';
    }
  }
  
  return text.trim();
}

/**
 * Get evidence from Notion for Josiah's context
 */
export async function getNotionEvidenceForJosiah(): Promise<{
  pageCount: number;
  recentPages: Array<{
    title: string;
    lastEdited: string;
    content: string;
  }>;
}> {
  try {
    const pages = await listNotionPages();
    const recentPages = [];
    
    // Get content from the 5 most recent pages
    for (let i = 0; i < Math.min(5, pages.length); i++) {
      const page = pages[i] as any;
      const pageId = page.id;
      
      // Get title
      let title = 'Untitled';
      if (page.properties?.title?.title?.[0]?.plain_text) {
        title = page.properties.title.title[0].plain_text;
      } else if (page.properties?.Name?.title?.[0]?.plain_text) {
        title = page.properties.Name.title[0].plain_text;
      }
      
      // Get content
      const { blocks } = await readNotionPage(pageId);
      const content = extractTextFromBlocks(blocks);
      
      // Get last edited time
      const lastEdited = page.last_edited_time || 'Unknown';
      
      recentPages.push({
        title,
        lastEdited,
        content: content.slice(0, 1000) // First 1000 chars
      });
    }
    
    return {
      pageCount: pages.length,
      recentPages
    };
  } catch (err) {
    console.error('Error fetching Notion evidence:', err);
    return {
      pageCount: 0,
      recentPages: []
    };
  }
}

/**
 * Sync evidence from external Neon DB to Notion
 */
export async function syncEvidenceToNotion(
  parentPageId: string,
  evidenceData: {
    title: string;
    summary: string;
    details: string;
    timestamp?: string;
    aircraftData?: string;
    biometricData?: string;
  }
) {
  const notion = await getUncachableNotionClient();
  
  // Build content blocks
  const blocks: any[] = [];
  
  // Summary
  if (evidenceData.summary) {
    blocks.push({
      object: 'block',
      type: 'paragraph',
      paragraph: {
        rich_text: [
          {
            type: 'text',
            text: { content: evidenceData.summary }
          }
        ]
      }
    });
  }
  
  // Timestamp
  if (evidenceData.timestamp) {
    blocks.push({
      object: 'block',
      type: 'heading_3',
      heading_3: {
        rich_text: [
          {
            type: 'text',
            text: { content: 'Timestamp' }
          }
        ]
      }
    });
    blocks.push({
      object: 'block',
      type: 'paragraph',
      paragraph: {
        rich_text: [
          {
            type: 'text',
            text: { content: evidenceData.timestamp }
          }
        ]
      }
    });
  }
  
  // Aircraft data
  if (evidenceData.aircraftData) {
    blocks.push({
      object: 'block',
      type: 'heading_3',
      heading_3: {
        rich_text: [
          {
            type: 'text',
            text: { content: 'Aircraft Data' }
          }
        ]
      }
    });
    blocks.push({
      object: 'block',
      type: 'code',
      code: {
        rich_text: [
          {
            type: 'text',
            text: { content: evidenceData.aircraftData }
          }
        ],
        language: 'plain text'
      }
    });
  }
  
  // Biometric data
  if (evidenceData.biometricData) {
    blocks.push({
      object: 'block',
      type: 'heading_3',
      heading_3: {
        rich_text: [
          {
            type: 'text',
            text: { content: 'Biometric Data' }
          }
        ]
      }
    });
    blocks.push({
      object: 'block',
      type: 'code',
      code: {
        rich_text: [
          {
            type: 'text',
            text: { content: evidenceData.biometricData }
          }
        ],
        language: 'json'
      }
    });
  }
  
  // Details
  if (evidenceData.details) {
    blocks.push({
      object: 'block',
      type: 'heading_3',
      heading_3: {
        rich_text: [
          {
            type: 'text',
            text: { content: 'Details' }
          }
        ]
      }
    });
    blocks.push({
      object: 'block',
      type: 'paragraph',
      paragraph: {
        rich_text: [
          {
            type: 'text',
            text: { content: evidenceData.details }
          }
        ]
      }
    });
  }
  
  // Create the page
  const page = await notion.pages.create({
    parent: { page_id: parentPageId },
    properties: {
      title: {
        title: [
          {
            text: {
              content: evidenceData.title
            }
          }
        ]
      }
    },
    children: blocks
  });
  
  return page;
}
