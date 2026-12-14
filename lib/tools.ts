export interface MathEvaluationResult {
  expression: string;
  result?: number;
  error?: string;
}

export interface WebSummaryResult {
  url: string;
  title?: string;
  description?: string;
  excerpt?: string;
  wordCount?: number;
  error?: string;
}

const MATH_FUNCTIONS: Record<string, (x: number) => number> = {
  abs: Math.abs,
  ceil: Math.ceil,
  cos: Math.cos,
  floor: Math.floor,
  ln: Math.log,
  log: Math.log10,
  round: Math.round,
  sin: Math.sin,
  sqrt: Math.sqrt,
  tan: Math.tan,
};

const MATH_CONSTANTS: Record<string, number> = {
  e: Math.E,
  pi: Math.PI,
};

type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string };

function tokenizeMath(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < input.length && /[0-9.]/.test(input[i])) {
        numStr += input[i++];
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) {
        throw new Error(`Invalid number: ${numStr}`);
      }
      tokens.push({ type: 'number', value });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < input.length && /[a-zA-Z0-9_]/.test(input[i])) {
        ident += input[i++];
      }
      tokens.push({ type: 'ident', value: ident.toLowerCase() });
      continue;
    }

    if ('+-*/%^()'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    throw new Error(`Unsupported character: ${ch}`);
  }

  return tokens;
}

/**
 * Deterministic recursive-descent arithmetic evaluator with zero eval/Function calls.
 */
export function evaluateSafeMath(expression: string): MathEvaluationResult {
  const trimmed = expression.trim();
  if (!trimmed || trimmed.length > 200) {
    return {
      expression: trimmed,
      error: 'Expression must be between 1 and 200 characters.',
    };
  }

  try {
    const tokens = tokenizeMath(trimmed);
    let pos = 0;

    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseExpression(): number {
      let left = parseTerm();
      while (
        peek()?.type === 'op' &&
        (peek()?.value === '+' || peek()?.value === '-')
      ) {
        const op = consume().value;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseTerm(): number {
      let left = parsePower();
      while (
        peek()?.type === 'op' &&
        (peek()?.value === '*' || peek()?.value === '/' || peek()?.value === '%')
      ) {
        const op = consume().value;
        const right = parsePower();
        if ((op === '/' || op === '%') && right === 0) {
          throw new Error('Division by zero');
        }
        if (op === '*') left *= right;
        else if (op === '/') left /= right;
        else left %= right;
      }
      return left;
    }

    function parsePower(): number {
      const base = parseUnary();
      if (peek()?.type === 'op' && peek()?.value === '^') {
        consume();
        return Math.pow(base, parsePower());
      }
      return base;
    }

    function parseUnary(): number {
      if (peek()?.type === 'op' && (peek()?.value === '+' || peek()?.value === '-')) {
        const op = consume().value;
        const val = parseUnary();
        return op === '-' ? -val : val;
      }
      return parsePrimary();
    }

    function parsePrimary(): number {
      const tok = peek();
      if (!tok) {
        throw new Error('Unexpected end of expression');
      }

      if (tok.type === 'number') {
        consume();
        return tok.value;
      }

      if (tok.type === 'ident') {
        consume();
        if (tok.value in MATH_CONSTANTS) {
          return MATH_CONSTANTS[tok.value];
        }
        const fn = MATH_FUNCTIONS[tok.value];
        if (!fn) {
          throw new Error(`Unknown identifier: ${tok.value}`);
        }
        const openParen = consume();
        if (openParen?.type !== 'op' || openParen.value !== '(') {
          throw new Error(`Expected '(' after ${tok.value}`);
        }
        const arg = parseExpression();
        const closeParen = consume();
        if (closeParen?.type !== 'op' || closeParen.value !== ')') {
          throw new Error(`Expected ')' after ${tok.value} argument`);
        }
        return fn(arg);
      }

      if (tok.type === 'op' && tok.value === '(') {
        consume();
        const val = parseExpression();
        const closeParen = consume();
        if (closeParen?.type !== 'op' || closeParen.value !== ')') {
          throw new Error("Expected ')'");
        }
        return val;
      }

      throw new Error(`Unexpected token: ${String(tok.value)}`);
    }

    const result = parseExpression();
    if (pos !== tokens.length || !Number.isFinite(result)) {
      throw new Error('Invalid mathematical expression');
    }

    return {
      expression: trimmed,
      result: Math.round(result * 1e10) / 1e10,
    };
  } catch (error) {
    return {
      expression: trimmed,
      error: error instanceof Error ? error.message : 'Evaluation failed',
    };
  }
}

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4Match) {
    return false;
  }

  const [, a, b] = ipv4Match.map(Number);
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

export function validatePublicHttpUrl(rawUrl: string): URL {
  const parsed = new URL(rawUrl.trim());
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http and https URLs are supported.');
  }
  if (isPrivateOrLoopbackHost(parsed.hostname)) {
    throw new Error('Private or loopback hostnames are blocked.');
  }
  return parsed;
}

export function extractWebPageSummary(
  html: string,
  url: string,
  maxChars: number = 2800
): WebSummaryResult {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const descMatch =
    html.match(
      /<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["'][^>]*>/i
    ) ||
    html.match(
      /<meta[^>]+content=["']([\s\S]*?)["'][^>]+name=["']description["'][^>]*>/i
    );

  const cleanedBody = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

  const words = cleanedBody ? cleanedBody.split(' ') : [];
  const excerpt =
    cleanedBody.length > maxChars
      ? `${cleanedBody.slice(0, maxChars)}...`
      : cleanedBody;

  return {
    url,
    title: titleMatch?.[1]?.replace(/\s+/g, ' ').trim() || url,
    description: descMatch?.[1]?.replace(/\s+/g, ' ').trim() || undefined,
    excerpt,
    wordCount: words.length,
  };
}

export function formatChatAsMarkdown(
  messages: Array<{ role: string; content: string }>,
  title: string = 'PulseMind Studio Conversation'
): string {
  const header = [
    `# ${title}`,
    `_Exported from PulseMind Studio on ${new Date().toISOString()}_`,
    '',
    '---',
    '',
  ];

  const body = messages
    .filter((m) => m.content && m.content.trim().length > 0)
    .map((m, idx) => {
      const label = m.role === 'user' ? 'User' : 'PulseMind Assistant';
      return `### ${idx + 1}. ${label}\n\n${m.content.trim()}\n`;
    });

  return [...header, ...body].join('\n');
}
