import { AppMode, CommandBlock, CommandType } from '../types';
import { generateFallbackSvgSprite, sanitizeSvg, svgToDataUri } from './svgSpriteLibrary';

/**
 * SECURITY NOTE: API keys are handled server-side via /api/gemini proxy.
 * When no cloud key is configured (HTTP 503 AI_NOT_CONFIGURED or offline),
 * deterministic kid-friendly offline helpers keep every studio feature working.
 */

const VALID_COMMAND_TYPES = new Set<string>(Object.values(CommandType));

const safeParseCommands = (jsonStr: string): Omit<CommandBlock, 'id'>[] => {
  const parsed = JSON.parse(jsonStr);
  if (!Array.isArray(parsed)) {
    throw new Error('AI output is not an array');
  }
  const validCommands = parsed
    .filter(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof item.type === 'string' &&
        VALID_COMMAND_TYPES.has(item.type)
    )
    .map((item) => ({
      type: item.type as CommandType,
      params: item.params && typeof item.params === 'object' && !Array.isArray(item.params) ? item.params : {},
    }));
  if (validCommands.length === 0 && parsed.length > 0) {
    throw new Error('AI output array contained no valid CommandBlocks');
  }
  return validCommands;
};

async function fetchWithTimeout(resource: RequestInfo | URL, options: RequestInit & { timeout?: number } = {}) {
  const { timeout = 12000, ...fetchOptions } = options;
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    return await fetch(resource, {
      ...fetchOptions,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(id);
  }
}

async function fetchWithRetry(
  resource: RequestInfo | URL,
  options: RequestInit & { timeout?: number; retries?: number; delay?: number } = {}
) {
  const { retries = 2, delay = 800, ...fetchOptions } = options;
  let lastError: Error | null = null;
  const maxAttempts = Math.max(1, retries + 1);

  for (let i = 0; i < maxAttempts; i++) {
    try {
      const response = await fetchWithTimeout(resource, fetchOptions);
      // Do NOT retry 503 (unconfigured server) or 4xx client errors (except 429 rate limit)
      if (!response.ok && (response.status === 429 || (response.status >= 500 && response.status !== 503))) {
        if (i === maxAttempts - 1) return response;
        await new Promise((res) => setTimeout(res, delay * Math.pow(2, i)));
        continue;
      }
      return response;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (i === maxAttempts - 1) throw error;
      await new Promise((res) => setTimeout(res, delay * Math.pow(2, i)));
    }
  }
  throw lastError || new Error('Max attempts reached');
}

function buildOfflineHelperBlocks(
  userPrompt: string,
  currentMode: AppMode
): { text: string; commands?: Omit<CommandBlock, 'id'>[] } {
  const p = (userPrompt || '').toLowerCase();

  if (currentMode === AppMode.HARDWARE) {
    if (p.includes('lcd') || p.includes('display') || p.includes('text')) {
      return {
        text: '[Offline Helper] Added LCD display blocks to print a greeting on your screen. Press RUN to test!',
        commands: [
          { type: CommandType.CLEAR_LCD, params: {} },
          { type: CommandType.SET_LCD, params: { text: 'Hello KidCode!', row: 0, col: 0 } },
          { type: CommandType.SET_LCD, params: { text: 'Circuit Ready', row: 1, col: 0 } },
        ],
      };
    }
    if (p.includes('servo') || p.includes('motor')) {
      return {
        text: '[Offline Helper] Added a smooth servo sweep loop. Drag a Servo onto the board and press RUN!',
        commands: [
          { type: CommandType.REPEAT, params: { value: 3 } },
          { type: CommandType.SET_SERVO, params: { angle: 45 } },
          { type: CommandType.WAIT, params: { value: 0.5 } },
          { type: CommandType.SET_SERVO, params: { angle: 135 } },
          { type: CommandType.WAIT, params: { value: 0.5 } },
          { type: CommandType.END_REPEAT, params: {} },
        ],
      };
    }
    if (p.includes('temp') || p.includes('sensor')) {
      return {
        text: '[Offline Helper] Added a temperature sensor reading loop that prints to the LCD and console.',
        commands: [
          { type: CommandType.READ_TEMPERATURE, params: { varName: 'temp' } },
          { type: CommandType.SET_LCD, params: { text: 'Temp: ${temp} C', row: 0, col: 0 } },
          { type: CommandType.LOG_DATA, params: { text: 'Temperature: ${temp} C' } },
        ],
      };
    }
    return {
      text: '[Offline Helper] Added a classic LED blink loop on Pin 0. Press RUN to see the LED flash!',
      commands: [
        { type: CommandType.REPEAT, params: { value: 5 } },
        { type: CommandType.LED_ON, params: { pin: 0 } },
        { type: CommandType.WAIT, params: { value: 0.5 } },
        { type: CommandType.LED_OFF, params: { pin: 0 } },
        { type: CommandType.WAIT, params: { value: 0.5 } },
        { type: CommandType.END_REPEAT, params: {} },
      ],
    };
  }

  if (currentMode === AppMode.APP) {
    if (p.includes('login') || p.includes('profile') || p.includes('form')) {
      return {
        text: '[Offline Helper] Built a clean starter screen with a title, input box, and interactive button.',
        commands: [
          { type: CommandType.SET_TITLE, params: { text: 'Creator Profile' } },
          { type: CommandType.SET_BACKGROUND, params: { color: '#f8fafc' } },
          { type: CommandType.ADD_TEXT_BLOCK, params: { text: 'Welcome! Choose your coder nickname:', color: '#1e293b' } },
          { type: CommandType.ADD_INPUT, params: { text: 'Coder nickname...', varName: 'nickname' } },
          { type: CommandType.ADD_BUTTON, params: { text: 'Start Exploring', message: 'Welcome to KidCode Studio!' } },
        ],
      };
    }
    if (p.includes('slider') || p.includes('progress') || p.includes('habit')) {
      return {
        text: '[Offline Helper] Added a tracker layout with checkboxes, a slider, and a progress bar.',
        commands: [
          { type: CommandType.SET_TITLE, params: { text: 'Daily Tracker' } },
          { type: CommandType.ADD_PROGRESS, params: { text: 'Daily Goal', value: 70 } },
          { type: CommandType.ADD_CHECKBOX, params: { text: 'Built a new block script', varName: 'task1' } },
          { type: CommandType.ADD_SLIDER, params: { text: 'Energy Level', varName: 'energy' } },
        ],
      };
    }
    return {
      text: '[Offline Helper] Added a title, talking button, and greeting widget. Press RUN to try your app!',
      commands: [
        { type: CommandType.SET_TITLE, params: { text: 'My First App' } },
        { type: CommandType.ADD_TEXT_BLOCK, params: { text: 'Tap the button below to hear a message!', color: '#1e293b' } },
        { type: CommandType.ADD_BUTTON, params: { text: 'Say Hello', message: 'Hello from your app!' } },
        { type: CommandType.SPEAK, params: { text: 'Hello! Your app is ready.' } },
      ],
    };
  }

  if (currentMode === AppMode.MINECRAFT) {
    return {
      text: '[Offline Helper] Added blocks to generate a starter structure in your voxel world.',
      commands: [
        { type: CommandType.MC_CREATE_STRUCTURE, params: { x: 0, y: 64, z: 0, structure: 'house' } },
        { type: CommandType.MC_SHOW_MESSAGE, params: { text: 'Built your starter house!' } },
      ],
    };
  }

  // Default GAME mode helper
  if (p.includes('enemy') || p.includes('chase') || p.includes('battle')) {
    return {
      text: '[Offline Helper] Added an enemy spawner, collectible gems, and a celebratory particle burst!',
      commands: [
        { type: CommandType.SET_SCENE, params: { text: 'space' } },
        { type: CommandType.SPAWN_ENEMY, params: { text: 'slime' } },
        { type: CommandType.SPAWN_ITEM, params: { text: 'gem' } },
        { type: CommandType.SPAWN_PARTICLES, params: { value: 20 } },
        { type: CommandType.PLAY_SOUND, params: { text: 'powerup' } },
      ],
    };
  }
  if (p.includes('coin') || p.includes('collect') || p.includes('score')) {
    return {
      text: '[Offline Helper] Added a score variable and spawning collectibles for your player to grab!',
      commands: [
        { type: CommandType.SET_VAR, params: { varName: 'score', value: 0 } },
        { type: CommandType.REPEAT, params: { value: 3 } },
        { type: CommandType.SPAWN_ITEM, params: { text: 'coin' } },
        { type: CommandType.WAIT, params: { value: 0.3 } },
        { type: CommandType.END_REPEAT, params: {} },
        { type: CommandType.SAY, params: { text: 'Collect all the coins!' } },
      ],
    };
  }
  return {
    text: '[Offline Helper] Added a space scene with gravity, a jump boost, and movement blocks. Press RUN and use Arrow keys or Space to play!',
    commands: [
      { type: CommandType.SET_SCENE, params: { text: 'space' } },
      { type: CommandType.SET_GRAVITY, params: { condition: 'true' } },
      { type: CommandType.JUMP, params: { value: 14 } },
      { type: CommandType.SAY, params: { text: 'Blast off!' } },
      { type: CommandType.PLAY_SOUND, params: { text: 'jump' } },
    ],
  };
}

function runLocalCodeReview(commands: CommandBlock[], mode: AppMode): string {
  const notes: string[] = [];
  let openRepeats = 0;
  let openForevers = 0;
  let openIfs = 0;
  let hasWaitInForever = false;
  let insideForever = false;

  for (const cmd of commands) {
    if (cmd.type === CommandType.REPEAT) openRepeats++;
    if (cmd.type === CommandType.END_REPEAT) openRepeats--;
    if (cmd.type === CommandType.FOREVER) {
      openForevers++;
      insideForever = true;
    }
    if (cmd.type === CommandType.END_FOREVER) {
      openForevers--;
      insideForever = false;
    }
    if (cmd.type === CommandType.WAIT && insideForever) hasWaitInForever = true;
    if (cmd.type === CommandType.IF) openIfs++;
    if (cmd.type === CommandType.END_IF) openIfs--;
  }

  if (openRepeats !== 0) notes.push('Make sure every Repeat block has a matching End Repeat block.');
  if (openForevers !== 0) notes.push('Make sure every Forever block has a matching End Forever block.');
  if (openIfs !== 0) notes.push('Make sure every If block has a matching End If block.');
  if (commands.some((c) => c.type === CommandType.FOREVER) && !hasWaitInForever) {
    notes.push('Tip: Put a short Wait block (like 0.2s) inside your Forever loop so actions stay smooth.');
  }

  if (notes.length === 0) {
    return `[Offline Review] Great job on your ${mode.toLowerCase()} project! Your ${commands.length} blocks are cleanly structured. Next idea: try adding a Play Sound or Spawn Particles block to make it feel even more alive.`;
  }
  return `[Offline Review] Good progress with ${commands.length} blocks! Here is what to polish:\n- ${notes.join('\n- ')}`;
}

function repairBlocksLocally(commands: CommandBlock[]): Omit<CommandBlock, 'id'>[] {
  const repaired: Omit<CommandBlock, 'id'>[] = [];
  const stack: Array<'REPEAT' | 'FOREVER' | 'IF'> = [];
  let inForever = false;
  let foreverHadWait = false;

  for (const cmd of commands) {
    const cleanParams = cmd.params && typeof cmd.params === 'object' ? { ...cmd.params } : {};
    if (cmd.type === CommandType.REPEAT) {
      stack.push('REPEAT');
      repaired.push({ type: cmd.type, params: { ...cleanParams, value: Number(cleanParams.value) || 3 } });
    } else if (cmd.type === CommandType.FOREVER) {
      stack.push('FOREVER');
      inForever = true;
      foreverHadWait = false;
      repaired.push({ type: cmd.type, params: cleanParams });
    } else if (cmd.type === CommandType.IF) {
      stack.push('IF');
      repaired.push({ type: cmd.type, params: cleanParams });
    } else if (cmd.type === CommandType.END_FOREVER) {
      if (inForever && !foreverHadWait) {
        repaired.push({ type: CommandType.WAIT, params: { value: 0.2 } });
      }
      if (stack[stack.length - 1] === 'FOREVER') stack.pop();
      inForever = false;
      repaired.push({ type: cmd.type, params: {} });
    } else if (cmd.type === CommandType.END_REPEAT) {
      if (stack[stack.length - 1] === 'REPEAT') stack.pop();
      repaired.push({ type: cmd.type, params: {} });
    } else if (cmd.type === CommandType.END_IF) {
      if (stack[stack.length - 1] === 'IF') stack.pop();
      repaired.push({ type: cmd.type, params: {} });
    } else {
      if (cmd.type === CommandType.WAIT && inForever) foreverHadWait = true;
      repaired.push({ type: cmd.type, params: cleanParams });
    }
  }

  while (stack.length > 0) {
    const unclosed = stack.pop();
    if (unclosed === 'FOREVER') {
      if (!foreverHadWait) repaired.push({ type: CommandType.WAIT, params: { value: 0.2 } });
      repaired.push({ type: CommandType.END_FOREVER, params: {} });
    } else if (unclosed === 'REPEAT') {
      repaired.push({ type: CommandType.END_REPEAT, params: {} });
    } else if (unclosed === 'IF') {
      repaired.push({ type: CommandType.END_IF, params: {} });
    }
  }

  return repaired;
}

export const generateCodeFromPromptStream = async function* (
  userPrompt: string,
  currentMode: AppMode
): AsyncGenerator<{ text: string; isDone: boolean; commands?: Omit<CommandBlock, 'id'>[] }, void, unknown> {
  try {
    const response = await fetchWithRetry('/api/gemini', {
      timeout: 20000,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'generateCodeStream',
        payload: { userPrompt, currentMode },
      }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (!response.ok || contentType.includes('text/html')) {
      const offline = buildOfflineHelperBlocks(userPrompt, currentMode);
      yield { text: offline.text, isDone: true, commands: offline.commands };
      return;
    }

    const reader = response.body?.getReader();
    if (!reader) {
      const offline = buildOfflineHelperBlocks(userPrompt, currentMode);
      yield { text: offline.text, isDone: true, commands: offline.commands };
      return;
    }

    let fullText = '';
    const textDecoder = new TextDecoder();

    try {
      while (true) {
        const readPromise = reader.read();
        let timeoutId: ReturnType<typeof setTimeout>;
        const timeoutPromise = new Promise<{ done: boolean; value: undefined }>((_, reject) => {
          timeoutId = setTimeout(() => reject(new Error('Stream read timeout')), 15000);
        });

        let done: boolean;
        let value: Uint8Array | undefined;
        try {
          const result = await Promise.race([readPromise, timeoutPromise]);
          done = result.done;
          value = result.value;
        } catch (err) {
          clearTimeout(timeoutId!);
          reader.cancel(err).catch(() => {});
          throw err;
        }

        clearTimeout(timeoutId!);
        if (done) break;

        if (value) {
          fullText += textDecoder.decode(value);
          const cleanTextSoFar = fullText.replace(/```(?:json)?[\s\S]*?(```|$)/g, '').trim();
          yield { text: cleanTextSoFar, isDone: false };
        }
      }
    } finally {
      try {
        reader.releaseLock();
      } catch {
        // ignore if already released
      }
    }

    // Prefer fenced JSON block; fall back to outermost JSON array containing "type"
    let commands: Omit<CommandBlock, 'id'>[] | undefined;
    const fenceMatch = fullText.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidateJson = fenceMatch ? fenceMatch[1].trim() : null;

    if (candidateJson && candidateJson.includes('[')) {
      try {
        commands = safeParseCommands(candidateJson);
      } catch (e) {
        console.error('Failed to parse fenced JSON commands:', e);
      }
    } else if (fullText.includes('"type"')) {
      const startIdx = fullText.indexOf('[');
      const endIdx = fullText.lastIndexOf(']');
      if (startIdx !== -1 && endIdx !== -1 && startIdx < endIdx) {
        try {
          commands = safeParseCommands(fullText.substring(startIdx, endIdx + 1));
        } catch (e) {
          console.error('Failed to parse inline JSON commands:', e);
        }
      }
    }

    const cleanText = fullText
      .replace(/```(?:json)?[\s\S]*?```/g, '')
      .replace(/\[\s*\{[\s\S]*"type"[\s\S]*\}\s*\]/g, '')
      .trim();

    yield {
      text: cleanText || 'Here are your new blocks! Press the green RUN button to try them out.',
      isDone: true,
      commands,
    };
  } catch (error) {
    console.error('Gemini API fallback engaged:', error);
    const offline = buildOfflineHelperBlocks(userPrompt, currentMode);
    yield { text: offline.text, isDone: true, commands: offline.commands };
  }
};

export const generateCodeFromPrompt = async (
  userPrompt: string,
  currentMode: AppMode
): Promise<{ text: string; commands?: Omit<CommandBlock, 'id'>[] }> => {
  const gen = generateCodeFromPromptStream(userPrompt, currentMode);
  let lastResult = { text: '', commands: undefined as Omit<CommandBlock, 'id'>[] | undefined };
  for await (const result of gen) {
    lastResult = { text: result.text, commands: result.commands };
  }
  return lastResult;
};

const reviewCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 50;

export const reviewCode = async (commands: CommandBlock[], mode: AppMode): Promise<string> => {
  const blockSignatures = commands
    .map((b) => {
      try {
        return `${b.type}:${b.id}:${JSON.stringify(b.params)}`;
      } catch {
        return `${b.type}:${b.id}:${Math.random()}`;
      }
    })
    .join('|');
  const cacheKey = `${mode}:${blockSignatures}`;

  if (reviewCache.has(cacheKey)) {
    return reviewCache.get(cacheKey)!;
  }

  try {
    const response = await fetchWithRetry('/api/gemini', {
      timeout: 12000,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'reviewCode',
        payload: { commands, mode },
      }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (!response.ok || !contentType.includes('application/json')) {
      return runLocalCodeReview(commands, mode);
    }

    const data = await response.json();
    const text = data.text || runLocalCodeReview(commands, mode);

    if (reviewCache.size >= MAX_CACHE_ENTRIES) {
      const firstKey = reviewCache.keys().next().value;
      if (firstKey) reviewCache.delete(firstKey);
    }
    reviewCache.set(cacheKey, text);
    return text;
  } catch {
    return runLocalCodeReview(commands, mode);
  }
};

export const getFixedCode = async (
  commands: CommandBlock[],
  mode: AppMode
): Promise<Omit<CommandBlock, 'id'>[] | null> => {
  if (!commands || commands.length === 0) return null;
  try {
    const response = await fetchWithRetry('/api/gemini', {
      timeout: 12000,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'getFixedCode',
        payload: { commands, mode },
      }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (!response.ok || !contentType.includes('application/json')) {
      return repairBlocksLocally(commands);
    }

    const data = await response.json();
    const parsed = data.text ? safeParseCommands(data.text) : [];
    return parsed.length > 0 ? parsed : repairBlocksLocally(commands);
  } catch {
    return repairBlocksLocally(commands);
  }
};

export const generateSprite = async (description: string): Promise<string | null> => {
  try {
    const response = await fetchWithRetry('/api/gemini', {
      timeout: 15000,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'generateSprite',
        payload: { description },
      }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (response.ok && contentType.includes('application/json')) {
      const data = await response.json();
      if (data.svg) {
        const safe = sanitizeSvg(data.svg);
        if (safe) return svgToDataUri(safe);
      }
      if (typeof data.dataUri === 'string' && data.dataUri.startsWith('data:image/')) {
        return data.dataUri;
      }
    }
  } catch {
    // Fall through to deterministic crisp SVG sprite fallback
  }

  return generateFallbackSvgSprite(description);
};

export const generateSpeech = async (_text: string): Promise<AudioBuffer | null> => {
  // Handled directly via Web Speech API in AIChat for zero-latency kid-friendly audio
  return null;
};
