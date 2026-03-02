import express from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import db from './db.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.2:latest';

async function generateOllamaResponse(prompt: string, system?: string, format?: string) {
  const response = await fetch(`${OLLAMA_URL}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      prompt,
      system,
      format,
      stream: false
    })
  });
  if (!response.ok) throw new Error(`Ollama API error: ${response.statusText}`);
  const data = await response.json();
  return data.response;
}

async function chatOllamaResponse(messages: any[], system?: string) {
  const payload: any = {
    model: OLLAMA_MODEL,
    messages: system ? [{ role: 'system', content: system }, ...messages] : messages,
    stream: false
  };
  
  const response = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw new Error(`Ollama API error: ${response.statusText}`);
  const data = await response.json();
  return data.message.content;
}

// --- Stacks ---
router.get('/stacks', (req, res) => {
  const stacks = db.prepare('SELECT * FROM stacks ORDER BY created_at DESC').all();
  res.json(stacks);
});

router.post('/stacks', (req, res) => {
  const { name, description } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO stacks (id, name, description) VALUES (?, ?, ?)').run(id, name, description);
  const stack = db.prepare('SELECT * FROM stacks WHERE id = ?').get(id);
  res.json(stack);
});

// --- Chats ---
router.get('/stacks/:stackId/chats', (req, res) => {
  const chats = db.prepare('SELECT * FROM chats WHERE stack_id = ? ORDER BY created_at DESC').all(req.params.stackId);
  res.json(chats);
});

router.get('/chats/:id', (req, res) => {
  const chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(req.params.id);
  if (!chat) return res.status(404).json({ error: 'Chat not found' });
  res.json(chat);
});

router.post('/chats', (req, res) => {
  const { stack_id, title } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO chats (id, stack_id, title) VALUES (?, ?, ?)').run(id, stack_id, title);
  const chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(id);
  res.json(chat);
});

// --- Messages ---
router.get('/chats/:chatId/messages', (req, res) => {
  const messages = db.prepare('SELECT * FROM messages WHERE chat_id = ? ORDER BY created_at ASC').all(req.params.chatId);
  res.json(messages);
});

router.post('/chats/:chatId/messages', upload.single('file'), async (req, res) => {
  const { chatId } = req.params;
  const { content } = req.body;
  const file = req.file;

  const messageId = uuidv4();
  let fileUrl = null;
  let fileMimeType = null;
  let base64Data = null;

  if (file) {
    base64Data = file.buffer.toString('base64');
    fileMimeType = file.mimetype;
    fileUrl = `data:${fileMimeType};base64,${base64Data}`;
  }

  // Save user message
  db.prepare('INSERT INTO messages (id, chat_id, role, content, file_url, file_mime_type) VALUES (?, ?, ?, ?, ?, ?)').run(
    messageId, chatId, 'user', content, fileUrl, fileMimeType
  );

  // Get chat history
  const history = db.prepare('SELECT * FROM messages WHERE chat_id = ? ORDER BY created_at ASC').all(chatId);

  // Prepare Ollama contents
  const ollamaMessages = history.map((msg: any) => {
    const message: any = {
      role: msg.role === 'user' ? 'user' : 'assistant',
      content: msg.content || ''
    };
    
    // Note: Ollama supports images for multimodal models like llava, but we'll include base64 if present
    if (msg.file_url) {
      const base64 = msg.file_url.split(',')[1];
      message.images = [base64];
    }
    return message;
  });

  try {
    const systemInstruction = "You are a helpful math learning assistant. You can help users understand math concepts, solve problems, and explain theorems. When writing math formulas, use LaTeX formatting (e.g., $x^2$ for inline, $$x^2$$ for block).";
    
    const modelContent = await chatOllamaResponse(ollamaMessages, systemInstruction);

    const modelMessageId = uuidv4();

    // Save model message
    db.prepare('INSERT INTO messages (id, chat_id, role, content) VALUES (?, ?, ?, ?)').run(
      modelMessageId, chatId, 'model', modelContent
    );

    // Trigger background concept extraction and connection mapping
    extractConceptsAndMap(chatId).catch(console.error);

    res.json({
      userMessage: db.prepare('SELECT * FROM messages WHERE id = ?').get(messageId),
      modelMessage: db.prepare('SELECT * FROM messages WHERE id = ?').get(modelMessageId)
    });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    res.status(500).json({ error: 'Failed to generate response' });
  }
});

// --- Concept Extraction & Mapping ---
async function extractConceptsAndMap(chatId: string) {
  const chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(chatId) as any;
  if (!chat) return;

  const messages = db.prepare('SELECT content, role FROM messages WHERE chat_id = ? ORDER BY created_at ASC').all(chatId);
  const chatText = messages.map((m: any) => `${m.role}: ${m.content}`).join('\n');

  // 1. Extract Concepts & Fingerprint
  const extractionPrompt = `
    Analyze the following math chat and extract its core mathematical concepts and fingerprint.
    
    Step 1: Extract atomic concepts (objects, operations, theorems). Ignore fluff, keep nouns/theorems.
    Step 2: Normalize terminology (e.g., kernel -> null space, span -> linear span, injective -> one-one).
    Step 3: Create a mathematical fingerprint (Objects + Operations + Theorems).
    
    Return ONLY a valid JSON object with the following structure:
    {
      "summary": "A brief 1-2 sentence summary of the chat.",
      "concepts": ["concept1", "concept2"],
      "fingerprint": {
        "objects": ["object1"],
        "operations": ["op1"],
        "theorems": ["theorem1"]
      }
    }
    
    Chat Content:
    ${chatText}
  `;

  try {
    const responseText = await generateOllamaResponse(extractionPrompt, undefined, 'json');
    const result = JSON.parse(responseText || '{}');
    
    db.prepare('UPDATE chats SET summary = ?, concepts = ?, fingerprint = ? WHERE id = ?').run(
      result.summary,
      JSON.stringify(result.concepts),
      JSON.stringify(result.fingerprint),
      chatId
    );

    // 2. Map Connections
    if (chat.stack_id) {
      const otherChats = db.prepare('SELECT id, title, concepts, fingerprint FROM chats WHERE stack_id = ? AND id != ?').all(chat.stack_id, chatId);
      
      for (const other of otherChats) {
        if (!other.concepts || !other.fingerprint) continue;

        const connectionPrompt = `
          Compare these two math chats and determine their relationship based on their concepts and fingerprints.
          
          Chat A (Current):
          Concepts: ${JSON.stringify(result.concepts)}
          Fingerprint: ${JSON.stringify(result.fingerprint)}
          
          Chat B (Other):
          Concepts: ${other.concepts}
          Fingerprint: ${other.fingerprint}
          
          Decide the relationship using this logic:
          - If >= 70% concept overlap -> SAME_TOPIC
          - If different objects but standard theorem chain exists -> ONE_FOLLOWS_FROM_OTHER
          - If related field but different topics -> RELATED
          - Else -> UNRELATED
          
          Return ONLY a valid JSON object with the following structure:
          {
            "relationshipType": "SAME_TOPIC | ONE_FOLLOWS_FROM_OTHER | RELATED | UNRELATED",
            "description": "Brief explanation of the relationship."
          }
        `;

        const connResponseText = await generateOllamaResponse(connectionPrompt, undefined, 'json');
        const connResult = JSON.parse(connResponseText || '{}');
        
        if (connResult.relationshipType && connResult.relationshipType !== 'UNRELATED') {
          // Check if connection already exists
          const existing = db.prepare('SELECT id FROM chat_connections WHERE (source_chat_id = ? AND target_chat_id = ?) OR (source_chat_id = ? AND target_chat_id = ?)').get(chatId, other.id, other.id, chatId);
          
          if (!existing) {
            db.prepare('INSERT INTO chat_connections (id, source_chat_id, target_chat_id, relationship_type, description) VALUES (?, ?, ?, ?, ?)').run(
              uuidv4(), chatId, other.id, connResult.relationshipType, connResult.description
            );
          }
        }
      }
    }
  } catch (error) {
    console.error("Error extracting concepts:", error);
  }
}

// --- Connections ---
router.get('/stacks/:stackId/connections', (req, res) => {
  const { stackId } = req.params;
  const connections = db.prepare(`
    SELECT cc.* 
    FROM chat_connections cc
    JOIN chats c1 ON cc.source_chat_id = c1.id
    JOIN chats c2 ON cc.target_chat_id = c2.id
    WHERE c1.stack_id = ? AND c2.stack_id = ?
  `).all(stackId, stackId);
  res.json(connections);
});

// --- Tools ---
router.post('/tools/text-to-latex', async (req, res) => {
  const { text } = req.body;
  try {
    const prompt = `Convert the following natural language math description into LaTeX format. Return ONLY the LaTeX string, without any markdown formatting or explanations.
      
      Input: ${text}`;
    const responseText = await generateOllamaResponse(prompt);
    res.json({ latex: responseText?.trim() });
  } catch (error) {
    res.status(500).json({ error: 'Failed to convert to LaTeX' });
  }
});

router.post('/tools/process-notebooklm', async (req, res) => {
  const { text, stack_id } = req.body;
  try {
    const prompt = `Summarize the following conversation from NotebookLM or another AI service. 
      Extract a suitable title and a summary.
      
      Return ONLY a valid JSON object with the following structure:
      {
        "title": "A suitable title",
        "summary": "A brief summary"
      }
      
      Conversation:
      ${text}`;
      
    const responseText = await generateOllamaResponse(prompt, undefined, 'json');
    const result = JSON.parse(responseText || '{}');
    const chatId = uuidv4();
    
    db.prepare('INSERT INTO chats (id, stack_id, title, summary) VALUES (?, ?, ?, ?)').run(
      chatId, stack_id, result.title, result.summary
    );
    
    // Add the original text as the first message
    db.prepare('INSERT INTO messages (id, chat_id, role, content) VALUES (?, ?, ?, ?)').run(
      uuidv4(), chatId, 'user', text
    );
    
    // Trigger concept extraction
    extractConceptsAndMap(chatId).catch(console.error);
    
    res.json(db.prepare('SELECT * FROM chats WHERE id = ?').get(chatId));
  } catch (error) {
    res.status(500).json({ error: 'Failed to process conversation' });
  }
});

export default router;
